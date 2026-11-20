/**
 * Shared molecular/atomic weight constants (g/mol), extracted from
 * '10. DRI Mass & Energy Balance'!D20:D41 — this sheet hosts them once and
 * several other sheets (2, 11, 12) reference this same block.
 */
export const MW = {
  fe2o3: 159.69, // D20
  fe: 55.8, // D21
  feo: 71.8, // D22
  c: 12, // D23
  o: 16, // D24
  o2: 32, // D25 = D24*2
  co: 28, // D26 = D24+D23
  co2: 44, // D27 = D23+D24*2
  ch4: 16, // D28 = 12+4
  h: 2, // D29 (H2 molar mass)
  cao: 56, // D30
  mgo: 40, // D31
  si: 28, // D32 (coincides numerically with `co`)
  sio2: 60, // D33
  al2o3: 102, // D35
} as const;

/** D37, D38, D40, D41 — reformer/NG-H2 split constants. */
export const REFORMER_CONSTANTS = {
  ngDensityFactor: 0.716, // D37
  d38: 0.09,
  d40: 50,
  h2LhvMjPerKg: 120, // D41
} as const;

/** D43-D47 — local H2 heat-capacity (Shomate-style) polynomial coefficients, used only
 * within sheet 10's own H2-preheat enthalpy calc (row 143) — distinct from the full
 * multi-species Shomate table on '14. Enthalpy Calculations'. */
export const H2_CP_COEFFICIENTS = {
  a: 27.37, // D43
  b: 0.00333, // D44 = 3.33/1000
  c: 0, // D45
  d: 0, // D46
  e: 0, // D47
} as const;
