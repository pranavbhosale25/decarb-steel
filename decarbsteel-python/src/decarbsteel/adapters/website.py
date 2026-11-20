"""Strict interchange with the website's Version 1 scenario format.

Invalid values raise errors instead of being clamped, coerced, or ignored.
"""

from __future__ import annotations

from collections.abc import Mapping
from datetime import UTC, datetime
from typing import Any

from ..inputs import input_specs, resolve_inputs
from ..models import InputValidationError, ScenarioDefinition


def from_website_document(
    document: Mapping[str, object], *, scenario_id: str = "website_import"
) -> ScenarioDefinition:
    """Validate a website document and return an operating scenario."""
    if document.get("schema") != "decarbsteel.scenario":
        raise InputValidationError("Expected website schema decarbsteel.scenario")
    if type(document.get("version")) is not int or document["version"] != 1:
        raise InputValidationError("Supported website scenario version: 1")
    if document.get("app", "decarbSTEEL") != "decarbSTEEL":
        raise InputValidationError("Expected app decarbSTEEL")
    unknown = set(document) - {"schema", "version", "app", "savedAt", "inputs"}
    if unknown:
        raise InputValidationError(f"Unknown website scenario fields: {sorted(unknown)}")
    raw = document.get("inputs")
    if not isinstance(raw, Mapping):
        raise InputValidationError("Website scenario inputs must be an object")
    values: dict[str, object] = {}
    for cell, entry in raw.items():
        if not isinstance(cell, str):
            raise InputValidationError("Website input keys must be strings")
        if isinstance(entry, Mapping):
            if "value" not in entry or set(entry) - {"label", "unit", "value"}:
                raise InputValidationError(f"Invalid website entry: {cell}; expected value")
            values[cell] = entry["value"]
        else:
            values[cell] = entry
    scenario = ScenarioDefinition(id=scenario_id, overrides=values)
    resolve_inputs(scenario)
    return scenario


def to_website_document(scenario: ScenarioDefinition) -> dict[str, Any]:
    """Export all resolved inputs in the self-documenting website format."""
    resolved = resolve_inputs(scenario)
    entries = {}
    for spec in input_specs():
        entry: dict[str, object] = {"label": spec.label, "value": resolved.cells[spec.cell]}
        if spec.unit:
            entry["unit"] = spec.unit
        entries[spec.cell] = entry
    return {
        "schema": "decarbsteel.scenario",
        "version": 1,
        "app": "decarbSTEEL",
        "savedAt": datetime.now(UTC).isoformat(),
        "inputs": entries,
    }
