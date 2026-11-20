"""Scenario JSON parsing and filesystem boundaries, independent of calculations."""

from __future__ import annotations

import json
import logging
from pathlib import Path
from typing import Any

from .inputs import resolve_inputs
from .models import InputValidationError, ScenarioDefinition, thaw

logger = logging.getLogger(__name__)
SCHEMA = "decarbsteel.python.scenario"
SCHEMA_VERSION = 1


def _unique_object(pairs: list[tuple[str, object]]) -> dict[str, object]:
    result: dict[str, object] = {}
    for key, value in pairs:
        if key in result:
            raise InputValidationError(f"Duplicate JSON key: {key}")
        result[key] = value
    return result


def _invalid_constant(value: str) -> object:
    raise InputValidationError(f"Non-finite JSON number: {value}")


def parse_scenario(text: str) -> ScenarioDefinition:
    """Parse grouped Python or existing website scenario JSON; validate immediately.

    Duplicate keys, unsupported schemas, invalid values, and unknown fields raise
    InputValidationError. Missing fields retain versioned baseline values.
    """
    try:
        doc = json.loads(text, object_pairs_hook=_unique_object, parse_constant=_invalid_constant)
    except json.JSONDecodeError as exc:
        raise InputValidationError(
            f"Invalid scenario JSON at line {exc.lineno}: {exc.msg}"
        ) from exc
    if not isinstance(doc, dict):
        raise InputValidationError("Scenario JSON must contain an object")
    if doc.get("schema") == "decarbsteel.scenario":
        from .adapters.website import from_website_document

        return from_website_document(doc)
    allowed = {"schema", "schema_version", "id", "baseline", "description", "overrides"}
    if set(doc) - allowed:
        raise InputValidationError(f"Unknown scenario fields: {sorted(set(doc) - allowed)}")
    if (
        doc.get("schema") != SCHEMA
        or type(doc.get("schema_version")) is not int
        or doc["schema_version"] != SCHEMA_VERSION
    ):
        raise InputValidationError(f"Expected schema {SCHEMA!r}, schema_version {SCHEMA_VERSION}")
    if "id" not in doc:
        raise InputValidationError("Scenario id is required")
    scenario = ScenarioDefinition(
        id=doc["id"],
        baseline=doc.get("baseline", "v5-defaults"),
        description=doc.get("description", ""),
        overrides=doc.get("overrides", {}),
    )
    resolve_inputs(scenario)
    return scenario


def load_scenario(path: str | Path) -> ScenarioDefinition:
    """Read a UTF-8 scenario file, preserving file errors and parse error causes."""
    logger.debug("Loading scenario from %s", path)
    return parse_scenario(Path(path).read_text(encoding="utf-8"))


def scenario_to_dict(scenario: ScenarioDefinition) -> dict[str, Any]:
    """Return the versioned document with the original sparse overrides."""
    return {
        "schema": SCHEMA,
        "schema_version": SCHEMA_VERSION,
        "id": scenario.id,
        "baseline": scenario.baseline,
        "description": scenario.description,
        "overrides": thaw(scenario.overrides),
    }


def save_scenario(scenario: ScenarioDefinition, path: str | Path) -> None:
    """Validate then write scenario configuration as readable, finite JSON."""
    resolve_inputs(scenario)
    Path(path).write_text(
        json.dumps(scenario_to_dict(scenario), indent=2, allow_nan=False) + "\n", encoding="utf-8"
    )
