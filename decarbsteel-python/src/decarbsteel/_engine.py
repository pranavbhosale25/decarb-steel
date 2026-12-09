"""Calculations ported from decarbsteel-web/src/engine/exhaustiveResults.ts.

All original arithmetic, assumptions, and workbook references are preserved.
Internal record keys follow the source for numerical conformance.
"""

from __future__ import annotations

from typing import Any

from .constants.pathways import PATHWAY_REGISTRY
from .model_behavior import DEFAULT_MODEL_BEHAVIOR, is_corrected_behavior
from .sheets.sheet01_blast_furnace import (
    compute_bf_conventional,
    compute_bf_with_ccs,
    compute_bf_with_dri_base,
    compute_bf_with_dri_variant,
    compute_bf_with_h2_injection,
    compute_bf_with_scrap,
)
from .sheets.sheet02_direct_reduction import (
    compute_dri_base,
    compute_dri_flex,
    compute_dri_h2_electricity_preheat,
    compute_dri_h2_h2_preheat,
    compute_dri_h2_ng_preheat,
    compute_dri_ng,
    compute_dri_ng_ccs,
)
from .sheets.sheet03_esf import compute_esf_base, compute_esf_with_dri_variant
from .sheets.sheet04_bof import compute_bof_base, compute_bof_with_hot_metal_source
from .sheets.sheet05_eaf import (
    compute_eaf_dri_common_cost_emissions,
    compute_eaf_dri_variant_cost_emissions,
    compute_eaf_hot_metal_common_cost_emissions,
    compute_eaf_hot_metal_variant_cost_emissions,
    compute_eaf_pig_iron_cost_emissions,
    compute_eaf_scrap_cost_emissions,
)
from .sheets.sheet06_production_cost import (
    DEFAULT_FINANCIAL_ASSUMPTIONS,
    PATHWAY_ROW_TO_PRODUCTION_COST_ROW,
    compute_production_cost,
    resolve_capex_rates,
    validate_financial_assumptions,
)
from .sheets.sheet07_hydrogen_options import compute_h2_supply
from .sheets.sheet08_hydrogen_production import compute_onsite_h2_production
from .sheets.sheet09_bf_operational_constraints import compute_bf_operational_constraints
from .sheets.sheet10_dri_mass_energy_balance import (
    BF_GRADE_DRI_CONSTANTS,
    DR_GRADE_DRI_CONSTANTS,
    compute_dri_composition,
    compute_h2_preheat_energy,
    compute_ng_h2_split,
)
from .sheets.sheet11_esf_mass_energy_balance import (
    SIO2_AL2O3_RATIO_BF_GRADE,
    SIO2_AL2O3_RATIO_DR_GRADE,
    SLAG_ENTHALPY_DENSITY_FACTOR_BF,
    SLAG_ENTHALPY_DENSITY_FACTOR_DR,
    compute_esf_energy_balance,
    compute_esf_mass_balance,
)
from .sheets.sheet12_eaf_mass_energy_balance import compute_eaf_blocks
from .sheets.sheet13_bof_mass_balance import compute_bof_mass_balance

ELECTRODE_QTY_BOF = 0.11 * 293


def build_dri_variants(
    p: Any,
    grade: Any,
    dri_yield_per_basis: float,
    row88_value: float,
    green_electricity: bool,
    dri_ccs_capture_rate: float,
    ng_h2_split: Any,
    h2_energy: Any,
    h2_supply: Any,
    corrected: bool = False,
) -> Any:
    """Port of buildDriVariants; source line 54. See module source reference."""
    base = compute_dri_base(p, grade, dri_yield_per_basis, green_electricity, corrected)
    h2_mass_for_reduction = 2 * row88_value
    h2_supply_for_sheet02 = {
        "costUsdPerKg": h2_supply["costUsdPerKg"],
        "scope1": h2_supply["onsiteScope1KgPerKg"],
        "scope2": h2_supply["onsiteScope2KgPerKg"],
        "scope3": h2_supply["offsiteScope3KgPerKg"],
    }
    return {
        "ng": compute_dri_ng(base, p, ng_h2_split["reformerGasQty"], ng_h2_split["finalNgQty"]),
        "ngCcs": compute_dri_ng_ccs(
            base,
            p,
            green_electricity,
            ng_h2_split["reformerGasQty"],
            ng_h2_split["finalNgQty"],
            dri_ccs_capture_rate,
        ),
        "h2Elec": compute_dri_h2_electricity_preheat(
            base,
            p,
            green_electricity,
            ng_h2_split["coEquivalent"],
            h2_mass_for_reduction,
            h2_supply_for_sheet02,
            h2_energy["h2PreheatEnergyLowScenario"],
        ),
        "h2Ng": compute_dri_h2_ng_preheat(
            base,
            p,
            ng_h2_split["coEquivalent"],
            h2_mass_for_reduction,
            h2_supply_for_sheet02,
            h2_energy["ngEquivalentEnergy"],
        ),
        "h2H2": compute_dri_h2_h2_preheat(
            base,
            p,
            ng_h2_split["coEquivalent"],
            h2_mass_for_reduction,
            h2_supply_for_sheet02,
            h2_energy["h2EquivalentEnergy"],
        ),
        "flex": compute_dri_flex(
            base,
            p,
            ng_h2_split["combinedSplitOutput"],
            ng_h2_split["ngSplitOutput"],
            ng_h2_split["electricitySplitOutput"],
            h2_supply_for_sheet02,
            h2_mass_for_reduction,
            corrected,
        ),
    }


def to_metric_set(
    rollup: Any, capex: float, maintenance: float, labor: float, carbon_price: float
) -> Any:
    """Port of toMetricSet; source line 83. See module source reference."""
    co2_cost = (rollup["scope1"] * carbon_price) / 1000
    variable_cost_incl_co2 = rollup["variableCost"] + co2_cost
    return {
        "scope1KgCo2PerTls": rollup["scope1"],
        "scope2KgCo2PerTls": rollup["scope2"],
        "scope3KgCo2PerTls": rollup["scope3"],
        "variableCostUsdPerTls": variable_cost_incl_co2,
        "productionCostUsdPerTls": (((capex + maintenance) + labor) + variable_cost_incl_co2),
    }


def calculate(inputs: Any) -> Any:
    """Port of calculate; source line 95. See module source reference.

    inputs["modelBehavior"] selects 'workbook-v5' (default, the original Excel
    formulas) or 'corrected-v1' (reviewed formula corrections).
    """
    corrected = is_corrected_behavior(inputs.get("modelBehavior", DEFAULT_MODEL_BEHAVIOR))
    p = inputs["materialPrices"]
    defaults = DEFAULT_FINANCIAL_ASSUMPTIONS
    finance = {
        "annualCapacity": inputs.get("annualCapacity", defaults["annualCapacity"]),
        "annualProduction": inputs.get("annualProduction", defaults["annualProduction"]),
        "plantLifetime": inputs.get("plantLifetime", defaults["plantLifetime"]),
        "hourlyWage": inputs.get("meanSteelWorkerSalaryHourly", defaults["hourlyWage"]),
    }
    validate_financial_assumptions(finance)
    # // --- Level 1: BF operational constraints (resolves MAX sentinels) ---
    constraints = compute_bf_operational_constraints(
        inputs["scrapRatioInBf"], inputs["driRatioInBf"], inputs["combineWithH2Injection"]
    )
    # // --- Level 2: mass/energy balances ---
    bof_mass = compute_bof_mass_balance(
        inputs["pctCInSteel"], inputs["feFractionScrap"], inputs["cContentOfHotMetal"]
    )
    dri_bf = compute_dri_composition(
        BF_GRADE_DRI_CONSTANTS, inputs["cContentDri"], inputs["metallizationRate"]
    )
    dri_dr = compute_dri_composition(
        DR_GRADE_DRI_CONSTANTS, inputs["cContentDri"], inputs["metallizationRate"]
    )
    ng_h2_split = compute_ng_h2_split(dri_bf["cFractionDri"], inputs["flexDriH2Fraction"])
    h2_energy_bf = compute_h2_preheat_energy(
        dri_bf["row88Value"], inputs["shaftTempK"], inputs["h2FeedRatio"]
    )
    h2_energy_dr = compute_h2_preheat_energy(
        dri_dr["row88Value"], inputs["shaftTempK"], inputs["h2FeedRatio"]
    )
    esf_mass_bf = compute_esf_mass_balance(
        dri_bf, SIO2_AL2O3_RATIO_BF_GRADE, inputs["cContentOfHotMetal"]
    )
    esf_mass_dr = compute_esf_mass_balance(
        dri_dr, SIO2_AL2O3_RATIO_DR_GRADE, inputs["cContentOfHotMetal"]
    )
    esf_elec_bf = compute_esf_energy_balance(
        esf_mass_bf,
        SLAG_ENTHALPY_DENSITY_FACTOR_BF,
        inputs["esfDriFeedTemp"],
        inputs["eafDriFeedTemp"],
        corrected,
    )
    esf_elec_dr = compute_esf_energy_balance(
        esf_mass_dr,
        SLAG_ENTHALPY_DENSITY_FACTOR_DR,
        inputs["esfDriFeedTemp"],
        inputs["eafDriFeedTemp"],
        corrected,
    )
    eaf = compute_eaf_blocks(
        {
            "feFractionScrap": inputs["feFractionScrap"],
            "sio2FractionScrap": inputs["sio2FractionScrap"],
            "pctCInSteel": inputs["pctCInSteel"],
            "feFractionHotMetal": ((1 - 0.004) - inputs["cContentOfHotMetal"]),
            "cContentOfHotMetal": inputs["cContentOfHotMetal"],
            "siContentOfHotMetal": 0.004,
            "driBf": dri_bf,
            "driDr": dri_dr,
            "eafDriShare": inputs["eafDriShare"],
            "eafHmShare": inputs["eafHmShare"],
            "eafPigIronShare": inputs["eafPigIronShare"],
            "eafDriFeedTemp": inputs["eafDriFeedTemp"],
        },
        corrected,
    )
    # // --- Level 3: hydrogen supply ---
    h2_raw = compute_h2_supply(
        inputs["offsiteH2Method"],
        inputs["h2CostBound"],
        inputs["h2EmissionsBound"],
        inputs["onsiteH2Share"],
        inputs["onsiteH2Method"],
        inputs["materialPrices"],
        inputs["customOffsiteH2CostUsdPerKg"],
        inputs["customOffsiteH2EmissionsKgPerKg"],
        inputs["customOnsiteH2CostUsdPerKg"],
        inputs["customOnsiteH2EmissionsKgPerKg"],
    )
    # // On-site production becomes the STEEL PLANT's own Scope1/Scope2 (it happens at the
    # // plant); off-site (purchased) H2 stays Scope3. See sheet07-hydrogenOptions.ts's doc comment.
    h2_supply_full = {
        "costUsdPerKg": h2_raw["costUsdPerKg"],
        "scope1": h2_raw["onsiteScope1KgPerKg"],
        "scope2": h2_raw["onsiteScope2KgPerKg"],
        "scope3": h2_raw["offsiteScope3KgPerKg"],
    }
    # // --- Level 4a: DRI variant cost/emissions (sheet 2), both grades ---
    dri_variants_bf = build_dri_variants(
        p,
        "BF-Grade",
        dri_bf["driYieldPerBasis"],
        dri_bf["row88Value"],
        inputs["greenElectricity"],
        inputs["driCcsCaptureRate"],
        ng_h2_split,
        h2_energy_bf,
        h2_raw,
        corrected,
    )
    dri_variants_dr = build_dri_variants(
        p,
        "DR-Grade",
        dri_dr["driYieldPerBasis"],
        dri_dr["row88Value"],
        inputs["greenElectricity"],
        inputs["driCcsCaptureRate"],
        ng_h2_split,
        h2_energy_dr,
        h2_raw,
        corrected,
    )
    # // --- Level 4b: ESF variant cost/emissions (sheet 3), both grades ---
    esf_base_bf = compute_esf_base(
        p,
        esf_mass_bf["massSlagNet"],
        esf_mass_bf["massFluxTotal"],
        esf_mass_bf["massCarbonTotal"],
        esf_mass_bf["massCoGas"],
        esf_elec_bf,
        inputs["greenElectricity"],
        corrected,
    )
    esf_base_dr = compute_esf_base(
        p,
        esf_mass_dr["massSlagNet"],
        esf_mass_dr["massFluxTotal"],
        esf_mass_dr["massCarbonTotal"],
        esf_mass_dr["massCoGas"],
        esf_elec_dr,
        inputs["greenElectricity"],
        corrected,
    )
    esf_variants_bf = {
        "ng": compute_esf_with_dri_variant(
            esf_base_bf, (esf_mass_bf["massDriBasis"] / 1000), dri_variants_bf["ng"]
        ),
        "ngCcs": compute_esf_with_dri_variant(
            esf_base_bf, (esf_mass_bf["massDriBasis"] / 1000), dri_variants_bf["ngCcs"]
        ),
        "h2Elec": compute_esf_with_dri_variant(
            esf_base_bf, (esf_mass_bf["massDriBasis"] / 1000), dri_variants_bf["h2Elec"]
        ),
        "h2Ng": compute_esf_with_dri_variant(
            esf_base_bf, (esf_mass_bf["massDriBasis"] / 1000), dri_variants_bf["h2Ng"]
        ),
        "h2H2": compute_esf_with_dri_variant(
            esf_base_bf, (esf_mass_bf["massDriBasis"] / 1000), dri_variants_bf["h2H2"]
        ),
        "flex": compute_esf_with_dri_variant(
            esf_base_bf, (esf_mass_bf["massDriBasis"] / 1000), dri_variants_bf["flex"]
        ),
    }
    esf_variants_dr = {
        "ng": compute_esf_with_dri_variant(
            esf_base_dr, (esf_mass_dr["massDriBasis"] / 1000), dri_variants_dr["ng"]
        ),
        "ngCcs": compute_esf_with_dri_variant(
            esf_base_dr, (esf_mass_dr["massDriBasis"] / 1000), dri_variants_dr["ngCcs"]
        ),
        "h2Elec": compute_esf_with_dri_variant(
            esf_base_dr, (esf_mass_dr["massDriBasis"] / 1000), dri_variants_dr["h2Elec"]
        ),
        "h2Ng": compute_esf_with_dri_variant(
            esf_base_dr, (esf_mass_dr["massDriBasis"] / 1000), dri_variants_dr["h2Ng"]
        ),
        "h2H2": compute_esf_with_dri_variant(
            esf_base_dr, (esf_mass_dr["massDriBasis"] / 1000), dri_variants_dr["h2H2"]
        ),
        "flex": compute_esf_with_dri_variant(
            esf_base_dr, (esf_mass_dr["massDriBasis"] / 1000), dri_variants_dr["flex"]
        ),
    }
    # // --- Level 4c: BF hot-metal sources (sheet 1) ---
    bf_conventional = compute_bf_conventional(p, inputs["cContentOfHotMetal"])
    bf_ccs = compute_bf_with_ccs(
        bf_conventional,
        p,
        inputs["greenElectricity"],
        inputs["bfCcsCaptureRate"],
        inputs["bfOffGasToCaptureShare"],
    )
    bf_scrap = compute_bf_with_scrap(
        p,
        inputs["cContentOfHotMetal"],
        {
            "cokeQtyPerThm": (constraints["scrapBlock"]["cokeKgPerThm"] / 1000),
            "limestoneQtyPerThm": (constraints["scrapBlock"]["limestoneKgPerThm"] / 1000),
        },
        (constraints["scrapBlock"]["massPellet"] / 1000),
        (constraints["scrapBlock"]["massIron"] / 1000),
        constraints["scrapBlock"]["h2InjectionQtyKgPerThm"],
        h2_supply_full,
    )
    bf_dri_base = compute_bf_with_dri_base(
        p,
        inputs["cContentOfHotMetal"],
        {
            "cokeQtyPerThm": (constraints["driBlock"]["cokeKgPerThm"] / 1000),
            "limestoneQtyPerThm": (constraints["driBlock"]["limestoneKgPerThm"] / 1000),
        },
        (constraints["driBlock"]["massPellet"] / 1000),
        0,
        constraints["driBlock"]["h2InjectionQtyKgPerThm"],
        h2_supply_full,
        p["sinterScope3"],
    )
    bf_dri_mass_iron_qty = constraints["driBlock"]["massIron"] / 1000
    bf_dri_variants_bf = {
        "ng": compute_bf_with_dri_variant(bf_dri_base, bf_dri_mass_iron_qty, dri_variants_bf["ng"]),
        "ngCcs": compute_bf_with_dri_variant(
            bf_dri_base, bf_dri_mass_iron_qty, dri_variants_bf["ngCcs"]
        ),
        "h2Elec": compute_bf_with_dri_variant(
            bf_dri_base, bf_dri_mass_iron_qty, dri_variants_bf["h2Elec"]
        ),
        "h2Ng": compute_bf_with_dri_variant(
            bf_dri_base, bf_dri_mass_iron_qty, dri_variants_bf["h2Ng"]
        ),
        "h2H2": compute_bf_with_dri_variant(
            bf_dri_base, bf_dri_mass_iron_qty, dri_variants_bf["h2H2"]
        ),
        "flex": compute_bf_with_dri_variant(
            bf_dri_base, bf_dri_mass_iron_qty, dri_variants_bf["flex"]
        ),
    }
    bf_dri_variants_dr = {
        "ng": compute_bf_with_dri_variant(bf_dri_base, bf_dri_mass_iron_qty, dri_variants_dr["ng"]),
        "ngCcs": compute_bf_with_dri_variant(
            bf_dri_base, bf_dri_mass_iron_qty, dri_variants_dr["ngCcs"]
        ),
        "h2Elec": compute_bf_with_dri_variant(
            bf_dri_base, bf_dri_mass_iron_qty, dri_variants_dr["h2Elec"]
        ),
        "h2Ng": compute_bf_with_dri_variant(
            bf_dri_base, bf_dri_mass_iron_qty, dri_variants_dr["h2Ng"]
        ),
        "h2H2": compute_bf_with_dri_variant(
            bf_dri_base, bf_dri_mass_iron_qty, dri_variants_dr["h2H2"]
        ),
        "flex": compute_bf_with_dri_variant(
            bf_dri_base, bf_dri_mass_iron_qty, dri_variants_dr["flex"]
        ),
    }
    bf_h2_injection = compute_bf_with_h2_injection(
        p,
        inputs["cContentOfHotMetal"],
        (constraints["h2OnlyBlock"]["cokeKgPerThm"] / 1000),
        (constraints["h2OnlyBlock"]["massPellet"] / 1000),
        (constraints["h2OnlyBlock"]["massIron"] / 1000),
        constraints["h2OnlyBlock"]["h2InjectionQtyKgPerThm"],
        (constraints["h2OnlyBlock"]["limestoneKgPerThm"] / 1000),
        h2_supply_full,
        corrected,
    )
    # // --- Level 4d: BOF (sheet 4) ---
    bof_base = compute_bof_base(
        p,
        bof_mass["massScrapPerTls"],
        bof_mass["massHmPerTls"],
        inputs["cContentOfHotMetal"],
        inputs["pctCInSteel"],
        inputs["greenElectricity"],
        ELECTRODE_QTY_BOF,
    )

    def with_hm(source: Any) -> Any:
        return compute_bof_with_hot_metal_source(bof_base, bof_mass["massHmPerTls"], source)

    # // --- Level 4e: EAF (sheet 5) ---
    eaf_scrap = compute_eaf_scrap_cost_emissions(
        p, eaf["scrapOnly"], inputs["greenElectricity"], corrected
    )
    eaf_dri_common_bf = compute_eaf_dri_common_cost_emissions(
        p, "BF-Grade", eaf["driDirectBf"], inputs["greenElectricity"], corrected
    )
    eaf_dri_common_dr = compute_eaf_dri_common_cost_emissions(
        p, "DR-Grade", eaf["driDirectDr"], inputs["greenElectricity"], corrected
    )

    def with_eaf_dri_bf(variant: Any) -> Any:
        return compute_eaf_dri_variant_cost_emissions(
            eaf_dri_common_bf, eaf["driDirectBf"]["massPrimaryPerTls"], variant
        )

    def with_eaf_dri_dr(variant: Any) -> Any:
        return compute_eaf_dri_variant_cost_emissions(
            eaf_dri_common_dr, eaf["driDirectDr"]["massPrimaryPerTls"], variant
        )

    eaf_hm_common = compute_eaf_hot_metal_common_cost_emissions(
        p, eaf["hotMetalFromEsf"], inputs["greenElectricity"], corrected
    )

    def with_eaf_hm(variant: Any) -> Any:
        return compute_eaf_hot_metal_variant_cost_emissions(
            eaf_hm_common, eaf["hotMetalFromEsf"]["massPrimaryPerTls"], variant
        )

    pig_iron_material = bf_conventional
    eaf_pig_iron = compute_eaf_pig_iron_cost_emissions(
        p, eaf["pigIron"], pig_iron_material, inputs["greenElectricity"], corrected
    )
    # // --- Level 6: assemble all 53 rows ---
    bof_source_by_row = {
        4: bf_conventional,
        5: bf_scrap,
        6: bf_h2_injection,
        7: bf_ccs,
        8: bf_dri_variants_bf["ng"],
        9: bf_dri_variants_bf["ngCcs"],
        10: bf_dri_variants_bf["h2Elec"],
        11: bf_dri_variants_bf["h2Ng"],
        12: bf_dri_variants_bf["h2H2"],
        13: bf_dri_variants_bf["flex"],
        14: bf_dri_variants_dr["ng"],
        15: bf_dri_variants_dr["ngCcs"],
        16: bf_dri_variants_dr["h2Elec"],
        17: bf_dri_variants_dr["h2Ng"],
        18: bf_dri_variants_dr["h2H2"],
        19: bf_dri_variants_dr["flex"],
        50: esf_variants_bf["ng"],
        51: esf_variants_bf["ngCcs"],
        52: esf_variants_bf["h2Elec"],
        53: esf_variants_bf["h2Ng"],
        54: esf_variants_bf["h2H2"],
        55: esf_variants_bf["flex"],
        56: esf_variants_dr["ng"],
        57: esf_variants_dr["ngCcs"],
        58: esf_variants_dr["h2Elec"],
        59: esf_variants_dr["h2Ng"],
        60: esf_variants_dr["h2H2"],
    }
    eaf_result_by_row = {
        21: eaf_scrap,
        22: eaf_pig_iron,
        24: with_eaf_dri_bf(dri_variants_bf["ng"]),
        25: with_eaf_dri_bf(dri_variants_bf["ngCcs"]),
        26: with_eaf_dri_bf(dri_variants_bf["h2Elec"]),
        27: with_eaf_dri_bf(dri_variants_bf["h2Ng"]),
        28: with_eaf_dri_bf(dri_variants_bf["h2H2"]),
        29: with_eaf_dri_bf(dri_variants_bf["flex"]),
        30: with_eaf_dri_dr(dri_variants_dr["ng"]),
        31: with_eaf_dri_dr(dri_variants_dr["ngCcs"]),
        32: with_eaf_dri_dr(dri_variants_dr["h2Elec"]),
        33: with_eaf_dri_dr(dri_variants_dr["h2Ng"]),
        34: with_eaf_dri_dr(dri_variants_dr["h2H2"]),
        35: with_eaf_dri_dr(dri_variants_dr["flex"]),
        37: with_eaf_hm(esf_variants_bf["ng"]),
        38: with_eaf_hm(esf_variants_bf["ngCcs"]),
        39: with_eaf_hm(esf_variants_bf["h2Elec"]),
        40: with_eaf_hm(esf_variants_bf["h2Ng"]),
        41: with_eaf_hm(esf_variants_bf["h2H2"]),
        42: with_eaf_hm(esf_variants_bf["flex"]),
        43: with_eaf_hm(esf_variants_dr["ng"]),
        44: with_eaf_hm(esf_variants_dr["ngCcs"]),
        45: with_eaf_hm(esf_variants_dr["h2Elec"]),
        46: with_eaf_hm(esf_variants_dr["h2Ng"]),
        47: with_eaf_hm(esf_variants_dr["h2H2"]),
        48: with_eaf_hm(esf_variants_dr["flex"]),
    }
    production_cost_sizing = {
        "bofHotMetalMassTonsPerTls": (bof_mass["massHmPerTls"] / 1000),
        "bfScope1BeforeCapture": bf_conventional["scope1"],
        "bfScope1AfterCapture": bf_ccs["scope1"],
        "bfDriMassTonsPerThm": (constraints["driBlock"]["massIron"] / 1000),
        "driNgScope1": {
            "bfGrade": dri_variants_bf["ng"]["scope1"],
            "drGrade": dri_variants_dr["ng"]["scope1"],
        },
        "driNgCcsScope1": {
            "bfGrade": dri_variants_bf["ngCcs"]["scope1"],
            "drGrade": dri_variants_dr["ngCcs"]["scope1"],
        },
        "eafDriMassTonsPerTls": {
            "bfGrade": (eaf["driDirectBf"]["massPrimaryPerTls"] / 1000),
            "drGrade": (eaf["driDirectDr"]["massPrimaryPerTls"] / 1000),
        },
        "esfEafHotMetalMassTonsPerTls": (eaf["hotMetalFromEsf"]["massPrimaryPerTls"] / 1000),
        "esfDriBasisTonsPerTls": {
            "bfGrade": (esf_mass_bf["massDriBasis"] / 1000),
            "drGrade": (esf_mass_dr["massDriBasis"] / 1000),
        },
        "pigIronMassTonsPerTls": (eaf["pigIron"]["massPrimaryPerTls"] / 1000),
    }
    capex_rates = resolve_capex_rates(inputs["capexScenarios"])

    def build_pathway_result(meta: Any) -> Any:
        """Assemble a source pathway with live sizing and Scope 1 carbon pricing."""
        bof_source = bof_source_by_row.get(meta["row"])
        rollup = with_hm(bof_source) if (bof_source is not None) else eaf_result_by_row[meta["row"]]
        production_cost = compute_production_cost(
            meta["row"], inputs["maintenanceRate"], production_cost_sizing, capex_rates, finance
        )
        return {
            "row": meta["row"],
            "pathway": meta["pathway"],
            "pelletGrade": meta["pelletGrade"],
            "metrics": to_metric_set(
                rollup,
                production_cost["capex"],
                production_cost["maintenance"],
                production_cost["labor"],
                inputs["carbonPriceUsdPerTco2"],
            ),
        }

    pathways = [build_pathway_result(meta) for meta in PATHWAY_REGISTRY]
    # // Sheet 6's 18 plant configurations, each computed once. Many pathway rows share a
    # // config row, so map back through the registry and keep the first hit per config.
    production_cost_by_config_row: dict[int, Any] = {}
    for pathway_row, config_row in PATHWAY_ROW_TO_PRODUCTION_COST_ROW.items():
        if production_cost_by_config_row.get(config_row) is None:
            production_cost_by_config_row[config_row] = compute_production_cost(
                pathway_row, inputs["maintenanceRate"], production_cost_sizing, capex_rates, finance
            )
    process_model = {
        "bfConstraints": constraints,
        "bofMassBalance": bof_mass,
        "driMassEnergy": {
            "bfGrade": dri_bf,
            "drGrade": dri_dr,
            "ngH2Split": ng_h2_split,
            "h2PreheatBfGrade": h2_energy_bf,
            "h2PreheatDrGrade": h2_energy_dr,
        },
        "esfMassEnergy": {
            "bfGrade": {"mass": esf_mass_bf, "electricityKwhPerTls": esf_elec_bf},
            "drGrade": {"mass": esf_mass_dr, "electricityKwhPerTls": esf_elec_dr},
        },
        "eafMassEnergy": eaf,
        "h2Supply": h2_raw,
        "onsiteH2": compute_onsite_h2_production(inputs["onsiteH2Method"], p),
        "blastFurnace": {
            "conventional": bf_conventional,
            "withCcs": bf_ccs,
            "withScrap": bf_scrap,
            "withH2Injection": bf_h2_injection,
            "withDriBfGrade": bf_dri_variants_bf,
            "withDriDrGrade": bf_dri_variants_dr,
        },
        "directReduction": {"bfGrade": dri_variants_bf, "drGrade": dri_variants_dr},
        "esf": {"bfGrade": esf_variants_bf, "drGrade": esf_variants_dr},
        "bof": {"base": bof_base},
        "eaf": {
            "scrapOnly": eaf_scrap,
            "driCommonBfGrade": eaf_dri_common_bf,
            "driCommonDrGrade": eaf_dri_common_dr,
            "hotMetalCommon": eaf_hm_common,
            "pigIron": eaf_pig_iron,
        },
        "productionCost": {
            "sizing": production_cost_sizing,
            "byConfigRow": production_cost_by_config_row,
        },
    }
    return {"pathways": pathways, "processModel": process_model}
