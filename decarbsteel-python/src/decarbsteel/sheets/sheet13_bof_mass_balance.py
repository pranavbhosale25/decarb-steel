"""Calculations ported from decarbsteel-web/src/engine/sheets/sheet13-bofMassBalance.ts.

All original arithmetic, assumptions, and workbook references are preserved.
Internal record keys follow the source for numerical conformance.
"""

from __future__ import annotations

from typing import Any

from ..constants.hot_metal_composition import hot_metal_fe_fraction

SHARE_HM_IN_CHARGE = 0.8


# @param pctCInSteel Model Inputs & Outputs!B26 (Carbon Content of Steel, default 0.001)
# @param feFractionScrap Model Inputs & Outputs!B27 (Fe Content of Scrap, default 0.94) : this is
# what D11 ('mass_pct_SiO2_scrap', a mislabeled variable name) actually references and feeds
# into the Fe mass balance.
# @param cContentOfHotMetal Model Inputs & Outputs!B31 (Carbon Content of Hot Metal, default 0.04)
def compute_bof_mass_balance(
    pct_c_in_steel: float, fe_fraction_scrap: float, c_content_of_hot_metal: float
) -> Any:
    """Port of computeBofMassBalance; source line 27. See module source reference."""
    fe_fraction_hot_metal = hot_metal_fe_fraction(c_content_of_hot_metal)
    mass_basis_hm = 1000
    mass_scrap_from_basis = (
        mass_basis_hm - (mass_basis_hm * SHARE_HM_IN_CHARGE)
    ) / SHARE_HM_IN_CHARGE
    fe_mass_from_hm_and_scrap = (mass_basis_hm * fe_fraction_hot_metal) + (
        mass_scrap_from_basis * fe_fraction_scrap
    )
    steel_mass_from_hm_and_scrap = fe_mass_from_hm_and_scrap / (1 - pct_c_in_steel)
    mass_hm_per_tls = (mass_basis_hm / steel_mass_from_hm_and_scrap) * 1000
    mass_scrap_per_tls = (mass_scrap_from_basis / steel_mass_from_hm_and_scrap) * 1000
    return {"massHmPerTls": mass_hm_per_tls, "massScrapPerTls": mass_scrap_per_tls}
