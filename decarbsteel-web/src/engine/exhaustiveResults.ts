/**
 * Mirrors 'Exhaustive Results' — assembles all 53 pathway rows by running
 * the full sheet 9→10→14→11→12→7→1→2→3→4→5→6 dependency chain once, then
 * mapping each row to its correct hot-metal/DRI/EAF variant output. This is
 * the module the public calculate() entry point (index.ts) calls.
 */
import type { EngineInputs, EngineResults, MetricSet, PathwayResult } from './types.ts';
import type { MaterialPrices } from './constants/materialPrices.ts';
import { PATHWAY_REGISTRY } from './constants/pathwayRegistry.ts';
import { computeBfOperationalConstraints } from './sheets/sheet09-bfOperationalConstraints.ts';
import { computeBofMassBalance } from './sheets/sheet13-bofMassBalance.ts';
import {
  computeDriComposition, BF_GRADE_DRI_CONSTANTS, DR_GRADE_DRI_CONSTANTS, computeNgH2Split, computeH2PreheatEnergy,
} from './sheets/sheet10-driMassEnergyBalance.ts';
import {
  computeEsfMassBalance, computeEsfEnergyBalance,
  SLAG_ENTHALPY_DENSITY_FACTOR_BF, SLAG_ENTHALPY_DENSITY_FACTOR_DR, SIO2_AL2O3_RATIO_BF_GRADE, SIO2_AL2O3_RATIO_DR_GRADE,
} from './sheets/sheet11-esfMassEnergyBalance.ts';
import { computeEafBlocks } from './sheets/sheet12-eafMassEnergyBalance.ts';
import { computeH2Supply } from './sheets/sheet07-hydrogenOptions.ts';
import {
  computeBfConventional, computeBfWithCcs, computeBfWithScrap, computeBfWithDriBase, computeBfWithDriVariant,
  computeBfWithH2Injection, type BfBlockResult,
} from './sheets/sheet01-blastFurnace.ts';
import {
  computeDriBase, computeDriNg, computeDriNgCcs, computeDriH2ElectricityPreheat, computeDriH2NgPreheat,
  computeDriH2H2Preheat, computeDriFlex, type PelletGrade as DriPelletGrade,
} from './sheets/sheet02-directReduction.ts';
import { computeEsfBase, computeEsfWithDriVariant } from './sheets/sheet03-esf.ts';
import { computeBofBase, computeBofWithHotMetalSource } from './sheets/sheet04-bof.ts';
import {
  computeEafScrapCostEmissions, computeEafDriCommonCostEmissions, computeEafDriVariantCostEmissions,
  computeEafHotMetalCommonCostEmissions, computeEafHotMetalVariantCostEmissions, computeEafPigIronCostEmissions,
} from './sheets/sheet05-eaf.ts';
import {
  computeProductionCost, resolveCapexRates, validateFinancialAssumptions, DEFAULT_FINANCIAL_ASSUMPTIONS,
  PATHWAY_ROW_TO_PRODUCTION_COST_ROW, type FinancialAssumptions, type ProductionCostSizing, type ProductionCostResult,
} from './sheets/sheet06-productionCost.ts';
import { computeOnsiteH2Production } from './sheets/sheet08-hydrogenProduction.ts';
import type { MaterialRollup } from './sheets/materialsCostHelper.ts';
import type { ProcessModel } from './processModel.ts';
import { DEFAULT_MODEL_BEHAVIOR, isCorrectedBehavior } from './modelBehavior.ts';

const ELECTRODE_QTY_BOF = 0.11 * 293; // Model Inputs & Outputs!C134 = 293 (fixed constant), '4. Basic Oxygen Furnace' row9

interface DriVariantSet {
  ng: MaterialRollup;
  ngCcs: MaterialRollup;
  h2Elec: MaterialRollup;
  h2Ng: MaterialRollup;
  h2H2: MaterialRollup;
  flex: MaterialRollup;
}

function buildDriVariants(
  p: MaterialPrices,
  grade: DriPelletGrade,
  driYieldPerBasis: number,
  row88Value: number,
  greenElectricity: boolean,
  driCcsCaptureRate: number, // Model Inputs & Outputs!B44 — the DRI route's OWN capture rate, distinct from B37 (BF's)
  ngH2Split: ReturnType<typeof computeNgH2Split>,
  h2Energy: ReturnType<typeof computeH2PreheatEnergy>,
  h2Supply: ReturnType<typeof computeH2Supply>,
  corrected = false,
): DriVariantSet {
  const base = computeDriBase(p, grade, driYieldPerBasis, greenElectricity, corrected);
  const h2MassForReduction = 2 * row88Value;
  const h2SupplyForSheet02 = {
    costUsdPerKg: h2Supply.costUsdPerKg,
    scope1: h2Supply.onsiteScope1KgPerKg,
    scope2: h2Supply.onsiteScope2KgPerKg,
    scope3: h2Supply.offsiteScope3KgPerKg,
  };
  return {
    ng: computeDriNg(base, p, ngH2Split.reformerGasQty, ngH2Split.finalNgQty),
    ngCcs: computeDriNgCcs(base, p, greenElectricity, ngH2Split.reformerGasQty, ngH2Split.finalNgQty, driCcsCaptureRate),
    h2Elec: computeDriH2ElectricityPreheat(base, p, greenElectricity, ngH2Split.coEquivalent, h2MassForReduction, h2SupplyForSheet02, h2Energy.h2PreheatEnergyLowScenario),
    h2Ng: computeDriH2NgPreheat(base, p, ngH2Split.coEquivalent, h2MassForReduction, h2SupplyForSheet02, h2Energy.ngEquivalentEnergy),
    h2H2: computeDriH2H2Preheat(base, p, ngH2Split.coEquivalent, h2MassForReduction, h2SupplyForSheet02, h2Energy.h2EquivalentEnergy),
    flex: computeDriFlex(base, p, ngH2Split.combinedSplitOutput, ngH2Split.ngSplitOutput, ngH2Split.electricitySplitOutput, h2SupplyForSheet02, h2MassForReduction, corrected),
  };
}

function toMetricSet(rollup: MaterialRollup, capex: number, maintenance: number, labor: number, carbonPrice: number): MetricSet {
  const co2Cost = (rollup.scope1 * carbonPrice) / 1000;
  const variableCostInclCo2 = rollup.variableCost + co2Cost;
  return {
    scope1KgCo2PerTls: rollup.scope1,
    scope2KgCo2PerTls: rollup.scope2,
    scope3KgCo2PerTls: rollup.scope3,
    variableCostUsdPerTls: variableCostInclCo2,
    productionCostUsdPerTls: capex + maintenance + labor + variableCostInclCo2,
  };
}

/**
 * Evaluate all 53 pathways. `inputs.modelBehavior` selects the original workbook
 * formulas ('workbook-v5', the default) or the corrected ones ('corrected-v1');
 * see modelBehavior.ts.
 */
export function calculate(inputs: EngineInputs): EngineResults {
  const corrected = isCorrectedBehavior(inputs.modelBehavior ?? DEFAULT_MODEL_BEHAVIOR);
  const p = inputs.materialPrices;
  const finance: FinancialAssumptions = {
    annualCapacity: inputs.annualCapacity ?? DEFAULT_FINANCIAL_ASSUMPTIONS.annualCapacity,
    annualProduction: inputs.annualProduction ?? DEFAULT_FINANCIAL_ASSUMPTIONS.annualProduction,
    plantLifetime: inputs.plantLifetime ?? DEFAULT_FINANCIAL_ASSUMPTIONS.plantLifetime,
    hourlyWage: inputs.meanSteelWorkerSalaryHourly ?? DEFAULT_FINANCIAL_ASSUMPTIONS.hourlyWage,
  };
  validateFinancialAssumptions(finance);

  // --- Level 1: BF operational constraints (resolves MAX sentinels) ---
  const constraints = computeBfOperationalConstraints(inputs.scrapRatioInBf, inputs.driRatioInBf, inputs.combineWithH2Injection);

  // --- Level 2: mass/energy balances ---
  const bofMass = computeBofMassBalance(inputs.pctCInSteel, inputs.feFractionScrap, inputs.cContentOfHotMetal);
  const driBf = computeDriComposition(BF_GRADE_DRI_CONSTANTS, inputs.cContentDri, inputs.metallizationRate);
  const driDr = computeDriComposition(DR_GRADE_DRI_CONSTANTS, inputs.cContentDri, inputs.metallizationRate);
  const ngH2Split = computeNgH2Split(driBf.cFractionDri, inputs.flexDriH2Fraction);
  const h2EnergyBf = computeH2PreheatEnergy(driBf.row88Value, inputs.shaftTempK, inputs.h2FeedRatio);
  const h2EnergyDr = computeH2PreheatEnergy(driDr.row88Value, inputs.shaftTempK, inputs.h2FeedRatio);

  const esfMassBf = computeEsfMassBalance(driBf, SIO2_AL2O3_RATIO_BF_GRADE, inputs.cContentOfHotMetal);
  const esfMassDr = computeEsfMassBalance(driDr, SIO2_AL2O3_RATIO_DR_GRADE, inputs.cContentOfHotMetal);
  const esfElecBf = computeEsfEnergyBalance(esfMassBf, SLAG_ENTHALPY_DENSITY_FACTOR_BF, inputs.esfDriFeedTemp, inputs.eafDriFeedTemp, corrected);
  const esfElecDr = computeEsfEnergyBalance(esfMassDr, SLAG_ENTHALPY_DENSITY_FACTOR_DR, inputs.esfDriFeedTemp, inputs.eafDriFeedTemp, corrected);

  const eaf = computeEafBlocks({
    feFractionScrap: inputs.feFractionScrap,
    sio2FractionScrap: inputs.sio2FractionScrap,
    pctCInSteel: inputs.pctCInSteel,
    feFractionHotMetal: 1 - 0.004 - inputs.cContentOfHotMetal,
    cContentOfHotMetal: inputs.cContentOfHotMetal,
    siContentOfHotMetal: 0.004,
    driBf, driDr,
    eafDriShare: inputs.eafDriShare,
    eafHmShare: inputs.eafHmShare,
    eafPigIronShare: inputs.eafPigIronShare,
    eafDriFeedTemp: inputs.eafDriFeedTemp,
  }, corrected);

  // --- Level 3: hydrogen supply ---
  const h2Raw = computeH2Supply(
    inputs.offsiteH2Method,
    inputs.h2CostBound,
    inputs.h2EmissionsBound,
    inputs.onsiteH2Share,
    inputs.onsiteH2Method,
    inputs.materialPrices,
    inputs.customOffsiteH2CostUsdPerKg,
    inputs.customOffsiteH2EmissionsKgPerKg,
    inputs.customOnsiteH2CostUsdPerKg,
    inputs.customOnsiteH2EmissionsKgPerKg,
  );
  // On-site production becomes the STEEL PLANT's own Scope1/Scope2 (it happens at the
  // plant); off-site (purchased) H2 stays Scope3. See sheet07-hydrogenOptions.ts's doc comment.
  const h2SupplyFull = {
    costUsdPerKg: h2Raw.costUsdPerKg,
    scope1: h2Raw.onsiteScope1KgPerKg,
    scope2: h2Raw.onsiteScope2KgPerKg,
    scope3: h2Raw.offsiteScope3KgPerKg,
  };

  // --- Level 4a: DRI variant cost/emissions (sheet 2), both grades ---
  const driVariantsBf = buildDriVariants(p, 'BF-Grade', driBf.driYieldPerBasis, driBf.row88Value, inputs.greenElectricity, inputs.driCcsCaptureRate, ngH2Split, h2EnergyBf, h2Raw, corrected);
  const driVariantsDr = buildDriVariants(p, 'DR-Grade', driDr.driYieldPerBasis, driDr.row88Value, inputs.greenElectricity, inputs.driCcsCaptureRate, ngH2Split, h2EnergyDr, h2Raw, corrected);

  // --- Level 4b: ESF variant cost/emissions (sheet 3), both grades ---
  const esfBaseBf = computeEsfBase(p, esfMassBf.massSlagNet, esfMassBf.massFluxTotal, esfMassBf.massCarbonTotal, esfMassBf.massCoGas, esfElecBf, inputs.greenElectricity, corrected);
  const esfBaseDr = computeEsfBase(p, esfMassDr.massSlagNet, esfMassDr.massFluxTotal, esfMassDr.massCarbonTotal, esfMassDr.massCoGas, esfElecDr, inputs.greenElectricity, corrected);
  const esfVariantsBf: DriVariantSet = {
    ng: computeEsfWithDriVariant(esfBaseBf, esfMassBf.massDriBasis / 1000, driVariantsBf.ng),
    ngCcs: computeEsfWithDriVariant(esfBaseBf, esfMassBf.massDriBasis / 1000, driVariantsBf.ngCcs),
    h2Elec: computeEsfWithDriVariant(esfBaseBf, esfMassBf.massDriBasis / 1000, driVariantsBf.h2Elec),
    h2Ng: computeEsfWithDriVariant(esfBaseBf, esfMassBf.massDriBasis / 1000, driVariantsBf.h2Ng),
    h2H2: computeEsfWithDriVariant(esfBaseBf, esfMassBf.massDriBasis / 1000, driVariantsBf.h2H2),
    flex: computeEsfWithDriVariant(esfBaseBf, esfMassBf.massDriBasis / 1000, driVariantsBf.flex),
  };
  const esfVariantsDr: DriVariantSet = {
    ng: computeEsfWithDriVariant(esfBaseDr, esfMassDr.massDriBasis / 1000, driVariantsDr.ng),
    ngCcs: computeEsfWithDriVariant(esfBaseDr, esfMassDr.massDriBasis / 1000, driVariantsDr.ngCcs),
    h2Elec: computeEsfWithDriVariant(esfBaseDr, esfMassDr.massDriBasis / 1000, driVariantsDr.h2Elec),
    h2Ng: computeEsfWithDriVariant(esfBaseDr, esfMassDr.massDriBasis / 1000, driVariantsDr.h2Ng),
    h2H2: computeEsfWithDriVariant(esfBaseDr, esfMassDr.massDriBasis / 1000, driVariantsDr.h2H2),
    flex: computeEsfWithDriVariant(esfBaseDr, esfMassDr.massDriBasis / 1000, driVariantsDr.flex),
  };

  // --- Level 4c: BF hot-metal sources (sheet 1) ---
  const bfConventional: BfBlockResult = computeBfConventional(p, inputs.cContentOfHotMetal);
  const bfCcs = computeBfWithCcs(bfConventional, p, inputs.greenElectricity, inputs.bfCcsCaptureRate, inputs.bfOffGasToCaptureShare);
  const bfScrap = computeBfWithScrap(
    p, inputs.cContentOfHotMetal,
    { cokeQtyPerThm: constraints.scrapBlock.cokeKgPerThm / 1000, limestoneQtyPerThm: constraints.scrapBlock.limestoneKgPerThm / 1000 },
    constraints.scrapBlock.massPellet / 1000, constraints.scrapBlock.massIron / 1000,
    constraints.scrapBlock.h2InjectionQtyKgPerThm, h2SupplyFull,
  );
  const bfDriBase = computeBfWithDriBase(
    p, inputs.cContentOfHotMetal,
    { cokeQtyPerThm: constraints.driBlock.cokeKgPerThm / 1000, limestoneQtyPerThm: constraints.driBlock.limestoneKgPerThm / 1000 },
    constraints.driBlock.massPellet / 1000, 0,
    constraints.driBlock.h2InjectionQtyKgPerThm, h2SupplyFull, p.sinterScope3,
  );
  const bfDriMassIronQty = constraints.driBlock.massIron / 1000;
  const bfDriVariantsBf: DriVariantSet = {
    ng: computeBfWithDriVariant(bfDriBase, bfDriMassIronQty, driVariantsBf.ng),
    ngCcs: computeBfWithDriVariant(bfDriBase, bfDriMassIronQty, driVariantsBf.ngCcs),
    h2Elec: computeBfWithDriVariant(bfDriBase, bfDriMassIronQty, driVariantsBf.h2Elec),
    h2Ng: computeBfWithDriVariant(bfDriBase, bfDriMassIronQty, driVariantsBf.h2Ng),
    h2H2: computeBfWithDriVariant(bfDriBase, bfDriMassIronQty, driVariantsBf.h2H2),
    flex: computeBfWithDriVariant(bfDriBase, bfDriMassIronQty, driVariantsBf.flex),
  };
  const bfDriVariantsDr: DriVariantSet = {
    ng: computeBfWithDriVariant(bfDriBase, bfDriMassIronQty, driVariantsDr.ng),
    ngCcs: computeBfWithDriVariant(bfDriBase, bfDriMassIronQty, driVariantsDr.ngCcs),
    h2Elec: computeBfWithDriVariant(bfDriBase, bfDriMassIronQty, driVariantsDr.h2Elec),
    h2Ng: computeBfWithDriVariant(bfDriBase, bfDriMassIronQty, driVariantsDr.h2Ng),
    h2H2: computeBfWithDriVariant(bfDriBase, bfDriMassIronQty, driVariantsDr.h2H2),
    flex: computeBfWithDriVariant(bfDriBase, bfDriMassIronQty, driVariantsDr.flex),
  };
  const bfH2Injection = computeBfWithH2Injection(
    p, inputs.cContentOfHotMetal,
    constraints.h2OnlyBlock.cokeKgPerThm / 1000, constraints.h2OnlyBlock.massPellet / 1000, constraints.h2OnlyBlock.massIron / 1000,
    constraints.h2OnlyBlock.h2InjectionQtyKgPerThm, constraints.h2OnlyBlock.limestoneKgPerThm / 1000, h2SupplyFull, corrected,
  );

  // --- Level 4d: BOF (sheet 4) ---
  const bofBase = computeBofBase(p, bofMass.massScrapPerTls, bofMass.massHmPerTls, inputs.cContentOfHotMetal, inputs.pctCInSteel, inputs.greenElectricity, ELECTRODE_QTY_BOF);
  const withHm = (source: MaterialRollup) => computeBofWithHotMetalSource(bofBase, bofMass.massHmPerTls, source);

  // --- Level 4e: EAF (sheet 5) ---
  const eafScrap = computeEafScrapCostEmissions(p, eaf.scrapOnly, inputs.greenElectricity, corrected);
  const eafDriCommonBf = computeEafDriCommonCostEmissions(p, 'BF-Grade', eaf.driDirectBf, inputs.greenElectricity, corrected);
  const eafDriCommonDr = computeEafDriCommonCostEmissions(p, 'DR-Grade', eaf.driDirectDr, inputs.greenElectricity, corrected);
  const withEafDriBf = (variant: MaterialRollup) => computeEafDriVariantCostEmissions(eafDriCommonBf, eaf.driDirectBf.massPrimaryPerTls, variant);
  const withEafDriDr = (variant: MaterialRollup) => computeEafDriVariantCostEmissions(eafDriCommonDr, eaf.driDirectDr.massPrimaryPerTls, variant);
  const eafHmCommon = computeEafHotMetalCommonCostEmissions(p, eaf.hotMetalFromEsf, inputs.greenElectricity, corrected);
  const withEafHm = (variant: MaterialRollup) => computeEafHotMetalVariantCostEmissions(eafHmCommon, eaf.hotMetalFromEsf.massPrimaryPerTls, variant);
  const pigIronMaterial = bfConventional;
  const eafPigIron = computeEafPigIronCostEmissions(p, eaf.pigIron, pigIronMaterial, inputs.greenElectricity, corrected);

  // --- Level 6: assemble all 53 rows ---
  const bofSourceByRow: Record<number, MaterialRollup> = {
    4: bfConventional, 5: bfScrap, 6: bfH2Injection, 7: bfCcs,
    8: bfDriVariantsBf.ng, 9: bfDriVariantsBf.ngCcs, 10: bfDriVariantsBf.h2Elec, 11: bfDriVariantsBf.h2Ng, 12: bfDriVariantsBf.h2H2, 13: bfDriVariantsBf.flex,
    14: bfDriVariantsDr.ng, 15: bfDriVariantsDr.ngCcs, 16: bfDriVariantsDr.h2Elec, 17: bfDriVariantsDr.h2Ng, 18: bfDriVariantsDr.h2H2, 19: bfDriVariantsDr.flex,
    50: esfVariantsBf.ng, 51: esfVariantsBf.ngCcs, 52: esfVariantsBf.h2Elec, 53: esfVariantsBf.h2Ng, 54: esfVariantsBf.h2H2, 55: esfVariantsBf.flex,
    56: esfVariantsDr.ng, 57: esfVariantsDr.ngCcs, 58: esfVariantsDr.h2Elec, 59: esfVariantsDr.h2Ng, 60: esfVariantsDr.h2H2,
  };

  const eafResultByRow: Record<number, MaterialRollup> = {
    21: eafScrap, 22: eafPigIron,
    24: withEafDriBf(driVariantsBf.ng), 25: withEafDriBf(driVariantsBf.ngCcs), 26: withEafDriBf(driVariantsBf.h2Elec),
    27: withEafDriBf(driVariantsBf.h2Ng), 28: withEafDriBf(driVariantsBf.h2H2), 29: withEafDriBf(driVariantsBf.flex),
    30: withEafDriDr(driVariantsDr.ng), 31: withEafDriDr(driVariantsDr.ngCcs), 32: withEafDriDr(driVariantsDr.h2Elec),
    33: withEafDriDr(driVariantsDr.h2Ng), 34: withEafDriDr(driVariantsDr.h2H2), 35: withEafDriDr(driVariantsDr.flex),
    37: withEafHm(esfVariantsBf.ng), 38: withEafHm(esfVariantsBf.ngCcs), 39: withEafHm(esfVariantsBf.h2Elec),
    40: withEafHm(esfVariantsBf.h2Ng), 41: withEafHm(esfVariantsBf.h2H2), 42: withEafHm(esfVariantsBf.flex),
    43: withEafHm(esfVariantsDr.ng), 44: withEafHm(esfVariantsDr.ngCcs), 45: withEafHm(esfVariantsDr.h2Elec),
    46: withEafHm(esfVariantsDr.h2Ng), 47: withEafHm(esfVariantsDr.h2H2), 48: withEafHm(esfVariantsDr.flex),
  };

  const productionCostSizing: ProductionCostSizing = {
    bofHotMetalMassTonsPerTls: bofMass.massHmPerTls / 1000,
    bfScope1BeforeCapture: bfConventional.scope1,
    bfScope1AfterCapture: bfCcs.scope1,
    bfDriMassTonsPerThm: constraints.driBlock.massIron / 1000,
    driNgScope1: { bfGrade: driVariantsBf.ng.scope1, drGrade: driVariantsDr.ng.scope1 },
    driNgCcsScope1: { bfGrade: driVariantsBf.ngCcs.scope1, drGrade: driVariantsDr.ngCcs.scope1 },
    eafDriMassTonsPerTls: {
      bfGrade: eaf.driDirectBf.massPrimaryPerTls / 1000,
      drGrade: eaf.driDirectDr.massPrimaryPerTls / 1000,
    },
    esfEafHotMetalMassTonsPerTls: eaf.hotMetalFromEsf.massPrimaryPerTls / 1000,
    esfDriBasisTonsPerTls: {
      bfGrade: esfMassBf.massDriBasis / 1000,
      drGrade: esfMassDr.massDriBasis / 1000,
    },
    pigIronMassTonsPerTls: eaf.pigIron.massPrimaryPerTls / 1000,
  };
  const capexRates = resolveCapexRates(inputs.capexScenarios);

  const pathways: PathwayResult[] = PATHWAY_REGISTRY.map((meta) => {
    const bofSource = bofSourceByRow[meta.row];
    const rollup = bofSource !== undefined ? withHm(bofSource) : eafResultByRow[meta.row];
    const productionCost = computeProductionCost(meta.row, inputs.maintenanceRate, productionCostSizing, capexRates, finance);
    return {
      row: meta.row,
      pathway: meta.pathway,
      pelletGrade: meta.pelletGrade,
      metrics: toMetricSet(rollup, productionCost.capex, productionCost.maintenance, productionCost.labor, inputs.carbonPriceUsdPerTco2),
    };
  });

  // Sheet 6's 18 plant configurations, each computed once. Many pathway rows share a
  // config row, so map back through the registry and keep the first hit per config.
  const productionCostByConfigRow: Record<number, ProductionCostResult> = {};
  for (const [pathwayRow, configRow] of Object.entries(PATHWAY_ROW_TO_PRODUCTION_COST_ROW)) {
    if (productionCostByConfigRow[configRow] === undefined) {
      productionCostByConfigRow[configRow] = computeProductionCost(Number(pathwayRow), inputs.maintenanceRate, productionCostSizing, capexRates, finance);
    }
  }

  const processModel: ProcessModel = {
    bfConstraints: constraints,
    bofMassBalance: bofMass,
    driMassEnergy: {
      bfGrade: driBf,
      drGrade: driDr,
      ngH2Split,
      h2PreheatBfGrade: h2EnergyBf,
      h2PreheatDrGrade: h2EnergyDr,
    },
    esfMassEnergy: {
      bfGrade: { mass: esfMassBf, electricityKwhPerTls: esfElecBf },
      drGrade: { mass: esfMassDr, electricityKwhPerTls: esfElecDr },
    },
    eafMassEnergy: eaf,
    h2Supply: h2Raw,
    onsiteH2: computeOnsiteH2Production(inputs.onsiteH2Method, p),
    blastFurnace: {
      conventional: bfConventional,
      withCcs: bfCcs,
      withScrap: bfScrap,
      withH2Injection: bfH2Injection,
      withDriBfGrade: bfDriVariantsBf,
      withDriDrGrade: bfDriVariantsDr,
    },
    directReduction: { bfGrade: driVariantsBf, drGrade: driVariantsDr },
    esf: { bfGrade: esfVariantsBf, drGrade: esfVariantsDr },
    bof: { base: bofBase },
    eaf: {
      scrapOnly: eafScrap,
      driCommonBfGrade: eafDriCommonBf,
      driCommonDrGrade: eafDriCommonDr,
      hotMetalCommon: eafHmCommon,
      pigIron: eafPigIron,
    },
    productionCost: { sizing: productionCostSizing, byConfigRow: productionCostByConfigRow },
  };

  return { pathways, processModel };
}
