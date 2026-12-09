"""Calculations ported from decarbsteel-web/src/engine/sheets/sheet03-esf.ts.

All original arithmetic, assumptions, and workbook references are preserved.
Internal record keys follow the source for numerical conformance.
"""

from __future__ import annotations

from typing import Any

from ..constants.molecular_weights import MW
from .materials_cost_helper import rollup_materials


# Rows 5-18 (BF-grade) / 54-67 (DR-grade) : flux + carbon + electricity + electrodes base.
def compute_esf_base(
    p: Any,
    mass_slag_net: float,
    mass_flux_total: float,
    mass_carbon_total: float,
    mass_co_gas: float,
    esf_electricity_kwh: float,
    green_electricity: bool,
    corrected: bool = False,
) -> Any:
    """Port of computeEsfBase; source line 14. See module source reference."""
    # // Workbook quirk: the ESF electricity row's PRICE cell (D8/D57) is a bare
    # // '=Model Inputs & Outputs'!B94 (conventional price), NOT an
    # // IF(B16,B95,B94) conditional like every other sheet's electricity price :
    # // only the emissions-factor cell (F8/F57) actually toggles with Green
    # // Electricity. Confirmed by reading D8/D57's raw formula directly.
    # // Preserved verbatim: ESF's electricity COST never reflects the Green
    # // Electricity toggle, only its Scope2 emissions do.
    electricity_price = (
        p["electricityGreenPrice"]
        if corrected and green_electricity
        else p["electricityConventionalPrice"]
    )
    electricity_scope2 = (
        p["electricityGreenScope2"] if green_electricity else p["electricityConventionalScope2"]
    )
    carbon_qty = (mass_carbon_total / 0.889) / 1000
    carbon_scope1_from_co_gas = (mass_co_gas * MW["co2"]) / MW["co"]
    rollup = rollup_materials(
        [
            {
                "quantity": (mass_slag_net / 1000),
                "price": p["burntLimePrice"],
                "scope3Factor": p["burntLimeScope3"],
            },
            {
                "quantity": (mass_flux_total / 1000),
                "price": p["burntDolomaPrice"],
                "scope3Factor": p["burntDolomaScope3"],
            },
            {"quantity": carbon_qty, "price": p["cokePrice"], "scope3Factor": p["cokeScope3"]},
            {
                "quantity": esf_electricity_kwh,
                "price": electricity_price,
                "scope2Factor": electricity_scope2,
            },
            {
                "quantity": 3,
                "price": p["soderbergElectrodesPrice"],
                "scope3Factor": (p["eafBofElectrodesScope3"] / 1000),
            },
        ]
    )
    rollup["scope1"] += carbon_scope1_from_co_gas
    return rollup


# Rows 32-48 (BF-grade) / 82-98 (DR-grade) : blend the ESF base with one DRI-source
# variant, scaled by the ESF's DRI mass basis.
def compute_esf_with_dri_variant(base: Any, dri_mass_basis_qty: float, dri_variant: Any) -> Any:
    """Port of computeEsfWithDriVariant; source line 55. See module source reference."""
    return {
        "variableCost": (base["variableCost"] + (dri_mass_basis_qty * dri_variant["variableCost"])),
        "scope1": (base["scope1"] + (dri_mass_basis_qty * dri_variant["scope1"])),
        "scope2": (base["scope2"] + (dri_mass_basis_qty * dri_variant["scope2"])),
        "scope3": (base["scope3"] + (dri_mass_basis_qty * dri_variant["scope3"])),
    }
