"""Calculations ported from decarbsteel-web/src/engine/sheets/sheet08-hydrogenProduction.ts.

All original arithmetic, assumptions, and workbook references are preserved.
Internal record keys follow the source for numerical conformance.
"""

from __future__ import annotations

from typing import Any

ELECTROLYSIS_ELECTRICAL_USAGE_KWH_PER_KG = 55.8
ONSITE_H2_BASE = {
    "Steam Methane Reformation": {
        "costUsdPerKg": 1.6513125399971558,
        "scope1KgPerKg": 9.026820690439969,
        "scope2KgPerKg": 0.3744,
    },
    "Steam Methane Reformation +CCS (52% CO2 Capture)": {
        "costUsdPerKg": 2.0257961838872247,
        "scope1KgPerKg": 5.295734805058115,
        "scope2KgPerKg": 0.5148,
    },
    "Steam Methane Reformation +CCS (85% CO2 Capture)": {
        "costUsdPerKg": 2.5896715926127767,
        "scope1KgPerKg": 1.8805876438416604,
        "scope2KgPerKg": 1.7238,
    },
    "Electrolysis (Green)": {
        "costUsdPerKg": 5.855101723828849,
        "scope1KgPerKg": 0,
        "scope2KgPerKg": 0,
    },
}


# @param method Model Inputs & Outputs!B69
def compute_onsite_h2_production(method: str, p: Any) -> Any:
    """Port of computeOnsiteH2Production; source line 68. See module source reference."""
    base = ONSITE_H2_BASE[method]
    if not base:
        raise ValueError("Unknown on-site H2 production method: " + str(method) + "")
    if method == "Electrolysis (Green)":
        scope2 = p["electricityGreenScope2"] * ELECTROLYSIS_ELECTRICAL_USAGE_KWH_PER_KG
        return {
            "costUsdPerKg": base["costUsdPerKg"],
            "scope1KgPerKg": base["scope1KgPerKg"],
            "scope2KgPerKg": scope2,
        }
    return {
        "costUsdPerKg": base["costUsdPerKg"],
        "scope1KgPerKg": base["scope1KgPerKg"],
        "scope2KgPerKg": base["scope2KgPerKg"],
    }
