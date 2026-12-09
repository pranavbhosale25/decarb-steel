"""Calculations ported from decarbsteel-web/src/engine/constants/materialPrices.ts.

All original arithmetic, assumptions, and workbook references are preserved.
Internal record keys follow the source for numerical conformance.
"""

from __future__ import annotations

# 'Model Inputs & Outputs' material price ($/unit) and emissions-factor
# (kg CO2/unit) cells, shared by every process cost/emissions sheet
# (1, 2, 3, 4, 5). Defaults shown; all are exposed as advanced inputs in
# inputConfig.ts and should be threaded through from there once the engine
# is wired to the UI.
DEFAULT_MATERIAL_PRICES = {
    "cokePrice": 204,
    "coalPrice": 105,
    "lumpOrePrice": 102,
    "sinteredOrePrice": 163.2,
    "bfGradePelletPrice": 163.2,
    "drGradePelletPrice": (163.2 * 1.2),
    "scrapPrice": 258.4,
    "limestonePrice": 54.4,
    "burntLimePrice": 120,
    "burntDolomaPrice": 150,
    "oxygenPrice": 0.15,
    "naturalGasPricePerMmbtu": 6.45,
    "naturalGasPricePerTon": 305.68720379146924,
    "electricityConventionalPrice": 0.0832,
    "electricityGreenPrice": 0.09984,
    "electrodesPrice": 3.666666666666667,
    "soderbergElectrodesPrice": 0.43,
    "cokeScope1": 3257,
    "coalScope1": 2953,
    "ironOreScope1": 37,
    "limestoneScope1": 440,
    "naturalGasScope1PerMmbtu": 52.91,
    "naturalGasScope1PerTon": 2507.5829383886253,
    "eafBofElectrodesScope1": 3.663,
    "electricityConventionalScope2": 0.39,
    "electricityGreenScope2": 0,
    "cokeScope3": 224,
    "burntLimeScope3": 950,
    "burntDolomaScope3": 1100,
    "ironOreScope3": 0,
    "limestoneScope3": 0,
    "naturalGasScope3": 0,
    "coalScope3": 0,
    "bfGradePelletScope3": 137,
    "drGradePelletScope3": (137 * 1.37),
    "sinterScope3": 262,
    "scrapScope3": 0,
    "eafBofElectrodesScope3": 650,
    "oxygenScope3": 0.355,
}
