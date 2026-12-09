"""Calculations ported from decarbsteel-web/src/engine/sheets/sheet01-blastFurnace.ts.

All original arithmetic, assumptions, and workbook references are preserved.
Internal record keys follow the source for numerical conformance.
"""

from __future__ import annotations

from typing import Any

from ..constants.molecular_weights import MW
from .materials_cost_helper import rollup_materials


# Rows 5-8 : NG/Coal/LumpOre/SinteredOre, identical across all 6 blocks.
def fixed_burden_rows(p: Any) -> Any:
    """Port of fixedBurdenRows; source line 24. See module source reference."""
    return [
        {
            "quantity": 0.068,
            "price": p["naturalGasPricePerTon"],
            "scope1Factor": p["naturalGasScope1PerTon"],
            "scope3Factor": p["naturalGasScope3"],
        },
        {
            "quantity": 0.049,
            "price": p["coalPrice"],
            "scope1Factor": p["coalScope1"],
            "scope3Factor": p["coalScope3"],
        },
        {
            "quantity": 0.01,
            "price": p["lumpOrePrice"],
            "scope1Factor": p["ironOreScope1"],
            "scope3Factor": p["ironOreScope3"],
        },
        {"quantity": 0.075, "price": p["sinteredOrePrice"], "scope3Factor": p["sinterScope3"]},
    ]


# D24/D64/D90/D172 : dissolved-carbon Scope1 credit, applied once per block.
def carbon_credit_scope1(c_content_of_hot_metal: float) -> float:
    """Port of carbonCreditScope1; source line 34. See module source reference."""
    return float((((-c_content_of_hot_metal) * MW["co2"]) * 1000) / MW["c"])


# // --------------------------------------------------------------------------
# // Conventional BF, no CCS (rows 5-25)
# // --------------------------------------------------------------------------
def compute_bf_conventional(p: Any, c_content_of_hot_metal: float) -> Any:
    """Port of computeBfConventional; source line 42. See module source reference."""
    rollup = rollup_materials(
        [
            *fixed_burden_rows(p),
            {
                "quantity": 0.38,
                "price": p["cokePrice"],
                "scope1Factor": p["cokeScope1"],
                "scope3Factor": p["cokeScope3"],
            },
            {
                "quantity": 1.4,
                "price": p["bfGradePelletPrice"],
                "scope3Factor": p["bfGradePelletScope3"],
            },
            {"quantity": 0.035, "price": p["scrapPrice"], "scope3Factor": p["scrapScope3"]},
            {
                "quantity": 0.08667,
                "price": p["limestonePrice"],
                "scope1Factor": p["limestoneScope1"],
            },
        ]
    )
    rollup["scope1"] += carbon_credit_scope1(c_content_of_hot_metal)
    return rollup


# // --------------------------------------------------------------------------
# // Conventional BF + CCS (rows 27-38)
# // --------------------------------------------------------------------------
def compute_bf_with_ccs(
    base: Any, p: Any, green_electricity: bool, capture_rate: float, off_gas_to_capture_share: float
) -> Any:
    """Port of computeBfWithCcs; source line 58. See module source reference."""
    electricity_price = (
        p["electricityGreenPrice"] if green_electricity else p["electricityConventionalPrice"]
    )
    electricity_scope2 = (
        p["electricityGreenScope2"] if green_electricity else p["electricityConventionalScope2"]
    )
    capture_fraction = capture_rate * off_gas_to_capture_share
    electricity_for_capture_kwh = ((390 * base["scope1"]) * capture_fraction) / 1000
    co2_captured_kg = capture_fraction * base["scope1"]
    captured_scope1 = base["scope1"] * (1 - capture_fraction)
    capture_electricity_cost = electricity_for_capture_kwh * electricity_price
    capture_electricity_scope2 = electricity_scope2 * electricity_for_capture_kwh
    ccs_opex_cost = co2_captured_kg * 0.0129
    return {
        "variableCost": ((base["variableCost"] + capture_electricity_cost) + ccs_opex_cost),
        "scope1": captured_scope1,
        "scope2": capture_electricity_scope2,
        "scope3": base["scope3"],
    }


# // --------------------------------------------------------------------------
# // BF with Scrap (rows 43-65)
# // --------------------------------------------------------------------------
def compute_bf_with_scrap(
    p: Any,
    c_content_of_hot_metal: float,
    burden: Any,
    pellet_qty_per_thm: float,
    scrap_qty_per_thm: float,
    h2_injected_qty_kg_per_thm: float,
    h2_supply: Any,
) -> Any:
    """Port of computeBfWithScrap; source line 96. See module source reference."""
    rollup = rollup_materials(
        [
            *fixed_burden_rows(p),
            {
                "quantity": burden["cokeQtyPerThm"],
                "price": p["cokePrice"],
                "scope1Factor": p["cokeScope1"],
                "scope3Factor": p["cokeScope3"],
            },
            {
                "quantity": pellet_qty_per_thm,
                "price": p["bfGradePelletPrice"],
                "scope3Factor": p["bfGradePelletScope3"],
            },
            {
                "quantity": scrap_qty_per_thm,
                "price": p["scrapPrice"],
                "scope3Factor": p["scrapScope3"],
            },
            {
                "quantity": h2_injected_qty_kg_per_thm,
                "price": h2_supply["costUsdPerKg"],
                "scope1Factor": h2_supply["scope1"],
                "scope2Factor": h2_supply["scope2"],
                "scope3Factor": h2_supply["scope3"],
            },
            {
                "quantity": burden["limestoneQtyPerThm"],
                "price": p["limestonePrice"],
                "scope1Factor": p["limestoneScope1"],
            },
        ]
    )
    rollup["scope1"] += carbon_credit_scope1(c_content_of_hot_metal)
    return rollup


# // --------------------------------------------------------------------------
# // BF with DRI (rows 69-149) : base burden (rows 69-91) blended with one of
# // 6 DRI-source variants (from '2. Direct Reduction'), for either pellet grade.
# // --------------------------------------------------------------------------
def compute_bf_with_dri_base(
    p: Any,
    c_content_of_hot_metal: float,
    burden: Any,
    dri_ratio_qty_per_thm: float,
    h2_for_dri_combine_qty_per_thm: float,
    h2_injected_qty_kg_per_thm: float,
    h2_supply: Any,
    dri_scope3_purchase_factor: float,
) -> Any:
    """Port of computeBfWithDriBase; source line 122. See module source reference."""
    rollup = rollup_materials(
        [
            *fixed_burden_rows(p),
            {
                "quantity": burden["cokeQtyPerThm"],
                "price": p["cokePrice"],
                "scope1Factor": p["cokeScope1"],
                "scope3Factor": p["cokeScope3"],
            },
            {
                "quantity": dri_ratio_qty_per_thm,
                "price": p["bfGradePelletPrice"],
                "scope3Factor": p["bfGradePelletScope3"],
            },
            {"quantity": h2_for_dri_combine_qty_per_thm, "price": dri_scope3_purchase_factor},
            {
                "quantity": h2_injected_qty_kg_per_thm,
                "price": h2_supply["costUsdPerKg"],
                "scope1Factor": h2_supply["scope1"],
                "scope2Factor": h2_supply["scope2"],
                "scope3Factor": h2_supply["scope3"],
            },
            {"quantity": burden["limestoneQtyPerThm"], "scope1Factor": p["limestoneScope1"]},
        ]
    )
    rollup["scope1"] += carbon_credit_scope1(c_content_of_hot_metal)
    return rollup


# Rows 112-147 : blend the DRI-with-BF base with one DRI-source variant's
# per-unit cost/emissions (from sheet 2), scaled by the DRI mass_iron quantity
# ('9. BF Operational Constraints'!B41/1000, B72/1000, etc : NOT mass_pellet,
# which is what the base burden's own row74 uses).
def compute_bf_with_dri_variant(base: Any, mass_iron_qty_per_thm: float, dri_variant: Any) -> Any:
    """Port of computeBfWithDriVariant; source line 155. See module source reference."""
    dri_ratio_qty_per_thm = mass_iron_qty_per_thm
    return {
        "variableCost": (
            base["variableCost"] + (dri_ratio_qty_per_thm * dri_variant["variableCost"])
        ),
        "scope1": (base["scope1"] + (dri_ratio_qty_per_thm * dri_variant["scope1"])),
        "scope2": (base["scope2"] + (dri_ratio_qty_per_thm * dri_variant["scope2"])),
        "scope3": (base["scope3"] + (dri_ratio_qty_per_thm * dri_variant["scope3"])),
    }


# // --------------------------------------------------------------------------
# // BF with H2 injection (rows 151-173)
# // --------------------------------------------------------------------------
def compute_bf_with_h2_injection(
    p: Any,
    c_content_of_hot_metal: float,
    coke_qty_per_thm: float,
    mass_pellet_qty_per_thm: float,
    mass_iron_qty_per_thm: float,
    h2_injected_qty_kg_per_thm: float,
    limestone_qty_per_thm: float,
    h2_supply: Any,
    corrected: bool = False,
) -> Any:
    """Port of computeBfWithH2Injection; source line 173. See module source reference."""
    rollup = rollup_materials(
        [
            *fixed_burden_rows(p),
            {
                "quantity": coke_qty_per_thm,
                "price": p["cokePrice"],
                "scope1Factor": p["cokeScope1"],
                "scope3Factor": p["cokeScope3"],
            },
            {
                "quantity": mass_pellet_qty_per_thm,
                "price": p["bfGradePelletPrice"],
                "scope3Factor": p["bfGradePelletScope3"],
            },
            {
                "quantity": mass_iron_qty_per_thm,
                "price": p["scrapPrice"] if corrected else p["sinterScope3"],
            },
            {
                "quantity": h2_injected_qty_kg_per_thm,
                "price": h2_supply["costUsdPerKg"],
                "scope1Factor": h2_supply["scope1"],
                "scope2Factor": h2_supply["scope2"],
                "scope3Factor": h2_supply["scope3"],
            },
            {
                "quantity": limestone_qty_per_thm,
                "price": p["limestonePrice"] if corrected else p["scrapScope3"],
                "scope1Factor": p["limestoneScope1"],
            },
        ]
    )
    rollup["scope1"] += carbon_credit_scope1(c_content_of_hot_metal)
    return rollup
