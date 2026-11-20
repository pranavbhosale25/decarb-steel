/**
 * Mirrors '9. BF Operational Constraints' (rows 5-96, three near-identical
 * blocks: Scrap-in-BF rows 5-31, DRI-in-BF rows 35-64, H2-only-in-BF rows
 * 67-96). The H2-only block is literally "treat BF(H2) as BF(Scrap) with
 * minimum allowable scrap and maximum allowable hydrogen" per the sheet's
 * own note at E72 — it reuses the Scrap block's coefficients and lookup
 * table verbatim (B95:I96 == B30:I31, K72:M94 == K7:M29 in the workbook),
 * just with the scrap ratio fixed at 0.005 and H2 injection forced on.
 *
 * This is also where the 'MAX' input sentinel is resolved: B33 -> 0.327,
 * B34 -> 0.362 (mirrors B8/B40).
 */

export interface FeasibilityCoefficients {
  coke: LinearFit;
  limestone: LinearFit;
  slag: LinearFit;
  aft: LinearFit;
  topGasTemp: LinearFit;
  tce: LinearFit;
  productivity: LinearFit;
  o2Enrich: LinearFit;
}

interface LinearFit {
  intercept: number;
  coef: number;
}

const fit = (intercept: number, coef: number): LinearFit => ({ intercept, coef });

/** Scrap-block coefficients (rows 30-31) — also reused verbatim by the H2-only block (rows 95-96). */
export const SCRAP_COEFFICIENTS: FeasibilityCoefficients = {
  coke: fit(392.327863, -0.3682465),
  limestone: fit(86.6726054, -0.0907715),
  slag: fit(226.745864, -0.2308101),
  aft: fit(1971, -0.3737),
  topGasTemp: fit(197.457241, -0.0383112),
  tce: fit(1.1772278, 0.00017206),
  productivity: fit(4205, 3.158),
  o2Enrich: fit(67.2332864, -0.0431339),
};

/** DRI-block coefficients (rows 61-62) — a separate regression fit from the scrap block. */
export const DRI_COEFFICIENTS: FeasibilityCoefficients = {
  coke: fit(392.3269, -0.3298932),
  limestone: fit(86.672512, -0.0818391),
  slag: fit(226.745471, -0.2018968),
  aft: fit(1971, -0.3385),
  topGasTemp: fit(197.323309, -0.0307565),
  tce: fit(1.17723327, 0.00015545),
  productivity: fit(4205, 2.861),
  o2Enrich: fit(67.2330827, -0.0385866),
};

/** Allowable-H2-injection-given-ratio lookup (columns K/M). Scrap and H2-only
 *  blocks share this exact table (K7:M29 == K72:M94 in the workbook); the DRI
 *  block (K39:M64) has its own, larger table. */
export interface H2AllowanceRow {
  ratio: number;
  h2KgPerThm: number;
}

export const SCRAP_H2_ALLOWANCE_TABLE: readonly H2AllowanceRow[] = [
  { ratio: 0.005, h2KgPerThm: 38 }, { ratio: 0.02, h2KgPerThm: 37 },
  { ratio: 0.035, h2KgPerThm: 36 }, { ratio: 0.05, h2KgPerThm: 35 },
  { ratio: 0.065, h2KgPerThm: 34 }, { ratio: 0.08, h2KgPerThm: 33 },
  { ratio: 0.095, h2KgPerThm: 32 }, { ratio: 0.11, h2KgPerThm: 31 },
  { ratio: 0.125, h2KgPerThm: 30 }, { ratio: 0.14, h2KgPerThm: 29 },
  { ratio: 0.155, h2KgPerThm: 28 }, { ratio: 0.17, h2KgPerThm: 27 },
  { ratio: 0.185, h2KgPerThm: 26 }, { ratio: 0.2, h2KgPerThm: 25 },
  { ratio: 0.215, h2KgPerThm: 22 }, { ratio: 0.23, h2KgPerThm: 19 },
  { ratio: 0.245, h2KgPerThm: 16 }, { ratio: 0.26, h2KgPerThm: 13 },
  { ratio: 0.275, h2KgPerThm: 10 }, { ratio: 0.29, h2KgPerThm: 7 },
  { ratio: 0.305, h2KgPerThm: 4 }, { ratio: 0.32, h2KgPerThm: 1 },
  { ratio: 0.33, h2KgPerThm: 0 },
];

export const DRI_H2_ALLOWANCE_TABLE: readonly H2AllowanceRow[] = [
  { ratio: 0.005, h2KgPerThm: 38 }, { ratio: 0.02, h2KgPerThm: 37 },
  { ratio: 0.035, h2KgPerThm: 36 }, { ratio: 0.05, h2KgPerThm: 35 },
  { ratio: 0.065, h2KgPerThm: 34 }, { ratio: 0.08, h2KgPerThm: 34 },
  { ratio: 0.095, h2KgPerThm: 33 }, { ratio: 0.11, h2KgPerThm: 32 },
  { ratio: 0.125, h2KgPerThm: 31 }, { ratio: 0.14, h2KgPerThm: 30 },
  { ratio: 0.155, h2KgPerThm: 29 }, { ratio: 0.17, h2KgPerThm: 27 },
  { ratio: 0.185, h2KgPerThm: 26 }, { ratio: 0.2, h2KgPerThm: 25 },
  { ratio: 0.215, h2KgPerThm: 25 }, { ratio: 0.23, h2KgPerThm: 24 },
  { ratio: 0.245, h2KgPerThm: 21 }, { ratio: 0.26, h2KgPerThm: 18 },
  { ratio: 0.275, h2KgPerThm: 16 }, { ratio: 0.29, h2KgPerThm: 13 },
  { ratio: 0.305, h2KgPerThm: 10 }, { ratio: 0.32, h2KgPerThm: 7 },
  { ratio: 0.335, h2KgPerThm: 5 }, { ratio: 0.35, h2KgPerThm: 1 },
  { ratio: 0.36, h2KgPerThm: 0 }, { ratio: 0.362, h2KgPerThm: 0 },
];

/** B8/B40: resolves the 'MAX' input sentinel to its concrete feasible value. */
export function resolveMaxSentinel(value: number | 'MAX', maxValue: number): number {
  return value === 'MAX' ? maxValue : value;
}

/** B9/C9, B41/C41, B74/C74: iron-source/pellet mass balance per tonne hot metal (THM). */
function massBalance(ratio: number, feIron: number, fePellet: number, feHm: number) {
  const complement = 1 - ratio;
  const massIron = (feHm * 1000) / (feIron + fePellet * (complement / ratio));
  const massPellet = (massIron / ratio) * complement;
  return { massIron, massPellet };
}

/** B14/B46/B79: INDEX/MATCH nearest-value lookup — allowable H2 injection given the burden ratio. */
function nearestH2Allowance(ratio: number, table: readonly H2AllowanceRow[]): number {
  let best = table[0];
  let bestDelta = Math.abs(best.ratio - ratio);
  for (const row of table) {
    const delta = Math.abs(row.ratio - ratio);
    if (delta < bestDelta) {
      best = row;
      bestDelta = delta;
    }
  }
  return best.h2KgPerThm;
}

export interface BfConstraintBlockResult {
  ratio: number;
  massIron: number;
  massPellet: number;
  /** kg H2/THM allowed for this burden ratio; 0 if combineWithH2Injection is false. */
  h2InjectionQtyKgPerThm: number;
  /** kg coke/THM — B24 ('Rate'), after any H2-injection adjustment. */
  cokeKgPerThm: number;
  /** kg limestone/THM, after any H2-injection adjustment. */
  limestoneKgPerThm: number;
  /** kg slag/THM, after any H2-injection adjustment. */
  slagKgPerThm: number;
  /** THM/day — unaffected by H2 injection. */
  productivityThmPerDay: number;
  /** Adiabatic flame temperature, °C. */
  aftC: number;
  /** Top gas temperature, °C. */
  topGasTempC: number;
  /** Thermochemical energy, GJ. */
  tceGj: number;
  /** O2 enrichment, m3/THM. */
  o2EnrichM3PerThm: number;
}

/**
 * Computes one of the three near-term BF constraint blocks (Scrap, DRI, or
 * the H2-only block treated as fixed-ratio Scrap). Mirrors rows 7-31 /
 * 39-64 / 72-96 verbatim, including the literal (non-algebraically-reduced)
 * H2-adjustment terms for AFT/TopGasTemp/TCE/O2Enrich so intermediate
 * rounding matches the workbook.
 */
export function computeBfConstraintBlock(
  ratio: number,
  combineWithH2Injection: boolean,
  feIron: number,
  fePellet: number,
  feHm: number,
  coefficients: FeasibilityCoefficients,
  h2AllowanceTable: readonly H2AllowanceRow[],
): BfConstraintBlockResult {
  const { massIron, massPellet } = massBalance(ratio, feIron, fePellet, feHm);
  const h2Qty = combineWithH2Injection ? nearestH2Allowance(ratio, h2AllowanceTable) : 0;

  const regress = (fitFn: LinearFit) => fitFn.intercept + fitFn.coef * massIron;

  // Row 19: base (non-H2) rates, rounded to whole units as in the workbook.
  const cokeBase = Math.round(regress(coefficients.coke));
  const limestoneBase = Math.round(regress(coefficients.limestone));
  const slagBase = Math.round(regress(coefficients.slag));
  const productivity = Math.round(regress(coefficients.productivity));

  // Row 20: H2-adjusted rates (only meaningful when combineWithH2Injection is true).
  const cokeH2 = cokeBase + h2Qty * -2.1;
  const limestoneH2 = limestoneBase + h2Qty * -0.153;
  const slagH2 = slagBase + h2Qty * -0.4;

  // Row 24: final picked/derived feasibility outputs.
  const coke = combineWithH2Injection ? cokeH2 : cokeBase;

  const o2EnrichBase = regress(coefficients.o2Enrich);
  const o2Enrich = combineWithH2Injection ? h2Qty * 1.83 + o2EnrichBase : o2EnrichBase;

  const aftBase = regress(coefficients.aft);
  const aft = combineWithH2Injection ? -13.05 * h2Qty + 2.5 * o2Enrich + aftBase : aftBase;

  const topGasBase = regress(coefficients.topGasTemp);
  const topGasTemp = combineWithH2Injection
    ? topGasBase +
      h2Qty * 2.55 +
      -1.52 * (h2Qty * 1.83 + o2EnrichBase - o2EnrichBase) +
      0.00419 * h2Qty * (h2Qty * 1.83 + o2EnrichBase)
    : topGasBase;

  const tceBase = regress(coefficients.tce);
  const tce = combineWithH2Injection
    ? tceBase + h2Qty * 0.0054807 + -0.0056002 * (h2Qty * 1.83 + o2EnrichBase - o2EnrichBase)
    : tceBase;

  return {
    ratio,
    massIron,
    massPellet,
    h2InjectionQtyKgPerThm: h2Qty,
    cokeKgPerThm: coke,
    limestoneKgPerThm: combineWithH2Injection ? limestoneH2 : limestoneBase,
    slagKgPerThm: combineWithH2Injection ? slagH2 : slagBase,
    productivityThmPerDay: productivity,
    aftC: aft,
    topGasTempC: topGasTemp,
    tceGj: tce,
    o2EnrichM3PerThm: o2Enrich,
  };
}

/** B7:D9 physical constants shared by the Scrap and H2-only blocks. */
const SCRAP_FE_FRACTIONS = { feIron: 0.94, fePellet: 0.664, feHm: 0.952 };
/** B39:D41 physical constants for the DRI block (DRI has a lower Fe fraction than scrap). */
const DRI_FE_FRACTIONS = { feIron: 0.897, fePellet: 0.664, feHm: 0.952 };

export interface BfOperationalConstraints {
  scrapRatioResolved: number;
  driRatioResolved: number;
  scrapBlock: BfConstraintBlockResult;
  driBlock: BfConstraintBlockResult;
  /** B73/B78: fixed minimum-scrap ratio (0.005) with H2 injection forced on. */
  h2OnlyBlock: BfConstraintBlockResult;
}

export function computeBfOperationalConstraints(
  scrapRatioInput: number | 'MAX',
  driRatioInput: number | 'MAX',
  combineWithH2Injection: boolean,
): BfOperationalConstraints {
  const scrapRatioResolved = resolveMaxSentinel(scrapRatioInput, 0.327);
  const driRatioResolved = resolveMaxSentinel(driRatioInput, 0.362);

  const scrapBlock = computeBfConstraintBlock(
    scrapRatioResolved,
    combineWithH2Injection,
    SCRAP_FE_FRACTIONS.feIron,
    SCRAP_FE_FRACTIONS.fePellet,
    SCRAP_FE_FRACTIONS.feHm,
    SCRAP_COEFFICIENTS,
    SCRAP_H2_ALLOWANCE_TABLE,
  );

  const driBlock = computeBfConstraintBlock(
    driRatioResolved,
    combineWithH2Injection,
    DRI_FE_FRACTIONS.feIron,
    DRI_FE_FRACTIONS.fePellet,
    DRI_FE_FRACTIONS.feHm,
    DRI_COEFFICIENTS,
    DRI_H2_ALLOWANCE_TABLE,
  );

  // H2-only block: always scrap physical constants + scrap coefficients/table,
  // fixed ratio 0.005, H2 injection always forced on (B73=0.005 literal, B78=True literal).
  const h2OnlyBlock = computeBfConstraintBlock(
    0.005,
    true,
    SCRAP_FE_FRACTIONS.feIron,
    SCRAP_FE_FRACTIONS.fePellet,
    SCRAP_FE_FRACTIONS.feHm,
    SCRAP_COEFFICIENTS,
    SCRAP_H2_ALLOWANCE_TABLE,
  );

  return { scrapRatioResolved, driRatioResolved, scrapBlock, driBlock, h2OnlyBlock };
}
