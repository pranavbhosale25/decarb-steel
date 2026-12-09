/**
 * Core engine types. Traceability contract: every field that maps to a
 * source workbook cell documents its cell ID in a comment, so any value
 * can be checked against spec/decarbSTEEL v5_update.xlsx directly.
 */
import type { MaterialPrices } from './constants/materialPrices.ts';
import type { ProcessModel } from './processModel.ts';
import type { ModelBehavior } from './modelBehavior.ts';
import type { CapexScenarios } from './sheets/sheet06-productionCost.ts';
import { DEFAULT_CAPEX_SCENARIOS } from './sheets/sheet06-productionCost.ts';

/**
 * Strongly-typed engine inputs. Note 'MAX' sentinels on scrapRatioInBf/driRatioInBf
 * are NOT pre-resolved here — sheet09-bfOperationalConstraints.ts's
 * computeBfOperationalConstraints() resolves them (0.327/0.362 respectively),
 * since that resolution is itself part of the modeled calculation chain.
 */
export interface EngineInputs {
  /** Calculation behaviour (not a workbook cell). Omitted means 'workbook-v5'. */
  modelBehavior?: ModelBehavior;
  /** B5 — Mean Steel Worker Salary, hourly ($/h). Omitted means the workbook default. */
  meanSteelWorkerSalaryHourly?: number;
  /** B11 — Annual Capacity (Mt/year) */
  annualCapacity?: number;
  /** B12 — Annual Production (Mt/year) */
  annualProduction?: number;
  /** B13 — Plant Lifetime (years) */
  plantLifetime?: number;
  /** B6 — Carbon Price ($/tCO2) */
  carbonPriceUsdPerTco2: number;
  /** B16 — Green Electricity toggle */
  greenElectricity: boolean;
  /** B20 — Pellet grade for DRI-EAF pathways (display-only in source, kept for completeness) */
  pelletGradeDriEaf: 'BF-Grade' | 'DR-Grade';
  /** B21 — Pellet grade for DRI-ESF pathways (display-only in source) */
  pelletGradeDriEsf: 'BF-Grade' | 'DR-Grade';
  /** B33 — Scrap ratio in BF (0.005-0.327, or 'MAX' -> 0.327) */
  scrapRatioInBf: number | 'MAX';
  /** B34 — DRI ratio in BF (0.005-0.362, or 'MAX' -> 0.362) */
  driRatioInBf: number | 'MAX';
  /** B36 — Combine BF(Scrap)/BF(DRI) with supplementary H2 injection */
  combineWithH2Injection: boolean;
  /** B37 — CO2 capture rate, BF CCS (0-1) */
  bfCcsCaptureRate: number;
  /** B38 — % BF off-gas routed to capture (0-1) */
  bfOffGasToCaptureShare: number;
  /** B50 — % H2 in Flex-DRI feed (0-1) */
  flexDriH2Fraction: number;
  /** B53 — Steelmaking after ESF, plot selector only (display-only in source) */
  steelmakingAfterEsf: 'BOF' | 'EAF';
  /** B61 — % DRI in EAF charge (0-1) */
  eafDriShare: number;
  /** B62 — Hot/cold DRI feed to EAF */
  eafDriFeedTemp: 'Hot' | 'Cold';
  /** B65 — % pig iron in EAF charge (0-1) */
  eafPigIronShare: number;
  /** B58 — % Hot Metal (from ESF) in the EAF metallic charge (0-1) */
  eafHmShare: number;
  /** B68 — Off-site H2 production method */
  offsiteH2Method: string;
  /** B69 — On-site H2 production method */
  onsiteH2Method: string;
  /** B70 — % on-site H2 production (0-1) */
  onsiteH2Share: number;

  // --- Advanced inputs not yet wired to the UI (App.tsx's AdvancedInputs component
  // covers these cells, but resolveInputs.ts doesn't read them into EngineInputs
  // yet) — defaulted to the workbook baseline via DEFAULT_ADVANCED_INPUTS below.
  /** B3 — Maintenance Rate */
  maintenanceRate: number;
  /** B26 — Carbon Content of Steel */
  pctCInSteel: number;
  /** B27 — Fe Content of Scrap */
  feFractionScrap: number;
  /** B28 — SiO2 content of Scrap (used as Fe fraction of scrap in one BOF mass-balance formula — see sheet13) */
  sio2FractionScrap: number;
  /** B31 (aliased B56) — Carbon Content of Hot Metal */
  cContentOfHotMetal: number;
  /** B41 — Metallization Rate */
  metallizationRate: number;
  /** B42 — Carbon Content of DRI */
  cContentDri: number;
  /** B44 — CO2 Capture Rate for the DRI-route capture unit. NOT the same input as
   *  bfCcsCaptureRate (B37, the blast-furnace route's own capture rate) — the two
   *  happen to share the same 0.9 default, which made an earlier bug (reusing B37
   *  for both) invisible until a scenario changed B37 without touching B44. */
  driCcsCaptureRate: number;
  /** B47 — DRI Shaft Temperature (K) */
  shaftTempK: number;
  /** B48 — H2 Feed Ratio */
  h2FeedRatio: number;
  /** B54 — Hot/cold DRI feed for ESF */
  esfDriFeedTemp: 'Hot' | 'Cold';
  /** B71 — H2 cost bound selector */
  h2CostBound: 'Assume Upper Bound' | 'Assume Middle Value' | 'Assume Lower Bound' | 'Enter Custom Value Below';
  /** B74 — H2 emissions bound selector */
  h2EmissionsBound: 'Assume Upper Bound' | 'Assume Middle Value' | 'Assume Lower Bound' | 'Enter Custom Value Below';
  /** B72 — custom off-site H2 cost, used only when h2CostBound is 'Enter Custom Value Below' */
  customOffsiteH2CostUsdPerKg: number;
  /** B75 — custom off-site H2 emissions, used only when h2EmissionsBound is 'Enter Custom Value Below' */
  customOffsiteH2EmissionsKgPerKg: number;
  /** B73 — custom on-site H2 cost, used only when h2CostBound is 'Enter Custom Value Below' */
  customOnsiteH2CostUsdPerKg: number;
  /** B76 — custom on-site H2 emissions (shared by both Scope1 and Scope2 — see sheet07),
   *  used only when h2EmissionsBound is 'Enter Custom Value Below' */
  customOnsiteH2EmissionsKgPerKg: number;

  /** '6. Production Cost'!B30/B31/B33/B34 — the low/mid/high capital-cost case per
   *  process. These live on the Production Cost sheet rather than 'Model Inputs &
   *  Outputs', which is why they were missed until an input audit found them. */
  capexScenarios: CapexScenarios;

  /** B80-B129 — material prices and Scope 1/2/3 emissions factors, resolved via resolveMaterialPrices(). */
  materialPrices: MaterialPrices;
}

/** Workbook-default values for the advanced inputs above, for use until resolveInputs.ts
 * reads them from the UI's AdvancedInputs state. */
export const DEFAULT_ADVANCED_INPUTS = {
  maintenanceRate: 0.045,
  pctCInSteel: 0.001,
  feFractionScrap: 0.94,
  sio2FractionScrap: 0.01,
  cContentOfHotMetal: 0.04,
  metallizationRate: 0.94,
  cContentDri: 0.02,
  driCcsCaptureRate: 0.9,
  shaftTempK: 1073,
  h2FeedRatio: 4.75,
  esfDriFeedTemp: 'Hot' as const,
  h2CostBound: 'Assume Middle Value' as const,
  h2EmissionsBound: 'Assume Middle Value' as const,
  capexScenarios: { ...DEFAULT_CAPEX_SCENARIOS } as CapexScenarios,
};

export interface MetricSet {
  scope1KgCo2PerTls: number;
  scope2KgCo2PerTls: number;
  scope3KgCo2PerTls: number;
  variableCostUsdPerTls: number;
  productionCostUsdPerTls: number;
}

export interface PathwayResult {
  /** Row number on the source 'Exhaustive Results' sheet (4-60, excludes section headers) */
  row: number;
  pathway: string;
  pelletGrade: string | null;
  metrics: MetricSet;
}

export interface EngineResults {
  pathways: PathwayResult[];
  /** Per-sheet intermediates behind the pathway rows — powers the UI's
   *  "Process model (sheets 1-14)" drill-down. See processModel.ts. */
  processModel: ProcessModel;
}
