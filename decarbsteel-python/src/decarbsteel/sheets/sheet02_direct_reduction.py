"""Calculations ported from decarbsteel-web/src/engine/sheets/sheet02-directReduction.ts.

All original arithmetic, assumptions, and workbook references are preserved.
Internal record keys follow the source for numerical conformance.
"""

from __future__ import annotations

from typing import Any

from .materials_cost_helper import rollup_materials


# Rows 5-14 (BF-grade) / 69-78 (DR-grade) : pellet + oxygen + electricity base.
def compute_dri_base(
    p: Any,
    grade: Any,
    dri_yield_per_basis: float,
    green_electricity: bool,
    corrected: bool = False,
) -> Any:
    """Port of computeDriBase; source line 27. See module source reference."""
    # TS-003: workbook D5 prices BF-grade DRI pellets from B83 (Sintered Ore), not B84.
    bf_grade_price = p["bfGradePelletPrice"] if corrected else p["sinteredOrePrice"]
    pellet_price = bf_grade_price if (grade == "BF-Grade") else p["drGradePelletPrice"]
    pellet_scope3 = p["bfGradePelletScope3"] if (grade == "BF-Grade") else p["drGradePelletScope3"]
    electricity_price = (
        p["electricityGreenPrice"] if green_electricity else p["electricityConventionalPrice"]
    )
    electricity_scope2 = (
        p["electricityGreenScope2"] if green_electricity else p["electricityConventionalScope2"]
    )
    return rollup_materials(
        [
            {
                "quantity": (dri_yield_per_basis / 1000),
                "price": pellet_price,
                "scope3Factor": pellet_scope3,
            },
            {"quantity": 15, "price": p["oxygenPrice"], "scope3Factor": p["oxygenScope3"]},
            {"quantity": 105, "price": electricity_price, "scope2Factor": electricity_scope2},
        ]
    )


def add_to_base(base: Any, delta: Any) -> Any:
    """Port of addToBase; source line 45. See module source reference."""
    return {
        "variableCost": (
            base["variableCost"]
            + (delta.get("variableCost") if delta.get("variableCost") is not None else 0)
        ),
        "scope1": (
            base["scope1"] + (delta.get("scope1") if delta.get("scope1") is not None else 0)
        ),
        "scope2": (
            base["scope2"] + (delta.get("scope2") if delta.get("scope2") is not None else 0)
        ),
        "scope3": (
            base["scope3"] + (delta.get("scope3") if delta.get("scope3") is not None else 0)
        ),
    }


# Rows 20/38-39 (BF) or 84/102-103 (DR) : NG-DRI variant.
def compute_dri_ng(base: Any, p: Any, reformer_gas_qty: float, final_ng_qty: float) -> Any:
    """Port of computeDriNg; source line 55. See module source reference."""
    cost = reformer_gas_qty * (p["naturalGasPricePerTon"] / 1000)
    return add_to_base(base, {"variableCost": cost, "scope1": final_ng_qty})


# Rows 22-24/44 (BF) or 86-88/108 (DR) : NG-DRI + CCS variant.
def compute_dri_ng_ccs(
    base: Any,
    p: Any,
    green_electricity: bool,
    reformer_gas_qty: float,
    final_ng_qty: float,
    capture_rate: float,
) -> Any:
    """Port of computeDriNgCcs; source line 66. See module source reference."""
    electricity_price = (
        p["electricityGreenPrice"] if green_electricity else p["electricityConventionalPrice"]
    )
    electricity_scope2 = (
        p["electricityGreenScope2"] if green_electricity else p["electricityConventionalScope2"]
    )
    ng_cost = reformer_gas_qty * (p["naturalGasPricePerTon"] / 1000)
    scope1_after_capture = final_ng_qty * (1 - capture_rate)
    electricity_for_capture_qty = ((390 * final_ng_qty) * capture_rate) / 1000
    electricity_cost = electricity_for_capture_qty * electricity_price
    electricity_scope2_contribution = electricity_for_capture_qty * electricity_scope2
    co2_captured_kg = capture_rate * final_ng_qty
    ccs_opex_cost = co2_captured_kg * 0.0129
    return add_to_base(
        base,
        {
            "variableCost": ((ng_cost + electricity_cost) + ccs_opex_cost),
            "scope1": scope1_after_capture,
            "scope2": electricity_scope2_contribution,
        },
    )


# Rows 26-28/49 (BF) or 90-92/113 (DR) : H2-DRI, electricity-preheated variant.
def compute_dri_h2_electricity_preheat(
    base: Any,
    p: Any,
    green_electricity: bool,
    co_equivalent: float,
    h2_mass_for_reduction: float,
    h2_supply: Any,
    h2_preheat_energy_low_scenario: float,
) -> Any:
    """Port of computeDriH2ElectricityPreheat; source line 93. See module source reference."""
    electricity_price = (
        p["electricityGreenPrice"] if green_electricity else p["electricityConventionalPrice"]
    )
    electricity_scope2 = (
        p["electricityGreenScope2"] if green_electricity else p["electricityConventionalScope2"]
    )
    co2_equiv_cost = co_equivalent * (p["naturalGasPricePerTon"] / 1000)
    h2_cost = h2_mass_for_reduction * h2_supply["costUsdPerKg"]
    h2_scope1 = h2_mass_for_reduction * h2_supply["scope1"]
    h2_scope2 = h2_mass_for_reduction * h2_supply["scope2"]
    h2_scope3 = h2_mass_for_reduction * h2_supply["scope3"]
    preheat_electricity_cost = h2_preheat_energy_low_scenario * electricity_price
    preheat_electricity_scope2 = h2_preheat_energy_low_scenario * electricity_scope2
    return add_to_base(
        base,
        {
            "variableCost": ((co2_equiv_cost + h2_cost) + preheat_electricity_cost),
            "scope1": h2_scope1,
            "scope2": (preheat_electricity_scope2 + h2_scope2),
            "scope3": h2_scope3,
        },
    )


# Rows 26-27,29/54 (BF) or 90-91,93/118 (DR) : H2-DRI, NG-preheated variant.
def compute_dri_h2_ng_preheat(
    base: Any,
    p: Any,
    co_equivalent: float,
    h2_mass_for_reduction: float,
    h2_supply: Any,
    ng_equivalent_energy: float,
) -> Any:
    """Port of computeDriH2NgPreheat; source line 122. See module source reference."""
    co2_equiv_cost = co_equivalent * (p["naturalGasPricePerTon"] / 1000)
    h2_cost = h2_mass_for_reduction * h2_supply["costUsdPerKg"]
    h2_scope1 = h2_mass_for_reduction * h2_supply["scope1"]
    h2_scope2 = h2_mass_for_reduction * h2_supply["scope2"]
    h2_scope3 = h2_mass_for_reduction * h2_supply["scope3"]
    ng_preheat_cost = ng_equivalent_energy * (p["naturalGasPricePerTon"] / 1000)
    ng_preheat_scope1 = ng_equivalent_energy * (p["naturalGasScope1PerTon"] / 1000)
    return add_to_base(
        base,
        {
            "variableCost": ((co2_equiv_cost + h2_cost) + ng_preheat_cost),
            "scope1": (ng_preheat_scope1 + h2_scope1),
            "scope2": h2_scope2,
            "scope3": h2_scope3,
        },
    )


# Rows 26-27,30/59 (BF) or 90-91,94/123 (DR) : H2-DRI, H2-preheated variant.
def compute_dri_h2_h2_preheat(
    base: Any,
    p: Any,
    co_equivalent: float,
    h2_mass_for_reduction: float,
    h2_supply: Any,
    h2_equivalent_energy: float,
) -> Any:
    """Port of computeDriH2H2Preheat; source line 147. See module source reference."""
    co2_equiv_cost = co_equivalent * (p["naturalGasPricePerTon"] / 1000)
    h2_cost = h2_mass_for_reduction * h2_supply["costUsdPerKg"]
    h2_scope1_for_reduction = h2_mass_for_reduction * h2_supply["scope1"]
    h2_scope2_for_reduction = h2_mass_for_reduction * h2_supply["scope2"]
    h2_scope_for_reduction = h2_mass_for_reduction * h2_supply["scope3"]
    h2_preheat_cost = h2_equivalent_energy * h2_supply["costUsdPerKg"]
    h2_preheat_scope1 = h2_equivalent_energy * h2_supply["scope1"]
    h2_preheat_scope2 = h2_equivalent_energy * h2_supply["scope2"]
    h2_preheat_scope3 = h2_equivalent_energy * h2_supply["scope3"]
    return add_to_base(
        base,
        {
            "variableCost": ((co2_equiv_cost + h2_cost) + h2_preheat_cost),
            "scope1": (h2_scope1_for_reduction + h2_preheat_scope1),
            "scope2": (h2_scope2_for_reduction + h2_preheat_scope2),
            "scope3": (h2_scope_for_reduction + h2_preheat_scope3),
        },
    )


# Rows 32-33/63 (BF) or 96-97/127 (DR) : Flex-DRI variant.
def compute_dri_flex(
    base: Any,
    p: Any,
    combined_split_output: float,
    ng_split_output: float,
    electricity_split_output: float,
    h2_supply: Any,
    h2_mass_for_reduction_from_h2_elec_preheat_variant: float,
    corrected: bool = False,
) -> Any:
    """Port of computeDriFlex; source line 174. See module source reference."""
    combined_cost = combined_split_output * (p["naturalGasPricePerTon"] / 1000)
    h2_equiv_cost = electricity_split_output * h2_supply["costUsdPerKg"]
    h2_scope1_quirk = (
        electricity_split_output
        if corrected
        else h2_mass_for_reduction_from_h2_elec_preheat_variant
    ) * h2_supply["scope1"]
    h2_scope2 = electricity_split_output * h2_supply["scope2"]
    h2_scope3 = electricity_split_output * h2_supply["scope3"]
    return add_to_base(
        base,
        {
            "variableCost": (combined_cost + h2_equiv_cost),
            "scope1": (ng_split_output + h2_scope1_quirk),
            "scope2": h2_scope2,
            "scope3": h2_scope3,
        },
    )
