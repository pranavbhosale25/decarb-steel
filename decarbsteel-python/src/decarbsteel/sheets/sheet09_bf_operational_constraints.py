"""Calculations ported from decarbsteel-web/src/engine/sheets/sheet09-bfOperationalConstraints.ts.

All original arithmetic, assumptions, and workbook references are preserved.
Internal record keys follow the source for numerical conformance.
"""

from __future__ import annotations

from typing import Any

from .._numeric import js_round


# Mirrors '9. BF Operational Constraints' (rows 5-96, three near-identical
# blocks: Scrap-in-BF rows 5-31, DRI-in-BF rows 35-64, H2-only-in-BF rows
# 67-96). The H2-only block is literally "treat BF(H2) as BF(Scrap) with
# minimum allowable scrap and maximum allowable hydrogen" per the sheet's
# own note at E72 : it reuses the Scrap block's coefficients and lookup
# table verbatim (B95:I96 == B30:I31, K72:M94 == K7:M29 in the workbook),
# just with the scrap ratio fixed at 0.005 and H2 injection forced on.
# This is also where the 'MAX' input sentinel is resolved: B33 -> 0.327,
# B34 -> 0.362 (mirrors B8/B40).
def fit(intercept: float, coef: float) -> dict[str, float]:
    return {"intercept": intercept, "coef": coef}


# Scrap-block coefficients (rows 30-31) : also reused verbatim by the H2-only block (rows 95-96).
SCRAP_COEFFICIENTS = {
    "coke": fit(392.327863, (-0.3682465)),
    "limestone": fit(86.6726054, (-0.0907715)),
    "slag": fit(226.745864, (-0.2308101)),
    "aft": fit(1971, (-0.3737)),
    "topGasTemp": fit(197.457241, (-0.0383112)),
    "tce": fit(1.1772278, 0.00017206),
    "productivity": fit(4205, 3.158),
    "o2Enrich": fit(67.2332864, (-0.0431339)),
}
# DRI-block coefficients (rows 61-62) : a separate regression fit from the scrap block.
DRI_COEFFICIENTS = {
    "coke": fit(392.3269, (-0.3298932)),
    "limestone": fit(86.672512, (-0.0818391)),
    "slag": fit(226.745471, (-0.2018968)),
    "aft": fit(1971, (-0.3385)),
    "topGasTemp": fit(197.323309, (-0.0307565)),
    "tce": fit(1.17723327, 0.00015545),
    "productivity": fit(4205, 2.861),
    "o2Enrich": fit(67.2330827, (-0.0385866)),
}
# Allowable-H2-injection-given-ratio lookup (columns K/M). Scrap and H2-only
# blocks share this exact table (K7:M29 == K72:M94 in the workbook); the DRI
# block (K39:M64) has its own, larger table.
SCRAP_H2_ALLOWANCE_TABLE = [
    {"ratio": 0.005, "h2KgPerThm": 38},
    {"ratio": 0.02, "h2KgPerThm": 37},
    {"ratio": 0.035, "h2KgPerThm": 36},
    {"ratio": 0.05, "h2KgPerThm": 35},
    {"ratio": 0.065, "h2KgPerThm": 34},
    {"ratio": 0.08, "h2KgPerThm": 33},
    {"ratio": 0.095, "h2KgPerThm": 32},
    {"ratio": 0.11, "h2KgPerThm": 31},
    {"ratio": 0.125, "h2KgPerThm": 30},
    {"ratio": 0.14, "h2KgPerThm": 29},
    {"ratio": 0.155, "h2KgPerThm": 28},
    {"ratio": 0.17, "h2KgPerThm": 27},
    {"ratio": 0.185, "h2KgPerThm": 26},
    {"ratio": 0.2, "h2KgPerThm": 25},
    {"ratio": 0.215, "h2KgPerThm": 22},
    {"ratio": 0.23, "h2KgPerThm": 19},
    {"ratio": 0.245, "h2KgPerThm": 16},
    {"ratio": 0.26, "h2KgPerThm": 13},
    {"ratio": 0.275, "h2KgPerThm": 10},
    {"ratio": 0.29, "h2KgPerThm": 7},
    {"ratio": 0.305, "h2KgPerThm": 4},
    {"ratio": 0.32, "h2KgPerThm": 1},
    {"ratio": 0.33, "h2KgPerThm": 0},
]
DRI_H2_ALLOWANCE_TABLE = [
    {"ratio": 0.005, "h2KgPerThm": 38},
    {"ratio": 0.02, "h2KgPerThm": 37},
    {"ratio": 0.035, "h2KgPerThm": 36},
    {"ratio": 0.05, "h2KgPerThm": 35},
    {"ratio": 0.065, "h2KgPerThm": 34},
    {"ratio": 0.08, "h2KgPerThm": 34},
    {"ratio": 0.095, "h2KgPerThm": 33},
    {"ratio": 0.11, "h2KgPerThm": 32},
    {"ratio": 0.125, "h2KgPerThm": 31},
    {"ratio": 0.14, "h2KgPerThm": 30},
    {"ratio": 0.155, "h2KgPerThm": 29},
    {"ratio": 0.17, "h2KgPerThm": 27},
    {"ratio": 0.185, "h2KgPerThm": 26},
    {"ratio": 0.2, "h2KgPerThm": 25},
    {"ratio": 0.215, "h2KgPerThm": 25},
    {"ratio": 0.23, "h2KgPerThm": 24},
    {"ratio": 0.245, "h2KgPerThm": 21},
    {"ratio": 0.26, "h2KgPerThm": 18},
    {"ratio": 0.275, "h2KgPerThm": 16},
    {"ratio": 0.29, "h2KgPerThm": 13},
    {"ratio": 0.305, "h2KgPerThm": 10},
    {"ratio": 0.32, "h2KgPerThm": 7},
    {"ratio": 0.335, "h2KgPerThm": 5},
    {"ratio": 0.35, "h2KgPerThm": 1},
    {"ratio": 0.36, "h2KgPerThm": 0},
    {"ratio": 0.362, "h2KgPerThm": 0},
]


# B8/B40: resolves the 'MAX' input sentinel to its concrete feasible value.
def resolve_max_sentinel(value: float | str, max_value: float) -> float:
    """Port of resolveMaxSentinel; source line 96. See module source reference."""
    return float(max_value if (value == "MAX") else value)


# B9/C9, B41/C41, B74/C74: iron-source/pellet mass balance per tonne hot metal (THM).
def mass_balance(ratio: float, fe_iron: float, fe_pellet: float, fe_hm: float) -> Any:
    """Port of massBalance; source line 101. See module source reference."""
    complement = 1 - ratio
    mass_iron = (fe_hm * 1000) / (fe_iron + (fe_pellet * (complement / ratio)))
    mass_pellet = (mass_iron / ratio) * complement
    return {"massIron": mass_iron, "massPellet": mass_pellet}


# B14/B46/B79: INDEX/MATCH nearest-value lookup : allowable H2 injection given the burden ratio.
def nearest_h2_allowance(ratio: float, table: Any) -> float:
    """Port of nearestH2Allowance; source line 109. See module source reference."""
    best = table[0]
    best_delta = abs(best["ratio"] - ratio)
    for row in table:
        delta = abs(row["ratio"] - ratio)
        if delta < best_delta:
            best = row
            best_delta = delta
    return float(best["h2KgPerThm"])


# Computes one of the three near-term BF constraint blocks (Scrap, DRI, or
# the H2-only block treated as fixed-ratio Scrap). Mirrors rows 7-31 /
# 39-64 / 72-96 verbatim, including the literal (non-algebraically-reduced)
# H2-adjustment terms for AFT/TopGasTemp/TCE/O2Enrich so intermediate
# rounding matches the workbook.
def compute_bf_constraint_block(
    ratio: float,
    combine_with_h2_injection: bool,
    fe_iron: float,
    fe_pellet: float,
    fe_hm: float,
    coefficients: Any,
    h2_allowance_table: Any,
) -> Any:
    """Port of computeBfConstraintBlock; source line 153. See module source reference."""
    _unpacked_2 = mass_balance(ratio, fe_iron, fe_pellet, fe_hm)
    mass_iron = _unpacked_2["massIron"]
    mass_pellet = _unpacked_2["massPellet"]
    h2_qty = nearest_h2_allowance(ratio, h2_allowance_table) if combine_with_h2_injection else 0

    def regress(fit_fn: dict[str, float]) -> float:
        return float(fit_fn["intercept"] + (fit_fn["coef"] * mass_iron))

    # // Row 19: base (non-H2) rates, rounded to whole units as in the workbook.
    coke_base = js_round(regress(coefficients["coke"]))
    limestone_base = js_round(regress(coefficients["limestone"]))
    slag_base = js_round(regress(coefficients["slag"]))
    productivity = js_round(regress(coefficients["productivity"]))
    # // Row 20: H2-adjusted rates (only meaningful when combineWithH2Injection is true).
    coke_h2 = coke_base + (h2_qty * (-2.1))
    limestone_h2 = limestone_base + (h2_qty * (-0.153))
    slag_h2 = slag_base + (h2_qty * (-0.4))
    # // Row 24: final picked/derived feasibility outputs.
    coke = coke_h2 if combine_with_h2_injection else coke_base
    o2_enrich_base = regress(coefficients["o2Enrich"])
    o2_enrich = ((h2_qty * 1.83) + o2_enrich_base) if combine_with_h2_injection else o2_enrich_base
    aft_base = regress(coefficients["aft"])
    aft = (
        ((((-13.05) * h2_qty) + (2.5 * o2_enrich)) + aft_base)
        if combine_with_h2_injection
        else aft_base
    )
    top_gas_base = regress(coefficients["topGasTemp"])
    top_gas_temp = (
        (
            (
                (top_gas_base + (h2_qty * 2.55))
                + ((-1.52) * (((h2_qty * 1.83) + o2_enrich_base) - o2_enrich_base))
            )
            + ((0.00419 * h2_qty) * ((h2_qty * 1.83) + o2_enrich_base))
        )
        if combine_with_h2_injection
        else top_gas_base
    )
    tce_base = regress(coefficients["tce"])
    tce = (
        (
            (tce_base + (h2_qty * 0.0054807))
            + ((-0.0056002) * (((h2_qty * 1.83) + o2_enrich_base) - o2_enrich_base))
        )
        if combine_with_h2_injection
        else tce_base
    )
    return {
        "ratio": ratio,
        "massIron": mass_iron,
        "massPellet": mass_pellet,
        "h2InjectionQtyKgPerThm": h2_qty,
        "cokeKgPerThm": coke,
        "limestoneKgPerThm": (limestone_h2 if combine_with_h2_injection else limestone_base),
        "slagKgPerThm": (slag_h2 if combine_with_h2_injection else slag_base),
        "productivityThmPerDay": productivity,
        "aftC": aft,
        "topGasTempC": top_gas_temp,
        "tceGj": tce,
        "o2EnrichM3PerThm": o2_enrich,
    }


# B7:D9 physical constants shared by the Scrap and H2-only blocks.
SCRAP_FE_FRACTIONS = {"feIron": 0.94, "fePellet": 0.664, "feHm": 0.952}
# B39:D41 physical constants for the DRI block (DRI has a lower Fe fraction than scrap).
DRI_FE_FRACTIONS = {"feIron": 0.897, "fePellet": 0.664, "feHm": 0.952}


def compute_bf_operational_constraints(
    scrap_ratio_input: float | str, dri_ratio_input: float | str, combine_with_h2_injection: bool
) -> Any:
    """Port of computeBfOperationalConstraints; source line 230. See module source reference."""
    scrap_ratio_resolved = resolve_max_sentinel(scrap_ratio_input, 0.327)
    dri_ratio_resolved = resolve_max_sentinel(dri_ratio_input, 0.362)
    scrap_block = compute_bf_constraint_block(
        scrap_ratio_resolved,
        combine_with_h2_injection,
        SCRAP_FE_FRACTIONS["feIron"],
        SCRAP_FE_FRACTIONS["fePellet"],
        SCRAP_FE_FRACTIONS["feHm"],
        SCRAP_COEFFICIENTS,
        SCRAP_H2_ALLOWANCE_TABLE,
    )
    dri_block = compute_bf_constraint_block(
        dri_ratio_resolved,
        combine_with_h2_injection,
        DRI_FE_FRACTIONS["feIron"],
        DRI_FE_FRACTIONS["fePellet"],
        DRI_FE_FRACTIONS["feHm"],
        DRI_COEFFICIENTS,
        DRI_H2_ALLOWANCE_TABLE,
    )
    # // H2-only block: always scrap physical constants + scrap coefficients/table,
    # // fixed ratio 0.005, H2 injection always forced on (B73=0.005 literal, B78=True literal).
    h2_only_block = compute_bf_constraint_block(
        0.005,
        True,
        SCRAP_FE_FRACTIONS["feIron"],
        SCRAP_FE_FRACTIONS["fePellet"],
        SCRAP_FE_FRACTIONS["feHm"],
        SCRAP_COEFFICIENTS,
        SCRAP_H2_ALLOWANCE_TABLE,
    )
    return {
        "scrapRatioResolved": scrap_ratio_resolved,
        "driRatioResolved": dri_ratio_resolved,
        "scrapBlock": scrap_block,
        "driBlock": dri_block,
        "h2OnlyBlock": h2_only_block,
    }
