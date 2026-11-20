/**
 * Mirrors '8. Hydrogen Production' — the on-site H2 production techno-economic
 * sub-model (SMR, SMR+CCS at two capture rates, on-site Electrolysis). Feeds
 * '7. Hydrogen Options & Inputs' rows 39-49's on-site cost/emissions table,
 * which sheet07-hydrogenOptions.ts's computeH2Supply() already accepts as
 * onsiteCostUsdPerKg/onsiteEmissionsKgPerKg parameters.
 *
 * Cost figures and SMR Scope1/Scope2 emissions factors are extracted as
 * CONSTANTS rather than re-derived: tracing their full dependency chain
 * (production-scale sizing via B75/B76/B90-B92, SMR capital/opex via
 * B140-B145, Electrolysis CAPEX via B66:AE66) shows none of it touches any
 * input this app exposes (Tier-1 or advanced) — it's driven entirely by the
 * model's fixed plant-capacity/lifetime assumptions (2.2 Mt/yr, 25-40yr).
 *
 * One workbook quirk found while tracing this: B91 (feeding the "kg H2/tonne
 * steel" production-scale ratio, B92=B90*B91) references
 * '5. Electric Arc Furnace'!C33, which is just the fixed "Electrodes: 2 kg/tLS"
 * constant — conceptually unrelated to H2 production scale. Looks like an
 * arbitrary/incorrect cell reference in the source workbook (the same class
 * of bug as the Pig-Iron Electrodes/B303 quirk elsewhere) — preserved via its
 * cached value rather than "fixed", since B92 doesn't feed anything this
 * module exposes anyway (it's several steps upstream of the SMR/electrolysis
 * cost constants below, not a direct output).
 *
 * Electrolysis (Green) on-site emissions is the one figure computed live
 * here, not extracted as a constant: B71 = B18*B42, where B42 (55.8 kWh/kg H2)
 * is fixed but B18 = 'Model Inputs & Outputs'!B114 (Green Electricity Scope 2
 * factor) unconditionally — sheet 8's A13 label is hardcoded to "Electricity
 * (Green)" so B18's IF branch always selects B114, never B113, regardless of
 * the global Green Electricity toggle (B16). I.e. on-site electrolysis is
 * modeled as inherently green-powered; only the green Scope2 *factor* input
 * (materialPrices.electricityGreenScope2) can move this number, not the toggle.
 */
import type { MaterialPrices } from '../constants/materialPrices.ts';

const ELECTROLYSIS_ELECTRICAL_USAGE_KWH_PER_KG = 55.8; // B42

export interface OnsiteH2Result {
  costUsdPerKg: number;
  scope1KgPerKg: number;
  scope2KgPerKg: number;
}

interface OnsiteH2Base {
  costUsdPerKg: number; // B148/B149/B150/C68
  scope1KgPerKg: number; // B153/B154/B155 (0 for Electrolysis)
  scope2KgPerKg: number; // C153/C154/C155 (computed live for Electrolysis, see module doc)
}

const ONSITE_H2_BASE: Record<string, OnsiteH2Base> = {
  'Steam Methane Reformation': { costUsdPerKg: 1.6513125399971558, scope1KgPerKg: 9.026820690439969, scope2KgPerKg: 0.3744 },
  'Steam Methane Reformation +CCS (52% CO2 Capture)': {
    costUsdPerKg: 2.0257961838872247,
    scope1KgPerKg: 5.295734805058115,
    scope2KgPerKg: 0.5148,
  },
  'Steam Methane Reformation +CCS (85% CO2 Capture)': {
    costUsdPerKg: 2.5896715926127767,
    scope1KgPerKg: 1.8805876438416604,
    scope2KgPerKg: 1.7238,
  },
  'Electrolysis (Green)': { costUsdPerKg: 5.855101723828849, scope1KgPerKg: 0, scope2KgPerKg: 0 }, // scope2KgPerKg unused, computed live below
};

/**
 * @param method Model Inputs & Outputs!B69
 */
export function computeOnsiteH2Production(method: string, p: MaterialPrices): OnsiteH2Result {
  const base = ONSITE_H2_BASE[method];
  if (!base) throw new Error(`Unknown on-site H2 production method: ${method}`);

  if (method === 'Electrolysis (Green)') {
    const scope2 = p.electricityGreenScope2 * ELECTROLYSIS_ELECTRICAL_USAGE_KWH_PER_KG; // B71 = B18*B42
    return { costUsdPerKg: base.costUsdPerKg, scope1KgPerKg: base.scope1KgPerKg, scope2KgPerKg: scope2 };
  }

  return { costUsdPerKg: base.costUsdPerKg, scope1KgPerKg: base.scope1KgPerKg, scope2KgPerKg: base.scope2KgPerKg };
}
