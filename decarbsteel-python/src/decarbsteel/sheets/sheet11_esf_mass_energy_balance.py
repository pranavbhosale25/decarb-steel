"""Calculations ported from decarbsteel-web/src/engine/sheets/sheet11-esfMassEnergyBalance.ts.

All original arithmetic, assumptions, and workbook references are preserved.
Internal record keys follow the source for numerical conformance.
"""

from __future__ import annotations

from typing import Any

from ..constants.hot_metal_composition import hot_metal_fe_fraction
from ..constants.molecular_weights import MW
from .sheet14_enthalpy import (
    ENTHALPY_CONSTANTS,
    enthalpy232_or56,
    enthalpy272_or150,
    enthalpy281_or207,
    enthalpy286_or69,
    fe_enthalpy_hot_or_cold,
)

SIO2_AL2O3_RATIO_BF_GRADE = 3
SIO2_AL2O3_RATIO_DR_GRADE = 2 / 1.6
FEO_SLAG_FRACTION = 0
SLAG_MASS_FRACTION = 0.075
CAO_SIO2_RATIO = 42.47 / (33.78 + 13.11)
HEAT_LOSSES_KWH = 0
J_TO_KWH_DIVISOR = 3600


# Rows 13-88: ESF mass/slag balance for one pellet grade.
# @param cContentOfHotMetal Model Inputs & Outputs!B31/B56 (Carbon Content of Hot Metal, default 0.04)
def compute_esf_mass_balance(
    dri_composition: Any, sio2_al2o3_ratio: float, c_content_of_hot_metal: float
) -> Any:
    """Port of computeEsfMassBalance; source line 56. See module source reference."""
    basis = 1000
    mass_fe_in = basis * dri_composition["feFractionDri"]
    mass_fe_o_in = basis * dri_composition["feOFractionDri"]
    mass_gangue_in = basis * dri_composition["gangueFractionDri"]
    mass_sio2_gangue = (mass_gangue_in / (sio2_al2o3_ratio + 1)) * sio2_al2o3_ratio
    mass_al2o3_gangue = mass_gangue_in / (sio2_al2o3_ratio + 1)
    si_fraction = 0.004
    fe_fraction_hm = hot_metal_fe_fraction(c_content_of_hot_metal, si_fraction)
    total_fe_input = mass_fe_in + ((mass_fe_o_in * MW["fe"]) / MW["feo"])
    slag_multiplier = (1 + CAO_SIO2_RATIO) / ((1 - FEO_SLAG_FRACTION) - SLAG_MASS_FRACTION)
    # // D37/D38 always evaluate to 0 since FEO_SLAG_FRACTION is 0 : kept for traceability, not simplified away.
    feo_slag_term1 = ((FEO_SLAG_FRACTION * (MW["fe"] / MW["feo"])) * slag_multiplier) * (
        mass_al2o3_gangue + mass_sio2_gangue
    )
    feo_slag_term2 = (
        (((FEO_SLAG_FRACTION * (MW["fe"] / MW["feo"])) * slag_multiplier) * si_fraction)
        * MW["sio2"]
    ) / MW["co"]
    mass_basis_denominator = fe_fraction_hm - feo_slag_term2
    mass_basis_dri = (total_fe_input - feo_slag_term1) / mass_basis_denominator
    dri_feed_mass = (basis / mass_basis_dri) * 1000
    mass_fe_hm = dri_feed_mass * dri_composition["feFractionDri"]
    mass_fe_o_residual = dri_feed_mass * dri_composition["feOFractionDri"]
    mass_gangue_hm = dri_feed_mass * dri_composition["gangueFractionDri"]
    mass_c_dri = dri_feed_mass * dri_composition["cFractionDri"]
    mass_sio2_from_hm = (mass_gangue_hm / (sio2_al2o3_ratio + 1)) * sio2_al2o3_ratio
    mass_al2o3_from_hm = mass_gangue_hm / (sio2_al2o3_ratio + 1)
    mass_c_hm = c_content_of_hot_metal * 1000
    mass_si_hm = si_fraction * 1000
    mass_fe_in_hm = fe_fraction_hm * 1000
    fe_deficit = mass_fe_in_hm - mass_fe_hm
    moles_fe_deficit = fe_deficit / MW["fe"]
    mass_fe_o_reduced_for_closure = moles_fe_deficit * MW["feo"]
    moles_si_in_hm = mass_si_hm / MW["co"]
    moles_sio2_reduced = moles_si_in_hm * 1
    mass_sio2_reduced = moles_sio2_reduced * MW["sio2"]
    mass_sio2_remaining = mass_sio2_from_hm - mass_sio2_reduced
    moles_o_for_carbon = moles_fe_deficit + (moles_sio2_reduced * 2)
    mass_carbon_for_reduction = moles_o_for_carbon * MW["c"]
    mass_carbon_adjustment = mass_c_hm - mass_c_dri
    mass_carbon_total = mass_carbon_for_reduction + mass_carbon_adjustment
    mass_co_gas = moles_o_for_carbon * MW["co"]
    mass_slag_cao_linked = CAO_SIO2_RATIO * (mass_sio2_remaining + mass_al2o3_from_hm)
    mass_slag_total = ((mass_sio2_remaining + mass_al2o3_from_hm) + mass_slag_cao_linked) / (
        (1 - SLAG_MASS_FRACTION) - FEO_SLAG_FRACTION
    )
    mass_slag_al2o3_linked = SLAG_MASS_FRACTION * mass_slag_total
    flux_ratio = 56 / 40
    mass_flux_base = mass_slag_al2o3_linked
    mass_flux_scaled = mass_flux_base * flux_ratio
    mass_flux_total = mass_flux_base + mass_flux_scaled
    mass_slag_net = mass_slag_cao_linked - mass_flux_scaled
    return {
        "massFeIn": mass_fe_in,
        "massFeOIn": mass_fe_o_in,
        "massGangueIn": mass_gangue_in,
        "massDriBasis": dri_feed_mass,
        "massFeHm": mass_fe_hm,
        "massFeOResidual": mass_fe_o_residual,
        "massGangueHm": mass_gangue_hm,
        "massCDri": mass_c_dri,
        "massSio2FromHm": mass_sio2_from_hm,
        "massAl2o3FromHm": mass_al2o3_from_hm,
        "massCHm": mass_c_hm,
        "massSiHm": mass_si_hm,
        "massFeInHm": mass_fe_in_hm,
        "massFeOReducedForClosure": mass_fe_o_reduced_for_closure,
        "massSio2Remaining": mass_sio2_remaining,
        "massCarbonTotal": mass_carbon_total,
        "massCoGas": mass_co_gas,
        "massSlagCaoLinked": mass_slag_cao_linked,
        "massSlagAl2o3Linked": mass_slag_al2o3_linked,
        "massFluxTotal": mass_flux_total,
        "massSlagNet": mass_slag_net,
    }


# Sheet '14. Enthalpy Calculations'!J24/J25 : slag density-linked enthalpy factors, input-invariant.
SLAG_ENTHALPY_DENSITY_FACTOR_BF = -11.77673846799326
SLAG_ENTHALPY_DENSITY_FACTOR_DR = -11.883781904418194


# Rows 110-139: enthalpy balance for one pellet grade, given its own mass
# balance and the shared (both-grade) enthalpy-per-mole scalars.
# @param esfDriFeedTemp Model Inputs & Outputs!B54 : selects which of the two
# Hot/Cold enthalpy branches to use for this ESF instance.
# @param eafDriFeedTemp Model Inputs & Outputs!B62 : this, NOT B54, drives the
# actual evaluation temperature (873K/298K) inside the 'Hot' branch : a
# workbook cross-wiring quirk preserved verbatim (see sheet14-enthalpy.ts).
def compute_esf_energy_balance(
    mass: Any,
    slag_enthalpy_density_factor: float,
    esf_dri_feed_temp: Any,
    eaf_dri_feed_temp: Any,
    corrected: bool = False,
) -> float:
    """Port of computeEsfEnergyBalance; source line 158. See module source reference."""
    enthalpy_feed_temp = esf_dri_feed_temp if corrected else eaf_dri_feed_temp
    fe_enthalpy = (
        fe_enthalpy_hot_or_cold(enthalpy_feed_temp)
        if (esf_dri_feed_temp == "Hot")
        else ENTHALPY_CONSTANTS["c113"]
    )
    feo_enthalpy = (
        enthalpy272_or150(enthalpy_feed_temp)
        if (esf_dri_feed_temp == "Hot")
        else ENTHALPY_CONSTANTS["c150"]
    )
    sio2_enthalpy = (
        enthalpy281_or207(enthalpy_feed_temp)
        if (esf_dri_feed_temp == "Hot")
        else ENTHALPY_CONSTANTS["c207"]
    )
    al2o3_enthalpy = (
        enthalpy232_or56(enthalpy_feed_temp)
        if (esf_dri_feed_temp == "Hot")
        else ENTHALPY_CONSTANTS["c56"]
    )
    c_enthalpy = (
        enthalpy286_or69(enthalpy_feed_temp)
        if (esf_dri_feed_temp == "Hot")
        else ENTHALPY_CONSTANTS["c69"]
    )
    input_enthalpy = (
        (
            (
                (
                    (
                        (
                            (fe_enthalpy * (mass["massFeHm"] / MW["fe"]))
                            + (feo_enthalpy * (mass["massFeOResidual"] / MW["feo"]))
                        )
                        + (sio2_enthalpy * (mass["massSio2FromHm"] / MW["sio2"]))
                    )
                    + (al2o3_enthalpy * (mass["massAl2o3FromHm"] / MW["al2o3"]))
                )
                + (c_enthalpy * (mass["massCDri"] / MW["c"]))
            )
            + (ENTHALPY_CONSTANTS["c93"] * (mass["massSlagCaoLinked"] / 56))
        )
        + (ENTHALPY_CONSTANTS["c181"] * (mass["massSlagAl2o3Linked"] / MW["mgo"]))
    ) + (ENTHALPY_CONSTANTS["c69"] * (mass["massCarbonTotal"] / MW["c"]))
    output_enthalpy = (
        (
            (ENTHALPY_CONSTANTS["c305"] * (mass["massFeInHm"] / MW["fe"]))
            + (ENTHALPY_CONSTANTS["c310"] * (mass["massCHm"] / MW["c"]))
        )
        + (ENTHALPY_CONSTANTS["c378"] * (mass["massSiHm"] / 28))
    ) + (ENTHALPY_CONSTANTS["c315"] * (mass["massCoGas"] / MW["co"]))
    # // G125: SUM(F125:F129) * J24(or J25) * 1000, where F125=D64(~0 closure check),
    # // F126=D70, F127=D50, F128=D82, F129=D88.
    sum_f125_to129 = (
        ((0 + mass["massSio2Remaining"]) + mass["massAl2o3FromHm"]) + mass["massSlagCaoLinked"]
    ) + mass["massSlagAl2o3Linked"]
    g125 = (sum_f125_to129 * slag_enthalpy_density_factor) * 1000
    total_output_enthalpy = output_enthalpy + g125
    net_enthalpy = total_output_enthalpy - input_enthalpy
    kwh_per_thm = net_enthalpy / J_TO_KWH_DIVISOR
    return float(kwh_per_thm + HEAT_LOSSES_KWH)
