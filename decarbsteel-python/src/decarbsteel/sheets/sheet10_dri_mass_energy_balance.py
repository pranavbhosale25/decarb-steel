"""Calculations ported from decarbsteel-web/src/engine/sheets/sheet10-driMassEnergyBalance.ts.

All original arithmetic, assumptions, and workbook references are preserved.
Internal record keys follow the source for numerical conformance.
"""

from __future__ import annotations

from typing import Any

from ..constants.molecular_weights import H2_CP_COEFFICIENTS, MW, REFORMER_CONSTANTS

BF_GRADE_DRI_CONSTANTS = {"reductionDegree": 0.9158}
DR_GRADE_DRI_CONSTANTS = {"reductionDegree": 0.95}


# Rows 52-89: DRI mass balance and composition for one pellet grade.
# @param cContentDri Model Inputs & Outputs!B42 (Carbon Content of DRI, default 0.02)
# @param metallizationRate Model Inputs & Outputs!B41 (Metallization Rate, default 0.94)
def compute_dri_composition(grade: Any, c_content_dri: float, metallization_rate: float) -> Any:
    """Port of computeDriComposition; source line 43. See module source reference."""
    mass_basis_dri = 1000
    non_reduced_fraction = 1 - grade["reductionDegree"]
    mass_fe_reduced = mass_basis_dri * grade["reductionDegree"]
    moles_fe2o3_reduced = mass_fe_reduced / MW["fe2o3"]
    mass_fe_not_reduced = mass_basis_dri * non_reduced_fraction
    moles_fe_metal = (moles_fe2o3_reduced * 2) * metallization_rate
    mass_fe_metal = moles_fe_metal * MW["fe"]
    moles_fe_o_residual = (moles_fe2o3_reduced * 2) * (1 - metallization_rate)
    mass_fe_o_residual = moles_fe_o_residual * MW["feo"]
    mass_gangue = mass_fe_not_reduced
    mass_carbon = (c_content_dri * ((mass_fe_metal + mass_fe_o_residual) + mass_gangue)) / (
        1 - c_content_dri
    )
    total_dri_mass = ((mass_carbon + mass_gangue) + mass_fe_o_residual) + mass_fe_metal
    fe_fraction_dri = mass_fe_metal / total_dri_mass
    fe_o_fraction_dri = mass_fe_o_residual / total_dri_mass
    gangue_fraction_dri = mass_gangue / total_dri_mass
    c_fraction_dri = mass_carbon / total_dri_mass
    dri_yield_per_basis = (mass_basis_dri / total_dri_mass) * 1000
    # // rows 82-89: feeds both the NG/H2-split section (D88 only) and the H2-preheat energy calc (D88/E88).
    r82 = 1.5
    r83 = 0.5
    moles_fe_metal_per_basis = (fe_fraction_dri * mass_basis_dri) / MW["fe"]
    moles_fe_o_per_basis = (fe_o_fraction_dri * mass_basis_dri) / MW["feo"]
    row88_value = (moles_fe_metal_per_basis * r82) + (moles_fe_o_per_basis * r83)
    return {
        "feFractionDri": fe_fraction_dri,
        "feOFractionDri": fe_o_fraction_dri,
        "gangueFractionDri": gangue_fraction_dri,
        "cFractionDri": c_fraction_dri,
        "driYieldPerBasis": dri_yield_per_basis,
        "row88Value": row88_value,
    }


# Rows 91-131: NG/H2 reformer-gas split. Per the workbook quirk noted above,
# this always uses the BF-grade carbon fraction (row 76, D column) as its
# input, regardless of which grade's pathway is being computed.
# @param cFractionDriBfGrade D76 : BF-grade computeDriComposition(...).cFractionDri
# @param flexH2Fraction Model Inputs & Outputs!B50 (% H2 in Flex-DRI feed, default 0.5)
def compute_ng_h2_split(c_fraction_dri_bf_grade: float, flex_h2_fraction: float) -> Any:
    """Port of computeNgH2Split; source line 102. See module source reference."""
    mass_basis_dri = 1000
    mass_carbon = c_fraction_dri_bf_grade * mass_basis_dri
    moles_carbon = mass_carbon / MW["c"]
    co_equivalent = moles_carbon * MW["ch4"]
    r98 = 287.5
    reformer_gas_qty = r98 * REFORMER_CONSTANTS["ngDensityFactor"]
    r108 = 875
    r109 = r108 * REFORMER_CONSTANTS["d38"]
    r110 = (r109 * REFORMER_CONSTANTS["h2LhvMjPerKg"]) / 1000
    r118 = (reformer_gas_qty * REFORMER_CONSTANTS["d40"]) / 1000
    electricity_split_input = flex_h2_fraction * r110
    electricity_split_output = (electricity_split_input / REFORMER_CONSTANTS["h2LhvMjPerKg"]) * 1000
    ng_split_input = (1 - flex_h2_fraction) * r118
    ng_split_from_r118 = (ng_split_input / REFORMER_CONSTANTS["d40"]) * 1000
    net_qty = ((reformer_gas_qty * MW["c"]) / MW["ch4"]) - mass_carbon
    final_ng_qty = (net_qty * MW["co2"]) / MW["c"]
    ng_split_output = final_ng_qty * (1 - flex_h2_fraction)
    combined_h2_split = co_equivalent * flex_h2_fraction
    combined_split_output = combined_h2_split + ng_split_from_r118
    return {
        "electricitySplitOutput": electricity_split_output,
        "ngSplitOutput": ng_split_output,
        "combinedSplitOutput": combined_split_output,
        "reformerGasQty": reformer_gas_qty,
        "finalNgQty": final_ng_qty,
        "coEquivalent": co_equivalent,
    }


# Rows 137-158: H2 preheating enthalpy demand for the DRI shaft, per pellet grade.
# @param row88Value grade-specific computeDriComposition(...).row88Value
# @param shaftTempK Model Inputs & Outputs!B47 (DRI Shaft Temperature, default 1073 K)
# @param h2FeedRatio Model Inputs & Outputs!B48 (H2 Feed Ratio, default 4.75)
def compute_h2_preheat_energy(row88_value: float, shaft_temp_k: float, h2_feed_ratio: float) -> Any:
    """Port of computeH2PreheatEnergy; source line 148. See module source reference."""
    ref_temp_k = 298
    _unpacked_3 = H2_CP_COEFFICIENTS
    a = _unpacked_3["a"]
    b = _unpacked_3["b"]
    c = _unpacked_3["c"]
    d = _unpacked_3["d"]
    e = _unpacked_3["e"]
    # // D143/E143 : enthalpy integral (Shomate-style), local to this sheet's H2 preheat calc.
    enthalpy_integral = (
        (
            (e + (a * (shaft_temp_k - ref_temp_k)))
            + ((b / 2) * ((shaft_temp_k**2) - (ref_temp_k**2)))
        )
        - (c * ((1 / shaft_temp_k) - (1 / ref_temp_k)))
    ) + ((d / 3) * ((shaft_temp_k**3) - (ref_temp_k**3)))
    r150 = row88_value * h2_feed_ratio
    r152 = ((r150 * enthalpy_integral) * 1000) / 3600000
    low_scenario_efficiency = 95 / 100
    high_scenario_efficiency = 90 / 100
    h2_preheat_energy_low_scenario = r152 / low_scenario_efficiency
    r156 = r152 / high_scenario_efficiency
    ng_equivalent_energy = (r156 / REFORMER_CONSTANTS["d40"]) * 3.6
    h2_equivalent_energy = (r156 / REFORMER_CONSTANTS["h2LhvMjPerKg"]) * 3.6
    return {
        "h2PreheatEnergyLowScenario": h2_preheat_energy_low_scenario,
        "ngEquivalentEnergy": ng_equivalent_energy,
        "h2EquivalentEnergy": h2_equivalent_energy,
    }
