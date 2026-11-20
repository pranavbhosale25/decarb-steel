/**
 * Mirrors '14. Enthalpy Calculations' — but only the ~15 cells actually on
 * the critical path from 'Exhaustive Results' (via sheets 11 and 12), not
 * the full 883-cell sheet. Each is a Shomate-style integrated heat-capacity
 * formula; the sheet uses four distinct template shapes (differing in
 * scaling factors and which terms are present) plus one piecewise
 * (multi-phase-transition) table for elemental Fe.
 *
 * Only 5 of the ~15 needed values are evaluated at an input-dependent
 * temperature (B63, aliased from 'Model Inputs & Outputs'!B62 — the EAF
 * DRI-feed hot/cold selector: 873K if 'Hot', 298K if 'Cold'). The rest are
 * evaluated at fixed physical-process temperatures (298K room temp or
 * 1673K ESF/EAF melt temp) baked into the workbook regardless of any
 * input, so they're extracted as plain constants rather than re-derived.
 *
 * Known gotcha preserved: row 303's I303 = 1.54356514e-19 (a term the
 * `formulas` Python library underflows to 0) — hardcoded exactly here.
 */

interface TemplateACoefficients {
  b: number;
  c: number;
  d: number;
  e: number;
  g: number;
  refTemp: number;
}

/** G + B(T-ref) + C/2000(T^2-ref^2) - D*1e5(1/T-1/ref) + E/3e6(T^3-ref^3) */
function templateA(t: number, coeffs: TemplateACoefficients): number {
  const { b, c, d, e, g, refTemp } = coeffs;
  return (
    g +
    b * (t - refTemp) +
    (c / 2000) * (t ** 2 - refTemp ** 2) -
    d * 100000 * (1 / t - 1 / refTemp) +
    (e / 3000000) * (t ** 3 - refTemp ** 3)
  );
}

interface TemplateBCoefficients {
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
  g: number;
}

/** Fixed ref temp 298.15K: G + B(T-ref) + C/2(T^2-ref^2) - D(1/T-1/ref) + 2E(sqrt(T)-sqrt(ref)) - F/2(1/T^2-1/ref^2) */
function templateB(t: number, coeffs: TemplateBCoefficients): number {
  const refTemp = 298.15;
  const { b, c, d, e, f, g } = coeffs;
  return (
    g +
    b * (t - refTemp) +
    (c / 2) * (t ** 2 - refTemp ** 2) -
    d * (1 / t - 1 / refTemp) +
    2 * e * (Math.sqrt(t) - Math.sqrt(refTemp)) -
    (f / 2) * (1 / t ** 2 - 1 / refTemp ** 2)
  );
}

interface TemplateCCoefficients {
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
  g: number;
  h: number;
  j: number;
  refTemp: number;
}

/** J + B(T-ref) + C/2(T^2-ref^2) - D(1/T-1/ref) + E*ln(T/ref) + F/3(T^3-ref^3) + H/7(T^7-ref^7) + 2G(sqrt(T)-sqrt(ref)) */
function templateC(t: number, coeffs: TemplateCCoefficients): number {
  const { b, c, d, e, f, g, h, j, refTemp } = coeffs;
  return (
    j +
    b * (t - refTemp) +
    (c / 2) * (t ** 2 - refTemp ** 2) -
    d * (1 / t - 1 / refTemp) +
    e * Math.log(t / refTemp) +
    (f / 3) * (t ** 3 - refTemp ** 3) +
    (h / 7) * (t ** 7 - refTemp ** 7) +
    g * 2 * (Math.sqrt(t) - Math.sqrt(refTemp))
  );
}

/** Row 303 — the fullest template (7 terms incl. the near-zero I303 gotcha). Fixed ref temp 298.15K. */
function templateE(
  t: number,
  coeffs: { b: number; c: number; d: number; e: number; f: number; g: number; h: number; i: number; j: number },
): number {
  const refTemp = 298.15;
  const { b, c, d, e, f, g, h, i, j } = coeffs;
  return (
    j +
    b * (t - refTemp) +
    (c / 2) * (t ** 2 - refTemp ** 2) -
    d * (1 / t - 1 / refTemp) +
    2 * e * (Math.sqrt(t) - Math.sqrt(refTemp)) +
    (1 / 3) * f * (t ** 3 - refTemp ** 3) +
    g * (Math.log(t) - Math.log(refTemp)) -
    (h / 2) * (1 / t ** 2 - 1 / refTemp ** 2) +
    (i / 7) * (t ** 7 - refTemp ** 7)
  );
}

/** Elemental Fe's multi-phase-transition enthalpy (rows 237-267 / 115-145, identical
 * segment table duplicated in the workbook for the 'hot' and 'cold' entry points). */
const FE_ENTHALPY_SEGMENTS: readonly (TemplateACoefficients & { upperBound: number })[] = [
  { b: 28.18, c: -7.32, d: -2.9, e: 25.04, g: 0, refTemp: 298, upperBound: 800 },
  { b: -263.45, c: 255.81, d: 619.23, e: 0, g: 15570.938829690558, refTemp: 800, upperBound: 1000 },
  { b: -641.91, c: 696.34, d: 0, e: 0, g: 24407.488829690556, refTemp: 1000, upperBound: 1042 },
  { b: 1946.25, c: -1787.5, d: 0, e: 0, g: 27307.720709690562, refTemp: 1042, upperBound: 1060 },
  { b: -561.95, c: 334.13, d: 2912.11, e: 0, g: 28524.29570969056, refTemp: 1060, upperBound: 1184 },
  { b: 23.99, c: 8.36, d: 0, e: 0, g: 35001.45635377009, refTemp: 1184, upperBound: 1665 },
  { b: 24.64, c: 9.9, d: 0, e: 0, g: 53068.78877377009, refTemp: 1665, upperBound: 1809 },
  { b: 46.02, c: 0, d: 0, e: 0, g: 72893.2159737701, refTemp: 1809, upperBound: Infinity },
];

/** Mirrors the C235/C113 nested-IF segment lookup: find the first segment whose
 * upper bound exceeds T, evaluate that segment's templateA at T. */
function feEnthalpy(t: number): number {
  for (const segment of FE_ENTHALPY_SEGMENTS) {
    if (t < segment.upperBound || segment.upperBound === Infinity) {
      return templateA(t, segment);
    }
  }
  throw new Error(`No Fe enthalpy segment covers T=${t}`);
}

/** C235/C113 — Fe enthalpy, evaluated at 873K ('Hot') or 298K ('Cold') per the
 * EAF DRI-feed-temperature input (B62/B63) — NOT the ESF's own hot/cold selector. */
export function feEnthalpyHotOrCold(eafDriFeedTemp: 'Hot' | 'Cold'): number {
  return feEnthalpy(eafDriFeedTemp === 'Hot' ? 873 : 298);
}

/** C232/C56 — templateB, row 230 (hot, T=B63) vs row 54 (cold, fixed T=298) — same coefficients. */
const TEMPLATE_B_COEFFS_54_230: TemplateBCoefficients = {
  b: 155.01888,
  c: 0,
  d: -3861363,
  e: -828.38698,
  f: 409083646,
  g: -1675700,
};
export function enthalpy232Or56(eafDriFeedTemp: 'Hot' | 'Cold'): number {
  const t = eafDriFeedTemp === 'Hot' ? 873 : 298;
  return templateB(t, TEMPLATE_B_COEFFS_54_230);
}

/** C272/C150 — templateC, row 270 (hot, T=B63) vs row 148 (cold, fixed T=298) — same coefficients. */
const TEMPLATE_C_COEFFS_148_270: TemplateCCoefficients = {
  b: -18.024474096800002,
  c: 0.030608059949600003,
  d: -2533299.99432,
  e: 0,
  f: 0,
  g: 1500.90000264,
  h: 0, // H148/H270 — I148/I270 (59.495798008) is a dead cell not referenced by this formula
  j: -265832.23912,
  refTemp: 298,
};
export function enthalpy272Or150(eafDriFeedTemp: 'Hot' | 'Cold'): number {
  const t = eafDriFeedTemp === 'Hot' ? 873 : 298;
  return templateC(t, TEMPLATE_C_COEFFS_148_270);
}

/** C281/C207 — templateA, row 279 (hot, T=B63, refTemp=540) vs row 205 (cold, fixed T=298, refTemp=298). */
export function enthalpy281Or207(eafDriFeedTemp: 'Hot' | 'Cold'): number {
  if (eafDriFeedTemp === 'Hot') {
    return templateA(873, { b: 71.63, c: 1.88, d: -39.06, e: 0, g: -893971.032688904, refTemp: 540 });
  }
  return -908300; // C207, fixed T=298 always — pure constant
}

/** C286/C69 — templateA, row 284 (hot, T=B63) vs row 67 (cold, fixed T=298) — same coefficients. */
const TEMPLATE_A_COEFFS_67_284: TemplateACoefficients = {
  b: 0.11,
  c: 38.94,
  d: -1.48,
  e: -17.38,
  g: 0,
  refTemp: 298,
};
export function enthalpy286Or69(eafDriFeedTemp: 'Hot' | 'Cold'): number {
  const t = eafDriFeedTemp === 'Hot' ? 873 : 298;
  return templateA(t, TEMPLATE_A_COEFFS_67_284);
}

// The remaining enthalpy cells needed by sheets 11/12 are evaluated at fixed
// process temperatures (298K or 1673K) regardless of any input — extracted
// directly as constants.
export const ENTHALPY_CONSTANTS = {
  /** C56 — cold branch of enthalpy232Or56, included for direct reference. */
  c56: -1675711.8536686595,
  /** C69 — cold branch of enthalpy286Or69. */
  c69: 0,
  /** C93 — row 91, templateA, fixed T=298. */
  c93: -634900,
  /** C113 — Fe enthalpy cold branch, fixed T=298 always (not tied to any input). */
  c113: 0,
  /** C150 — cold branch of enthalpy272Or150. */
  c150: -265832.23912,
  /** C181 — row 179, templateA, fixed T=298. */
  c181: -601600,
  /** C207 — cold branch of enthalpy281Or207. */
  c207: -908300,
  /** C305 — row 303, templateE (incl. the I303 gotcha), fixed T=1673 (ESF/EAF melt temp). */
  c305: templateE(1673, {
    b: 23.5143,
    c: 0.00879504,
    d: -154717,
    e: 0,
    f: 3.535614e-7,
    g: 0,
    h: 0,
    i: 1.54356514e-19, // the I303 gotcha — the `formulas` Python library underflows this to 0
    j: 21189.62,
  }),
  /** C310 — row 308, templateA, fixed T=1673. */
  c310: 27361.3085172657,
  /** C315 — row 313, templateA, fixed T=1673. */
  c315: -66007.36064907211,
  /** C378 — row 376, templateA, fixed T=1673. */
  c378: 8391.447244388271,
  /** C220 — O2 reference-state enthalpy, always 0. */
  c220: 0,
  /** C364 — Fe enthalpy at steel-tap temperature (1873K), fixed regardless of any input. */
  c364: 75838.4959737701,
  /** C371 — C (dissolved in steel) enthalpy at 1873K, fixed. */
  c371: 32201.45150706921,
  /** C322 — CO off-gas enthalpy at 1873K, fixed. */
  c322: -58874.43663594187,
  /** C327 — CO2 off-gas enthalpy at 1873K, fixed. */
  c327: -310933.96979552956,
  /** C225 — Si reference-state enthalpy at 298K, always 0. */
  c225: 0,
} as const;
