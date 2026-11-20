"""Calculations ported from decarbsteel-web/src/engine/sheets/sheet07-hydrogenOptions.ts.

All original arithmetic, assumptions, and workbook references are preserved.
Internal record keys follow the source for numerical conformance.
"""

from __future__ import annotations

from typing import Any

from .sheet08_hydrogen_production import compute_onsite_h2_production

# Rows 27-35 : 'Purchased/Offsite Production' table.
OFFSITE_H2_OPTIONS = [
    {
        "method": "Coal Gasification",
        "costLowUsdPerKg": 2.61,
        "costMidUsdPerKg": 2.93,
        "costHighUsdPerKg": 4.65,
        "emissionsLowKgPerKg": 18,
        "emissionsMidKgPerKg": 20,
        "emissionsHighKgPerKg": 28.6,
    },
    {
        "method": "Coal Gasification (+CCS)",
        "costLowUsdPerKg": 3.18,
        "costMidUsdPerKg": 3.5,
        "costHighUsdPerKg": 5.22,
        "emissionsLowKgPerKg": 0,
        "emissionsMidKgPerKg": 4.1,
        "emissionsHighKgPerKg": 0,
    },
    {
        "method": "Steam Methane Reformation",
        "costLowUsdPerKg": 0.57,
        "costMidUsdPerKg": 1.2,
        "costHighUsdPerKg": 2.27,
        "emissionsLowKgPerKg": 9.8,
        "emissionsMidKgPerKg": 10,
        "emissionsHighKgPerKg": 10.1,
    },
    {
        "method": "Steam Methane Reformation (+CCS)",
        "costLowUsdPerKg": 1.13,
        "costMidUsdPerKg": 1.86,
        "costHighUsdPerKg": 3.52,
        "emissionsLowKgPerKg": 4,
        "emissionsMidKgPerKg": 4.6,
        "emissionsHighKgPerKg": 4.8,
    },
    {
        "method": "Electrolysis (Green Sources)",
        "costLowUsdPerKg": 2.93,
        "costMidUsdPerKg": (4.68 * 1.13),
        "costHighUsdPerKg": 7.22,
        "emissionsLowKgPerKg": 0,
        "emissionsMidKgPerKg": 0,
        "emissionsHighKgPerKg": 0,
    },
    {
        "method": "Electrolysis (Nuclear Electricity)",
        "costLowUsdPerKg": 3.19,
        "costMidUsdPerKg": ((2.18 + 5.92) / 2),
        "costHighUsdPerKg": 4.33,
        "emissionsLowKgPerKg": 0,
        "emissionsMidKgPerKg": 0,
        "emissionsHighKgPerKg": 0,
    },
    {
        "method": "Electrolysis (Conventional Sources)",
        "costLowUsdPerKg": 2.93,
        "costMidUsdPerKg": (((2.93 + 7.22) / 2) * 1.22),
        "costHighUsdPerKg": 7.22,
        "emissionsLowKgPerKg": ((39 * 364.2) / 1000),
        "emissionsMidKgPerKg": 17.52,
        "emissionsHighKgPerKg": ((55 * 364.2) / 1000),
    },
    {
        "method": "Geological/Stimulated Geological Hydrogen",
        "costLowUsdPerKg": 0.54,
        "costMidUsdPerKg": (((0.54 + 0.92) / 2) / 1.07),
        "costHighUsdPerKg": 0.92,
        "emissionsLowKgPerKg": (0.4 * 0.9),
        "emissionsMidKgPerKg": 0.4,
        "emissionsHighKgPerKg": (0.4 * 1.1),
    },
    {
        "method": "Methane Pyrolysis",
        "costLowUsdPerKg": (1.59 * 1.08),
        "costMidUsdPerKg": 2,
        "costHighUsdPerKg": (3.25 * 1.08),
        "emissionsLowKgPerKg": 0,
        "emissionsMidKgPerKg": 0,
        "emissionsHighKgPerKg": 0,
    },
]


def find_offsite_option(method: str) -> Any:
    """Port of findOffsiteOption; source line 53. See module source reference."""
    option = next((o for o in OFFSITE_H2_OPTIONS if (o["method"] == method)), None)
    if not option:
        raise ValueError("Unknown off-site H2 production method: " + str(method) + "")
    return option


def select_offsite_bound(option: Any, bound: Any, kind: Any, custom_value: float | None) -> float:
    """Port of selectOffsiteBound; source line 59. See module source reference."""
    if kind == "cost":
        if bound == "Assume Upper Bound":
            return float(option["costHighUsdPerKg"])
        if bound == "Assume Middle Value":
            return float(option["costMidUsdPerKg"])
        if bound == "Assume Lower Bound":
            return float(option["costLowUsdPerKg"])
        return float(custom_value if custom_value is not None else 0)
    if bound == "Assume Upper Bound":
        return float(option["emissionsHighKgPerKg"])
    if bound == "Assume Middle Value":
        return float(option["emissionsMidKgPerKg"])
    if bound == "Assume Lower Bound":
        return float(option["emissionsLowKgPerKg"])
    return float(custom_value if custom_value is not None else 0)


# On-site table's bound is always mid*0.9/mid/mid*1.1 (a uniform sensitivity band), not
# distinct researched data points like the off-site table. 'Enter Custom Value Below'
# uses ONE shared custom cell for both Scope1 and Scope2 (confirmed: '7. Hydrogen
# Options & Inputs'!D46 and D49's "Custom" branches both reference the same B76).
def select_onsite_bound(mid: float, bound: Any, custom_value: float | None) -> float:
    """Port of selectOnsiteBound; source line 76. See module source reference."""
    if bound == "Assume Upper Bound":
        return float(mid * 1.1)
    if bound == "Assume Middle Value":
        return float(mid)
    if bound == "Assume Lower Bound":
        return float(mid * 0.9)
    return float(custom_value if custom_value is not None else 0)


# @param offsiteMethod Model Inputs & Outputs!B68
# @param costBound Model Inputs & Outputs!B71 (also selects the on-site cost bound)
# @param emissionsBound Model Inputs & Outputs!B74 (also selects the on-site Scope1/Scope2 bound)
# @param onsiteShare Model Inputs & Outputs!B70 (0-1)
# @param onsiteMethod Model Inputs & Outputs!B69 : required only if onsiteShare > 0
# @param materialPrices needed to compute on-site Electrolysis (Green)'s Scope2 (see sheet08)
# @param customOffsiteCost Model Inputs & Outputs!B72 (used only if costBound is 'Enter Custom Value Below')
# @param customOffsiteEmissions Model Inputs & Outputs!B75
# @param customOnsiteCost Model Inputs & Outputs!B73
# @param customOnsiteEmissions Model Inputs & Outputs!B76 (shared by both on-site Scope1 and Scope2)
def compute_h2_supply(
    offsite_method: str,
    cost_bound: Any,
    emissions_bound: Any,
    onsite_share: float,
    onsite_method: Any = None,
    material_prices: Any = None,
    custom_offsite_cost: float | None = None,
    custom_offsite_emissions: float | None = None,
    custom_onsite_cost: float | None = None,
    custom_onsite_emissions: float | None = None,
) -> Any:
    """Port of computeH2Supply; source line 107. See module source reference."""
    option = find_offsite_option(offsite_method)
    offsite_cost = select_offsite_bound(option, cost_bound, "cost", custom_offsite_cost)
    offsite_emissions = select_offsite_bound(
        option, emissions_bound, "emissions", custom_offsite_emissions
    )
    onsite = {"costUsdPerKg": 0, "scope1KgPerKg": 0, "scope2KgPerKg": 0}
    if ((onsite_share > 0) and onsite_method) and material_prices:
        onsite = compute_onsite_h2_production(onsite_method, material_prices)
    onsite_cost_bounded = select_onsite_bound(
        onsite["costUsdPerKg"], cost_bound, custom_onsite_cost
    )
    onsite_scope1_bounded = select_onsite_bound(
        onsite["scope1KgPerKg"], emissions_bound, custom_onsite_emissions
    )
    onsite_scope2_bounded = select_onsite_bound(
        onsite["scope2KgPerKg"], emissions_bound, custom_onsite_emissions
    )
    return {
        "costUsdPerKg": (
            (offsite_cost * (1 - onsite_share)) + (onsite_cost_bounded * onsite_share)
        ),
        "onsiteScope1KgPerKg": (onsite_scope1_bounded * onsite_share),
        "onsiteScope2KgPerKg": (onsite_scope2_bounded * onsite_share),
        "offsiteScope3KgPerKg": (offsite_emissions * (1 - onsite_share)),
    }
