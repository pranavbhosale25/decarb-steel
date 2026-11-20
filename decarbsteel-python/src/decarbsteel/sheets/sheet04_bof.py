"""Calculations ported from decarbsteel-web/src/engine/sheets/sheet04-bof.ts.

All original arithmetic, assumptions, and workbook references are preserved.
Internal record keys follow the source for numerical conformance.
"""

from __future__ import annotations

from typing import Any

from ..constants.molecular_weights import MW
from .materials_cost_helper import rollup_materials


# Rows 5-19 : shared base, added to every hot-metal source below.
def compute_bof_base(
    p: Any,
    mass_scrap_per_tls: float,
    mass_hm_per_tls: float,
    c_content_of_hot_metal: float,
    pct_c_in_steel: float,
    green_electricity: bool,
    electrode_qty: float,
) -> Any:
    """Port of computeBofBase; source line 14. See module source reference."""
    electricity_price = (
        p["electricityGreenPrice"] if green_electricity else p["electricityConventionalPrice"]
    )
    electricity_scope2 = (
        p["electricityGreenScope2"] if green_electricity else p["electricityConventionalScope2"]
    )
    rollup = rollup_materials(
        [
            {
                "quantity": (mass_scrap_per_tls / 1000),
                "price": p["scrapPrice"],
                "scope3Factor": p["scrapScope3"],
            },
            {
                "quantity": (15 / 250),
                "price": p["burntLimePrice"],
                "scope3Factor": p["burntLimeScope3"],
            },
            {"quantity": 50, "price": p["oxygenPrice"], "scope3Factor": p["oxygenScope3"]},
            {
                "quantity": 0.37,
                "price": p["naturalGasPricePerMmbtu"],
                "scope1Factor": p["naturalGasScope1PerMmbtu"],
            },
            {
                "quantity": electrode_qty,
                "price": electricity_price,
                "scope2Factor": electricity_scope2,
            },
        ]
    )
    # // row18 : carbon dissolved in HM gets oxidized during the BOF blow (opposite sign of BF's own credit).
    rollup["scope1"] += (
        (((mass_hm_per_tls / 1000) * (c_content_of_hot_metal - pct_c_in_steel)) * MW["co2"]) * 1000
    ) / MW["c"]
    return rollup


# Rows 24+ pattern : scale a hot-metal source (from sheet 1 or sheet 3) by the
# BOF's hot-metal-per-tLS ratio and add the shared base.
def compute_bof_with_hot_metal_source(
    base: Any, mass_hm_per_tls: float, hot_metal_source: Any
) -> Any:
    """Port of computeBofWithHotMetalSource; source line 47. See module source reference."""
    ratio = mass_hm_per_tls / 1000
    return {
        "variableCost": (base["variableCost"] + (ratio * hot_metal_source["variableCost"])),
        "scope1": (base["scope1"] + (ratio * hot_metal_source["scope1"])),
        "scope2": (base["scope2"] + (ratio * hot_metal_source["scope2"])),
        "scope3": (base["scope3"] + (ratio * hot_metal_source["scope3"])),
    }
