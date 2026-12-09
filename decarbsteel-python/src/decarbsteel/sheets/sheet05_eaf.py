"""Calculations ported from decarbsteel-web/src/engine/sheets/sheet05-eaf.ts.

All original arithmetic, assumptions, and workbook references are preserved.
Internal record keys follow the source for numerical conformance.
"""

from __future__ import annotations

from typing import Any

from ..constants.molecular_weights import MW
from .materials_cost_helper import rollup_materials

# // NG quantity is a fixed 0.44 MMBtu/tLS for every block except Hot-Metal-from-ESF
# // (always 0, D356 in the workbook). Its Scope1 (mass CO2 from NG-carbon combustion)
# // is therefore also a fixed constant wherever NG is used, independent of any
# // per-block mass balance : computed once here rather than threaded through sheet 12.
NG_QUANTITY_STANDARD = 0.44
MJ_PER_MMBTU = 1055
CH4_LHV = 50


def _mapped_1() -> Any:
    """Port of local expression; source line 33. See module source reference."""
    mass_c_ng = ((NG_QUANTITY_STANDARD * MJ_PER_MMBTU) / CH4_LHV) * (MW["c"] / MW["ch4"])
    moles_c_ng = mass_c_ng / MW["c"]
    return moles_c_ng * MW["co2"]


NG_SCOPE1_STANDARD = (_mapped_1)()
CO_TO_CO2_RATIO = MW["co2"] / MW["co"]


def electricity_terms(p: Any, green_electricity: bool) -> Any:
    """Port of electricityTerms; source line 41. See module source reference."""
    return {
        "price": (
            p["electricityGreenPrice"] if green_electricity else p["electricityConventionalPrice"]
        ),
        "scope2": (
            p["electricityGreenScope2"] if green_electricity else p["electricityConventionalScope2"]
        ),
    }


# Rows 8/33/133/215 : Electrodes, identical everywhere except Pig Iron's Scope1 quirk.
def electrodes_row(p: Any, scope1_factor: float) -> Any:
    """Port of electrodesRow; source line 49. See module source reference."""
    return {
        "quantity": 2,
        "price": p["electrodesPrice"],
        "scope1Factor": scope1_factor,
        "scope3Factor": (p["eafBofElectrodesScope3"] / 1000),
    }


# The 8-material table shared by every block's "constant" section (rows 16-23 / 50-57 /
# 60-67 / 142-149 / 224-232), differing only in oxygen quantity, NG quantity/Scope1
# eligibility, electrodes Scope1 factor, and the two carbon-derived Scope1 add-ons.
def common_materials_rollup(
    p: Any,
    block: Any,
    oxygen_nm3: float,
    ng_quantity_mmbtu: float,
    electrodes_scope1_factor: float,
    green_electricity: bool,
    lime_quantity_per_tls: float | None = None,
) -> Any:
    """Port of commonMaterialsRollup; source line 56. See module source reference."""
    if lime_quantity_per_tls is None:
        lime_quantity_per_tls = block["massLimePerTls"]
    elec = electricity_terms(p, green_electricity)
    rollup = rollup_materials(
        [
            {"quantity": oxygen_nm3, "price": p["oxygenPrice"], "scope3Factor": p["oxygenScope3"]},
            {
                "quantity": block["electricityKwhPerTls"],
                "price": elec["price"],
                "scope2Factor": elec["scope2"],
            },
            {
                "quantity": ng_quantity_mmbtu,
                "price": p["naturalGasPricePerMmbtu"],
                "scope3Factor": p["naturalGasScope3"],
            },
            electrodes_row(p, electrodes_scope1_factor),
            {
                "quantity": (block["massScrapPerTls"] / 1000),
                "price": p["scrapPrice"],
                "scope3Factor": p["scrapScope3"],
            },
            {
                "quantity": ((block["massInjectedCarbonPerTls"] / 0.806) / 1000),
                "price": p["coalPrice"],
                "scope3Factor": p["coalScope3"],
            },
            {
                "quantity": (block["massDolomaPerTls"] / 1000),
                "price": p["burntDolomaPrice"],
                "scope3Factor": p["burntDolomaScope3"],
            },
            {
                "quantity": (lime_quantity_per_tls / 1000),
                "price": p["burntLimePrice"],
                "scope3Factor": p["burntLimeScope3"],
            },
        ]
    )
    ng_scope1 = NG_SCOPE1_STANDARD if (ng_quantity_mmbtu > 0) else 0
    rollup["scope1"] += (ng_scope1 + (block["massCoFromPrimaryPerTls"] * CO_TO_CO2_RATIO)) + (
        block["massCoFromInjectedCarbonPerTls"] * CO_TO_CO2_RATIO
    )
    return rollup


# // --------------------------------------------------------------------------
# // Scrap-only (rows 5-24)
# // --------------------------------------------------------------------------
# Row 24 ('Total').
def electrodes_scope1_factor(p: Any, corrected: bool) -> float:
    """Electrodes Scope 1 factor: workbook E8 = B97/1000 (WB-005); corrected-v1 uses B110."""
    return float(p["eafBofElectrodesScope1"] if corrected else p["electrodesPrice"] / 1000)


def compute_eaf_scrap_cost_emissions(
    p: Any, block: Any, green_electricity: bool, corrected: bool = False
) -> Any:
    """Port of computeEafScrapCostEmissions; source line 92. See module source reference."""
    return common_materials_rollup(
        p,
        block,
        block["nm3O2PerTls"],
        NG_QUANTITY_STANDARD,
        electrodes_scope1_factor(p, corrected),
        green_electricity,
    )


# // --------------------------------------------------------------------------
# // DRI-direct (rows 27-124)
# // --------------------------------------------------------------------------
# Rows 58/68 ('Total', "constant across all with DRI in feed").
def compute_eaf_dri_common_cost_emissions(
    p: Any,
    grade: Any,
    block: Any,
    green_electricity: bool,
    corrected: bool = False,
) -> Any:
    """Port of computeEafDriCommonCostEmissions; source line 106. See module source reference."""
    # WB-003: the workbook's DR-grade oxygen reads I273 = moles O2 x 32 (kg, not Nm3).
    oxygen_nm3 = (
        block["nm3O2PerTls"]
        if (corrected or grade == "BF-Grade")
        else (block["totalMolesO2PerTls"] * MW["o2"])
    )
    return common_materials_rollup(
        p,
        block,
        oxygen_nm3,
        NG_QUANTITY_STANDARD,
        electrodes_scope1_factor(p, corrected),
        green_electricity,
    )


# Rows 90/93/96/99/102/105 (BF-grade) or 109/112/115/118/121/124 (DR-grade) : one per DRI variant.
def compute_eaf_dri_variant_cost_emissions(
    common: Any, mass_primary_per_tls: float, dri_variant: Any
) -> Any:
    """Port of computeEafDriVariantCostEmissions; source line 119. See module source reference."""
    dri_qty_tons = mass_primary_per_tls / 1000
    return {
        "variableCost": (common["variableCost"] + (dri_qty_tons * dri_variant["variableCost"])),
        "scope1": (common["scope1"] + (dri_qty_tons * dri_variant["scope1"])),
        "scope2": (common["scope2"] + (dri_qty_tons * dri_variant["scope2"])),
        "scope3": (common["scope3"] + (dri_qty_tons * dri_variant["scope3"])),
    }


# // --------------------------------------------------------------------------
# // Hot-Metal-from-ESF (rows 127-207) : same shape as DRI-direct, but fed by an
# // ESF-blended DRI variant (sheet 3) instead of sheet 2's DRI-direct variant,
# // and with NG quantity fixed at 0 (D132/C132 always 0 in the workbook).
# // --------------------------------------------------------------------------
# Row 150 ('Total', "constant across all with Hot Metal in feed from ESF").
def compute_eaf_hot_metal_common_cost_emissions(
    p: Any, block: Any, green_electricity: bool, corrected: bool = False
) -> Any:
    """Port of computeEafHotMetalCommonCostEmissions; source line 140. See module source reference."""
    electrodes_scope1 = electrodes_scope1_factor(p, corrected)
    # WB-006: the workbook's Burnt Lime row reads lime + doloma (D390); corrected-v1 uses lime (D389).
    lime_quirk_flux_total = (
        block["massLimePerTls"]
        if corrected
        else block["massDolomaPerTls"] + block["massLimePerTls"]
    )
    return common_materials_rollup(
        p,
        block,
        block["nm3O2PerTls"],
        0,
        electrodes_scope1,
        green_electricity,
        lime_quirk_flux_total,
    )


# Rows 173/176/179/182/185/188 (BF-grade) or 192/195/198/201/204/207 (DR-grade).
def compute_eaf_hot_metal_variant_cost_emissions(
    common: Any, mass_primary_per_tls: float, esf_variant: Any
) -> Any:
    """Port of computeEafHotMetalVariantCostEmissions; source line 151. See module source reference."""
    qty_tons = mass_primary_per_tls / 1000
    return {
        "variableCost": (common["variableCost"] + (qty_tons * esf_variant["variableCost"])),
        "scope1": (common["scope1"] + (qty_tons * esf_variant["scope1"])),
        "scope2": (common["scope2"] + (qty_tons * esf_variant["scope2"])),
        "scope3": (common["scope3"] + (qty_tons * esf_variant["scope3"])),
    }


# // --------------------------------------------------------------------------
# // Pig Iron (rows 209-233) : single flat rollup, no DRI-style variants; the
# // Pig Iron material itself comes straight from sheet 1's conventional BF.
# // --------------------------------------------------------------------------
# Row 233 ('Total').
def compute_eaf_pig_iron_cost_emissions(
    p: Any,
    block: Any,
    pig_iron_material: Any,
    green_electricity: bool,
    corrected: bool = False,
) -> Any:
    """Port of computeEafPigIronCostEmissions; source line 171. See module source reference."""
    # WB-004: the workbook's E215 references blank cell B303, so this factor is 0.
    electrodes_scope1 = p["eafBofElectrodesScope1"] if corrected else 0
    common = common_materials_rollup(
        p, block, block["nm3O2PerTls"], NG_QUANTITY_STANDARD, electrodes_scope1, green_electricity
    )
    qty_tons = block["massPrimaryPerTls"] / 1000
    return {
        "variableCost": (common["variableCost"] + (qty_tons * pig_iron_material["variableCost"])),
        "scope1": (common["scope1"] + (qty_tons * pig_iron_material["scope1"])),
        "scope2": (common["scope2"] + (qty_tons * pig_iron_material["scope2"])),
        "scope3": (common["scope3"] + (qty_tons * pig_iron_material["scope3"])),
    }
