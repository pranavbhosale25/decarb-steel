"""Complete input catalog, baseline resolution, and explicit validation.

Data is read only when a caller requests inputs. The catalog preserves every
base and advanced website control, including its units and workbook cell.
"""

from __future__ import annotations

import json
import math
from collections import Counter
from collections.abc import Mapping
from dataclasses import dataclass
from functools import cache
from importlib.resources import files
from typing import Any, cast

from .model_behavior import MODEL_BEHAVIOR_KEY
from .models import InputValidationError, InputValue, ResolvedInputs, ScenarioDefinition


@dataclass(frozen=True)
class InputSpec:
    """One source input with its JSON location, defaults, validation, and provenance."""

    cell: str
    name: str
    path: tuple[str, ...]
    label: str
    tier: str
    group: str
    default: InputValue
    control: str
    unit: str | None
    minimum: float | None
    maximum: float | None
    options: tuple[str, ...]
    read_only: bool
    engine_field: str | None
    tooltip: str

    @property
    def sheet(self) -> str:
        """Return the source workbook sheet name."""
        if self.cell == MODEL_BEHAVIOR_KEY:
            return "Calculation setting (not a workbook cell)"
        return "6. Production Cost" if self.cell.startswith("PC_") else "Model Inputs & Outputs"

    @property
    def excel_cell(self) -> str:
        """Return the unprefixed Excel address."""
        return self.cell.removeprefix("PC_")


@cache
def input_specs() -> tuple[InputSpec, ...]:
    """Return all 95 controls: the calculation mode plus 94 workbook inputs and displays."""
    raw = json.loads(
        files("decarbsteel").joinpath("data/input_specs.json").read_text(encoding="utf-8")
    )
    return tuple(
        InputSpec(
            cell=s["cell"],
            name=s["name"],
            path=tuple(s["path"]),
            label=s["label"],
            tier=s["tier"],
            group=s.get("group", "base"),
            default=s["defaultValue"],
            control=s["control"],
            unit=s.get("unit"),
            minimum=s.get("min"),
            maximum=s.get("max"),
            options=tuple(s.get("options", [])),
            read_only=s.get("readOnly", False),
            engine_field=s["engineField"],
            tooltip=s.get("tooltip", ""),
        )
        for s in raw
    )


def default_inputs() -> ResolvedInputs:
    """Return a fresh, complete Version 5 baseline without mutable shared defaults."""
    return ResolvedInputs({s.cell: s.default for s in input_specs()})


def flatten_overrides(overrides: Mapping[str, object]) -> dict[str, InputValue]:
    """Resolve grouped names, unique Python names, or Excel keys; reject ambiguity."""
    specs = input_specs()
    paths = {s.path: s.cell for s in specs}
    cells = {s.cell for s in specs}
    counts = Counter(s.name for s in specs)
    names = {s.name: s.cell for s in specs if counts[s.name] == 1}
    aliases: dict[tuple[str, ...], str] = {
        ("economics", "carbon_price_usd_per_tco2"): "B6",
        ("dri", "metallization_rate"): "B41",
        ("electricity", "green"): "B16",
    }
    prefixes = {p[:i] for p in (*paths, *aliases) for i in range(1, len(p))}
    result: dict[str, InputValue] = {}

    def visit(obj: Mapping[str, object], prefix: tuple[str, ...] = ()) -> None:
        for key, value in obj.items():
            if not isinstance(key, str):
                raise InputValidationError("Input keys must be strings")
            p = (*prefix, key)
            address = ".".join(p)
            if isinstance(value, Mapping):
                if p not in prefixes:
                    raise InputValidationError(f"Unknown input group: {address}")
                visit(value, p)
                continue
            cell = paths.get(p, aliases.get(p))
            if not prefix:
                cell = key if key in cells else names.get(key, cell)
            if cell is None:
                raise InputValidationError(f"Unknown or ambiguous input: {address}")
            if value is None or type(value) not in (float, int, str, bool):
                raise InputValidationError(f"{address} ({cell}): expected a scalar, not {value!r}")
            if cell in result:
                raise InputValidationError(f"Duplicate input for {cell}: {address}")
            result[cell] = cast(InputValue, value)

    visit(overrides)
    return result


def _validate(spec: InputSpec, value: InputValue) -> None:
    location = f"{'.'.join(spec.path)} ({spec.sheet}, cell {spec.excel_cell})"
    if value == "MAX" and spec.cell in ("B33", "B34"):
        return
    if spec.control == "toggle":
        if type(value) is not bool:
            raise InputValidationError(f"{location}: expected true or false")
    elif spec.control == "dropdown":
        if not isinstance(value, str) or value not in spec.options:
            raise InputValidationError(f"{location}: choose one of {spec.options}")
    else:
        if type(value) not in (int, float):
            raise InputValidationError(f"{location}: expected a finite number")
        try:
            number = float(value)
        except OverflowError as exc:
            raise InputValidationError(
                f"{location}: number exceeds finite floating-point range"
            ) from exc
        if not math.isfinite(number):
            raise InputValidationError(f"{location}: expected a finite number")
        if spec.minimum is not None and number < spec.minimum:
            raise InputValidationError(f"{location}: minimum is {spec.minimum}")
        if spec.maximum is not None and number > spec.maximum:
            raise InputValidationError(f"{location}: maximum is {spec.maximum}")
    if spec.read_only and value != spec.default:
        raise InputValidationError(f"{location}: read-only; configure its underlying inputs")


def resolve_inputs(
    source: ScenarioDefinition | ResolvedInputs | Mapping[str, object] | None = None,
) -> ResolvedInputs:
    """Resolve and validate a scenario against the fixed v5-defaults baseline.

    Unknown fields, explicit nulls, infinities, and singular charge shares raise
    InputValidationError. Values are never silently clamped or replaced with zero.
    """
    if isinstance(source, ResolvedInputs):
        scenario_id, baseline, overrides = source.scenario_id, source.baseline, dict(source.cells)
    elif isinstance(source, ScenarioDefinition):
        scenario_id, baseline, overrides = (
            source.id,
            source.baseline,
            flatten_overrides(source.overrides),
        )
    else:
        scenario_id, baseline = "default", "v5-defaults"
        overrides = flatten_overrides(source or {})
    if baseline != "v5-defaults":
        raise InputValidationError(f"Unknown baseline: {baseline!r}; supported: v5-defaults")
    cells = dict(default_inputs().cells)
    unknown = set(overrides) - set(cells)
    if unknown:
        raise InputValidationError(f"Unknown input cells: {sorted(unknown)}")
    cells.update(overrides)
    notices = []
    for spec in input_specs():
        _validate(spec, cells[spec.cell])
        if cells[spec.cell] != spec.default and spec.engine_field is None and not spec.read_only:
            notices.append(f"TS-001: {spec.cell} ({spec.label}) is ignored by the reference engine")
    for cell in ("B26", "B42"):
        if cast(float, cells[cell]) >= 1:
            raise InputValidationError(f"{cell}: carbon fraction must be below 1")
    if cast(float, cells["B31"]) + 0.004 >= 1:
        raise InputValidationError(
            "B31: carbon plus the fixed 0.004 silicon fraction must be below 1"
        )
    if float(cells["B27"]) + float(cells["B28"]) > 1:
        raise InputValidationError(
            "B27 + B28: scrap iron and silica mass fractions cannot exceed 1"
        )
    for cell in ("B27", "B58", "B61", "B65"):
        if cast(float, cells[cell]) <= 0:
            raise InputValidationError(
                f"{cell}: must be positive; zero is singular in the reference engine"
            )
    if cast(float, cells["B47"]) <= 0:
        raise InputValidationError("B47: absolute shaft temperature must be positive")
    return ResolvedInputs(cells, scenario_id, baseline, tuple(notices))


def scenario_template() -> dict[str, Any]:
    """Return a complete editable JSON document containing base and advanced inputs."""
    overrides: dict[str, Any] = {}
    for spec in input_specs():
        current = overrides
        for key in spec.path[:-1]:
            current = current.setdefault(key, {})
        current[spec.path[-1]] = spec.default
    return {
        "schema": "decarbsteel.python.scenario",
        "schema_version": 1,
        "id": "my_scenario",
        "baseline": "v5-defaults",
        "overrides": overrides,
    }
