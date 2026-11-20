"""Calculations ported from decarbsteel-web/src/engine/constants/hotMetalComposition.ts.

All original arithmetic, assumptions, and workbook references are preserved.
Internal record keys follow the source for numerical conformance.
"""

from __future__ import annotations

from typing import Any


# Hot metal (from BF/ESF) composition assumption, shared across sheets 11
# (ESF), 12 (EAF), and 13 (BOF) : each references this same figure via a
# chain of cross-sheet lookups (e.g. '13. BOF Mass Balance'!D13 ->
# '12. EAF Mass & Energy Balance'!D18 -> '11. ESF Mass & Energy Balance'!D24).
# Si content is a fixed assumption (Hage et al. 2021); C content comes from
# the 'Carbon Content of Hot Metal' input (B31, aliased as B56 elsewhere in
# the workbook, default 4%).
def hot_metal_fe_fraction(
    c_content_of_hot_metal: float, si_content_of_hot_metal: Any = 0.004
) -> float:
    """Port of hotMetalFeFraction; source line 10. See module source reference."""
    return float((1 - si_content_of_hot_metal) - c_content_of_hot_metal)


HOT_METAL_SI_FRACTION_DEFAULT = 0.004
