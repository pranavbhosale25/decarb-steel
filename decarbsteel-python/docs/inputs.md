# Input reference

The full configuration is [all_inputs.json](../examples/scenarios/all_inputs.json). It contains 16 base and 79 advanced controls. The first base control, `model_behavior`, selects the calculation mode and is not a workbook cell. Six advanced values are read-only snapshots. Six editable controls (B4, B17, B22, B23, B35, B46) are inactive in the numerical engine and issue `TS-001` when changed. A source binding means a value is read, not that it affects every pathway.

Every path below is relative to `overrides`. Fractions are numbers from 0 to 1, not percentages. `MAX` is accepted only for BF scrap and BF DRI ratios. Values omitted from a scenario use `v5-defaults`; null is invalid. Unknown fields and duplicate aliases fail. Input and result values are never rounded for serialization.

Workbook addresses without `PC_` belong to `Model Inputs & Outputs`. `PC_B30`, for example, means `6. Production Cost`, cell B30. Source labels, units, ranges, selection options, tooltips, and bindings are also available through `decarbsteel.input_specs()` and packaged in `data/input_specs.json`.

Read-only display snapshots are retained for website interchange, not recomputed as authoritative outputs. Use process results for calculated hydrogen values. Display selectors B20/B21/B53 do not filter the 53 returned pathways. B35/B46 select among alternatives already computed and likewise do not change exhaustive output.

## Base inputs

| JSON path | Excel cell | Default | Unit | Behavior |
|---|---|---|---|---|
| `base.model_behavior` | none | `"workbook-v5"` | `"workbook-v5"` or `"corrected-v1"` | Calculation mode; see [fixed calculations](../../FIXED_CALCULATIONS.md) |
| `base.carbon_price_usd_per_tco2` | B6 | `0` | $/tCO₂ | Source-bound |
| `base.green_electricity` | B16 | `false` | Not specified / selection | Source-bound |
| `base.pellet_grade_dri_eaf` | B20 | `"DR-Grade"` | Not specified / selection | Display selector |
| `base.pellet_grade_dri_esf` | B21 | `"BF-Grade"` | Not specified / selection | Display selector |
| `base.scrap_ratio_in_bf` | B33 | `"MAX"` | ratio | Source-bound |
| `base.dri_ratio_in_bf` | B34 | `"MAX"` | ratio | Source-bound |
| `base.bf_ccs_capture_rate` | B37 | `0.9` | fraction | Source-bound |
| `base.bf_off_gas_to_capture_share` | B38 | `0.6` | fraction | Source-bound |
| `base.flex_dri_h2_fraction` | B50 | `0.5` | fraction | Source-bound |
| `base.steelmaking_after_esf` | B53 | `"BOF"` | Not specified / selection | Display selector |
| `base.eaf_dri_share` | B61 | `0.6` | fraction | Source-bound |
| `base.eaf_dri_feed_temp` | B62 | `"Hot"` | Not specified / selection | Source-bound |
| `base.eaf_pig_iron_share` | B65 | `0.2` | fraction | Source-bound |
| `base.offsite_h2_method` | B68 | `"Electrolysis (Green Sources)"` | Not specified / selection | Source-bound |
| `base.onsite_h2_share` | B70 | `0` | fraction | Source-bound |

## Advanced inputs

| JSON path | Excel cell | Default | Unit | Behavior |
|---|---|---|---|---|
| `advanced.plant_cost.maintenance_rate` | B3 | `0.045` | % | Source-bound |
| `advanced.plant_cost.mean_steel_worker_salary_annual` | B4 | `66173` | $/yr | Inactive: TS-001 |
| `advanced.plant_cost.mean_steel_worker_salary_hourly` | B5 | `31.82` | $/hr | Source-bound (fixed TS-001) |
| `advanced.plant_cost.annual_capacity` | B11 | `2.2` | mTons/yr | Source-bound (fixed TS-001) |
| `advanced.plant_cost.annual_production` | B12 | `2` | mTons/yr | Source-bound (fixed TS-001) |
| `advanced.plant_cost.plant_lifetime` | B13 | `40` | yrs | Source-bound (fixed TS-001) |
| `advanced.plant_cost.blast_furnace_capex_case` | 6. Production Cost, B30 | `"Blast Furnace Greenfield (mid)"` | Not specified / selection | Source-bound |
| `advanced.plant_cost.direct_reduction_capex_case` | 6. Production Cost, B31 | `"Shaft Furnace (mid)"` | Not specified / selection | Source-bound |
| `advanced.plant_cost.basic_oxygen_furnace_capex_case` | 6. Production Cost, B33 | `"Basic Oxygen Furnace (mid)"` | Not specified / selection | Source-bound |
| `advanced.plant_cost.electric_arc_furnace_capex_case` | 6. Production Cost, B34 | `"Electric Arc Furnace (mid)"` | Not specified / selection | Source-bound |
| `advanced.plant_cost.green_electricity_premium` | B17 | `0.2` | Not specified / selection | Inactive: TS-001 |
| `advanced.process_assumptions.dr_grade_pellet_price_premium` | B22 | `0.2` | Not specified / selection | Inactive: TS-001 |
| `advanced.process_assumptions.dr_grade_pellet_scope_3_increase` | B23 | `0.37` | Not specified / selection | Inactive: TS-001 |
| `advanced.process_assumptions.pct_c_in_steel` | B26 | `0.001` | Not specified / selection | Source-bound |
| `advanced.process_assumptions.fe_fraction_scrap` | B27 | `0.94` | Not specified / selection | Source-bound |
| `advanced.process_assumptions.sio2_fraction_scrap` | B28 | `0.01` | Not specified / selection | Source-bound |
| `advanced.process_assumptions.c_content_of_hot_metal` | B31 | `0.04` | Not specified / selection | Source-bound |
| `advanced.process_assumptions.type_of_dri_in_bf` | B35 | `"NG-DRI (BF-Grade Pellets)"` | Not specified / selection | Inactive: TS-001 |
| `advanced.process_assumptions.combine_with_h2_injection` | B36 | `false` | Not specified / selection | Source-bound |
| `advanced.process_assumptions.metallization_rate` | B41 | `0.94` | Not specified / selection | Source-bound |
| `advanced.process_assumptions.c_content_dri` | B42 | `0.02` | Not specified / selection | Source-bound |
| `advanced.process_assumptions.dri_ccs_capture_rate` | B44 | `0.9` | Not specified / selection | Source-bound |
| `advanced.process_assumptions.h2_preheating_source` | B46 | `"Electricity for H2 Preheating"` | Not specified / selection | Inactive: TS-001 |
| `advanced.process_assumptions.shaft_temp_k` | B47 | `1073` | K | Source-bound |
| `advanced.process_assumptions.h2_feed_ratio` | B48 | `4.75` | Not specified / selection | Source-bound |
| `advanced.process_assumptions.esf_dri_feed_temp` | B54 | `"Hot"` | Not specified / selection | Source-bound |
| `advanced.process_assumptions.eaf_hm_share` | B58 | `0.6` | Not specified / selection | Source-bound |
| `advanced.hydrogen_bounds.onsite_h2_method` | B69 | `"Electrolysis (Green)"` | Not specified / selection | Source-bound |
| `advanced.hydrogen_bounds.h2_cost_bound` | B71 | `"Assume Middle Value"` | Not specified / selection | Source-bound |
| `advanced.hydrogen_bounds.custom_offsite_h2_cost_usd_per_kg` | B72 | `0` | $/kg | Source-bound |
| `advanced.hydrogen_bounds.custom_onsite_h2_cost_usd_per_kg` | B73 | `0` | $/kg | Source-bound |
| `advanced.hydrogen_bounds.h2_emissions_bound` | B74 | `"Assume Middle Value"` | Not specified / selection | Source-bound |
| `advanced.hydrogen_bounds.custom_offsite_h2_emissions_kg_per_kg` | B75 | `0` | kg CO₂/kg | Source-bound |
| `advanced.hydrogen_bounds.custom_onsite_h2_emissions_kg_per_kg` | B76 | `0` | kg CO₂/kg | Source-bound |
| `advanced.material_prices.coke_price` | B80 | `204` | $/ton | Source-bound |
| `advanced.material_prices.coal_price` | B81 | `105` | $/ton | Source-bound |
| `advanced.material_prices.lump_ore_price` | B82 | `102` | $/ton | Source-bound |
| `advanced.material_prices.sintered_ore_price` | B83 | `163.2` | $/ton | Source-bound |
| `advanced.material_prices.bf_grade_pellet_price` | B84 | `163.2` | $/ton | Source-bound |
| `advanced.material_prices.dr_grade_pellet_price` | B85 | `195.84` | $/ton | Source-bound |
| `advanced.material_prices.scrap_price` | B86 | `258.4` | $/ton | Source-bound |
| `advanced.material_prices.limestone_price` | B87 | `54.4` | $/ton | Source-bound |
| `advanced.material_prices.burnt_lime_price` | B88 | `120` | $/ton | Source-bound |
| `advanced.material_prices.burnt_doloma_price` | B89 | `150` | $/ton | Source-bound |
| `advanced.material_prices.oxygen_price` | B90 | `0.15` | $/NM³ | Source-bound |
| `advanced.material_prices.natural_gas_price_per_mmbtu` | B91 | `6.45` | $/MMBtu | Source-bound |
| `advanced.material_prices.natural_gas_electricity_equiv` | B92 | `0.022` | $/kWh | Read-only display |
| `advanced.material_prices.natural_gas_price_per_ton` | B93 | `305.6872` | $/ton | Source-bound |
| `advanced.material_prices.electricity_conventional_price` | B94 | `0.0832` | $/kWh | Source-bound |
| `advanced.material_prices.electricity_green_price` | B95 | `0.0998` | $/kWh | Source-bound |
| `advanced.material_prices.hydrogen_weighted_cost` | B96 | `5.2884` | $/kg | Read-only display |
| `advanced.material_prices.electrodes_price` | B97 | `3.6667` | $/kg | Source-bound |
| `advanced.material_prices.soderberg_electrodes_price` | B98 | `0.43` | $/kg | Source-bound |
| `advanced.scope_1_emissions_factors.coke_scope1` | B103 | `3257` | kg CO₂/ton | Source-bound |
| `advanced.scope_1_emissions_factors.coal_scope1` | B104 | `2953` | kg CO₂/ton | Source-bound |
| `advanced.scope_1_emissions_factors.iron_ore_scope1` | B105 | `37` | kg CO₂/ton | Source-bound |
| `advanced.scope_1_emissions_factors.limestone_scope1` | B106 | `440` | kg CO₂/ton | Source-bound |
| `advanced.scope_1_emissions_factors.natural_gas_scope1_per_mmbtu` | B107 | `52.91` | kg CO₂/MMBtu | Source-bound |
| `advanced.scope_1_emissions_factors.natural_gas_electricity_equiv` | B108 | `0.1806` | kg CO₂/kWh | Read-only display |
| `advanced.scope_1_emissions_factors.natural_gas_scope1_per_ton` | B109 | `2507.5829` | kg CO₂/ton | Source-bound |
| `advanced.scope_1_emissions_factors.eaf_bof_electrodes_scope1` | B110 | `3.663` | kg CO₂/kg | Used by `corrected-v1` only (WB-005) |
| `advanced.scope_1_emissions_factors.hydrogen_on_site` | B111 | `0` | kg CO₂/kg | Read-only display |
| `advanced.scope_2_emissions_factors.electricity_conventional_scope2` | B113 | `0.39` | kg CO₂/kWh | Source-bound |
| `advanced.scope_2_emissions_factors.electricity_green_scope2` | B114 | `0` | kg CO₂/kWh | Source-bound |
| `advanced.scope_2_emissions_factors.hydrogen_on_site` | B115 | `0` | kg CO₂/kg | Read-only display |
| `advanced.scope_3_emissions_factors.coke_scope3` | B117 | `224` | kg CO₂/ton | Source-bound |
| `advanced.scope_3_emissions_factors.burnt_lime_scope3` | B118 | `950` | kg CO₂/ton | Source-bound |
| `advanced.scope_3_emissions_factors.burnt_doloma_scope3` | B119 | `1100` | kg CO₂/ton | Source-bound |
| `advanced.scope_3_emissions_factors.iron_ore_scope3` | B120 | `0` | kg CO₂/ton | Source-bound |
| `advanced.scope_3_emissions_factors.limestone_scope3` | B121 | `0` | kg CO₂/ton | Source-bound |
| `advanced.scope_3_emissions_factors.natural_gas_scope3` | B122 | `0` | kg CO₂/ton | Source-bound |
| `advanced.scope_3_emissions_factors.coal_scope3` | B123 | `0` | kg CO₂/ton | Source-bound |
| `advanced.scope_3_emissions_factors.bf_grade_pellet_scope3` | B124 | `137` | kg CO₂/ton | Source-bound |
| `advanced.scope_3_emissions_factors.dr_grade_pellet_scope3` | B125 | `187.69` | kg CO₂/ton | Source-bound |
| `advanced.scope_3_emissions_factors.sinter_scope3` | B126 | `262` | kg CO₂/ton | Source-bound |
| `advanced.scope_3_emissions_factors.scrap_scope3` | B127 | `0` | kg CO₂/ton | Source-bound |
| `advanced.scope_3_emissions_factors.eaf_bof_electrodes_scope3` | B128 | `650` | kg CO₂/ton | Source-bound |
| `advanced.scope_3_emissions_factors.oxygen_scope3` | B129 | `0.355` | kg CO₂/NM³ | Source-bound |
| `advanced.scope_3_emissions_factors.hydrogen_off_site` | B130 | `0` | kg CO₂/kg | Read-only display |

## Validation beyond UI bounds

Zero B27, B58, B61, or B65 is singular in the reference model and rejected. Scrap Fe plus silica cannot exceed one. Carbon fractions must leave a nonzero non-carbon fraction; hot metal includes fixed 0.004 silicon. Absolute shaft temperature must be positive. Nonfinite outputs or negative EAF charge masses raise `CalculationError`. These safeguards do not establish a fully validated industrial operating envelope.

## Short aliases

Unique leaf names are accepted at the root of an override mapping. Workbook keys are also accepted directly. Three aliases from the originally agreed example remain supported: `economics.carbon_price_usd_per_tco2`, `dri.metallization_rate`, and `electricity.green`. New full configurations should use the canonical paths above. Supplying two aliases for one cell is an error, even if their values agree.
