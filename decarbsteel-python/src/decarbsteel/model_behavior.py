"""Calculation behaviour, ported from decarbsteel-web/src/engine/modelBehavior.ts.

'workbook-v5' (the default) reproduces decarbSTEEL v5 exactly, including known
formula errors, so results match the Excel workbook. 'corrected-v1' applies the
reviewed corrections listed in FIXED_CALCULATIONS.md at the repository root.
Fixes to the port itself apply in both modes.
"""

from __future__ import annotations

MODEL_BEHAVIORS = ("workbook-v5", "corrected-v1")
DEFAULT_MODEL_BEHAVIOR = "workbook-v5"
MODEL_BEHAVIOR_KEY = "MODEL_BEHAVIOR"


def is_corrected_behavior(behavior: object) -> bool:
    """Return True for 'corrected-v1'; reject unknown behaviours explicitly."""
    if behavior not in MODEL_BEHAVIORS:
        raise ValueError(f"Unknown calculation behavior: {behavior}")
    return behavior == "corrected-v1"
