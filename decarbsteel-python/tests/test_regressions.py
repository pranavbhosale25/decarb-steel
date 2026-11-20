"""Preserve previously fixed input couplings and explicitly inherited quirks."""

from __future__ import annotations

import pytest

from decarbsteel import calculate
from decarbsteel.constants.material_prices import DEFAULT_MATERIAL_PRICES
from decarbsteel.sheets.sheet03_esf import compute_esf_base

ESF = list(range(14, 22))
COUPLINGS = [
    ("B26", 0.005, [4, 5, 6, 7, 9, 10, 11, 12, 13, *ESF]),
    ("B27", 0.9, [4, 5, 6, 7, 9, 10, 11, 12, 13, *ESF]),
    ("B28", 0.03, [9, 10, 11, 12, 13, 14, 15, 16, 17]),
    ("B31", 0.05, [4, 5, 6, 7, 9, *ESF]),
    ("B41", 0.9, [10, 11, 12, 13, *ESF]),
    ("B42", 0.03, [7, 10, 11, 12, 13, *ESF]),
    ("B58", 0.45, [14, 15, 16, 17]),
    ("B61", 0.45, [10, 11, 12, 13]),
    ("B65", 0.35, [9]),
    ("B37", 0.95, [5]),
    ("B44", 0.8, [7, 12, 13, 16, 17, 20, 21]),
    ("PC_B30", "Blast Furnace Retrofit (low)", [4, 5, 6, 7, 9]),
    ("PC_B31", "Shaft Furnace (high)", [6, 7, 10, 11, 12, 13, *ESF]),
    ("PC_B33", "Basic Oxygen Furnace (high)", [4, 5, 6, 7, 18, 19, 20, 21]),
    ("PC_B34", "Electric Arc Furnace (high)", [8, 9, 10, 11, 12, 13, 14, 15, 16, 17]),
    ("B54", "Cold", []),
    ("B62", "Cold", []),
]


def config_rows(overrides):
    return calculate(overrides).get_process("production_cost")["by_config_row"]


@pytest.mark.parametrize("cell,value,expected", COUPLINGS)
def test_live_equipment_sizing_couplings(cell, value, expected):
    before, after = config_rows({}), config_rows({cell: value})
    changed = [
        int(row)
        for row in before
        if any(
            abs(after[row][metric] - before[row][metric]) > 1e-9 for metric in ("capex", "labor")
        )
    ]
    assert sorted(changed) == sorted(expected)


def test_capture_rates_are_independent():
    base = calculate()
    bf = calculate({"B37": 0.5})
    dri = calculate({"B44": 0.5})
    assert (
        bf.get_pathway(7).metrics.scope1_kg_co2_per_tls
        != base.get_pathway(7).metrics.scope1_kg_co2_per_tls
    )
    assert dri.get_pathway(7).metrics == base.get_pathway(7).metrics
    for row in (9, 15):
        assert bf.get_pathway(row).metrics == base.get_pathway(row).metrics
        assert (
            dri.get_pathway(row).metrics.scope1_kg_co2_per_tls
            != base.get_pathway(row).metrics.scope1_kg_co2_per_tls
        )


def test_onsite_hydrogen_scope_allocation():
    full = calculate({"B69": "Steam Methane Reformation", "B70": 0}).get_process("h2_supply")
    half = calculate({"B69": "Steam Methane Reformation", "B70": 0.5}).get_process("h2_supply")
    assert full["onsite_scope1_kg_per_kg"] == full["onsite_scope2_kg_per_kg"] == 0
    assert half["onsite_scope1_kg_per_kg"] > 0 and half["onsite_scope2_kg_per_kg"] > 0
    assert half["offsite_scope3_kg_per_kg"] == pytest.approx(full["offsite_scope3_kg_per_kg"] * 0.5)


def test_esf_conventional_electricity_price_is_preserved():
    args = (DEFAULT_MATERIAL_PRICES, 250, 120, 60, 40, 500)
    brown = compute_esf_base(*args, False)
    green = compute_esf_base(*args, True)
    assert green["variableCost"] == brown["variableCost"]
    assert green["scope2"] != brown["scope2"]


def test_eaf_scrap_calibration_and_esf_zero_losses_are_disclosed():
    result = calculate()
    scrap = result.get_process("eaf_mass_energy")["scrap_only"]
    assert scrap["electricity_kwh_per_tls"] == pytest.approx(470)
    assert any(d.code == "WB-013" for d in result.diagnostics)
