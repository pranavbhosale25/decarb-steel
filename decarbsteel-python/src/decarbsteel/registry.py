"""Stable pathway identity and process output conventions."""

from __future__ import annotations

from dataclasses import dataclass


def pathway_id(row: int) -> str:
    """Return an unambiguous Version 5 identifier for an Exhaustive Results row."""
    return f"v5-row-{row}"


def pellet_grade(row: int) -> str | None:
    """Recover the grade for rows whose source label is intentionally left blank."""
    if 4 <= row <= 13 or row == 22 or 24 <= row <= 29 or 37 <= row <= 42 or 50 <= row <= 55:
        return "BF-Grade"
    if 14 <= row <= 19 or 30 <= row <= 35 or 43 <= row <= 48 or 56 <= row <= 60:
        return "DR-Grade"
    return None


@dataclass(frozen=True)
class ProcessDefinition:
    """Source sheet and physical output basis for a process result group."""

    id: str
    sheet: str
    output_basis: str


PROCESS_REGISTRY = (
    ProcessDefinition("bf_constraints", "9. BF Operational Constraints", "t hot metal"),
    ProcessDefinition("bof_mass_balance", "13. BOF Mass Balance", "t liquid steel"),
    ProcessDefinition(
        "dri_mass_energy", "10. DRI Mass & Energy Balance", "see individual mass bases"
    ),
    ProcessDefinition("esf_mass_energy", "11. ESF Mass & Energy Balance", "t hot metal"),
    ProcessDefinition("eaf_mass_energy", "12. EAF Mass & Energy Balance", "t liquid steel"),
    ProcessDefinition("h2_supply", "7. Hydrogen Options & Inputs", "kg supplied hydrogen"),
    ProcessDefinition("onsite_h2", "8. Hydrogen Production", "kg on-site hydrogen"),
    ProcessDefinition("blast_furnace", "1. Blast Furnace", "t hot metal"),
    ProcessDefinition("direct_reduction", "2. Direct Reduction", "t DRI"),
    ProcessDefinition("esf", "3. Electric Smelting Furnace", "t hot metal"),
    ProcessDefinition("bof", "4. Basic Oxygen Furnace", "t liquid steel"),
    ProcessDefinition("eaf", "5. Electric Arc Furnace", "t liquid steel"),
    ProcessDefinition("production_cost", "6. Production Cost", "t liquid steel"),
)
