/**
 * Mirrors '6. Production Cost' (rows 4-96).
 *
 * Every plant configuration's CAPEX and labour is built the same way:
 *
 *     contribution = perProcessRate x sizingQuantity x scale
 *
 * where the RATE is a lookup (rows 30-35 for CAPEX, rows 39-44 for labour) and
 * the SIZING QUANTITY comes from the live mass balances — how much hot metal
 * the BOF takes, how much DRI an EAF consumes, how much CO2 a capture unit
 * actually captures, and so on.
 *
 * NOTHING here is a frozen baseline number. Earlier versions of this module
 * hardcoded per-configuration totals extracted from the S00 baseline, which
 * silently went stale whenever an input moved a sizing quantity. That bug was
 * found and patched three separate times (capture rate, then % DRI in EAF, then
 * the ESF-fed families) before it became clear the pattern itself was the
 * problem: the fidelity harness never varies the BOF mass-balance inputs
 * (B26/B27/B31) or pig-iron share (B65), so frozen rows 4 and 9 passed all
 * 2,385 checks while being wrong for any user who touched those inputs.
 * Computing all 18 rows from rate x quantity removes the whole bug class.
 *
 * The four CAPEX scenario selectors ('6. Production Cost'!B30/B31/B33/B34) are
 * genuine user inputs in the workbook — low/mid/high capital-cost cases per
 * process — so they are threaded through as CapexScenarios rather than baked in
 * at their "(mid)" defaults. The Electric Smelting Furnace and Carbon Capture
 * rates have no selector in the source workbook (B32 is a bare '=C109'
 * reference and B35 is a direct calculation), so those two stay fixed.
 *
 * Maintenance is not a separate lookup: maintenance = capex x plant lifetime
 * (years), exactly, for every row — a pure unit-conversion identity confirmed
 * against all 18 rows' cached baseline values.
 */

/**
 * Plant financial inputs from 'Model Inputs & Outputs'. The workbook reads all
 * four live: '6. Production Cost'!A26 = B12*10^6, B26 = B13, C26 = B11*10^6, and
 * every labour cell (K49:K96) multiplies man-hours by B5. Earlier web versions
 * froze them at these defaults (TS-001), so editing them had no effect.
 */
export interface FinancialAssumptions {
  /** B11 — Annual Capacity (Mt/year) */
  annualCapacity: number;
  /** B12 — Annual Production (Mt/year) */
  annualProduction: number;
  /** B13 — Plant Lifetime (years) */
  plantLifetime: number;
  /** B5 — Mean Steel Worker Salary, hourly ($/h) */
  hourlyWage: number;
}

export const DEFAULT_FINANCIAL_ASSUMPTIONS: FinancialAssumptions = {
  annualCapacity: 2.2,
  annualProduction: 2,
  plantLifetime: 40,
  hourlyWage: 31.82,
};

/** Capacity, production and lifetime are denominators or scale factors, so they must be positive. */
export function validateFinancialAssumptions(f: FinancialAssumptions): void {
  for (const [name, value] of [
    ['Annual Capacity (B11)', f.annualCapacity],
    ['Annual Production (B12)', f.annualProduction],
    ['Plant Lifetime (B13)', f.plantLifetime],
  ] as const) {
    if (!Number.isFinite(value) || value <= 0) throw new Error(`${name} must be a positive number.`);
  }
  if (!Number.isFinite(f.hourlyWage) || f.hourlyWage < 0) {
    throw new Error('Mean Steel Worker Salary (B5) must be a non-negative number.');
  }
}

/** Annualised CAPEX per tLS = rate x quantity x C26 / B26 / A26 (rows 49-96, columns F-H). */
function capexScale(f: FinancialAssumptions): number {
  return f.annualCapacity / (f.annualProduction * f.plantLifetime);
}

/**
 * Selectable capital-cost cases, from '6. Production Cost'!B101:B115. Values are
 * the inflation-adjusted levelized CAPEX ($2022/unit) each option resolves to in
 * column G — i.e. the XLOOKUP result, precomputed, since the lookup table itself
 * is constant.
 *
 * NOTE: the workbook's 'Blast Furnace Greenfield (high) ' (B105) carries a stray
 * trailing space. Keys here are trimmed so option values compare cleanly; the
 * displayed labels in inputConfig.ts match.
 */
export const CAPEX_OPTIONS = {
  /** B30 -> B101:B105 */
  blastFurnace: {
    'Blast Furnace Retrofit (low)': 77.12551047587463,
    'Blast Furnace Retrofit (high)': 85.56590597838616,
    'Blast Furnace Greenfield (low)': 229.4051444765353,
    'Blast Furnace Greenfield (mid)': 313.33333333333337,
    'Blast Furnace Greenfield (high)': 407.40740740740745,
  },
  /** B31 -> B106:B108 */
  directReduction: {
    'Shaft Furnace (low)': 300.7045927429586,
    'Shaft Furnace (mid)': 367.264335599403,
    'Shaft Furnace (high)': 439.1758316234796,
  },
  /** B33 -> B110:B112 */
  basicOxygenFurnace: {
    'Basic Oxygen Furnace (low)': 148.14814814814815,
    'Basic Oxygen Furnace (mid)': 174.2750540857788,
    'Basic Oxygen Furnace (high)': 215.76899553675307,
  },
  /** B34 -> B113:B115 */
  electricArcFurnace: {
    'Electric Arc Furnace (low)': 250.52039024830702,
    'Electric Arc Furnace (mid)': 293.8114684795225,
    'Electric Arc Furnace (high)': 322.6987632363829,
  },
} as const;

export const DEFAULT_CAPEX_SCENARIOS = {
  blastFurnace: 'Blast Furnace Greenfield (mid)',
  directReduction: 'Shaft Furnace (mid)',
  basicOxygenFurnace: 'Basic Oxygen Furnace (mid)',
  electricArcFurnace: 'Electric Arc Furnace (mid)',
} as const;

/** The user's four capital-cost case selections ('6. Production Cost'!B30/B31/B33/B34). */
export interface CapexScenarios {
  blastFurnace: string;
  directReduction: string;
  basicOxygenFurnace: string;
  electricArcFurnace: string;
}

interface ProcessRates {
  blastFurnace: number;
  directReduction: number;
  electricSmeltingFurnace: number;
  basicOxygenFurnace: number;
  electricArcFurnace: number;
  carbonCapture: number;
}

/** Rates with no selector in the source workbook — B32 is '=C109', B35 is computed in place. */
const FIXED_CAPEX_RATES = {
  electricSmeltingFurnace: 218.73589164785554, // G32 (= G109, "Open Slag Bath Furnace")
  carbonCapture: 321.1327302935204, // G35 ("Capture Unit")
} as const;

/** Labour requirement (man-hours per unit, '6. Production Cost'!B39:B43); cost = hours x B5.
 *  Carbon Capture's man-hour requirement is 0 (B44), so it never contributes to labour. */
const LABOUR_HOURS = {
  blastFurnace: 1.2, // B39
  directReduction: 0.15, // B40
  electricSmeltingFurnace: 0.135, // B41
  basicOxygenFurnace: 0.1, // B42
  electricArcFurnace: 0.2, // B43
} as const;

function optionRate(table: Record<string, number>, selection: string, fallback: number): number {
  return table[selection.trim()] ?? fallback;
}

/** Resolves the four selectable CAPEX cases into a full per-process rate table. */
export function resolveCapexRates(scenarios: CapexScenarios): ProcessRates {
  return {
    blastFurnace: optionRate(CAPEX_OPTIONS.blastFurnace, scenarios.blastFurnace, CAPEX_OPTIONS.blastFurnace[DEFAULT_CAPEX_SCENARIOS.blastFurnace]),
    directReduction: optionRate(CAPEX_OPTIONS.directReduction, scenarios.directReduction, CAPEX_OPTIONS.directReduction[DEFAULT_CAPEX_SCENARIOS.directReduction]),
    basicOxygenFurnace: optionRate(CAPEX_OPTIONS.basicOxygenFurnace, scenarios.basicOxygenFurnace, CAPEX_OPTIONS.basicOxygenFurnace[DEFAULT_CAPEX_SCENARIOS.basicOxygenFurnace]),
    electricArcFurnace: optionRate(CAPEX_OPTIONS.electricArcFurnace, scenarios.electricArcFurnace, CAPEX_OPTIONS.electricArcFurnace[DEFAULT_CAPEX_SCENARIOS.electricArcFurnace]),
    electricSmeltingFurnace: FIXED_CAPEX_RATES.electricSmeltingFurnace,
    carbonCapture: FIXED_CAPEX_RATES.carbonCapture,
  };
}

export interface ProductionCostSizing {
  /** '13. BOF Mass Balance'!D19/1000 — hot metal per tLS (t). Sizes both the Blast Furnace
   *  and the Basic Oxygen Furnace in every BOF-fed pathway. */
  bofHotMetalMassTonsPerTls: number;
  /** '1. Blast Furnace'!D25 — BF Scope1 before CCS capture. */
  bfScope1BeforeCapture: number;
  /** '1. Blast Furnace'!D38 — BF Scope1 after CCS capture. */
  bfScope1AfterCapture: number;
  /** '9. BF Operational Constraints'!B41/1000 — DRI iron per tHM (t), BF(DRI)-BOF family. */
  bfDriMassTonsPerThm: number;
  /** NG-DRI Scope1 before DRI-route capture, per pellet grade. */
  driNgScope1: { bfGrade: number; drGrade: number };
  /** NG-DRI+CCS Scope1 after DRI-route capture, per pellet grade. */
  driNgCcsScope1: { bfGrade: number; drGrade: number };
  /** '12. EAF...'!D31/D36 /1000 — DRI per tLS consumed by a directly-DRI-fed EAF, per grade. */
  eafDriMassTonsPerTls: { bfGrade: number; drGrade: number };
  /** '12. EAF...'/1000 — ESF hot metal per tLS consumed by the EAF (grade-independent). */
  esfEafHotMetalMassTonsPerTls: number;
  /** '11. ESF...'!D42/E42 /1000 — DRI basis per tLS consumed by the ESF, per grade. */
  esfDriBasisTonsPerTls: { bfGrade: number; drGrade: number };
  /** '12. EAF...'/1000 — pig iron per tLS in the Pig-Iron-EAF pathway (driven by B65). */
  pigIronMassTonsPerTls: number;
}

interface ConfigResult {
  capex: number;
  labor: number;
}

/**
 * All 18 plant configurations (rows 4-21), each as rate x live quantity.
 * Capture quantities are (mass through the unit) x (Scope1 removed) / 1000.
 */
function computeConfigs(sizing: ProductionCostSizing, rate: ProcessRates, finance: FinancialAssumptions): Record<number, ConfigResult> {
  const scale = capexScale(finance);
  const capex = (process: keyof ProcessRates, quantity: number) => rate[process] * quantity * scale;
  const labor = (process: keyof typeof LABOUR_HOURS, quantity: number) => LABOUR_HOURS[process] * finance.hourlyWage * quantity;

  const hm = sizing.bofHotMetalMassTonsPerTls;
  type Grade = 'bfGrade' | 'drGrade';

  // --- BF-BOF family (rows 4-7) ---
  const bfBofCapex = capex('blastFurnace', hm) + capex('basicOxygenFurnace', 1);
  const bfBofLabor = labor('blastFurnace', hm) + labor('basicOxygenFurnace', 1);
  const bfCaptureQty = (hm * (sizing.bfScope1BeforeCapture - sizing.bfScope1AfterCapture)) / 1000;

  const bfDriMass = sizing.bfDriMassTonsPerThm * hm;
  const bfDriBofCapex = bfBofCapex + capex('directReduction', bfDriMass);
  const bfDriBofLabor = bfBofLabor + labor('directReduction', bfDriMass);
  const bfDriCaptureQty = (bfDriMass * (sizing.driNgScope1.bfGrade - sizing.driNgCcsScope1.bfGrade)) / 1000;

  // --- EAF families ---
  const eafDriCapex = (g: Grade) => capex('directReduction', sizing.eafDriMassTonsPerTls[g]) + capex('electricArcFurnace', 1);
  const eafDriLabor = (g: Grade) => labor('directReduction', sizing.eafDriMassTonsPerTls[g]) + labor('electricArcFurnace', 1);
  const eafDriCaptureQty = (g: Grade) =>
    (sizing.eafDriMassTonsPerTls[g] * (sizing.driNgScope1[g] - sizing.driNgCcsScope1[g])) / 1000;

  // --- ESF-fed families: the ESF's DRI need scales with the hot metal drawn from it ---
  const esfEafDri = (g: Grade) => sizing.esfEafHotMetalMassTonsPerTls * sizing.esfDriBasisTonsPerTls[g];
  const esfBofDri = (g: Grade) => hm * sizing.esfDriBasisTonsPerTls[g];
  const captureQty = (driQty: number, g: Grade) => (driQty * (sizing.driNgScope1[g] - sizing.driNgCcsScope1[g])) / 1000;

  const esfEafCapex = (g: Grade) =>
    capex('directReduction', esfEafDri(g)) + capex('electricSmeltingFurnace', sizing.esfEafHotMetalMassTonsPerTls) + capex('electricArcFurnace', 1);
  const esfEafLabor = (g: Grade) =>
    labor('directReduction', esfEafDri(g)) + labor('electricSmeltingFurnace', sizing.esfEafHotMetalMassTonsPerTls) + labor('electricArcFurnace', 1);
  const esfBofCapex = (g: Grade) =>
    capex('directReduction', esfBofDri(g)) + capex('electricSmeltingFurnace', hm) + capex('basicOxygenFurnace', 1);
  const esfBofLabor = (g: Grade) =>
    labor('directReduction', esfBofDri(g)) + labor('electricSmeltingFurnace', hm) + labor('basicOxygenFurnace', 1);

  return {
    4: { capex: bfBofCapex, labor: bfBofLabor },
    5: { capex: bfBofCapex + capex('carbonCapture', bfCaptureQty), labor: bfBofLabor },
    6: { capex: bfDriBofCapex, labor: bfDriBofLabor },
    7: { capex: bfDriBofCapex + capex('carbonCapture', bfDriCaptureQty), labor: bfDriBofLabor },

    8: { capex: capex('electricArcFurnace', 1), labor: labor('electricArcFurnace', 1) },
    9: {
      capex: capex('electricArcFurnace', 1) + capex('blastFurnace', sizing.pigIronMassTonsPerTls),
      labor: labor('electricArcFurnace', 1) + labor('blastFurnace', sizing.pigIronMassTonsPerTls),
    },

    10: { capex: eafDriCapex('bfGrade'), labor: eafDriLabor('bfGrade') },
    11: { capex: eafDriCapex('drGrade'), labor: eafDriLabor('drGrade') },
    12: { capex: eafDriCapex('bfGrade') + capex('carbonCapture', eafDriCaptureQty('bfGrade')), labor: eafDriLabor('bfGrade') },
    13: { capex: eafDriCapex('drGrade') + capex('carbonCapture', eafDriCaptureQty('drGrade')), labor: eafDriLabor('drGrade') },

    14: { capex: esfEafCapex('bfGrade'), labor: esfEafLabor('bfGrade') },
    15: { capex: esfEafCapex('drGrade'), labor: esfEafLabor('drGrade') },
    16: { capex: esfEafCapex('bfGrade') + capex('carbonCapture', captureQty(esfEafDri('bfGrade'), 'bfGrade')), labor: esfEafLabor('bfGrade') },
    17: { capex: esfEafCapex('drGrade') + capex('carbonCapture', captureQty(esfEafDri('drGrade'), 'drGrade')), labor: esfEafLabor('drGrade') },

    18: { capex: esfBofCapex('bfGrade'), labor: esfBofLabor('bfGrade') },
    19: { capex: esfBofCapex('drGrade'), labor: esfBofLabor('drGrade') },
    20: { capex: esfBofCapex('bfGrade') + capex('carbonCapture', captureQty(esfBofDri('bfGrade'), 'bfGrade')), labor: esfBofLabor('bfGrade') },
    21: { capex: esfBofCapex('drGrade') + capex('carbonCapture', captureQty(esfBofDri('drGrade'), 'drGrade')), labor: esfBofLabor('drGrade') },
  };
}

/** 'Exhaustive Results' row (4-60, excluding section headers) -> production-cost config row (4-21). */
export const PATHWAY_ROW_TO_PRODUCTION_COST_ROW: Record<number, number> = {
  4: 4, 5: 4, 6: 4, 7: 5,
  8: 6, 9: 7, 10: 6, 11: 6, 12: 6, 13: 6, 14: 6, 15: 7, 16: 6, 17: 6, 18: 6, 19: 6,
  21: 8, 22: 9,
  24: 10, 25: 12, 26: 10, 27: 10, 28: 10, 29: 10, 30: 11, 31: 13, 32: 11, 33: 11, 34: 11, 35: 11,
  37: 14, 38: 16, 39: 14, 40: 14, 41: 14, 42: 14, 43: 15, 44: 17, 45: 15, 46: 15, 47: 15, 48: 15,
  50: 18, 51: 20, 52: 18, 53: 18, 54: 18, 55: 18, 56: 19, 57: 21, 58: 19, 59: 19, 60: 19,
};

export interface ProductionCostResult {
  capex: number;
  maintenance: number;
  labor: number;
}

/**
 * @param exhaustiveResultsRow the pathway's row on 'Exhaustive Results' (4-60)
 * @param maintenanceRate Model Inputs & Outputs!B3 (Maintenance Rate, default 0.045)
 * @param sizing live mass-balance/capture values — see ProductionCostSizing
 * @param rates per-process CAPEX rates from resolveCapexRates()
 * @param finance B5/B11/B12/B13 plant financial inputs
 */
export function computeProductionCost(
  exhaustiveResultsRow: number,
  maintenanceRate: number,
  sizing: ProductionCostSizing,
  rates: ProcessRates,
  finance: FinancialAssumptions = DEFAULT_FINANCIAL_ASSUMPTIONS,
): ProductionCostResult {
  const configRow = PATHWAY_ROW_TO_PRODUCTION_COST_ROW[exhaustiveResultsRow];
  const config = computeConfigs(sizing, rates, finance)[configRow];
  return {
    capex: config.capex,
    // J4:J21 = B3 x SUM(F)/A26, and F = rate x qty x C26, so maintenance = B3 x capex x B13.
    maintenance: maintenanceRate * config.capex * finance.plantLifetime,
    labor: config.labor,
  };
}
