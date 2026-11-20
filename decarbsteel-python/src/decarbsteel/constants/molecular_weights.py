"""Calculations ported from decarbsteel-web/src/engine/constants/molecularWeights.ts.

All original arithmetic, assumptions, and workbook references are preserved.
Internal record keys follow the source for numerical conformance.
"""

from __future__ import annotations

# Shared molecular/atomic weight constants (g/mol), extracted from
# '10. DRI Mass & Energy Balance'!D20:D41 : this sheet hosts them once and
# several other sheets (2, 11, 12) reference this same block.
MW = {
    "fe2o3": 159.69,
    "fe": 55.8,
    "feo": 71.8,
    "c": 12,
    "o": 16,
    "o2": 32,
    "co": 28,
    "co2": 44,
    "ch4": 16,
    "h": 2,
    "cao": 56,
    "mgo": 40,
    "si": 28,
    "sio2": 60,
    "al2o3": 102,
}
# D37, D38, D40, D41 : reformer/NG-H2 split constants.
REFORMER_CONSTANTS = {"ngDensityFactor": 0.716, "d38": 0.09, "d40": 50, "h2LhvMjPerKg": 120}
# D43-D47 : local H2 heat-capacity (Shomate-style) polynomial coefficients, used only
# within sheet 10's own H2-preheat enthalpy calc (row 143) : distinct from the full
# multi-species Shomate table on '14. Enthalpy Calculations'.
H2_CP_COEFFICIENTS = {"a": 27.37, "b": 0.00333, "c": 0, "d": 0, "e": 0}
