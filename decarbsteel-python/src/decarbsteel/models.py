"""Immutable public records for scenarios, validated inputs, and pathway metrics."""

from __future__ import annotations

from collections.abc import Mapping
from dataclasses import dataclass, field
from types import MappingProxyType
from typing import TypeAlias

InputValue: TypeAlias = float | int | str | bool


class InputValidationError(ValueError):
    """An input, scenario field, or input combination is invalid."""


class CalculationError(ArithmeticError):
    """The configured model cannot produce a finite, supported calculation."""


def freeze(value: object) -> object:
    """Take an immutable snapshot of JSON-compatible nested data."""
    if isinstance(value, Mapping):
        return MappingProxyType({str(k): freeze(v) for k, v in value.items()})
    if isinstance(value, (tuple, list)):
        return tuple(freeze(v) for v in value)
    return value


def thaw(value: object) -> object:
    """Copy a snapshot into JSON-compatible dictionaries and lists."""
    if isinstance(value, Mapping):
        return {str(k): thaw(v) for k, v in value.items()}
    if isinstance(value, (tuple, list)):
        return [thaw(v) for v in value]
    return value


@dataclass(frozen=True)
class ScenarioDefinition:
    """An operating scenario with overrides applied to a versioned baseline.

    ``overrides`` accepts grouped Python scenario fields or workbook cell keys.
    Omitted fields use baseline values; explicit null values are invalid.
    """

    id: str = "default"
    overrides: Mapping[str, object] = field(default_factory=dict)
    baseline: str = "v5-defaults"
    description: str = ""

    def __post_init__(self) -> None:
        if not isinstance(self.id, str) or not self.id.strip():
            raise InputValidationError("scenario.id must be a nonempty string")
        if not isinstance(self.baseline, str) or not isinstance(self.description, str):
            raise InputValidationError("scenario.baseline and description must be strings")
        if not isinstance(self.overrides, Mapping):
            raise InputValidationError("scenario.overrides must be an object")
        object.__setattr__(self, "overrides", freeze(self.overrides))

    def with_overrides(self, *, id: str, overrides: Mapping[str, object]) -> ScenarioDefinition:
        """Create a scenario by applying new overrides to this scenario's inputs."""
        from .inputs import resolve_inputs

        cells = dict(resolve_inputs(self).cells)
        # Cell keys ensure an override replaces rather than conflicts with an alias.
        from .inputs import flatten_overrides

        cells.update(flatten_overrides(overrides))
        return ScenarioDefinition(id=id, overrides=cells, baseline=self.baseline)


@dataclass(frozen=True)
class ResolvedInputs:
    """Complete validated cell values; fractions are stored as 0 to 1, not percent."""

    cells: Mapping[str, InputValue]
    scenario_id: str = "default"
    baseline: str = "v5-defaults"
    notices: tuple[str, ...] = ()

    def __post_init__(self) -> None:
        object.__setattr__(self, "cells", MappingProxyType(dict(self.cells)))


@dataclass(frozen=True)
class MetricSet:
    """Costs in USD/t liquid steel and emissions in kg CO2/t liquid steel.

    Production cost uses the source model's nominal USD assumptions and its
    inflation-adjusted 2022 CAPEX rates. Carbon price applies to Scope 1 only.
    """

    scope1_kg_co2_per_tls: float
    scope2_kg_co2_per_tls: float
    scope3_kg_co2_per_tls: float
    variable_cost_usd_per_tls: float
    production_cost_usd_per_tls: float

    @property
    def total_emissions_kg_co2_per_tls(self) -> float:
        """Return the sum of Scopes 1, 2, and 3."""
        return self.scope1_kg_co2_per_tls + self.scope2_kg_co2_per_tls + self.scope3_kg_co2_per_tls


@dataclass(frozen=True)
class PathwayResult:
    """One pathway variant, identified independently of its possibly repeated label."""

    row: int
    pathway_id: str
    pathway: str
    pellet_grade: str | None
    metrics: MetricSet
