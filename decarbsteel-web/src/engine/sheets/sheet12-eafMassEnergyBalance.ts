/**
 * Mirrors '12. EAF Mass & Energy Balance' — four independent blocks sharing
 * the sheet (Scrap-only rows 44-151, DRI-direct rows 155-296, Hot-Metal-
 * from-ESF rows 299-425, Pig-Iron rows 428-554), each computing its own
 * slag/carbon/O2 mass balance then an enthalpy-based electricity demand.
 *
 * Heat losses: computed ONCE from the Scrap-only block (kWh target 470,
 * from '5. Electric Arc Furnace'!C6 — a literal constant, not a formula)
 * minus that block's own computed consumption, then added identically to
 * all four blocks' results (floored at 0 for blocks 3/4) — this mirrors
 * the workbook exactly (G293/G422/G551 all just equal G148).
 */
import { MW } from '../constants/molecularWeights.ts';
import {
  ENTHALPY_CONSTANTS,
  feEnthalpyHotOrCold,
  enthalpy272Or150,
  enthalpy281Or207,
  enthalpy232Or56,
  enthalpy286Or69,
} from './sheet14-enthalpy.ts';

const J_TO_KWH_DIVISOR = 3600; // Model Inputs & Outputs!$C$136
const ELECTRICITY_TARGET_SCRAP_KWH = 470; // '5. Electric Arc Furnace'!C6 — literal
const MJ_PER_MMBTU = 1055; // Model Inputs & Outputs!$C$135
const CH4_LHV = 50; // '10. DRI Mass & Energy Balance'!$D$40
const CAO_MGO_RATIO = 56 / 40; // D30/D31

/** Rows 51-118 pattern: slag mass/composition + doloma/lime flux, shared verbatim across all 4 blocks. */
function computeSlagAndFlux(massSio2: number, massAl2o3: number, basicity: number) {
  const massCao = basicity * (massSio2 + massAl2o3);
  const massSlag = (massSio2 + massAl2o3 + massCao) / (1 - 0.3 - 0.12); // 0.3=FeO%, 0.12=MgO%
  const massMgoSlag = 0.12 * massSlag;
  const massFeoSlag = 0.3 * massSlag;

  const massCaoDoloma = massMgoSlag * CAO_MGO_RATIO;
  const massDoloma = massMgoSlag + massCaoDoloma;
  const massLime = massCao - massCaoDoloma;
  const massFlux = massDoloma + massLime;

  return { massCao, massSlag, massMgoSlag, massFeoSlag, massDoloma, massLime, massFlux };
}

/** Fe oxidized to make up whatever FeO the slag needs beyond what the primary
 * charge already contributes (0 for Scrap/HM/Pig — none of those carry FeO in;
 * DRI does, via its own feOFractionDri). */
function computeFeToFeoConsumption(massFeoSlagTarget: number, existingFeoMass = 0) {
  const addlMassFeoNeeded = massFeoSlagTarget - existingFeoMass;
  const molesFeToFeo = addlMassFeoNeeded / MW.feo;
  const massFeToFeo = molesFeToFeo * MW.fe;
  const molesO2ToFeo = molesFeToFeo * 0.5;
  return { molesFeToFeo, massFeToFeo, molesO2ToFeo };
}

function nm3FromMoles(moles: number): number {
  return ((moles * 8.314 * 273.15) / 101325) * 1000;
}

export interface EafBlockResult {
  /** Mass of the primary charge component (DRI/HM/Pig — n/a for Scrap-only) per tLS. */
  massPrimaryPerTls: number;
  massScrapPerTls: number;
  electricityKwhPerTls: number;
  /** Total moles O2 consumed per tLS, exposed raw because '5. Electric Arc Furnace' uses two
   *  different conversions to "Nm3 O2": the real ideal-gas conversion for most blocks, but a
   *  workbook quirk (moles * O2 molar mass — i.e. a kg mass value mislabeled as Nm3) for the
   *  DR-grade DRI-direct instance specifically (its 'I273' cell). Callers pick per-block. */
  totalMolesO2PerTls: number;
  /** Nm3 O2 per tLS via the real ideal-gas conversion (correct for every block except the
   *  DR-grade DRI-direct quirk noted above). */
  nm3O2PerTls: number;
  /** kg CO formed from the primary charge's own carbon (DRI/HM/Pig-iron) oxidizing toward CO2.
   *  0 for Scrap-only, which has no primary charge. */
  massCoFromPrimaryPerTls: number;
  /** kg CO formed from injected (coal) carbon. */
  massCoFromInjectedCarbonPerTls: number;
  /** kg of injected carbon (the target mass, before considering how much oxidizes to CO) —
   *  this is what sizes the coal PURCHASE quantity in '5. Electric Arc Furnace', as distinct
   *  from massCoFromInjectedCarbonPerTls which sizes its Scope1 emissions. */
  massInjectedCarbonPerTls: number;
  massDolomaPerTls: number;
  massLimePerTls: number;
}

// --------------------------------------------------------------------------
// Scrap-only block (rows 44-151)
// --------------------------------------------------------------------------

export function computeEafScrapOnly(
  feFractionScrap: number,
  sio2FractionScrap: number,
  pctCInSteel: number,
  ngQuantityMmbtu: number,
): { block: EafBlockResult; heatLossesAbsolute: number } {
  const basis = 1000; // D47
  const massSio2Scrap = basis * sio2FractionScrap; // D49

  const basicity = 1.5; // D51
  const slag = computeSlagAndFlux(massSio2Scrap, 0, basicity);
  const feToFeo = computeFeToFeoConsumption(slag.massFeoSlag);

  const massFeFromScrap = basis * feFractionScrap - feToFeo.massFeToFeo; // D65
  const massSteelFromScrap = massFeFromScrap / (1 - pctCInSteel); // D66
  const massScrapPerTls = (basis / massSteelFromScrap) * 1000; // D69 (public output)

  // Recompute the slag/flux section a second time "per tLS" (D71-D118) — algebraically
  // identical shape to the per-tscrap section above, just driven by massScrapPerTls.
  const massSio2ScrapTls = massScrapPerTls * sio2FractionScrap; // D71
  const perTls = computeSlagAndFlux(massSio2ScrapTls, 0, basicity);
  const feToFeoTls = computeFeToFeoConsumption(perTls.massFeoSlag);

  // Carbon/O2 balance (rows 88-101)
  const massCNg = (ngQuantityMmbtu * MJ_PER_MMBTU) / CH4_LHV * (MW.c / MW.ch4); // D88
  const totalCTarget = 30; // D90 (0.03 * 1000)
  const massInjectedCarbon = totalCTarget; // D91 — scrap block does NOT subtract NG's carbon here (workbook quirk)
  const molesCNg = massCNg / MW.c; // D92
  const molesO2Ng = molesCNg; // D93
  const molesCo2Ng = molesCNg; // D94 (D95 = mass CO2 formed, a display-only cell never consumed downstream — omitted)
  const molesCInjected = (massInjectedCarbon - basis * pctCInSteel) / MW.c; // D96 (D8 = basis*pctCInSteel = 1)
  const molesO2Injected = molesCInjected * 0.5; // D97
  const molesCoInjected = molesCInjected; // D98 (D99 = mass CO formed, likewise display-only — omitted)
  const totalMolesO2 = molesO2Ng + molesO2Injected + feToFeoTls.molesO2ToFeo; // D100
  const nm3O2PerTls = nm3FromMoles(totalMolesO2); // D101 ('5. Electric Arc Furnace'!C5)
  const massCoFromInjectedCarbonPerTls = molesCoInjected * MW.co; // '5. Electric Arc Furnace'!D21 (via F141)

  // Energy balance (rows 122-146) — all species at 298K except steel product at 1873.15K.
  const massFeScrapTls = massScrapPerTls * feFractionScrap; // F124
  const inputEnthalpy =
    ENTHALPY_CONSTANTS.c113 * (massFeScrapTls / MW.fe) + // G124 (Fe in scrap, always 298K)
    ENTHALPY_CONSTANTS.c207 * (massSio2ScrapTls / MW.sio2) + // G125
    ENTHALPY_CONSTANTS.c93 * (perTls.massCao / MW.cao) + // G126 (D30=56=MW.cao)
    ENTHALPY_CONSTANTS.c181 * (perTls.massMgoSlag / MW.mgo) + // G127 (D31=40=MW.mgo)
    ENTHALPY_CONSTANTS.c220 * totalMolesO2 + // G128 (=0)
    ENTHALPY_CONSTANTS.c69 * (molesCNg + molesCInjected); // G129 (=0)

  const massSteelStream = 999; // F134 = D7 = basis*(1-pctCInSteel), pinned via 999 default
  const outputEnthalpySteel =
    ENTHALPY_CONSTANTS.c364 * (massSteelStream / MW.fe) + // G134
    ENTHALPY_CONSTANTS.c371 * ((basis * pctCInSteel) / MW.c); // G135
  // G136 = SUM(F136:F140)*J7*1000, where F136:F140 = [FeO, SiO2, Al2O3(=0), CaO, MgO] masses,
  // i.e. J7 * total slag mass (D80) — an Excel array-broadcast formula, not just the FeO term.
  const g136 = perTls.massSlag * -8.35401374434514;
  const outputEnthalpyOffGas =
    ENTHALPY_CONSTANTS.c322 * molesCoInjected + // G141
    ENTHALPY_CONSTANTS.c327 * molesCo2Ng; // G142

  const totalOutputEnthalpy = outputEnthalpySteel + g136 * 1000 + outputEnthalpyOffGas;
  const netEnergyKj = totalOutputEnthalpy - inputEnthalpy; // G145
  const electricityKwhPerTls = netEnergyKj / J_TO_KWH_DIVISOR; // G146

  const heatLossesAbsolute = ELECTRICITY_TARGET_SCRAP_KWH - electricityKwhPerTls; // G148
  const finalElectricity = electricityKwhPerTls + heatLossesAbsolute; // G151 (== 470 always)

  return {
    block: {
      massPrimaryPerTls: 0,
      massScrapPerTls,
      electricityKwhPerTls: finalElectricity,
      totalMolesO2PerTls: totalMolesO2,
      nm3O2PerTls,
      massCoFromPrimaryPerTls: 0,
      massCoFromInjectedCarbonPerTls,
      massInjectedCarbonPerTls: massInjectedCarbon,
      massDolomaPerTls: perTls.massDoloma,
      massLimePerTls: perTls.massLime,
    },
    heatLossesAbsolute,
  };
}

// --------------------------------------------------------------------------
// DRI-direct block (rows 155-296, "EAF Fed with DRI Directly (No ESF)")
// --------------------------------------------------------------------------

export interface DriComposition {
  feFractionDri: number;
  feOFractionDri: number;
  gangueFractionDri: number;
  cFractionDri: number;
}

export function computeEafDriDirect(
  dri: DriComposition,
  sio2Al2o3RatioDri: number,
  driShare: number, // Model Inputs & Outputs!B61
  feFractionScrap: number,
  sio2FractionScrap: number,
  pctCInSteel: number,
  ngQuantityMmbtu: number,
  eafDriFeedTemp: 'Hot' | 'Cold',
  heatLossesAbsolute: number,
): EafBlockResult {
  const basicity = 1.5;

  function ironAndSlagBalance(basisDri: number) {
    const massGangue = basisDri * dri.gangueFractionDri;
    const massSio2Dri = (massGangue / (sio2Al2o3RatioDri + 1)) * sio2Al2o3RatioDri;
    const massAl2o3Dri = massGangue / (sio2Al2o3RatioDri + 1);
    return { massSio2Dri, massAl2o3Dri };
  }

  // --- relative-to-1-ton-DRI section (rows 158-192) ---
  const basis = 1000; // D158
  const massScrapFromBasis = (basis - driShare * basis) / driShare; // D159
  const { massSio2Dri, massAl2o3Dri } = ironAndSlagBalance(basis);
  const massSio2Scrap = massScrapFromBasis * sio2FractionScrap; // D167
  const slag = computeSlagAndFlux(massSio2Dri + massSio2Scrap, massAl2o3Dri, basicity);
  const massFeoDri = basis * dri.feOFractionDri; // D182
  const feToFeo = computeFeToFeoConsumption(slag.massFeoSlag, massFeoDri);

  const massFeDri = basis * dri.feFractionDri - feToFeo.massFeToFeo; // D189
  const massFeScrap = massScrapFromBasis * feFractionScrap; // D190
  const massSteel = (massFeDri + massFeScrap) / (1 - pctCInSteel); // D192

  const massDriPerTls = (basis / massSteel) * 1000; // D195 (public output)
  const massScrapPerTls = (massScrapFromBasis / massSteel) * 1000; // D196 (public output)

  // --- per-tLS section (rows 198-242) ---
  const { massSio2Dri: massSio2DriTls, massAl2o3Dri: massAl2o3DriTls } = ironAndSlagBalance(massDriPerTls);
  const massSio2ScrapTls = massScrapPerTls * sio2FractionScrap; // D201
  const slagTls = computeSlagAndFlux(massSio2DriTls + massSio2ScrapTls, massAl2o3DriTls, basicity);
  const massFeoDriTls = massDriPerTls * dri.feOFractionDri; // D215
  const feToFeoTls = computeFeToFeoConsumption(slagTls.massFeoSlag, massFeoDriTls);

  // Carbon/O2 balance (rows 223-242)
  const massCDriTls = massDriPerTls * dri.cFractionDri; // D224
  const massCNg = ((ngQuantityMmbtu * MJ_PER_MMBTU) / CH4_LHV) * (MW.c / MW.ch4); // D225
  const totalCTarget = 30; // D227
  const massInjectedCarbon = Math.max(0, totalCTarget - massCDriTls); // D228
  const molesCNg = massCNg / MW.c; // D229
  const molesO2Ng = molesCNg; // D230
  const molesCo2Ng = molesCNg; // D231 (D232 = mass CO2 formed, display-only — omitted, see scrap-only block note)
  const molesCDriBlownOut = (massCDriTls - 1) / MW.c; // D233 (D223=1, fixed)
  const molesO2Dri = molesCDriBlownOut * 0.5; // D234
  const molesCoDri = molesCDriBlownOut; // D235
  const massCoDri = molesCoDri * MW.co; // D236
  const molesCInjected = massInjectedCarbon / MW.c; // D237
  const molesO2Injected = molesCInjected * 0.5; // D238
  const molesCoInjected = molesCInjected; // D239
  const massCoInjected = molesCoInjected * MW.co; // D240
  const totalMolesO2 = molesO2Ng + molesO2Injected + feToFeoTls.molesO2ToFeo + molesO2Dri; // D241
  const nm3O2PerTls = nm3FromMoles(totalMolesO2); // D242 (BF-grade '5. Electric Arc Furnace'!C30 reads this directly;
  // the DR-grade instance instead reads 'I273' = totalMolesO2PerTls * MW.o2, a workbook quirk — see EafBlockResult.)

  // Energy balance (rows 264-296)
  const feEnthalpy = feEnthalpyHotOrCold(eafDriFeedTemp); // D264
  const feoEnthalpy = enthalpy272Or150(eafDriFeedTemp); // D265
  const cEnthalpyDri = enthalpy286Or69(eafDriFeedTemp); // D266
  const sio2Enthalpy = enthalpy281Or207(eafDriFeedTemp); // D267
  const al2o3Enthalpy = enthalpy232Or56(eafDriFeedTemp); // D268

  const massFeScrapTls = massScrapPerTls * feFractionScrap; // F269

  const inputEnthalpy =
    feEnthalpy * ((massDriPerTls * dri.feFractionDri) / MW.fe) + // G264
    feoEnthalpy * (massFeoDriTls / MW.feo) + // G265
    cEnthalpyDri * (massCDriTls / MW.c) + // G266 (uses the same Hot/Cold C enthalpy as ESF's 'enthalpy286Or69')
    sio2Enthalpy * (massSio2DriTls / MW.sio2) + // G267
    al2o3Enthalpy * (massAl2o3DriTls / MW.al2o3) + // G268
    ENTHALPY_CONSTANTS.c113 * (massFeScrapTls / MW.fe) + // G269
    ENTHALPY_CONSTANTS.c207 * (massSio2ScrapTls / MW.sio2) + // G270
    ENTHALPY_CONSTANTS.c93 * (slagTls.massCao / MW.cao) + // G271
    ENTHALPY_CONSTANTS.c181 * (slagTls.massMgoSlag / MW.mgo) + // G272
    ENTHALPY_CONSTANTS.c220 * totalMolesO2 + // G273 (=0)
    ENTHALPY_CONSTANTS.c69 * ((massCNg + massInjectedCarbon) / MW.c); // G274 (=0)

  const outputEnthalpySteel =
    ENTHALPY_CONSTANTS.c364 * (999 / MW.fe) + // G279
    ENTHALPY_CONSTANTS.c371 * (1 / MW.c); // G280
  // G281 = SUM(F281:F285)*J14*1000 = slagTls.massSlag * J14 * 1000 (array-broadcast, see Scrap-only note).
  const g281 = slagTls.massSlag * -8.377283654515315;
  const outputEnthalpyOffGas =
    ENTHALPY_CONSTANTS.c322 * molesCoInjected + // G286 (uses ONLY injected-carbon CO moles — DRI-carbon CO's
    // mass is included in the 'Total' mass column (F286=D240+D236) but its enthalpy is not separately
    // counted here — a workbook quirk, preserved verbatim rather than "corrected")
    ENTHALPY_CONSTANTS.c327 * molesCo2Ng; // G287

  const totalOutputEnthalpy = outputEnthalpySteel + g281 * 1000 + outputEnthalpyOffGas;
  const netEnergyKj = totalOutputEnthalpy - inputEnthalpy; // G290
  const electricityKwhPerTls = netEnergyKj / J_TO_KWH_DIVISOR; // G291

  const finalElectricity = electricityKwhPerTls + heatLossesAbsolute; // G296

  return {
    massPrimaryPerTls: massDriPerTls,
    massScrapPerTls,
    electricityKwhPerTls: finalElectricity,
    totalMolesO2PerTls: totalMolesO2,
    nm3O2PerTls,
    massCoFromPrimaryPerTls: massCoDri,
    massCoFromInjectedCarbonPerTls: massCoInjected,
    massInjectedCarbonPerTls: massInjectedCarbon,
    massDolomaPerTls: slagTls.massDoloma,
    massLimePerTls: slagTls.massLime,
  };
}

// --------------------------------------------------------------------------
// Hot-Metal-from-ESF (rows 299-425) and Pig-Iron (rows 428-554) blocks —
// structurally identical (Si-based primary charge, no gangue/Al2O3, no
// incoming FeO), differing only in their share-ratio input, NG quantity,
// and slag-density factor. HM-from-ESF uses B58 (%HM in EAF) and 0 NG
// (D356 always evaluates to 0 in the workbook); Pig-Iron uses B65 (%pig
// iron in EAF) and the standard 0.44 MMBtu/tLS NG quantity.
// --------------------------------------------------------------------------

export function computeEafHotMetalLike(
  feFractionPrimary: number, // Model Inputs & Outputs!B18/B22 (hot metal / pig iron Fe fraction, 0.956)
  cFractionPrimary: number, // 0.04
  siFractionPrimary: number, // 0.004
  share: number, // B58 (HM-from-ESF) or B65 (Pig-Iron)
  feFractionScrap: number,
  sio2FractionScrap: number,
  pctCInSteel: number,
  ngQuantityMmbtu: number,
  slagDensityFactor: number, // J34 (HM-from-ESF) or J44 (Pig-Iron)
  heatLossesAbsolute: number,
  /** true for Hot-Metal-from-ESF (charged molten, at 1673K); false for Pig-Iron
   * (charged cold, at 298K) — the one real physical difference between the two
   * otherwise-identical blocks. */
  primaryChargedMolten: boolean,
): EafBlockResult {
  const basicity = 1.5;

  function siAndSlagBalance(basisPrimary: number) {
    const massSiPrimary = basisPrimary * siFractionPrimary;
    const molesSiPrimary = massSiPrimary / MW.si;
    const massSio2Primary = molesSiPrimary * MW.sio2; // 1:1 mole ratio Si -> SiO2
    return { massSiPrimary, molesSiPrimary, massSio2Primary };
  }

  // --- relative-to-1-ton-primary section ---
  const basis = 1000;
  const massScrapFromBasis = (basis - share * basis) / share;
  const { massSio2Primary } = siAndSlagBalance(basis);
  const massSio2Scrap = massScrapFromBasis * sio2FractionScrap;
  const slag = computeSlagAndFlux(massSio2Primary + massSio2Scrap, 0, basicity);
  const feToFeo = computeFeToFeoConsumption(slag.massFeoSlag); // no incoming FeO

  const massFePrimary = basis * feFractionPrimary - feToFeo.massFeToFeo;
  const massFeScrap = massScrapFromBasis * feFractionScrap;
  const massSteel = (massFePrimary + massFeScrap) / (1 - pctCInSteel);

  const massPrimaryPerTls = (basis / massSteel) * 1000; // public output
  const massScrapPerTls = (massScrapFromBasis / massSteel) * 1000; // public output

  // --- per-tLS section ---
  const { molesSiPrimary: molesSiPrimaryTls, massSio2Primary: massSio2PrimaryTls } = siAndSlagBalance(massPrimaryPerTls);
  const massSio2ScrapTls = massScrapPerTls * sio2FractionScrap;
  const slagTls = computeSlagAndFlux(massSio2PrimaryTls + massSio2ScrapTls, 0, basicity);
  const feToFeoTls = computeFeToFeoConsumption(slagTls.massFeoSlag); // no incoming FeO

  // Carbon/O2 balance
  const massCPrimaryTls = massPrimaryPerTls * cFractionPrimary;
  const massCNg = ((ngQuantityMmbtu * MJ_PER_MMBTU) / CH4_LHV) * (MW.c / MW.ch4);
  const totalCTarget = 30;
  const massInjectedCarbon = Math.max(0, totalCTarget - massCPrimaryTls);
  const molesCNg = massCNg / MW.c;
  const molesO2Ng = molesCNg;
  const molesCo2Ng = molesCNg;
  const molesCPrimaryBlownOut = (massCPrimaryTls - 1) / MW.c; // steel retains 1 kg C
  const molesO2Primary = molesCPrimaryBlownOut * 0.5;
  const molesCoPrimary = molesCPrimaryBlownOut;
  const molesCInjected = massInjectedCarbon / MW.c;
  const molesO2Injected = molesCInjected * 0.5;
  const molesCoInjected = molesCInjected;
  const molesO2SiFormation = molesSiPrimaryTls; // 1:1 Si + O2 -> SiO2
  const totalMolesO2 = molesO2SiFormation + feToFeoTls.molesO2ToFeo + molesO2Ng + molesO2Primary + molesO2Injected;
  const nm3O2PerTls = nm3FromMoles(totalMolesO2); // '5. Electric Arc Furnace'!C130/C212
  const massCoFromPrimaryPerTls = molesCoPrimary * MW.co; // '5. Electric Arc Furnace'!D142/D224 (via D367/D496)
  const massCoFromInjectedCarbonPerTls = molesCoInjected * MW.co; // D147/D230 (via D371/D500)

  // Energy balance — primary charge species at 1673K (ESF/BF melt temp), everything
  // else (scrap, flux, O2, injected/NG carbon) at 298K.
  const massFePrimaryTls = massPrimaryPerTls * feFractionPrimary;
  const massFeScrapTls = massScrapPerTls * feFractionScrap;

  const primaryFeEnthalpy = primaryChargedMolten ? ENTHALPY_CONSTANTS.c305 : ENTHALPY_CONSTANTS.c113;
  const primaryCEnthalpy = primaryChargedMolten ? ENTHALPY_CONSTANTS.c310 : ENTHALPY_CONSTANTS.c69;
  const primarySiEnthalpy = primaryChargedMolten ? ENTHALPY_CONSTANTS.c378 : ENTHALPY_CONSTANTS.c225;

  const inputEnthalpy =
    primaryFeEnthalpy * (massFePrimaryTls / MW.fe) +
    primaryCEnthalpy * (massCPrimaryTls / MW.c) +
    primarySiEnthalpy * molesSiPrimaryTls +
    ENTHALPY_CONSTANTS.c113 * (massFeScrapTls / MW.fe) +
    ENTHALPY_CONSTANTS.c207 * (massSio2ScrapTls / MW.sio2) +
    ENTHALPY_CONSTANTS.c93 * (slagTls.massCao / MW.cao) +
    ENTHALPY_CONSTANTS.c181 * (slagTls.massMgoSlag / MW.mgo) +
    ENTHALPY_CONSTANTS.c220 * totalMolesO2 + // =0
    ENTHALPY_CONSTANTS.c69 * ((massCNg + massInjectedCarbon) / MW.c); // =0

  const outputEnthalpySteel = ENTHALPY_CONSTANTS.c364 * (999 / MW.fe) + ENTHALPY_CONSTANTS.c371 * (1 / MW.c);
  // Slag enthalpy: SUM of all slag component masses * slagDensityFactor * 1000 (array-broadcast, as in the other blocks).
  const gSlag = slagTls.massSlag * slagDensityFactor;
  const outputEnthalpyOffGas =
    ENTHALPY_CONSTANTS.c322 * (molesCoInjected + molesCoPrimary) + // both CO sources counted here (unlike DRI-direct)
    ENTHALPY_CONSTANTS.c327 * molesCo2Ng;

  const totalOutputEnthalpy = outputEnthalpySteel + gSlag * 1000 + outputEnthalpyOffGas;
  const netEnergyKj = totalOutputEnthalpy - inputEnthalpy;
  const electricityKwhPerTls = netEnergyKj / J_TO_KWH_DIVISOR;

  const finalElectricity = Math.max(0, electricityKwhPerTls + heatLossesAbsolute); // floored at 0

  return {
    massPrimaryPerTls,
    massScrapPerTls,
    electricityKwhPerTls: finalElectricity,
    totalMolesO2PerTls: totalMolesO2,
    nm3O2PerTls,
    massCoFromPrimaryPerTls,
    massCoFromInjectedCarbonPerTls,
    massInjectedCarbonPerTls: massInjectedCarbon,
    massDolomaPerTls: slagTls.massDoloma,
    massLimePerTls: slagTls.massLime,
  };
}

// --------------------------------------------------------------------------
// Orchestrator — ties all 4 blocks together, computing heat losses once
// (from Scrap-only) and reusing it across the other three, exactly as the
// workbook does (G293/G422/G551 all reference G148).
// --------------------------------------------------------------------------

export interface EafBlocksResult {
  scrapOnly: EafBlockResult;
  driDirectBf: EafBlockResult;
  driDirectDr: EafBlockResult;
  hotMetalFromEsf: EafBlockResult;
  pigIron: EafBlockResult;
}

export interface EafBlocksInputs {
  feFractionScrap: number; // Model Inputs & Outputs!B27
  sio2FractionScrap: number; // Model Inputs & Outputs!B28
  pctCInSteel: number; // Model Inputs & Outputs!B26
  feFractionHotMetal: number; // 1 - Si% - C% of hot metal/pig iron (0.956 default)
  cContentOfHotMetal: number; // Model Inputs & Outputs!B31
  siContentOfHotMetal: number; // fixed assumption, 0.004
  driBf: DriComposition;
  driDr: DriComposition;
  eafDriShare: number; // Model Inputs & Outputs!B61
  eafHmShare: number; // Model Inputs & Outputs!B58
  eafPigIronShare: number; // Model Inputs & Outputs!B65
  eafDriFeedTemp: 'Hot' | 'Cold'; // Model Inputs & Outputs!B62
}

const NG_QUANTITY_SCRAP = 0.44; // '5. Electric Arc Furnace'!C7
const NG_QUANTITY_DRI_DIRECT = 0.44; // C32
const NG_QUANTITY_HM_FROM_ESF = 0; // C132 — always 0 in the source workbook
const NG_QUANTITY_PIG_IRON = 0.44; // C214
// J14 (DRI-direct's slag density factor, -8.377283654515315) is hardcoded inline in
// computeEafDriDirect rather than threaded through as a parameter — see its g281 calc.
const SLAG_DENSITY_FACTOR_HM = -8.354177922927029; // J34
const SLAG_DENSITY_FACTOR_PIG = -8.354177922927029; // J44 (numerically identical to J34)

export function computeEafBlocks(inputs: EafBlocksInputs): EafBlocksResult {
  const { block: scrapOnly, heatLossesAbsolute } = computeEafScrapOnly(
    inputs.feFractionScrap,
    inputs.sio2FractionScrap,
    inputs.pctCInSteel,
    NG_QUANTITY_SCRAP,
  );

  const driDirectBf = computeEafDriDirect(
    inputs.driBf,
    3, // BF-grade SiO2:Al2O3 ratio
    inputs.eafDriShare,
    inputs.feFractionScrap,
    inputs.sio2FractionScrap,
    inputs.pctCInSteel,
    NG_QUANTITY_DRI_DIRECT,
    inputs.eafDriFeedTemp,
    heatLossesAbsolute,
  );

  const driDirectDr = computeEafDriDirect(
    inputs.driDr,
    2 / 1.6, // DR-grade SiO2:Al2O3 ratio
    inputs.eafDriShare,
    inputs.feFractionScrap,
    inputs.sio2FractionScrap,
    inputs.pctCInSteel,
    NG_QUANTITY_DRI_DIRECT,
    inputs.eafDriFeedTemp,
    heatLossesAbsolute,
  );

  const hotMetalFromEsf = computeEafHotMetalLike(
    inputs.feFractionHotMetal,
    inputs.cContentOfHotMetal,
    inputs.siContentOfHotMetal,
    inputs.eafHmShare,
    inputs.feFractionScrap,
    inputs.sio2FractionScrap,
    inputs.pctCInSteel,
    NG_QUANTITY_HM_FROM_ESF,
    SLAG_DENSITY_FACTOR_HM,
    heatLossesAbsolute,
    true,
  );

  const pigIron = computeEafHotMetalLike(
    inputs.feFractionHotMetal,
    inputs.cContentOfHotMetal,
    inputs.siContentOfHotMetal,
    inputs.eafPigIronShare,
    inputs.feFractionScrap,
    inputs.sio2FractionScrap,
    inputs.pctCInSteel,
    NG_QUANTITY_PIG_IRON,
    SLAG_DENSITY_FACTOR_PIG,
    heatLossesAbsolute,
    false,
  );

  return { scrapOnly, driDirectBf, driDirectDr, hotMetalFromEsf, pigIron };
}

