/**
 * Mirrors '11. ESF Mass & Energy Balance ' (rows 4-139). Two parallel
 * columns (D = BF-Grade pellets, E = DR-Grade pellets), each independently
 * computing a slag/Fe/Si mass balance from sheet 10's DRI composition, then
 * an enthalpy balance (input DRI+flux at feed temp vs. output metal+slag at
 * 1673K) yielding electricity demand (kWh/tHM).
 */
import { MW } from '../constants/molecularWeights.ts';
import { hotMetalFeFraction } from '../constants/hotMetalComposition.ts';
import type { DriCompositionResult } from './sheet10-driMassEnergyBalance.ts';
import {
  feEnthalpyHotOrCold,
  enthalpy232Or56,
  enthalpy272Or150,
  enthalpy281Or207,
  enthalpy286Or69,
  ENTHALPY_CONSTANTS,
} from './sheet14-enthalpy.ts';

const SIO2_AL2O3_RATIO_BF_GRADE = 3; // D18, D48
const SIO2_AL2O3_RATIO_DR_GRADE = 2 / 1.6; // E18, E48
const FEO_SLAG_FRACTION = 0; // D26/D84 — complete-reduction assumption
const SLAG_MASS_FRACTION = 0.075; // D33/D85
const CAO_SIO2_RATIO = 42.47 / (33.78 + 13.11); // D34/D81 = 0.9057368308807848
const HEAT_LOSSES_KWH = 0; // G136/J136 — no input currently drives this
const J_TO_KWH_DIVISOR = 3600; // Model Inputs & Outputs!$C$136

export interface EsfMassBalanceResult {
  massFeIn: number; // D14/E14
  massFeOIn: number; // D15/E15
  massGangueIn: number; // D16/E16
  massDriBasis: number; // D42/E42 (public output)
  massFeHm: number; // D44/E44
  massFeOResidual: number; // D45/E45
  massGangueHm: number; // D46/E46
  massCDri: number; // D47/E47 — carbon mass from the DRI feed (distinct from massCHm, the HM carbon target)
  massSio2FromHm: number; // D49/E49
  massAl2o3FromHm: number; // D50/E50
  massCHm: number; // D56/E56
  massSiHm: number; // D57/E57
  massFeInHm: number; // D58/E58
  massFeOReducedForClosure: number; // D63/E63 (unused downstream, kept for traceability)
  massSio2Remaining: number; // D70/E70
  massCarbonTotal: number; // D77/E77 (public output)
  massCoGas: number; // D79/E79
  massSlagCaoLinked: number; // D82/E82
  massSlagAl2o3Linked: number; // D88/E88
  massFluxTotal: number; // D103/E103 (public output)
  massSlagNet: number; // D104/E104 (public output)
}

/**
 * Rows 13-88: ESF mass/slag balance for one pellet grade.
 * @param cContentOfHotMetal Model Inputs & Outputs!B31/B56 (Carbon Content of Hot Metal, default 0.04)
 */
export function computeEsfMassBalance(
  driComposition: DriCompositionResult,
  sio2Al2o3Ratio: number,
  cContentOfHotMetal: number,
): EsfMassBalanceResult {
  const basis = 1000; // D13/E13
  const massFeIn = basis * driComposition.feFractionDri; // D14/E14
  const massFeOIn = basis * driComposition.feOFractionDri; // D15/E15
  const massGangueIn = basis * driComposition.gangueFractionDri; // D16/E16

  const massSio2Gangue = (massGangueIn / (sio2Al2o3Ratio + 1)) * sio2Al2o3Ratio; // D19/E19
  const massAl2o3Gangue = massGangueIn / (sio2Al2o3Ratio + 1); // D20/E20

  const siFraction = 0.004; // D23/E23 — fixed Si content assumption
  const feFractionHm = hotMetalFeFraction(cContentOfHotMetal, siFraction); // D24/E24

  const totalFeInput = massFeIn + (massFeOIn * MW.fe) / MW.feo; // D35/E35
  const slagMultiplier = (1 + CAO_SIO2_RATIO) / (1 - FEO_SLAG_FRACTION - SLAG_MASS_FRACTION); // D36/E36
  // D37/D38 always evaluate to 0 since FEO_SLAG_FRACTION is 0 — kept for traceability, not simplified away.
  const feoSlagTerm1 = FEO_SLAG_FRACTION * (MW.fe / MW.feo) * slagMultiplier * (massAl2o3Gangue + massSio2Gangue); // D37/E37
  const feoSlagTerm2 =
    (FEO_SLAG_FRACTION * (MW.fe / MW.feo) * slagMultiplier * siFraction * MW.sio2) / MW.co; // D38/E38 (uses D32=28)
  const massBasisDenominator = feFractionHm - feoSlagTerm2; // (D24-D38)
  const massBasisDri = (totalFeInput - feoSlagTerm1) / massBasisDenominator; // D39/E39

  const driFeedMass = (basis / massBasisDri) * 1000; // D42/E42 (public output)

  const massFeHm = driFeedMass * driComposition.feFractionDri; // D44/E44
  const massFeOResidual = driFeedMass * driComposition.feOFractionDri; // D45/E45
  const massGangueHm = driFeedMass * driComposition.gangueFractionDri; // D46/E46
  const massCDri = driFeedMass * driComposition.cFractionDri; // D47/E47

  const massSio2FromHm = (massGangueHm / (sio2Al2o3Ratio + 1)) * sio2Al2o3Ratio; // D49/E49
  const massAl2o3FromHm = massGangueHm / (sio2Al2o3Ratio + 1); // D50/E50

  const massCHm = cContentOfHotMetal * 1000; // D56/E56
  const massSiHm = siFraction * 1000; // D57/E57
  const massFeInHm = feFractionHm * 1000; // D58/E58

  const feDeficit = massFeInHm - massFeHm; // D60/E60
  const molesFeDeficit = feDeficit / MW.fe; // D61/E61
  const massFeOReducedForClosure = molesFeDeficit * MW.feo; // D63/E63

  const molesSiInHm = massSiHm / MW.co; // D67/E67 (D32=28, numerically same as MW.co)
  const molesSio2Reduced = molesSiInHm * 1; // D68/E68
  const massSio2Reduced = molesSio2Reduced * MW.sio2; // D69/E69
  const massSio2Remaining = massSio2FromHm - massSio2Reduced; // D70/E70

  const molesOForCarbon = molesFeDeficit + molesSio2Reduced * 2; // D74/E74 (D72=D61 copy, D73=D68*2)
  const massCarbonForReduction = molesOForCarbon * MW.c; // D75/E75
  const massCarbonAdjustment = massCHm - massCDri; // D76/E76
  const massCarbonTotal = massCarbonForReduction + massCarbonAdjustment; // D77/E77 (public output)
  const massCoGas = molesOForCarbon * MW.co; // D79/E79 (D78=D74 copy)

  const massSlagCaoLinked = CAO_SIO2_RATIO * (massSio2Remaining + massAl2o3FromHm); // D82/E82
  const massSlagTotal = (massSio2Remaining + massAl2o3FromHm + massSlagCaoLinked) / (1 - SLAG_MASS_FRACTION - FEO_SLAG_FRACTION); // D86/E86
  const massSlagAl2o3Linked = SLAG_MASS_FRACTION * massSlagTotal; // D88/E88

  const fluxRatio = 56 / 40; // D100/E100
  const massFluxBase = massSlagAl2o3Linked; // D101/E101
  const massFluxScaled = massFluxBase * fluxRatio; // D102/E102
  const massFluxTotal = massFluxBase + massFluxScaled; // D103/E103 (public output)
  const massSlagNet = massSlagCaoLinked - massFluxScaled; // D104/E104 (public output)

  return {
    massFeIn,
    massFeOIn,
    massGangueIn,
    massDriBasis: driFeedMass,
    massFeHm,
    massFeOResidual,
    massGangueHm,
    massCDri,
    massSio2FromHm,
    massAl2o3FromHm,
    massCHm,
    massSiHm,
    massFeInHm,
    massFeOReducedForClosure,
    massSio2Remaining,
    massCarbonTotal,
    massCoGas,
    massSlagCaoLinked,
    massSlagAl2o3Linked,
    massFluxTotal,
    massSlagNet,
  };
}

/** Sheet '14. Enthalpy Calculations'!J24/J25 — slag density-linked enthalpy factors, input-invariant. */
const SLAG_ENTHALPY_DENSITY_FACTOR_BF = -11.77673846799326; // J24
const SLAG_ENTHALPY_DENSITY_FACTOR_DR = -11.883781904418194; // J25

/**
 * Rows 110-139: enthalpy balance for one pellet grade, given its own mass
 * balance and the shared (both-grade) enthalpy-per-mole scalars.
 * @param esfDriFeedTemp Model Inputs & Outputs!B54 — selects which of the two
 *   Hot/Cold enthalpy branches to use for this ESF instance.
 * @param eafDriFeedTemp Model Inputs & Outputs!B62 — this, NOT B54, drives the
 *   actual evaluation temperature (873K/298K) inside the 'Hot' branch — a
 *   workbook cross-wiring quirk preserved verbatim (see sheet14-enthalpy.ts).
 */
export function computeEsfEnergyBalance(
  mass: EsfMassBalanceResult,
  slagEnthalpyDensityFactor: number,
  esfDriFeedTemp: 'Hot' | 'Cold',
  eafDriFeedTemp: 'Hot' | 'Cold',
  corrected = false,
): number {
  // WB-008: B54 (ESF feed) picks the hot branch, but the hot-branch temperature
  // comes from B62 (EAF feed). corrected-v1 uses B54 for both.
  const enthalpyFeedTemp = corrected ? esfDriFeedTemp : eafDriFeedTemp;
  const feEnthalpy = esfDriFeedTemp === 'Hot' ? feEnthalpyHotOrCold(enthalpyFeedTemp) : ENTHALPY_CONSTANTS.c113; // D110
  const feoEnthalpy = esfDriFeedTemp === 'Hot' ? enthalpy272Or150(enthalpyFeedTemp) : ENTHALPY_CONSTANTS.c150; // D111
  const sio2Enthalpy = esfDriFeedTemp === 'Hot' ? enthalpy281Or207(enthalpyFeedTemp) : ENTHALPY_CONSTANTS.c207; // D112
  const al2o3Enthalpy = esfDriFeedTemp === 'Hot' ? enthalpy232Or56(enthalpyFeedTemp) : ENTHALPY_CONSTANTS.c56; // D113
  const cEnthalpy = esfDriFeedTemp === 'Hot' ? enthalpy286Or69(enthalpyFeedTemp) : ENTHALPY_CONSTANTS.c69; // D114

  const inputEnthalpy =
    feEnthalpy * (mass.massFeHm / MW.fe) + // G110
    feoEnthalpy * (mass.massFeOResidual / MW.feo) + // G111
    sio2Enthalpy * (mass.massSio2FromHm / MW.sio2) + // G112
    al2o3Enthalpy * (mass.massAl2o3FromHm / MW.al2o3) + // G113
    cEnthalpy * (mass.massCDri / MW.c) + // G114 (F114=D47, the DRI-feed carbon mass — not D56)
    ENTHALPY_CONSTANTS.c93 * (mass.massSlagCaoLinked / 56) + // G115 (D30=56)
    ENTHALPY_CONSTANTS.c181 * (mass.massSlagAl2o3Linked / MW.mgo) + // G116 (D31=40=MgO)
    ENTHALPY_CONSTANTS.c69 * (mass.massCarbonTotal / MW.c); // G117 (unconditional, not Hot/Cold-branched)

  const outputEnthalpy =
    ENTHALPY_CONSTANTS.c305 * (mass.massFeInHm / MW.fe) + // G122
    ENTHALPY_CONSTANTS.c310 * (mass.massCHm / MW.c) + // G123
    ENTHALPY_CONSTANTS.c378 * (mass.massSiHm / 28) + // G124 (D32=28)
    ENTHALPY_CONSTANTS.c315 * (mass.massCoGas / MW.co); // G130

  // G125: SUM(F125:F129) * J24(or J25) * 1000, where F125=D64(~0 closure check),
  // F126=D70, F127=D50, F128=D82, F129=D88.
  const sumF125To129 = 0 + mass.massSio2Remaining + mass.massAl2o3FromHm + mass.massSlagCaoLinked + mass.massSlagAl2o3Linked;
  const g125 = sumF125To129 * slagEnthalpyDensityFactor * 1000;

  const totalOutputEnthalpy = outputEnthalpy + g125; // G131 = SUM(G122:G130), G125 is one of the summands

  const netEnthalpy = totalOutputEnthalpy - inputEnthalpy; // G133
  const kwhPerThm = netEnthalpy / J_TO_KWH_DIVISOR; // G134
  return kwhPerThm + HEAT_LOSSES_KWH; // G139
}

export { SLAG_ENTHALPY_DENSITY_FACTOR_BF, SLAG_ENTHALPY_DENSITY_FACTOR_DR, SIO2_AL2O3_RATIO_BF_GRADE, SIO2_AL2O3_RATIO_DR_GRADE };
