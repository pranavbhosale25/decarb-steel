"""Deterministic parameter sweeps and one-at-a-time sensitivity studies."""

from __future__ import annotations

from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from itertools import product
from typing import cast

from ..api import calculate_many
from ..inputs import flatten_overrides, resolve_inputs
from ..models import InputValidationError, InputValue, ScenarioDefinition
from ..results import EngineResults


def _axis_cell(name: str) -> str:
    """Resolve an Excel key, unique Python name, or dotted canonical path."""
    nested: object = 0
    for part in reversed(name.split(".")):
        nested = {part: nested}
    return next(iter(flatten_overrides(cast(Mapping[str, object], nested))))


@dataclass(frozen=True)
class SweepResult:
    """Ordered model runs and varied cells, suitable for tidy comparison."""

    results: tuple[EngineResults, ...]
    input_cells: tuple[str, ...]
    design: str = "grid"
    varied_cells: tuple[str | None, ...] = ()

    def to_records(self) -> list[dict[str, object]]:
        """Return pathway metrics with exact values of the varied inputs."""
        return [
            dict(
                record,
                study_design=self.design,
                varied_input=self.varied_cells[i] if self.varied_cells else None,
                **{cell: result.metadata.resolved_inputs[cell] for cell in self.input_cells},
            )
            for i, result in enumerate(self.results)
            for record in result.to_records()
        ]


def parameter_sweep(
    scenario: ScenarioDefinition, axes: Mapping[str, Sequence[InputValue]], *, max_runs: int = 10000
) -> SweepResult:
    """Evaluate the Cartesian product of input axes, in supplied order.

    Names may be workbook keys, unique Python names, or dotted paths. max_runs
    guards combinatorial expansion. Validate all configurations before calculating.
    """
    if not axes or type(max_runs) is not int or max_runs < 1:
        raise InputValidationError("Provide at least one axis and a positive integer max_runs")
    cells = tuple(_axis_cell(name) for name in axes)
    if len(set(cells)) != len(cells):
        raise InputValidationError("Sweep axes contain duplicate aliases for an input")
    values = tuple(tuple(axis) for axis in axes.values())
    count = 1
    for axis in values:
        if not axis:
            raise InputValidationError("Sweep axes cannot be empty")
        count *= len(axis)
    if count > max_runs:
        raise InputValidationError(f"Sweep requests {count} runs; max_runs={max_runs}")
    scenarios = tuple(
        scenario.with_overrides(
            id=f"{scenario.id}:sweep:{i}", overrides=dict(zip(cells, combination, strict=True))
        )
        for i, combination in enumerate(product(*values))
    )
    for candidate in scenarios:
        resolve_inputs(candidate)
    return SweepResult(calculate_many(scenarios), cells)


def low_mid_high(
    scenario: ScenarioDefinition, values: Mapping[str, tuple[float, float, float]]
) -> SweepResult:
    """Run a baseline plus Low/Mid/High for each input independently.

    This is one-at-a-time sensitivity, not global uncertainty or optimization.
    Other inputs retain the supplied scenario values.
    """
    if not values:
        raise InputValidationError("Provide at least one Low/Mid/High input")
    scenarios = [scenario]
    cells = []
    for name, triplet in values.items():
        cell = _axis_cell(name)
        if cell in cells:
            raise InputValidationError(f"Duplicate sensitivity input: {cell}")
        if len(triplet) != 3 or not triplet[0] <= triplet[1] <= triplet[2]:
            raise InputValidationError(f"{name}: expected ordered (low, mid, high) values")
        cells.append(cell)
        scenarios.extend(
            scenario.with_overrides(id=f"{scenario.id}:{cell}:{label}", overrides={cell: value})
            for label, value in zip(("low", "mid", "high"), triplet, strict=True)
        )
    for candidate in scenarios:
        resolve_inputs(candidate)
    varied = (None, *(cell for cell in cells for _ in range(3)))
    return SweepResult(calculate_many(scenarios), tuple(cells), "one_at_a_time", varied)
