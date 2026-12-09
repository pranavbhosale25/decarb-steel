/**
 * The seam between the UI's cell-ID-keyed InputState and the engine's
 * strongly-typed EngineInputs.
 */
import type { InputState } from '../types/inputs.ts';
import type { EngineInputs } from './types.ts';
import { DEFAULT_ADVANCED_INPUTS } from './types.ts';
import type { MaterialPrices } from './constants/materialPrices.ts';
import { DEFAULT_MATERIAL_PRICES } from './constants/materialPrices.ts';
import { DEFAULT_FINANCIAL_ASSUMPTIONS } from './sheets/sheet06-productionCost.ts';
import { DEFAULT_MODEL_BEHAVIOR, isModelBehavior, type ModelBehavior } from './modelBehavior.ts';

function num(state: InputState, cell: string, fallback: number): number {
  const v = state[cell];
  return typeof v === 'number' ? v : fallback;
}

function bool(state: InputState, cell: string, fallback: boolean): boolean {
  const v = state[cell];
  return typeof v === 'boolean' ? v : fallback;
}

function str<T extends string>(state: InputState, cell: string, fallback: T): T {
  const v = state[cell];
  return typeof v === 'string' ? (v as T) : fallback;
}

/** Unknown values fall back to the workbook behaviour rather than guessing. */
function behavior(state: InputState, key: string, fallback: ModelBehavior): ModelBehavior {
  const v = state[key];
  return isModelBehavior(v) ? v : fallback;
}

function numOrMax(state: InputState, cell: string, fallback: number | 'MAX'): number | 'MAX' {
  const v = state[cell];
  if (v === 'MAX') return 'MAX';
  return typeof v === 'number' ? v : fallback;
}

/** Direct 1:1 cell reads — every field here is its own standalone editable
 * cell in the workbook (B85/B125 etc. are NOT auto-derived from a
 * percentage-premium input in the app's model; their default values just
 * happen to equal that computation, per inputConfig.ts). */
export function resolveMaterialPrices(state: InputState): MaterialPrices {
  const d = DEFAULT_MATERIAL_PRICES;
  return {
    cokePrice: num(state, 'B80', d.cokePrice),
    coalPrice: num(state, 'B81', d.coalPrice),
    lumpOrePrice: num(state, 'B82', d.lumpOrePrice),
    sinteredOrePrice: num(state, 'B83', d.sinteredOrePrice),
    bfGradePelletPrice: num(state, 'B84', d.bfGradePelletPrice),
    drGradePelletPrice: num(state, 'B85', d.drGradePelletPrice),
    scrapPrice: num(state, 'B86', d.scrapPrice),
    limestonePrice: num(state, 'B87', d.limestonePrice),
    burntLimePrice: num(state, 'B88', d.burntLimePrice),
    burntDolomaPrice: num(state, 'B89', d.burntDolomaPrice),
    oxygenPrice: num(state, 'B90', d.oxygenPrice),
    naturalGasPricePerMmbtu: num(state, 'B91', d.naturalGasPricePerMmbtu),
    naturalGasPricePerTon: num(state, 'B93', d.naturalGasPricePerTon),
    electricityConventionalPrice: num(state, 'B94', d.electricityConventionalPrice),
    electricityGreenPrice: num(state, 'B95', d.electricityGreenPrice),
    electrodesPrice: num(state, 'B97', d.electrodesPrice),
    soderbergElectrodesPrice: num(state, 'B98', d.soderbergElectrodesPrice),

    cokeScope1: num(state, 'B103', d.cokeScope1),
    coalScope1: num(state, 'B104', d.coalScope1),
    ironOreScope1: num(state, 'B105', d.ironOreScope1),
    limestoneScope1: num(state, 'B106', d.limestoneScope1),
    naturalGasScope1PerMmbtu: num(state, 'B107', d.naturalGasScope1PerMmbtu),
    naturalGasScope1PerTon: num(state, 'B109', d.naturalGasScope1PerTon),
    eafBofElectrodesScope1: num(state, 'B110', d.eafBofElectrodesScope1),

    electricityConventionalScope2: num(state, 'B113', d.electricityConventionalScope2),
    electricityGreenScope2: num(state, 'B114', d.electricityGreenScope2),

    cokeScope3: num(state, 'B117', d.cokeScope3),
    burntLimeScope3: num(state, 'B118', d.burntLimeScope3),
    burntDolomaScope3: num(state, 'B119', d.burntDolomaScope3),
    ironOreScope3: num(state, 'B120', d.ironOreScope3),
    limestoneScope3: num(state, 'B121', d.limestoneScope3),
    naturalGasScope3: num(state, 'B122', d.naturalGasScope3),
    coalScope3: num(state, 'B123', d.coalScope3),
    bfGradePelletScope3: num(state, 'B124', d.bfGradePelletScope3),
    drGradePelletScope3: num(state, 'B125', d.drGradePelletScope3),
    sinterScope3: num(state, 'B126', d.sinterScope3),
    scrapScope3: num(state, 'B127', d.scrapScope3),
    eafBofElectrodesScope3: num(state, 'B128', d.eafBofElectrodesScope3),
    oxygenScope3: num(state, 'B129', d.oxygenScope3),
  };
}

export function resolveInputs(state: InputState): EngineInputs {
  return {
    modelBehavior: behavior(state, 'MODEL_BEHAVIOR', DEFAULT_MODEL_BEHAVIOR), // MODEL_BEHAVIOR_KEY, literal for catalog tooling
    meanSteelWorkerSalaryHourly: num(state, 'B5', DEFAULT_FINANCIAL_ASSUMPTIONS.hourlyWage),
    annualCapacity: num(state, 'B11', DEFAULT_FINANCIAL_ASSUMPTIONS.annualCapacity),
    annualProduction: num(state, 'B12', DEFAULT_FINANCIAL_ASSUMPTIONS.annualProduction),
    plantLifetime: num(state, 'B13', DEFAULT_FINANCIAL_ASSUMPTIONS.plantLifetime),
    carbonPriceUsdPerTco2: num(state, 'B6', 0),
    greenElectricity: bool(state, 'B16', false),
    pelletGradeDriEaf: str(state, 'B20', 'DR-Grade'),
    pelletGradeDriEsf: str(state, 'B21', 'BF-Grade'),
    scrapRatioInBf: numOrMax(state, 'B33', 'MAX'),
    driRatioInBf: numOrMax(state, 'B34', 'MAX'),
    combineWithH2Injection: bool(state, 'B36', false),
    bfCcsCaptureRate: num(state, 'B37', 0.9),
    bfOffGasToCaptureShare: num(state, 'B38', 0.6),
    flexDriH2Fraction: num(state, 'B50', 0.5),
    steelmakingAfterEsf: str(state, 'B53', 'BOF'),
    eafDriShare: num(state, 'B61', 0.6),
    eafDriFeedTemp: str(state, 'B62', 'Hot'),
    eafPigIronShare: num(state, 'B65', 0.2),
    eafHmShare: num(state, 'B58', 0.6),
    offsiteH2Method: str(state, 'B68', 'Electrolysis (Green Sources)'),
    onsiteH2Method: str(state, 'B69', 'Electrolysis (Green)'),
    onsiteH2Share: num(state, 'B70', 0),

    maintenanceRate: num(state, 'B3', DEFAULT_ADVANCED_INPUTS.maintenanceRate),
    pctCInSteel: num(state, 'B26', DEFAULT_ADVANCED_INPUTS.pctCInSteel),
    feFractionScrap: num(state, 'B27', DEFAULT_ADVANCED_INPUTS.feFractionScrap),
    sio2FractionScrap: num(state, 'B28', DEFAULT_ADVANCED_INPUTS.sio2FractionScrap),
    cContentOfHotMetal: num(state, 'B31', DEFAULT_ADVANCED_INPUTS.cContentOfHotMetal),
    metallizationRate: num(state, 'B41', DEFAULT_ADVANCED_INPUTS.metallizationRate),
    cContentDri: num(state, 'B42', DEFAULT_ADVANCED_INPUTS.cContentDri),
    driCcsCaptureRate: num(state, 'B44', DEFAULT_ADVANCED_INPUTS.driCcsCaptureRate),
    shaftTempK: num(state, 'B47', DEFAULT_ADVANCED_INPUTS.shaftTempK),
    h2FeedRatio: num(state, 'B48', DEFAULT_ADVANCED_INPUTS.h2FeedRatio),
    esfDriFeedTemp: str(state, 'B54', DEFAULT_ADVANCED_INPUTS.esfDriFeedTemp),
    h2CostBound: str(state, 'B71', DEFAULT_ADVANCED_INPUTS.h2CostBound),
    h2EmissionsBound: str(state, 'B74', DEFAULT_ADVANCED_INPUTS.h2EmissionsBound),
    customOffsiteH2CostUsdPerKg: num(state, 'B72', 0),
    customOffsiteH2EmissionsKgPerKg: num(state, 'B75', 0),
    customOnsiteH2CostUsdPerKg: num(state, 'B73', 0),
    customOnsiteH2EmissionsKgPerKg: num(state, 'B76', 0),

    // '6. Production Cost' sheet cells, not 'Model Inputs & Outputs' — prefixed PC_ in
    // InputState so they can't collide with a same-numbered cell on the main input sheet.
    capexScenarios: {
      blastFurnace: str(state, 'PC_B30', DEFAULT_ADVANCED_INPUTS.capexScenarios.blastFurnace),
      directReduction: str(state, 'PC_B31', DEFAULT_ADVANCED_INPUTS.capexScenarios.directReduction),
      basicOxygenFurnace: str(state, 'PC_B33', DEFAULT_ADVANCED_INPUTS.capexScenarios.basicOxygenFurnace),
      electricArcFurnace: str(state, 'PC_B34', DEFAULT_ADVANCED_INPUTS.capexScenarios.electricArcFurnace),
    },

    materialPrices: resolveMaterialPrices(state),
  };
}
