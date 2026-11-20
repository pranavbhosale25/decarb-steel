/**
 * Mirrors '10. DRI Mass & Energy Balance'. Two parallel columns in the
 * source (D = BF-Grade pellets, E = DR-Grade pellets) with grade-specific
 * reduction degrees (D53/E53) feeding grade-specific DRI composition
 * (D73:D76 / E73:E76) and H2-preheat energy (D154/E154 etc, via D88/E88).
 *
 * Rows 91-131 (the NG/H2 reformer-gas split feeding the 'C15/D15/E15'
 * summary outputs) are a known workbook quirk: they reference ONLY the
 * BF-grade (D-column) carbon fraction regardless of which grade's pathway
 * is being evaluated downstream — replicated here verbatim rather than
 * "corrected", since the fidelity target is the workbook's actual behavior.
 */
import { MW, REFORMER_CONSTANTS, H2_CP_COEFFICIENTS } from '../constants/molecularWeights.ts';

export interface DriGradeConstants {
  /** D53 (BF-Grade: 0.9158) / E53 (DR-Grade: 0.95) — reduction degree. */
  reductionDegree: number;
}

export const BF_GRADE_DRI_CONSTANTS: DriGradeConstants = { reductionDegree: 0.9158 };
export const DR_GRADE_DRI_CONSTANTS: DriGradeConstants = { reductionDegree: 0.95 };

export interface DriCompositionResult {
  /** D73/E73 */
  feFractionDri: number;
  /** D74/E74 */
  feOFractionDri: number;
  /** D75/E75 */
  gangueFractionDri: number;
  /** D76/E76 */
  cFractionDri: number;
  /** D78/E78 — kg DRI produced per 1000kg basis. */
  driYieldPerBasis: number;
  /** D88/E88 — intermediate energy/mass term feeding the H2-preheat calc (row 150). */
  row88Value: number;
}

/**
 * Rows 52-89: DRI mass balance and composition for one pellet grade.
 * @param cContentDri Model Inputs & Outputs!B42 (Carbon Content of DRI, default 0.02)
 * @param metallizationRate Model Inputs & Outputs!B41 (Metallization Rate, default 0.94)
 */
export function computeDriComposition(
  grade: DriGradeConstants,
  cContentDri: number,
  metallizationRate: number,
): DriCompositionResult {
  const massBasisDri = 1000; // D52/E52
  const nonReducedFraction = 1 - grade.reductionDegree; // D54/E54

  const massFeReduced = massBasisDri * grade.reductionDegree; // D60/E60
  const molesFe2o3Reduced = massFeReduced / MW.fe2o3; // D61/E61
  const massFeNotReduced = massBasisDri * nonReducedFraction; // D62/E62

  const molesFeMetal = molesFe2o3Reduced * 2 * metallizationRate; // D64/E64
  const massFeMetal = molesFeMetal * MW.fe; // D65/E65
  const molesFeOResidual = molesFe2o3Reduced * 2 * (1 - metallizationRate); // D66/E66
  const massFeOResidual = molesFeOResidual * MW.feo; // D67/E67
  const massGangue = massFeNotReduced; // D68/E68 (= D62/E62)

  const massCarbon = (cContentDri * (massFeMetal + massFeOResidual + massGangue)) / (1 - cContentDri); // D69/E69
  const totalDriMass = massCarbon + massGangue + massFeOResidual + massFeMetal; // D71/E71

  const feFractionDri = massFeMetal / totalDriMass; // D73/E73
  const feOFractionDri = massFeOResidual / totalDriMass; // D74/E74
  const gangueFractionDri = massGangue / totalDriMass; // D75/E75
  const cFractionDri = massCarbon / totalDriMass; // D76/E76
  const driYieldPerBasis = (massBasisDri / totalDriMass) * 1000; // D78/E78

  // rows 82-89: feeds both the NG/H2-split section (D88 only) and the H2-preheat energy calc (D88/E88).
  const r82 = 1.5; // D82/E82
  const r83 = 0.5; // D83/E83
  const molesFeMetalPerBasis = (feFractionDri * massBasisDri) / MW.fe; // D85/E85
  const molesFeOPerBasis = (feOFractionDri * massBasisDri) / MW.feo; // D86/E86
  const row88Value = molesFeMetalPerBasis * r82 + molesFeOPerBasis * r83; // D88/E88

  return { feFractionDri, feOFractionDri, gangueFractionDri, cFractionDri, driYieldPerBasis, row88Value };
}

export interface NgH2SplitResult {
  /** D123 — electricity/H2-linked mass split output ('D15' summary cell). */
  electricitySplitOutput: number;
  /** D130 — NG-linked mass split output ('E15' summary cell). */
  ngSplitOutput: number;
  /** D131 + D127 — combined H2/NG mass split output ('C15' summary cell). */
  combinedSplitOutput: number;
  /** D99 (== I9 == D117) — reformer gas quantity, needed directly by sheet 2 (NG-DRI variant). */
  reformerGasQty: number;
  /** D102 (== J9) — final NG quantity before the Flex-H2 split, needed directly by sheet 2. */
  finalNgQty: number;
  /** D93 (== C12 == C26) — H2-equivalent moles*CH4-molar-weight quantity, needed directly by sheet 2. */
  coEquivalent: number;
}

/**
 * Rows 91-131: NG/H2 reformer-gas split. Per the workbook quirk noted above,
 * this always uses the BF-grade carbon fraction (row 76, D column) as its
 * input, regardless of which grade's pathway is being computed.
 * @param cFractionDriBfGrade D76 — BF-grade computeDriComposition(...).cFractionDri
 * @param flexH2Fraction Model Inputs & Outputs!B50 (% H2 in Flex-DRI feed, default 0.5)
 */
export function computeNgH2Split(cFractionDriBfGrade: number, flexH2Fraction: number): NgH2SplitResult {
  const massBasisDri = 1000; // D52
  const massCarbon = cFractionDriBfGrade * massBasisDri; // D91
  const molesCarbon = massCarbon / MW.c; // D92
  const coEquivalent = molesCarbon * MW.ch4; // D93 (== D112)

  const r98 = 287.5; // D98
  const reformerGasQty = r98 * REFORMER_CONSTANTS.ngDensityFactor; // D99 (== D117)

  const r108 = 875; // D108 (distinct constant from D98)
  const r109 = r108 * REFORMER_CONSTANTS.d38; // D109
  const r110 = (r109 * REFORMER_CONSTANTS.h2LhvMjPerKg) / 1000; // D110

  const r118 = (reformerGasQty * REFORMER_CONSTANTS.d40) / 1000; // D118

  const electricitySplitInput = flexH2Fraction * r110; // D122
  const electricitySplitOutput = (electricitySplitInput / REFORMER_CONSTANTS.h2LhvMjPerKg) * 1000; // D123

  const ngSplitInput = (1 - flexH2Fraction) * r118; // D126
  const ngSplitFromR118 = (ngSplitInput / REFORMER_CONSTANTS.d40) * 1000; // D127

  const netQty = (reformerGasQty * MW.c) / MW.ch4 - massCarbon; // D100/D101
  const finalNgQty = (netQty * MW.co2) / MW.c; // D102
  const ngSplitOutput = finalNgQty * (1 - flexH2Fraction); // D130

  const combinedH2Split = coEquivalent * flexH2Fraction; // D131
  const combinedSplitOutput = combinedH2Split + ngSplitFromR118; // C15 = D131 + D127

  return { electricitySplitOutput, ngSplitOutput, combinedSplitOutput, reformerGasQty, finalNgQty, coEquivalent };
}

export interface H2PreheatEnergyResult {
  /** D154/E154 */
  h2PreheatEnergyLowScenario: number;
  /** D157/E157 */
  ngEquivalentEnergy: number;
  /** D158/E158 */
  h2EquivalentEnergy: number;
}

/**
 * Rows 137-158: H2 preheating enthalpy demand for the DRI shaft, per pellet grade.
 * @param row88Value grade-specific computeDriComposition(...).row88Value
 * @param shaftTempK Model Inputs & Outputs!B47 (DRI Shaft Temperature, default 1073 K)
 * @param h2FeedRatio Model Inputs & Outputs!B48 (H2 Feed Ratio, default 4.75)
 */
export function computeH2PreheatEnergy(
  row88Value: number,
  shaftTempK: number,
  h2FeedRatio: number,
): H2PreheatEnergyResult {
  const refTempK = 298; // D140
  const { a, b, c, d, e } = H2_CP_COEFFICIENTS;
  // D143/E143 — enthalpy integral (Shomate-style), local to this sheet's H2 preheat calc.
  const enthalpyIntegral =
    e +
    a * (shaftTempK - refTempK) +
    (b / 2) * (shaftTempK ** 2 - refTempK ** 2) -
    c * (1 / shaftTempK - 1 / refTempK) +
    (d / 3) * (shaftTempK ** 3 - refTempK ** 3);

  const r150 = row88Value * h2FeedRatio; // D150/E150
  const r152 = (r150 * enthalpyIntegral * 1000) / 3.6e6; // D152/E152, Model Inputs & Outputs!$C$137 = 3.6e6

  const lowScenarioEfficiency = 95 / 100; // D137/E137
  const highScenarioEfficiency = 90 / 100; // D138/E138
  const h2PreheatEnergyLowScenario = r152 / lowScenarioEfficiency; // D154/E154
  const r156 = r152 / highScenarioEfficiency; // D156/E156

  const ngEquivalentEnergy = (r156 / REFORMER_CONSTANTS.d40) * 3.6; // D157/E157
  const h2EquivalentEnergy = (r156 / REFORMER_CONSTANTS.h2LhvMjPerKg) * 3.6; // D158/E158

  return { h2PreheatEnergyLowScenario, ngEquivalentEnergy, h2EquivalentEnergy };
}
