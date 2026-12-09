"""Calculations ported from decarbsteel-web/src/engine/sheets/sheet06-productionCost.ts.

All original arithmetic, assumptions, and workbook references are preserved.
Internal record keys follow the source for numerical conformance.
"""

from __future__ import annotations

import math
from typing import Any

# Mirrors '6. Production Cost' (rows 4-96).
# Every plant configuration's CAPEX and labour is built the same way:
# contribution = perProcessRate x sizingQuantity x scale
# where the RATE is a lookup (rows 30-35 for CAPEX, rows 39-44 for labour) and
# the SIZING QUANTITY comes from the live mass balances : how much hot metal
# the BOF takes, how much DRI an EAF consumes, how much CO2 a capture unit
# actually captures, and so on.
# NOTHING here is a frozen baseline number. Earlier versions of this module
# hardcoded per-configuration totals extracted from the S00 baseline, which
# silently went stale whenever an input moved a sizing quantity. That bug was
# found and patched three separate times (capture rate, then % DRI in EAF, then
# the ESF-fed families) before it became clear the pattern itself was the
# problem: the fidelity harness never varies the BOF mass-balance inputs
# (B26/B27/B31) or pig-iron share (B65), so frozen rows 4 and 9 passed all
# 2,385 checks while being wrong for any user who touched those inputs.
# Computing all 18 rows from rate x quantity removes the whole bug class.
# The four CAPEX scenario selectors ('6. Production Cost'!B30/B31/B33/B34) are
# genuine user inputs in the workbook : low/mid/high capital-cost cases per
# process : so they are threaded through as CapexScenarios rather than baked in
# at their "(mid)" defaults. The Electric Smelting Furnace and Carbon Capture
# rates have no selector in the source workbook (B32 is a bare '=C109'
# reference and B35 is a direct calculation), so those two stay fixed.
# Maintenance is not a separate lookup: maintenance = capex x plant lifetime
# (years), exactly, for every row : a pure unit-conversion identity confirmed
# against all 18 rows' cached baseline values.
# Plant financial inputs B11/B12/B13/B5. The workbook reads them live ('6. Production
# Cost'!A26:C26 and column K); earlier versions froze them at these defaults (TS-001).
DEFAULT_FINANCIAL_ASSUMPTIONS = {
    "annualCapacity": 2.2,
    "annualProduction": 2,
    "plantLifetime": 40,
    "hourlyWage": 31.82,
}


def validate_financial_assumptions(finance: Any) -> None:
    """Port of validateFinancialAssumptions: capacity, production and lifetime must be positive."""
    for name, key in (
        ("Annual Capacity (B11)", "annualCapacity"),
        ("Annual Production (B12)", "annualProduction"),
        ("Plant Lifetime (B13)", "plantLifetime"),
    ):
        value = finance[key]
        if not math.isfinite(value) or value <= 0:
            raise ValueError(f"{name} must be a positive number.")
    wage = finance["hourlyWage"]
    if not math.isfinite(wage) or wage < 0:
        raise ValueError("Mean Steel Worker Salary (B5) must be a non-negative number.")


def capex_scale(finance: Any) -> float:
    """Annualised CAPEX per tLS = rate x quantity x C26 / B26 / A26."""
    return float(
        finance["annualCapacity"] / (finance["annualProduction"] * finance["plantLifetime"])
    )


# Selectable capital-cost cases, from '6. Production Cost'!B101:B115. Values are
# the inflation-adjusted levelized CAPEX ($2022/unit) each option resolves to in
# column G : i.e. the XLOOKUP result, precomputed, since the lookup table itself
# is constant.
# NOTE: the workbook's 'Blast Furnace Greenfield (high) ' (B105) carries a stray
# trailing space. Keys here are trimmed so option values compare cleanly; the
# displayed labels in inputConfig.ts match.
CAPEX_OPTIONS = {
    "blastFurnace": {
        "Blast Furnace Retrofit (low)": 77.12551047587463,
        "Blast Furnace Retrofit (high)": 85.56590597838616,
        "Blast Furnace Greenfield (low)": 229.4051444765353,
        "Blast Furnace Greenfield (mid)": 313.33333333333337,
        "Blast Furnace Greenfield (high)": 407.40740740740745,
    },
    "directReduction": {
        "Shaft Furnace (low)": 300.7045927429586,
        "Shaft Furnace (mid)": 367.264335599403,
        "Shaft Furnace (high)": 439.1758316234796,
    },
    "basicOxygenFurnace": {
        "Basic Oxygen Furnace (low)": 148.14814814814815,
        "Basic Oxygen Furnace (mid)": 174.2750540857788,
        "Basic Oxygen Furnace (high)": 215.76899553675307,
    },
    "electricArcFurnace": {
        "Electric Arc Furnace (low)": 250.52039024830702,
        "Electric Arc Furnace (mid)": 293.8114684795225,
        "Electric Arc Furnace (high)": 322.6987632363829,
    },
}
DEFAULT_CAPEX_SCENARIOS = {
    "blastFurnace": "Blast Furnace Greenfield (mid)",
    "directReduction": "Shaft Furnace (mid)",
    "basicOxygenFurnace": "Basic Oxygen Furnace (mid)",
    "electricArcFurnace": "Electric Arc Furnace (mid)",
}
# The user's four capital-cost case selections ('6. Production Cost'!B30/B31/B33/B34).
# Rates with no selector in the source workbook : B32 is '=C109', B35 is computed in place.
FIXED_CAPEX_RATES = {
    "electricSmeltingFurnace": 218.73589164785554,
    "carbonCapture": 321.1327302935204,
}
# Labour requirement (man-hours per unit, '6. Production Cost'!B39:B43); cost = hours x B5.
# Carbon Capture's man-hour requirement is 0 (B44), so it never contributes to labour.
LABOUR_HOURS = {
    "blastFurnace": 1.2,
    "directReduction": 0.15,
    "electricSmeltingFurnace": 0.135,
    "basicOxygenFurnace": 0.1,
    "electricArcFurnace": 0.2,
}


def option_rate(table: Any, selection: str, fallback: float) -> float:
    """Port of optionRate; source line 118. See module source reference."""
    value = table.get(selection.strip())
    return float(fallback if value is None else value)


# Resolves the four selectable CAPEX cases into a full per-process rate table.
def resolve_capex_rates(scenarios: Any) -> Any:
    """Port of resolveCapexRates; source line 123. See module source reference."""
    return {
        "blastFurnace": option_rate(
            CAPEX_OPTIONS["blastFurnace"],
            scenarios["blastFurnace"],
            CAPEX_OPTIONS["blastFurnace"][DEFAULT_CAPEX_SCENARIOS["blastFurnace"]],
        ),
        "directReduction": option_rate(
            CAPEX_OPTIONS["directReduction"],
            scenarios["directReduction"],
            CAPEX_OPTIONS["directReduction"][DEFAULT_CAPEX_SCENARIOS["directReduction"]],
        ),
        "basicOxygenFurnace": option_rate(
            CAPEX_OPTIONS["basicOxygenFurnace"],
            scenarios["basicOxygenFurnace"],
            CAPEX_OPTIONS["basicOxygenFurnace"][DEFAULT_CAPEX_SCENARIOS["basicOxygenFurnace"]],
        ),
        "electricArcFurnace": option_rate(
            CAPEX_OPTIONS["electricArcFurnace"],
            scenarios["electricArcFurnace"],
            CAPEX_OPTIONS["electricArcFurnace"][DEFAULT_CAPEX_SCENARIOS["electricArcFurnace"]],
        ),
        "electricSmeltingFurnace": FIXED_CAPEX_RATES["electricSmeltingFurnace"],
        "carbonCapture": FIXED_CAPEX_RATES["carbonCapture"],
    }


# All 18 plant configurations (rows 4-21), each as rate x live quantity.
# Capture quantities are (mass through the unit) x (Scope1 removed) / 1000.
def compute_configs(sizing: Any, rate: Any, finance: Any) -> Any:
    """Port of computeConfigs; source line 167. See module source reference."""
    scale = capex_scale(finance)

    def capex(process: str, quantity: float) -> float:
        return float((rate[process] * quantity) * scale)

    def labor(process: str, quantity: float) -> float:
        return float((LABOUR_HOURS[process] * finance["hourlyWage"]) * quantity)

    hm = sizing["bofHotMetalMassTonsPerTls"]
    # // --- BF-BOF family (rows 4-7) ---
    bf_bof_capex = capex("blastFurnace", hm) + capex("basicOxygenFurnace", 1)
    bf_bof_labor = labor("blastFurnace", hm) + labor("basicOxygenFurnace", 1)
    bf_capture_qty = (
        hm * (sizing["bfScope1BeforeCapture"] - sizing["bfScope1AfterCapture"])
    ) / 1000
    bf_dri_mass = sizing["bfDriMassTonsPerThm"] * hm
    bf_dri_bof_capex = bf_bof_capex + capex("directReduction", bf_dri_mass)
    bf_dri_bof_labor = bf_bof_labor + labor("directReduction", bf_dri_mass)
    bf_dri_capture_qty = (
        bf_dri_mass * (sizing["driNgScope1"]["bfGrade"] - sizing["driNgCcsScope1"]["bfGrade"])
    ) / 1000

    # // --- EAF families ---
    def eaf_dri_capex(g: str) -> float:
        return capex("directReduction", sizing["eafDriMassTonsPerTls"][g]) + capex(
            "electricArcFurnace", 1
        )

    def eaf_dri_labor(g: str) -> float:
        return labor("directReduction", sizing["eafDriMassTonsPerTls"][g]) + labor(
            "electricArcFurnace", 1
        )

    def eaf_dri_capture_qty(g: str) -> float:
        return float(
            (
                sizing["eafDriMassTonsPerTls"][g]
                * (sizing["driNgScope1"][g] - sizing["driNgCcsScope1"][g])
            )
            / 1000
        )

    # // --- ESF-fed families: the ESF's DRI need scales with the hot metal drawn from it ---
    def esf_eaf_dri(g: str) -> float:
        return float(sizing["esfEafHotMetalMassTonsPerTls"] * sizing["esfDriBasisTonsPerTls"][g])

    def esf_bof_dri(g: str) -> float:
        return float(hm * sizing["esfDriBasisTonsPerTls"][g])

    def capture_qty(dri_qty: float, g: str) -> float:
        return float((dri_qty * (sizing["driNgScope1"][g] - sizing["driNgCcsScope1"][g])) / 1000)

    def esf_eaf_capex(g: str) -> float:
        return (
            capex("directReduction", esf_eaf_dri(g))
            + capex("electricSmeltingFurnace", sizing["esfEafHotMetalMassTonsPerTls"])
        ) + capex("electricArcFurnace", 1)

    def esf_eaf_labor(g: str) -> float:
        return (
            labor("directReduction", esf_eaf_dri(g))
            + labor("electricSmeltingFurnace", sizing["esfEafHotMetalMassTonsPerTls"])
        ) + labor("electricArcFurnace", 1)

    def esf_bof_capex(g: str) -> float:
        return (
            capex("directReduction", esf_bof_dri(g)) + capex("electricSmeltingFurnace", hm)
        ) + capex("basicOxygenFurnace", 1)

    def esf_bof_labor(g: str) -> float:
        return (
            labor("directReduction", esf_bof_dri(g)) + labor("electricSmeltingFurnace", hm)
        ) + labor("basicOxygenFurnace", 1)

    return {
        4: {"capex": bf_bof_capex, "labor": bf_bof_labor},
        5: {
            "capex": (bf_bof_capex + capex("carbonCapture", bf_capture_qty)),
            "labor": bf_bof_labor,
        },
        6: {"capex": bf_dri_bof_capex, "labor": bf_dri_bof_labor},
        7: {
            "capex": (bf_dri_bof_capex + capex("carbonCapture", bf_dri_capture_qty)),
            "labor": bf_dri_bof_labor,
        },
        8: {"capex": capex("electricArcFurnace", 1), "labor": labor("electricArcFurnace", 1)},
        9: {
            "capex": (
                capex("electricArcFurnace", 1)
                + capex("blastFurnace", sizing["pigIronMassTonsPerTls"])
            ),
            "labor": (
                labor("electricArcFurnace", 1)
                + labor("blastFurnace", sizing["pigIronMassTonsPerTls"])
            ),
        },
        10: {"capex": eaf_dri_capex("bfGrade"), "labor": eaf_dri_labor("bfGrade")},
        11: {"capex": eaf_dri_capex("drGrade"), "labor": eaf_dri_labor("drGrade")},
        12: {
            "capex": (
                eaf_dri_capex("bfGrade") + capex("carbonCapture", eaf_dri_capture_qty("bfGrade"))
            ),
            "labor": eaf_dri_labor("bfGrade"),
        },
        13: {
            "capex": (
                eaf_dri_capex("drGrade") + capex("carbonCapture", eaf_dri_capture_qty("drGrade"))
            ),
            "labor": eaf_dri_labor("drGrade"),
        },
        14: {"capex": esf_eaf_capex("bfGrade"), "labor": esf_eaf_labor("bfGrade")},
        15: {"capex": esf_eaf_capex("drGrade"), "labor": esf_eaf_labor("drGrade")},
        16: {
            "capex": (
                esf_eaf_capex("bfGrade")
                + capex("carbonCapture", capture_qty(esf_eaf_dri("bfGrade"), "bfGrade"))
            ),
            "labor": esf_eaf_labor("bfGrade"),
        },
        17: {
            "capex": (
                esf_eaf_capex("drGrade")
                + capex("carbonCapture", capture_qty(esf_eaf_dri("drGrade"), "drGrade"))
            ),
            "labor": esf_eaf_labor("drGrade"),
        },
        18: {"capex": esf_bof_capex("bfGrade"), "labor": esf_bof_labor("bfGrade")},
        19: {"capex": esf_bof_capex("drGrade"), "labor": esf_bof_labor("drGrade")},
        20: {
            "capex": (
                esf_bof_capex("bfGrade")
                + capex("carbonCapture", capture_qty(esf_bof_dri("bfGrade"), "bfGrade"))
            ),
            "labor": esf_bof_labor("bfGrade"),
        },
        21: {
            "capex": (
                esf_bof_capex("drGrade")
                + capex("carbonCapture", capture_qty(esf_bof_dri("drGrade"), "drGrade"))
            ),
            "labor": esf_bof_labor("drGrade"),
        },
    }


# 'Exhaustive Results' row (4-60, excluding section headers) -> production-cost config row (4-21).
PATHWAY_ROW_TO_PRODUCTION_COST_ROW = {
    4: 4,
    5: 4,
    6: 4,
    7: 5,
    8: 6,
    9: 7,
    10: 6,
    11: 6,
    12: 6,
    13: 6,
    14: 6,
    15: 7,
    16: 6,
    17: 6,
    18: 6,
    19: 6,
    21: 8,
    22: 9,
    24: 10,
    25: 12,
    26: 10,
    27: 10,
    28: 10,
    29: 10,
    30: 11,
    31: 13,
    32: 11,
    33: 11,
    34: 11,
    35: 11,
    37: 14,
    38: 16,
    39: 14,
    40: 14,
    41: 14,
    42: 14,
    43: 15,
    44: 17,
    45: 15,
    46: 15,
    47: 15,
    48: 15,
    50: 18,
    51: 20,
    52: 18,
    53: 18,
    54: 18,
    55: 18,
    56: 19,
    57: 21,
    58: 19,
    59: 19,
    60: 19,
}


# @param exhaustiveResultsRow the pathway's row on 'Exhaustive Results' (4-60)
# @param maintenanceRate Model Inputs & Outputs!B3 (Maintenance Rate, default 0.045)
# @param sizing live mass-balance/capture values : see ProductionCostSizing
# @param rates per-process CAPEX rates from resolveCapexRates()
def compute_production_cost(
    exhaustive_results_row: int,
    maintenance_rate: float,
    sizing: Any,
    rates: Any,
    finance: Any = None,
) -> Any:
    """Port of computeProductionCost; source line 256. See module source reference."""
    config_row = PATHWAY_ROW_TO_PRODUCTION_COST_ROW[exhaustive_results_row]
    finance = DEFAULT_FINANCIAL_ASSUMPTIONS if finance is None else finance
    config = compute_configs(sizing, rates, finance)[config_row]
    return {
        "capex": config["capex"],
        # J = B3 x SUM(F)/A26 and F = rate x qty x C26, so maintenance = B3 x capex x B13.
        "maintenance": ((maintenance_rate * config["capex"]) * finance["plantLifetime"]),
        "labor": config["labor"],
    }
