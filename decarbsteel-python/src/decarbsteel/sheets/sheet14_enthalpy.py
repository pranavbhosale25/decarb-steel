"""Calculations ported from decarbsteel-web/src/engine/sheets/sheet14-enthalpy.ts.

All original arithmetic, assumptions, and workbook references are preserved.
Internal record keys follow the source for numerical conformance.
"""

from __future__ import annotations

import math
from typing import Any


# Mirrors '14. Enthalpy Calculations' : but only the ~15 cells actually on
# the critical path from 'Exhaustive Results' (via sheets 11 and 12), not
# the full 883-cell sheet. Each is a Shomate-style integrated heat-capacity
# formula; the sheet uses four distinct template shapes (differing in
# scaling factors and which terms are present) plus one piecewise
# (multi-phase-transition) table for elemental Fe.
# Only 5 of the ~15 needed values are evaluated at an input-dependent
# temperature (B63, aliased from 'Model Inputs & Outputs'!B62 : the EAF
# DRI-feed hot/cold selector: 873K if 'Hot', 298K if 'Cold'). The rest are
# evaluated at fixed physical-process temperatures (298K room temp or
# 1673K ESF/EAF melt temp) baked into the workbook regardless of any
# input, so they're extracted as plain constants rather than re-derived.
# Known gotcha preserved: row 303's I303 = 1.54356514e-19 (a term the
# `formulas` Python library underflows to 0) : hardcoded exactly here.
# G + B(T-ref) + C/2000(T^2-ref^2) - D*1e5(1/T-1/ref) + E/3e6(T^3-ref^3)
def template_a(t: float, coeffs: Any) -> float:
    """Port of templateA; source line 30. See module source reference."""
    _unpacked_9 = coeffs
    b = _unpacked_9["b"]
    c = _unpacked_9["c"]
    d = _unpacked_9["d"]
    e = _unpacked_9["e"]
    g = _unpacked_9["g"]
    ref_temp = _unpacked_9["refTemp"]
    return float(
        (
            ((g + (b * (t - ref_temp))) + ((c / 2000) * ((t**2) - (ref_temp**2))))
            - ((d * 100000) * ((1 / t) - (1 / ref_temp)))
        )
        + ((e / 3000000) * ((t**3) - (ref_temp**3)))
    )


# Fixed ref temp 298.15K: G + B(T-ref) + C/2(T^2-ref^2) - D(1/T-1/ref) + 2E(sqrt(T)-sqrt(ref)) - F/2(1/T^2-1/ref^2)
def template_b(t: float, coeffs: Any) -> float:
    """Port of templateB; source line 51. See module source reference."""
    ref_temp = 298.15
    _unpacked_10 = coeffs
    b = _unpacked_10["b"]
    c = _unpacked_10["c"]
    d = _unpacked_10["d"]
    e = _unpacked_10["e"]
    f = _unpacked_10["f"]
    g = _unpacked_10["g"]
    return float(
        (
            (
                ((g + (b * (t - ref_temp))) + ((c / 2) * ((t**2) - (ref_temp**2))))
                - (d * ((1 / t) - (1 / ref_temp)))
            )
            + ((2 * e) * (math.sqrt(t) - math.sqrt(ref_temp)))
        )
        - ((f / 2) * ((1 / (t**2)) - (1 / (ref_temp**2))))
    )


# J + B(T-ref) + C/2(T^2-ref^2) - D(1/T-1/ref) + E*ln(T/ref) + F/3(T^3-ref^3) + H/7(T^7-ref^7) + 2G(sqrt(T)-sqrt(ref))
def template_c(t: float, coeffs: Any) -> float:
    """Port of templateC; source line 77. See module source reference."""
    _unpacked_11 = coeffs
    b = _unpacked_11["b"]
    c = _unpacked_11["c"]
    d = _unpacked_11["d"]
    e = _unpacked_11["e"]
    f = _unpacked_11["f"]
    g = _unpacked_11["g"]
    h = _unpacked_11["h"]
    j = _unpacked_11["j"]
    ref_temp = _unpacked_11["refTemp"]
    return float(
        (
            (
                (
                    (
                        ((j + (b * (t - ref_temp))) + ((c / 2) * ((t**2) - (ref_temp**2))))
                        - (d * ((1 / t) - (1 / ref_temp)))
                    )
                    + (e * math.log((t / ref_temp)))
                )
                + ((f / 3) * ((t**3) - (ref_temp**3)))
            )
            + ((h / 7) * ((t**7) - (ref_temp**7)))
        )
        + ((g * 2) * (math.sqrt(t) - math.sqrt(ref_temp)))
    )


# Row 303 : the fullest template (7 terms incl. the near-zero I303 gotcha). Fixed ref temp 298.15K.
def template_e(t: float, coeffs: Any) -> float:
    """Port of templateE; source line 92. See module source reference."""
    ref_temp = 298.15
    _unpacked_12 = coeffs
    b = _unpacked_12["b"]
    c = _unpacked_12["c"]
    d = _unpacked_12["d"]
    e = _unpacked_12["e"]
    f = _unpacked_12["f"]
    g = _unpacked_12["g"]
    h = _unpacked_12["h"]
    i = _unpacked_12["i"]
    j = _unpacked_12["j"]
    return float(
        (
            (
                (
                    (
                        (
                            ((j + (b * (t - ref_temp))) + ((c / 2) * ((t**2) - (ref_temp**2))))
                            - (d * ((1 / t) - (1 / ref_temp)))
                        )
                        + ((2 * e) * (math.sqrt(t) - math.sqrt(ref_temp)))
                    )
                    + (((1 / 3) * f) * ((t**3) - (ref_temp**3)))
                )
                + (g * (math.log(t) - math.log(ref_temp)))
            )
            - ((h / 2) * ((1 / (t**2)) - (1 / (ref_temp**2))))
        )
        + ((i / 7) * ((t**7) - (ref_temp**7)))
    )


# Elemental Fe's multi-phase-transition enthalpy (rows 237-267 / 115-145, identical
# segment table duplicated in the workbook for the 'hot' and 'cold' entry points).
FE_ENTHALPY_SEGMENTS = [
    {"b": 28.18, "c": (-7.32), "d": (-2.9), "e": 25.04, "g": 0, "refTemp": 298, "upperBound": 800},
    {
        "b": (-263.45),
        "c": 255.81,
        "d": 619.23,
        "e": 0,
        "g": 15570.938829690558,
        "refTemp": 800,
        "upperBound": 1000,
    },
    {
        "b": (-641.91),
        "c": 696.34,
        "d": 0,
        "e": 0,
        "g": 24407.488829690556,
        "refTemp": 1000,
        "upperBound": 1042,
    },
    {
        "b": 1946.25,
        "c": (-1787.5),
        "d": 0,
        "e": 0,
        "g": 27307.720709690562,
        "refTemp": 1042,
        "upperBound": 1060,
    },
    {
        "b": (-561.95),
        "c": 334.13,
        "d": 2912.11,
        "e": 0,
        "g": 28524.29570969056,
        "refTemp": 1060,
        "upperBound": 1184,
    },
    {
        "b": 23.99,
        "c": 8.36,
        "d": 0,
        "e": 0,
        "g": 35001.45635377009,
        "refTemp": 1184,
        "upperBound": 1665,
    },
    {
        "b": 24.64,
        "c": 9.9,
        "d": 0,
        "e": 0,
        "g": 53068.78877377009,
        "refTemp": 1665,
        "upperBound": 1809,
    },
    {
        "b": 46.02,
        "c": 0,
        "d": 0,
        "e": 0,
        "g": 72893.2159737701,
        "refTemp": 1809,
        "upperBound": math.inf,
    },
]


# Mirrors the C235/C113 nested-IF segment lookup: find the first segment whose
# upper bound exceeds T, evaluate that segment's templateA at T.
def fe_enthalpy(t: float) -> float:
    """Port of feEnthalpy; source line 126. See module source reference."""
    for segment in FE_ENTHALPY_SEGMENTS:
        if (t < segment["upperBound"]) or (segment["upperBound"] == math.inf):
            return float(template_a(t, segment))
    raise ValueError("No Fe enthalpy segment covers T=" + str(t) + "")


# C235/C113 : Fe enthalpy, evaluated at 873K ('Hot') or 298K ('Cold') per the
# EAF DRI-feed-temperature input (B62/B63) : NOT the ESF's own hot/cold selector.
def fe_enthalpy_hot_or_cold(eaf_dri_feed_temp: Any) -> float:
    """Port of feEnthalpyHotOrCold; source line 137. See module source reference."""
    return float(fe_enthalpy(873 if (eaf_dri_feed_temp == "Hot") else 298))


# C232/C56 : templateB, row 230 (hot, T=B63) vs row 54 (cold, fixed T=298) : same coefficients.
TEMPLATE_B_COEFFS_54_230 = {
    "b": 155.01888,
    "c": 0,
    "d": (-3861363),
    "e": (-828.38698),
    "f": 409083646,
    "g": (-1675700),
}


def enthalpy232_or56(eaf_dri_feed_temp: Any) -> float:
    """Port of enthalpy232Or56; source line 150. See module source reference."""
    t = 873 if (eaf_dri_feed_temp == "Hot") else 298
    return float(template_b(t, TEMPLATE_B_COEFFS_54_230))


# C272/C150 : templateC, row 270 (hot, T=B63) vs row 148 (cold, fixed T=298) : same coefficients.
TEMPLATE_C_COEFFS_148_270 = {
    "b": (-18.024474096800002),
    "c": 0.030608059949600003,
    "d": (-2533299.99432),
    "e": 0,
    "f": 0,
    "g": 1500.90000264,
    "h": 0,
    "j": (-265832.23912),
    "refTemp": 298,
}


def enthalpy272_or150(eaf_dri_feed_temp: Any) -> float:
    """Port of enthalpy272Or150; source line 167. See module source reference."""
    t = 873 if (eaf_dri_feed_temp == "Hot") else 298
    return float(template_c(t, TEMPLATE_C_COEFFS_148_270))


# C281/C207 : templateA, row 279 (hot, T=B63, refTemp=540) vs row 205 (cold, fixed T=298, refTemp=298).
def enthalpy281_or207(eaf_dri_feed_temp: Any) -> float:
    """Port of enthalpy281Or207; source line 173. See module source reference."""
    if eaf_dri_feed_temp == "Hot":
        return float(
            template_a(
                873,
                {
                    "b": 71.63,
                    "c": 1.88,
                    "d": (-39.06),
                    "e": 0,
                    "g": (-893971.032688904),
                    "refTemp": 540,
                },
            )
        )
    return float(-908300)


# C286/C69 : templateA, row 284 (hot, T=B63) vs row 67 (cold, fixed T=298) : same coefficients.
TEMPLATE_A_COEFFS_67_284 = {
    "b": 0.11,
    "c": 38.94,
    "d": (-1.48),
    "e": (-17.38),
    "g": 0,
    "refTemp": 298,
}


def enthalpy286_or69(eaf_dri_feed_temp: Any) -> float:
    """Port of enthalpy286Or69; source line 189. See module source reference."""
    t = 873 if (eaf_dri_feed_temp == "Hot") else 298
    return float(template_a(t, TEMPLATE_A_COEFFS_67_284))


# // The remaining enthalpy cells needed by sheets 11/12 are evaluated at fixed
# // process temperatures (298K or 1673K) regardless of any input : extracted
# // directly as constants.
ENTHALPY_CONSTANTS = {
    "c56": (-1675711.8536686595),
    "c69": 0,
    "c93": (-634900),
    "c113": 0,
    "c150": (-265832.23912),
    "c181": (-601600),
    "c207": (-908300),
    "c305": template_e(
        1673,
        {
            "b": 23.5143,
            "c": 0.00879504,
            "d": (-154717),
            "e": 0,
            "f": 3.535614e-7,
            "g": 0,
            "h": 0,
            "i": 1.54356514e-19,
            "j": 21189.62,
        },
    ),
    "c310": 27361.3085172657,
    "c315": (-66007.36064907211),
    "c378": 8391.447244388271,
    "c220": 0,
    "c364": 75838.4959737701,
    "c371": 32201.45150706921,
    "c322": (-58874.43663594187),
    "c327": (-310933.96979552956),
    "c225": 0,
}
