"""Calculations ported from decarbsteel-web/src/engine/resolveInputs.ts.

All original arithmetic, assumptions, and workbook references are preserved.
Internal record keys follow the source for numerical conformance.
"""

from __future__ import annotations

from typing import Any

from .constants.defaults import DEFAULT_ADVANCED_INPUTS
from .constants.material_prices import DEFAULT_MATERIAL_PRICES
from .model_behavior import DEFAULT_MODEL_BEHAVIOR, MODEL_BEHAVIOR_KEY
from .sheets.sheet06_production_cost import DEFAULT_FINANCIAL_ASSUMPTIONS as FINANCE


def _number(state: Any, cell: str, fallback: Any) -> Any:
    return state.get(cell, fallback)


def _boolean(state: Any, cell: str, fallback: Any) -> Any:
    return state.get(cell, fallback)


def _string(state: Any, cell: str, fallback: Any) -> Any:
    return state.get(cell, fallback)


def num_or_max(state: Any, cell: str, fallback: Any) -> Any:
    return state.get(cell, fallback)


# Direct 1:1 cell reads : every field here is its own standalone editable
# cell in the workbook (B85/B125 etc. are NOT auto-derived from a
# percentage-premium input in the app's model; their default values just
# happen to equal that computation, per inputConfig.ts).
def resolve_material_prices(state: Any) -> Any:
    """Port of resolveMaterialPrices; source line 36. See module source reference."""
    d = DEFAULT_MATERIAL_PRICES
    return {
        "cokePrice": _number(state, "B80", d["cokePrice"]),
        "coalPrice": _number(state, "B81", d["coalPrice"]),
        "lumpOrePrice": _number(state, "B82", d["lumpOrePrice"]),
        "sinteredOrePrice": _number(state, "B83", d["sinteredOrePrice"]),
        "bfGradePelletPrice": _number(state, "B84", d["bfGradePelletPrice"]),
        "drGradePelletPrice": _number(state, "B85", d["drGradePelletPrice"]),
        "scrapPrice": _number(state, "B86", d["scrapPrice"]),
        "limestonePrice": _number(state, "B87", d["limestonePrice"]),
        "burntLimePrice": _number(state, "B88", d["burntLimePrice"]),
        "burntDolomaPrice": _number(state, "B89", d["burntDolomaPrice"]),
        "oxygenPrice": _number(state, "B90", d["oxygenPrice"]),
        "naturalGasPricePerMmbtu": _number(state, "B91", d["naturalGasPricePerMmbtu"]),
        "naturalGasPricePerTon": _number(state, "B93", d["naturalGasPricePerTon"]),
        "electricityConventionalPrice": _number(state, "B94", d["electricityConventionalPrice"]),
        "electricityGreenPrice": _number(state, "B95", d["electricityGreenPrice"]),
        "electrodesPrice": _number(state, "B97", d["electrodesPrice"]),
        "soderbergElectrodesPrice": _number(state, "B98", d["soderbergElectrodesPrice"]),
        "cokeScope1": _number(state, "B103", d["cokeScope1"]),
        "coalScope1": _number(state, "B104", d["coalScope1"]),
        "ironOreScope1": _number(state, "B105", d["ironOreScope1"]),
        "limestoneScope1": _number(state, "B106", d["limestoneScope1"]),
        "naturalGasScope1PerMmbtu": _number(state, "B107", d["naturalGasScope1PerMmbtu"]),
        "naturalGasScope1PerTon": _number(state, "B109", d["naturalGasScope1PerTon"]),
        "eafBofElectrodesScope1": _number(state, "B110", d["eafBofElectrodesScope1"]),
        "electricityConventionalScope2": _number(state, "B113", d["electricityConventionalScope2"]),
        "electricityGreenScope2": _number(state, "B114", d["electricityGreenScope2"]),
        "cokeScope3": _number(state, "B117", d["cokeScope3"]),
        "burntLimeScope3": _number(state, "B118", d["burntLimeScope3"]),
        "burntDolomaScope3": _number(state, "B119", d["burntDolomaScope3"]),
        "ironOreScope3": _number(state, "B120", d["ironOreScope3"]),
        "limestoneScope3": _number(state, "B121", d["limestoneScope3"]),
        "naturalGasScope3": _number(state, "B122", d["naturalGasScope3"]),
        "coalScope3": _number(state, "B123", d["coalScope3"]),
        "bfGradePelletScope3": _number(state, "B124", d["bfGradePelletScope3"]),
        "drGradePelletScope3": _number(state, "B125", d["drGradePelletScope3"]),
        "sinterScope3": _number(state, "B126", d["sinterScope3"]),
        "scrapScope3": _number(state, "B127", d["scrapScope3"]),
        "eafBofElectrodesScope3": _number(state, "B128", d["eafBofElectrodesScope3"]),
        "oxygenScope3": _number(state, "B129", d["oxygenScope3"]),
    }


def resolve_inputs(state: Any) -> Any:
    """Port of resolveInputs; source line 83. See module source reference."""
    return {
        "modelBehavior": _string(state, MODEL_BEHAVIOR_KEY, DEFAULT_MODEL_BEHAVIOR),
        "meanSteelWorkerSalaryHourly": _number(state, "B5", FINANCE["hourlyWage"]),
        "annualCapacity": _number(state, "B11", FINANCE["annualCapacity"]),
        "annualProduction": _number(state, "B12", FINANCE["annualProduction"]),
        "plantLifetime": _number(state, "B13", FINANCE["plantLifetime"]),
        "carbonPriceUsdPerTco2": _number(state, "B6", 0),
        "greenElectricity": _boolean(state, "B16", False),
        "pelletGradeDriEaf": _string(state, "B20", "DR-Grade"),
        "pelletGradeDriEsf": _string(state, "B21", "BF-Grade"),
        "scrapRatioInBf": num_or_max(state, "B33", "MAX"),
        "driRatioInBf": num_or_max(state, "B34", "MAX"),
        "combineWithH2Injection": _boolean(state, "B36", False),
        "bfCcsCaptureRate": _number(state, "B37", 0.9),
        "bfOffGasToCaptureShare": _number(state, "B38", 0.6),
        "flexDriH2Fraction": _number(state, "B50", 0.5),
        "steelmakingAfterEsf": _string(state, "B53", "BOF"),
        "eafDriShare": _number(state, "B61", 0.6),
        "eafDriFeedTemp": _string(state, "B62", "Hot"),
        "eafPigIronShare": _number(state, "B65", 0.2),
        "eafHmShare": _number(state, "B58", 0.6),
        "offsiteH2Method": _string(state, "B68", "Electrolysis (Green Sources)"),
        "onsiteH2Method": _string(state, "B69", "Electrolysis (Green)"),
        "onsiteH2Share": _number(state, "B70", 0),
        "maintenanceRate": _number(state, "B3", DEFAULT_ADVANCED_INPUTS["maintenanceRate"]),
        "pctCInSteel": _number(state, "B26", DEFAULT_ADVANCED_INPUTS["pctCInSteel"]),
        "feFractionScrap": _number(state, "B27", DEFAULT_ADVANCED_INPUTS["feFractionScrap"]),
        "sio2FractionScrap": _number(state, "B28", DEFAULT_ADVANCED_INPUTS["sio2FractionScrap"]),
        "cContentOfHotMetal": _number(state, "B31", DEFAULT_ADVANCED_INPUTS["cContentOfHotMetal"]),
        "metallizationRate": _number(state, "B41", DEFAULT_ADVANCED_INPUTS["metallizationRate"]),
        "cContentDri": _number(state, "B42", DEFAULT_ADVANCED_INPUTS["cContentDri"]),
        "driCcsCaptureRate": _number(state, "B44", DEFAULT_ADVANCED_INPUTS["driCcsCaptureRate"]),
        "shaftTempK": _number(state, "B47", DEFAULT_ADVANCED_INPUTS["shaftTempK"]),
        "h2FeedRatio": _number(state, "B48", DEFAULT_ADVANCED_INPUTS["h2FeedRatio"]),
        "esfDriFeedTemp": _string(state, "B54", DEFAULT_ADVANCED_INPUTS["esfDriFeedTemp"]),
        "h2CostBound": _string(state, "B71", DEFAULT_ADVANCED_INPUTS["h2CostBound"]),
        "h2EmissionsBound": _string(state, "B74", DEFAULT_ADVANCED_INPUTS["h2EmissionsBound"]),
        "customOffsiteH2CostUsdPerKg": _number(state, "B72", 0),
        "customOffsiteH2EmissionsKgPerKg": _number(state, "B75", 0),
        "customOnsiteH2CostUsdPerKg": _number(state, "B73", 0),
        "customOnsiteH2EmissionsKgPerKg": _number(state, "B76", 0),
        "capexScenarios": {
            "blastFurnace": _string(
                state, "PC_B30", DEFAULT_ADVANCED_INPUTS["capexScenarios"]["blastFurnace"]
            ),
            "directReduction": _string(
                state, "PC_B31", DEFAULT_ADVANCED_INPUTS["capexScenarios"]["directReduction"]
            ),
            "basicOxygenFurnace": _string(
                state, "PC_B33", DEFAULT_ADVANCED_INPUTS["capexScenarios"]["basicOxygenFurnace"]
            ),
            "electricArcFurnace": _string(
                state, "PC_B34", DEFAULT_ADVANCED_INPUTS["capexScenarios"]["electricArcFurnace"]
            ),
        },
        "materialPrices": resolve_material_prices(state),
    }
