"""Public calculation boundary: pure evaluation and structured, validated results."""

from __future__ import annotations

import logging
from collections.abc import Iterable, Mapping

from . import _engine, _resolve
from .diagnostics import check_finite, collect_diagnostics
from .inputs import resolve_inputs
from .metadata import make_metadata
from .models import CalculationError, MetricSet, PathwayResult, ResolvedInputs, ScenarioDefinition
from .registry import pathway_id, pellet_grade
from .results import EngineResults, python_records

logger = logging.getLogger(__name__)


def calculate(inputs: ResolvedInputs | Mapping[str, object] | None = None) -> EngineResults:
    """Evaluate all pathways from inputs or workbook cell overrides.

    All reported metrics are per tonne of liquid steel. InputValidationError
    identifies invalid fields; CalculationError identifies failed calculations.
    No filesystem access occurs in the numerical engine itself.
    """
    if isinstance(inputs, ResolvedInputs):
        return run(inputs)
    return run(ScenarioDefinition(overrides={} if inputs is None else inputs))


def run(scenario: ScenarioDefinition | ResolvedInputs | None = None) -> EngineResults:
    """Resolve a scenario, evaluate every calculation, and attach provenance.

    Model behavior follows the documented TypeScript compatibility baseline.
    Derived display selectors never remove pathways from the returned results.
    """
    inputs = resolve_inputs(scenario)
    logger.debug("Calculating scenario %s", inputs.scenario_id)
    for notice in inputs.notices:
        logger.warning("Scenario %s: %s", inputs.scenario_id, notice)
    try:
        raw = _engine.calculate(_resolve.resolve_inputs(dict(inputs.cells)))
    except (ArithmeticError, ValueError) as exc:
        raise CalculationError(f"Scenario {inputs.scenario_id}: calculation failed: {exc}") from exc
    check_finite(raw)
    for name, block in raw["processModel"]["eafMassEnergy"].items():
        if block["massScrapPerTls"] < 0 or block["massPrimaryPerTls"] < 0:
            raise CalculationError(
                f"Scenario {inputs.scenario_id}: negative charge mass in EAF block {name}"
            )
    pathways = tuple(
        PathwayResult(
            row=p["row"],
            pathway_id=pathway_id(p["row"]),
            pathway=p["pathway"],
            pellet_grade=pellet_grade(p["row"]),
            metrics=MetricSet(**python_records(p["metrics"])),
        )
        for p in raw["pathways"]
    )
    original = (
        scenario.overrides if isinstance(scenario, ScenarioDefinition) else dict(inputs.cells)
    )
    return EngineResults(
        pathways,
        python_records(raw["processModel"]),
        make_metadata(inputs, original),
        collect_diagnostics(raw, inputs),
    )


def calculate_many(
    scenarios: Iterable[ScenarioDefinition | ResolvedInputs],
) -> tuple[EngineResults, ...]:
    """Evaluate independent scenarios in input order; fail explicitly on a bad run."""
    return tuple(run(scenario) for scenario in scenarios)
