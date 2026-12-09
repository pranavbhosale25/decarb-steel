"""Calculations ported from decarbsteel-web/src/engine/sheets/sheet12-eafMassEnergyBalance.ts.

All original arithmetic, assumptions, and workbook references are preserved.
Internal record keys follow the source for numerical conformance.
"""

from __future__ import annotations

from typing import Any

from ..constants.molecular_weights import MW
from .sheet14_enthalpy import (
    ENTHALPY_CONSTANTS,
    enthalpy232_or56,
    enthalpy272_or150,
    enthalpy281_or207,
    enthalpy286_or69,
    fe_enthalpy_hot_or_cold,
)

J_TO_KWH_DIVISOR = 3600
ELECTRICITY_TARGET_SCRAP_KWH = 470
MJ_PER_MMBTU = 1055
CH4_LHV = 50
CAO_MGO_RATIO = 56 / 40


# Rows 51-118 pattern: slag mass/composition + doloma/lime flux, shared verbatim across all 4 blocks.
def compute_slag_and_flux(mass_sio2: float, mass_al2o3: float, basicity: float) -> Any:
    """Port of computeSlagAndFlux; source line 30. See module source reference."""
    mass_cao = basicity * (mass_sio2 + mass_al2o3)
    mass_slag = ((mass_sio2 + mass_al2o3) + mass_cao) / ((1 - 0.3) - 0.12)
    mass_mgo_slag = 0.12 * mass_slag
    mass_feo_slag = 0.3 * mass_slag
    mass_cao_doloma = mass_mgo_slag * CAO_MGO_RATIO
    mass_doloma = mass_mgo_slag + mass_cao_doloma
    mass_lime = mass_cao - mass_cao_doloma
    mass_flux = mass_doloma + mass_lime
    return {
        "massCao": mass_cao,
        "massSlag": mass_slag,
        "massMgoSlag": mass_mgo_slag,
        "massFeoSlag": mass_feo_slag,
        "massDoloma": mass_doloma,
        "massLime": mass_lime,
        "massFlux": mass_flux,
    }


# Fe oxidized to make up whatever FeO the slag needs beyond what the primary
# charge already contributes (0 for Scrap/HM/Pig : none of those carry FeO in;
# DRI does, via its own feOFractionDri).
def compute_fe_to_feo_consumption(mass_feo_slag_target: float, existing_feo_mass: Any = 0) -> Any:
    """Port of computeFeToFeoConsumption; source line 47. See module source reference."""
    addl_mass_feo_needed = mass_feo_slag_target - existing_feo_mass
    moles_fe_to_feo = addl_mass_feo_needed / MW["feo"]
    mass_fe_to_feo = moles_fe_to_feo * MW["fe"]
    moles_o2_to_feo = moles_fe_to_feo * 0.5
    return {
        "molesFeToFeo": moles_fe_to_feo,
        "massFeToFeo": mass_fe_to_feo,
        "molesO2ToFeo": moles_o2_to_feo,
    }


def nm3_from_moles(moles: float) -> float:
    """Port of nm3FromMoles; source line 55. See module source reference."""
    return float((((moles * 8.314) * 273.15) / 101325) * 1000)


# // --------------------------------------------------------------------------
# // Scrap-only block (rows 44-151)
# // --------------------------------------------------------------------------
def steel_c_mass(pct_c_in_steel: float) -> float:
    """Carbon retained in 1 tonne of steel (kg), workbook D8 = D4*D5."""
    return 1000 * pct_c_in_steel


def steel_product_enthalpy(pct_c_in_steel: float) -> float:
    """Enthalpy of 1 tonne of tapped steel (kJ) from D7 and D8, shared by all EAF blocks.

    Port of steelProductEnthalpy. Earlier versions pinned D7/D8 at 999/1 kg (TS-002).
    """
    return float(
        (ENTHALPY_CONSTANTS["c364"] * ((1000 * (1 - pct_c_in_steel)) / MW["fe"]))
        + (ENTHALPY_CONSTANTS["c371"] * (steel_c_mass(pct_c_in_steel) / MW["c"]))
    )


def compute_eaf_scrap_only(
    fe_fraction_scrap: float,
    sio2_fraction_scrap: float,
    pct_c_in_steel: float,
    ng_quantity_mmbtu: float,
    corrected: bool = False,
) -> Any:
    """Port of computeEafScrapOnly; source line 89. See module source reference."""
    basis = 1000
    mass_sio2_scrap = basis * sio2_fraction_scrap
    basicity = 1.5
    slag = compute_slag_and_flux(mass_sio2_scrap, 0, basicity)
    fe_to_feo = compute_fe_to_feo_consumption(slag["massFeoSlag"])
    mass_fe_from_scrap = (basis * fe_fraction_scrap) - fe_to_feo["massFeToFeo"]
    mass_steel_from_scrap = mass_fe_from_scrap / (1 - pct_c_in_steel)
    mass_scrap_per_tls = (basis / mass_steel_from_scrap) * 1000
    # // Recompute the slag/flux section a second time "per tLS" (D71-D118) : algebraically
    # // identical shape to the per-tscrap section above, just driven by massScrapPerTls.
    mass_sio2_scrap_tls = mass_scrap_per_tls * sio2_fraction_scrap
    per_tls = compute_slag_and_flux(mass_sio2_scrap_tls, 0, basicity)
    fe_to_feo_tls = compute_fe_to_feo_consumption(per_tls["massFeoSlag"])
    # // Carbon/O2 balance (rows 88-101)
    mass_c_ng = ((ng_quantity_mmbtu * MJ_PER_MMBTU) / CH4_LHV) * (MW["c"] / MW["ch4"])
    total_c_target = 30
    # D91 = D90 does not subtract natural-gas carbon (WB-011); corrected-v1 does.
    mass_injected_carbon = max(0, total_c_target - mass_c_ng) if corrected else total_c_target
    moles_c_ng = mass_c_ng / MW["c"]
    moles_o2_ng = moles_c_ng
    moles_co2_ng = moles_c_ng
    moles_c_injected = (mass_injected_carbon - (basis * pct_c_in_steel)) / MW["c"]
    moles_o2_injected = moles_c_injected * 0.5
    moles_co_injected = moles_c_injected
    total_moles_o2 = (moles_o2_ng + moles_o2_injected) + fe_to_feo_tls["molesO2ToFeo"]
    nm3_o2_per_tls = nm3_from_moles(total_moles_o2)
    mass_co_from_injected_carbon_per_tls = moles_co_injected * MW["co"]
    # // Energy balance (rows 122-146) : all species at 298K except steel product at 1873.15K.
    mass_fe_scrap_tls = mass_scrap_per_tls * fe_fraction_scrap
    input_enthalpy = (
        (
            (
                (
                    (ENTHALPY_CONSTANTS["c113"] * (mass_fe_scrap_tls / MW["fe"]))
                    + (ENTHALPY_CONSTANTS["c207"] * (mass_sio2_scrap_tls / MW["sio2"]))
                )
                + (ENTHALPY_CONSTANTS["c93"] * (per_tls["massCao"] / MW["cao"]))
            )
            + (ENTHALPY_CONSTANTS["c181"] * (per_tls["massMgoSlag"] / MW["mgo"]))
        )
        + (ENTHALPY_CONSTANTS["c220"] * total_moles_o2)
    ) + (ENTHALPY_CONSTANTS["c69"] * (moles_c_ng + moles_c_injected))
    output_enthalpy_steel = steel_product_enthalpy(pct_c_in_steel)
    # // G136 = SUM(F136:F140)*J7*1000, where F136:F140 = [FeO, SiO2, Al2O3(=0), CaO, MgO] masses,
    # // i.e. J7 * total slag mass (D80) : an Excel array-broadcast formula, not just the FeO term.
    g136 = per_tls["massSlag"] * (-8.35401374434514)
    output_enthalpy_off_gas = (ENTHALPY_CONSTANTS["c322"] * moles_co_injected) + (
        ENTHALPY_CONSTANTS["c327"] * moles_co2_ng
    )
    total_output_enthalpy = (output_enthalpy_steel + (g136 * 1000)) + output_enthalpy_off_gas
    net_energy_kj = total_output_enthalpy - input_enthalpy
    electricity_kwh_per_tls = net_energy_kj / J_TO_KWH_DIVISOR
    heat_losses_absolute = ELECTRICITY_TARGET_SCRAP_KWH - electricity_kwh_per_tls
    final_electricity = electricity_kwh_per_tls + heat_losses_absolute
    return {
        "block": {
            "massPrimaryPerTls": 0,
            "massScrapPerTls": mass_scrap_per_tls,
            "electricityKwhPerTls": final_electricity,
            "totalMolesO2PerTls": total_moles_o2,
            "nm3O2PerTls": nm3_o2_per_tls,
            "massCoFromPrimaryPerTls": 0,
            "massCoFromInjectedCarbonPerTls": mass_co_from_injected_carbon_per_tls,
            "massInjectedCarbonPerTls": mass_injected_carbon,
            "massDolomaPerTls": per_tls["massDoloma"],
            "massLimePerTls": per_tls["massLime"],
        },
        "heatLossesAbsolute": heat_losses_absolute,
    }


# // --------------------------------------------------------------------------
# // DRI-direct block (rows 155-296, "EAF Fed with DRI Directly (No ESF)")
# // --------------------------------------------------------------------------
def compute_eaf_dri_direct(
    dri: Any,
    sio2_al2o3_ratio_dri: float,
    dri_share: float,
    fe_fraction_scrap: float,
    sio2_fraction_scrap: float,
    pct_c_in_steel: float,
    ng_quantity_mmbtu: float,
    eaf_dri_feed_temp: Any,
    heat_losses_absolute: float,
    corrected: bool = False,
) -> Any:
    """Port of computeEafDriDirect; source line 182. See module source reference."""
    basicity = 1.5

    def iron_and_slag_balance(basis_dri: float) -> Any:
        """Port of ironAndSlagBalance; source line 195. See module source reference."""
        mass_gangue = basis_dri * dri["gangueFractionDri"]
        mass_sio2_dri = (mass_gangue / (sio2_al2o3_ratio_dri + 1)) * sio2_al2o3_ratio_dri
        mass_al2o3_dri = mass_gangue / (sio2_al2o3_ratio_dri + 1)
        return {"massSio2Dri": mass_sio2_dri, "massAl2o3Dri": mass_al2o3_dri}

    # // --- relative-to-1-ton-DRI section (rows 158-192) ---
    basis = 1000
    mass_scrap_from_basis = (basis - (dri_share * basis)) / dri_share
    _unpacked_4 = iron_and_slag_balance(basis)
    mass_sio2_dri = _unpacked_4["massSio2Dri"]
    mass_al2o3_dri = _unpacked_4["massAl2o3Dri"]
    mass_sio2_scrap = mass_scrap_from_basis * sio2_fraction_scrap
    slag = compute_slag_and_flux((mass_sio2_dri + mass_sio2_scrap), mass_al2o3_dri, basicity)
    mass_feo_dri = basis * dri["feOFractionDri"]
    fe_to_feo = compute_fe_to_feo_consumption(slag["massFeoSlag"], mass_feo_dri)
    mass_fe_dri = (basis * dri["feFractionDri"]) - fe_to_feo["massFeToFeo"]
    mass_fe_scrap = mass_scrap_from_basis * fe_fraction_scrap
    mass_steel = (mass_fe_dri + mass_fe_scrap) / (1 - pct_c_in_steel)
    mass_dri_per_tls = (basis / mass_steel) * 1000
    mass_scrap_per_tls = (mass_scrap_from_basis / mass_steel) * 1000
    # // --- per-tLS section (rows 198-242) ---
    _unpacked_5 = iron_and_slag_balance(mass_dri_per_tls)
    mass_sio2_dri_tls = _unpacked_5["massSio2Dri"]
    mass_al2o3_dri_tls = _unpacked_5["massAl2o3Dri"]
    mass_sio2_scrap_tls = mass_scrap_per_tls * sio2_fraction_scrap
    slag_tls = compute_slag_and_flux(
        (mass_sio2_dri_tls + mass_sio2_scrap_tls), mass_al2o3_dri_tls, basicity
    )
    mass_feo_dri_tls = mass_dri_per_tls * dri["feOFractionDri"]
    fe_to_feo_tls = compute_fe_to_feo_consumption(slag_tls["massFeoSlag"], mass_feo_dri_tls)
    # // Carbon/O2 balance (rows 223-242)
    mass_c_dri_tls = mass_dri_per_tls * dri["cFractionDri"]
    mass_c_ng = ((ng_quantity_mmbtu * MJ_PER_MMBTU) / CH4_LHV) * (MW["c"] / MW["ch4"])
    total_c_target = 30
    mass_injected_carbon = max(
        0, (total_c_target - mass_c_dri_tls - (mass_c_ng if corrected else 0))
    )
    moles_c_ng = mass_c_ng / MW["c"]
    moles_o2_ng = moles_c_ng
    moles_co2_ng = moles_c_ng
    # D223 is a typed-in 1 kg in the workbook (WB-011); corrected-v1 uses B26.
    mass_c_steel = steel_c_mass(pct_c_in_steel) if corrected else 1
    moles_c_dri_blown_out = (mass_c_dri_tls - mass_c_steel) / MW["c"]
    moles_o2_dri = moles_c_dri_blown_out * 0.5
    moles_co_dri = moles_c_dri_blown_out
    mass_co_dri = moles_co_dri * MW["co"]
    moles_c_injected = mass_injected_carbon / MW["c"]
    moles_o2_injected = moles_c_injected * 0.5
    moles_co_injected = moles_c_injected
    mass_co_injected = moles_co_injected * MW["co"]
    total_moles_o2 = (
        (moles_o2_ng + moles_o2_injected) + fe_to_feo_tls["molesO2ToFeo"]
    ) + moles_o2_dri
    nm3_o2_per_tls = nm3_from_moles(total_moles_o2)
    # // the DR-grade instance instead reads 'I273' = totalMolesO2PerTls * MW.o2, a workbook quirk : see EafBlockResult.)
    # // Energy balance (rows 264-296)
    fe_enthalpy = fe_enthalpy_hot_or_cold(eaf_dri_feed_temp)
    feo_enthalpy = enthalpy272_or150(eaf_dri_feed_temp)
    c_enthalpy_dri = enthalpy286_or69(eaf_dri_feed_temp)
    sio2_enthalpy = enthalpy281_or207(eaf_dri_feed_temp)
    al2o3_enthalpy = enthalpy232_or56(eaf_dri_feed_temp)
    mass_fe_scrap_tls = mass_scrap_per_tls * fe_fraction_scrap
    input_enthalpy = (
        (
            (
                (
                    (
                        (
                            (
                                (
                                    (
                                        (
                                            fe_enthalpy
                                            * ((mass_dri_per_tls * dri["feFractionDri"]) / MW["fe"])
                                        )
                                        + (feo_enthalpy * (mass_feo_dri_tls / MW["feo"]))
                                    )
                                    + (c_enthalpy_dri * (mass_c_dri_tls / MW["c"]))
                                )
                                + (sio2_enthalpy * (mass_sio2_dri_tls / MW["sio2"]))
                            )
                            + (al2o3_enthalpy * (mass_al2o3_dri_tls / MW["al2o3"]))
                        )
                        + (ENTHALPY_CONSTANTS["c113"] * (mass_fe_scrap_tls / MW["fe"]))
                    )
                    + (ENTHALPY_CONSTANTS["c207"] * (mass_sio2_scrap_tls / MW["sio2"]))
                )
                + (ENTHALPY_CONSTANTS["c93"] * (slag_tls["massCao"] / MW["cao"]))
            )
            + (ENTHALPY_CONSTANTS["c181"] * (slag_tls["massMgoSlag"] / MW["mgo"]))
        )
        + (ENTHALPY_CONSTANTS["c220"] * total_moles_o2)
    ) + (ENTHALPY_CONSTANTS["c69"] * ((mass_c_ng + mass_injected_carbon) / MW["c"]))
    output_enthalpy_steel = steel_product_enthalpy(pct_c_in_steel)
    # // G281 = SUM(F281:F285)*J14*1000 = slagTls.massSlag * J14 * 1000 (array-broadcast, see Scrap-only note).
    g281 = slag_tls["massSlag"] * (-8.377283654515315)
    # G286 omits DRI-carbon CO enthalpy (WB-011); corrected-v1 includes it.
    output_enthalpy_off_gas = (
        ENTHALPY_CONSTANTS["c322"] * (moles_co_injected + (moles_co_dri if corrected else 0))
    ) + (ENTHALPY_CONSTANTS["c327"] * moles_co2_ng)
    total_output_enthalpy = (output_enthalpy_steel + (g281 * 1000)) + output_enthalpy_off_gas
    net_energy_kj = total_output_enthalpy - input_enthalpy
    electricity_kwh_per_tls = net_energy_kj / J_TO_KWH_DIVISOR
    final_electricity = electricity_kwh_per_tls + heat_losses_absolute
    return {
        "massPrimaryPerTls": mass_dri_per_tls,
        "massScrapPerTls": mass_scrap_per_tls,
        "electricityKwhPerTls": final_electricity,
        "totalMolesO2PerTls": total_moles_o2,
        "nm3O2PerTls": nm3_o2_per_tls,
        "massCoFromPrimaryPerTls": mass_co_dri,
        "massCoFromInjectedCarbonPerTls": mass_co_injected,
        "massInjectedCarbonPerTls": mass_injected_carbon,
        "massDolomaPerTls": slag_tls["massDoloma"],
        "massLimePerTls": slag_tls["massLime"],
    }


# // --------------------------------------------------------------------------
# // Hot-Metal-from-ESF (rows 299-425) and Pig-Iron (rows 428-554) blocks :
# // structurally identical (Si-based primary charge, no gangue/Al2O3, no
# // incoming FeO), differing only in their share-ratio input, NG quantity,
# // and slag-density factor. HM-from-ESF uses B58 (%HM in EAF) and 0 NG
# // (D356 always evaluates to 0 in the workbook); Pig-Iron uses B65 (%pig
# // iron in EAF) and the standard 0.44 MMBtu/tLS NG quantity.
# // --------------------------------------------------------------------------
def compute_eaf_hot_metal_like(
    fe_fraction_primary: float,
    c_fraction_primary: float,
    si_fraction_primary: float,
    share: float,
    fe_fraction_scrap: float,
    sio2_fraction_scrap: float,
    pct_c_in_steel: float,
    ng_quantity_mmbtu: float,
    slag_density_factor: float,
    heat_losses_absolute: float,
    primary_charged_molten: bool,
    corrected: bool = False,
) -> Any:
    """Port of computeEafHotMetalLike; source line 307. See module source reference."""
    basicity = 1.5

    def si_and_slag_balance(basis_primary: float) -> Any:
        """Port of siAndSlagBalance; source line 325. See module source reference."""
        mass_si_primary = basis_primary * si_fraction_primary
        moles_si_primary = mass_si_primary / MW["si"]
        mass_sio2_primary = moles_si_primary * MW["sio2"]
        return {
            "massSiPrimary": mass_si_primary,
            "molesSiPrimary": moles_si_primary,
            "massSio2Primary": mass_sio2_primary,
        }

    # // --- relative-to-1-ton-primary section ---
    basis = 1000
    mass_scrap_from_basis = (basis - (share * basis)) / share
    _unpacked_6 = si_and_slag_balance(basis)
    mass_sio2_primary = _unpacked_6["massSio2Primary"]
    mass_sio2_scrap = mass_scrap_from_basis * sio2_fraction_scrap
    slag = compute_slag_and_flux((mass_sio2_primary + mass_sio2_scrap), 0, basicity)
    fe_to_feo = compute_fe_to_feo_consumption(slag["massFeoSlag"])
    mass_fe_primary = (basis * fe_fraction_primary) - fe_to_feo["massFeToFeo"]
    mass_fe_scrap = mass_scrap_from_basis * fe_fraction_scrap
    mass_steel = (mass_fe_primary + mass_fe_scrap) / (1 - pct_c_in_steel)
    mass_primary_per_tls = (basis / mass_steel) * 1000
    mass_scrap_per_tls = (mass_scrap_from_basis / mass_steel) * 1000
    # // --- per-tLS section ---
    _unpacked_7 = si_and_slag_balance(mass_primary_per_tls)
    moles_si_primary_tls = _unpacked_7["molesSiPrimary"]
    mass_sio2_primary_tls = _unpacked_7["massSio2Primary"]
    mass_sio2_scrap_tls = mass_scrap_per_tls * sio2_fraction_scrap
    slag_tls = compute_slag_and_flux((mass_sio2_primary_tls + mass_sio2_scrap_tls), 0, basicity)
    fe_to_feo_tls = compute_fe_to_feo_consumption(slag_tls["massFeoSlag"])
    # // Carbon/O2 balance
    mass_c_primary_tls = mass_primary_per_tls * c_fraction_primary
    mass_c_ng = ((ng_quantity_mmbtu * MJ_PER_MMBTU) / CH4_LHV) * (MW["c"] / MW["ch4"])
    total_c_target = 30
    mass_injected_carbon = max(
        0, (total_c_target - mass_c_primary_tls - (mass_c_ng if corrected else 0))
    )
    moles_c_ng = mass_c_ng / MW["c"]
    moles_o2_ng = moles_c_ng
    moles_co2_ng = moles_c_ng
    moles_c_primary_blown_out = (mass_c_primary_tls - steel_c_mass(pct_c_in_steel)) / MW["c"]
    moles_o2_primary = moles_c_primary_blown_out * 0.5
    moles_co_primary = moles_c_primary_blown_out
    moles_c_injected = mass_injected_carbon / MW["c"]
    moles_o2_injected = moles_c_injected * 0.5
    moles_co_injected = moles_c_injected
    moles_o2_si_formation = moles_si_primary_tls
    total_moles_o2 = (
        ((moles_o2_si_formation + fe_to_feo_tls["molesO2ToFeo"]) + moles_o2_ng) + moles_o2_primary
    ) + moles_o2_injected
    nm3_o2_per_tls = nm3_from_moles(total_moles_o2)
    mass_co_from_primary_per_tls = moles_co_primary * MW["co"]
    mass_co_from_injected_carbon_per_tls = moles_co_injected * MW["co"]
    # // Energy balance : primary charge species at 1673K (ESF/BF melt temp), everything
    # // else (scrap, flux, O2, injected/NG carbon) at 298K.
    mass_fe_primary_tls = mass_primary_per_tls * fe_fraction_primary
    mass_fe_scrap_tls = mass_scrap_per_tls * fe_fraction_scrap
    primary_fe_enthalpy = (
        ENTHALPY_CONSTANTS["c305"] if primary_charged_molten else ENTHALPY_CONSTANTS["c113"]
    )
    primary_c_enthalpy = (
        ENTHALPY_CONSTANTS["c310"] if primary_charged_molten else ENTHALPY_CONSTANTS["c69"]
    )
    primary_si_enthalpy = (
        ENTHALPY_CONSTANTS["c378"] if primary_charged_molten else ENTHALPY_CONSTANTS["c225"]
    )
    input_enthalpy = (
        (
            (
                (
                    (
                        (
                            (
                                (primary_fe_enthalpy * (mass_fe_primary_tls / MW["fe"]))
                                + (primary_c_enthalpy * (mass_c_primary_tls / MW["c"]))
                            )
                            + (primary_si_enthalpy * moles_si_primary_tls)
                        )
                        + (ENTHALPY_CONSTANTS["c113"] * (mass_fe_scrap_tls / MW["fe"]))
                    )
                    + (ENTHALPY_CONSTANTS["c207"] * (mass_sio2_scrap_tls / MW["sio2"]))
                )
                + (ENTHALPY_CONSTANTS["c93"] * (slag_tls["massCao"] / MW["cao"]))
            )
            + (ENTHALPY_CONSTANTS["c181"] * (slag_tls["massMgoSlag"] / MW["mgo"]))
        )
        + (ENTHALPY_CONSTANTS["c220"] * total_moles_o2)
    ) + (ENTHALPY_CONSTANTS["c69"] * ((mass_c_ng + mass_injected_carbon) / MW["c"]))
    output_enthalpy_steel = steel_product_enthalpy(pct_c_in_steel)
    # // Slag enthalpy: SUM of all slag component masses * slagDensityFactor * 1000 (array-broadcast, as in the other blocks).
    g_slag = slag_tls["massSlag"] * slag_density_factor
    output_enthalpy_off_gas = (
        ENTHALPY_CONSTANTS["c322"] * (moles_co_injected + moles_co_primary)
    ) + (ENTHALPY_CONSTANTS["c327"] * moles_co2_ng)
    total_output_enthalpy = (output_enthalpy_steel + (g_slag * 1000)) + output_enthalpy_off_gas
    net_energy_kj = total_output_enthalpy - input_enthalpy
    electricity_kwh_per_tls = net_energy_kj / J_TO_KWH_DIVISOR
    final_electricity = max(0, (electricity_kwh_per_tls + heat_losses_absolute))
    return {
        "massPrimaryPerTls": mass_primary_per_tls,
        "massScrapPerTls": mass_scrap_per_tls,
        "electricityKwhPerTls": final_electricity,
        "totalMolesO2PerTls": total_moles_o2,
        "nm3O2PerTls": nm3_o2_per_tls,
        "massCoFromPrimaryPerTls": mass_co_from_primary_per_tls,
        "massCoFromInjectedCarbonPerTls": mass_co_from_injected_carbon_per_tls,
        "massInjectedCarbonPerTls": mass_injected_carbon,
        "massDolomaPerTls": slag_tls["massDoloma"],
        "massLimePerTls": slag_tls["massLime"],
    }


# // --------------------------------------------------------------------------
# // Orchestrator : ties all 4 blocks together, computing heat losses once
# // (from Scrap-only) and reusing it across the other three, exactly as the
# // workbook does (G293/G422/G551 all reference G148).
# // --------------------------------------------------------------------------
NG_QUANTITY_SCRAP = 0.44
NG_QUANTITY_DRI_DIRECT = 0.44
NG_QUANTITY_HM_FROM_ESF = 0
NG_QUANTITY_PIG_IRON = 0.44
# // J14 (DRI-direct's slag density factor, -8.377283654515315) is hardcoded inline in
# // computeEafDriDirect rather than threaded through as a parameter : see its g281 calc.
SLAG_DENSITY_FACTOR_HM = -8.354177922927029
SLAG_DENSITY_FACTOR_PIG = -8.354177922927029


def compute_eaf_blocks(inputs: Any, corrected: bool = False) -> Any:
    """Port of computeEafBlocks; source line 458. See module source reference."""
    _unpacked_8 = compute_eaf_scrap_only(
        inputs["feFractionScrap"],
        inputs["sio2FractionScrap"],
        inputs["pctCInSteel"],
        NG_QUANTITY_SCRAP,
        corrected,
    )
    scrap_only = _unpacked_8["block"]
    heat_losses_absolute = _unpacked_8["heatLossesAbsolute"]
    dri_direct_bf = compute_eaf_dri_direct(
        inputs["driBf"],
        3,
        inputs["eafDriShare"],
        inputs["feFractionScrap"],
        inputs["sio2FractionScrap"],
        inputs["pctCInSteel"],
        NG_QUANTITY_DRI_DIRECT,
        inputs["eafDriFeedTemp"],
        heat_losses_absolute,
        corrected,
    )
    dri_direct_dr = compute_eaf_dri_direct(
        inputs["driDr"],
        (2 / 1.6),
        inputs["eafDriShare"],
        inputs["feFractionScrap"],
        inputs["sio2FractionScrap"],
        inputs["pctCInSteel"],
        NG_QUANTITY_DRI_DIRECT,
        inputs["eafDriFeedTemp"],
        heat_losses_absolute,
        corrected,
    )
    hot_metal_from_esf = compute_eaf_hot_metal_like(
        inputs["feFractionHotMetal"],
        inputs["cContentOfHotMetal"],
        inputs["siContentOfHotMetal"],
        inputs["eafHmShare"],
        inputs["feFractionScrap"],
        inputs["sio2FractionScrap"],
        inputs["pctCInSteel"],
        NG_QUANTITY_HM_FROM_ESF,
        SLAG_DENSITY_FACTOR_HM,
        heat_losses_absolute,
        True,
        corrected,
    )
    pig_iron = compute_eaf_hot_metal_like(
        inputs["feFractionHotMetal"],
        inputs["cContentOfHotMetal"],
        inputs["siContentOfHotMetal"],
        inputs["eafPigIronShare"],
        inputs["feFractionScrap"],
        inputs["sio2FractionScrap"],
        inputs["pctCInSteel"],
        NG_QUANTITY_PIG_IRON,
        SLAG_DENSITY_FACTOR_PIG,
        heat_losses_absolute,
        False,
        corrected,
    )
    return {
        "scrapOnly": scrap_only,
        "driDirectBf": dri_direct_bf,
        "driDirectDr": dri_direct_dr,
        "hotMetalFromEsf": hot_metal_from_esf,
        "pigIron": pig_iron,
    }
