/**
 * 'Model Inputs & Outputs' material price ($/unit) and emissions-factor
 * (kg CO2/unit) cells, shared by every process cost/emissions sheet
 * (1, 2, 3, 4, 5). Defaults shown; all are exposed as advanced inputs in
 * inputConfig.ts and should be threaded through from there once the engine
 * is wired to the UI.
 */
export interface MaterialPrices {
  cokePrice: number; // B80 = 204
  coalPrice: number; // B81 = 105
  lumpOrePrice: number; // B82 = 102
  sinteredOrePrice: number; // B83 = 163.2
  bfGradePelletPrice: number; // B84 = 163.2
  drGradePelletPrice: number; // B85 = B84*(1+B22), B22 = 0.2 (DR-grade pellet price premium)
  scrapPrice: number; // B86 = 258.4
  limestonePrice: number; // B87 = 54.4
  burntLimePrice: number; // B88 = 120
  burntDolomaPrice: number; // B89 = 150
  oxygenPrice: number; // B90 = 0.15
  naturalGasPricePerMmbtu: number; // B91 = 6.45
  naturalGasPricePerTon: number; // B93 = 305.687
  electricityConventionalPrice: number; // B94 = 0.0832
  electricityGreenPrice: number; // B95 = 0.0998
  electrodesPrice: number; // B97 = 3.667
  soderbergElectrodesPrice: number; // B98 = 0.43 (ESF)

  cokeScope1: number; // B103 = 3257
  coalScope1: number; // B104 = 2953
  ironOreScope1: number; // B105 = 37
  limestoneScope1: number; // B106 = 440
  naturalGasScope1PerMmbtu: number; // B107 = 52.91
  naturalGasScope1PerTon: number; // B109 = 2507.58
  eafBofElectrodesScope1: number; // B110 = 3.663 kg CO2/kg electrode. The workbook never reads it (WB-005); corrected-v1 does

  electricityConventionalScope2: number; // B113 = 0.39
  electricityGreenScope2: number; // B114 = 0

  cokeScope3: number; // B117 = 224
  burntLimeScope3: number; // B118 = 950
  burntDolomaScope3: number; // B119 = 1100
  ironOreScope3: number; // B120 = 0
  limestoneScope3: number; // B121 = 0
  naturalGasScope3: number; // B122 = 0
  coalScope3: number; // B123 = 0
  bfGradePelletScope3: number; // B124 = 137
  drGradePelletScope3: number; // B23 = 0.37 (DR-grade pellet Scope3 emissions increase from beneficiation)
  sinterScope3: number; // B126 = 262
  scrapScope3: number; // B127 = 0
  eafBofElectrodesScope3: number; // B128 = 650
  oxygenScope3: number; // B129 = 0.355
}

export const DEFAULT_MATERIAL_PRICES: MaterialPrices = {
  cokePrice: 204,
  coalPrice: 105,
  lumpOrePrice: 102,
  sinteredOrePrice: 163.2,
  bfGradePelletPrice: 163.2,
  drGradePelletPrice: 163.2 * 1.2,
  scrapPrice: 258.4,
  limestonePrice: 54.4,
  burntLimePrice: 120,
  burntDolomaPrice: 150,
  oxygenPrice: 0.15,
  naturalGasPricePerMmbtu: 6.45,
  naturalGasPricePerTon: 305.68720379146924,
  electricityConventionalPrice: 0.0832,
  electricityGreenPrice: 0.09984,
  electrodesPrice: 3.666666666666667,
  soderbergElectrodesPrice: 0.43,

  cokeScope1: 3257,
  coalScope1: 2953,
  ironOreScope1: 37,
  limestoneScope1: 440,
  naturalGasScope1PerMmbtu: 52.91,
  naturalGasScope1PerTon: 2507.5829383886253,
  eafBofElectrodesScope1: 3.663,

  electricityConventionalScope2: 0.39,
  electricityGreenScope2: 0,

  cokeScope3: 224,
  burntLimeScope3: 950,
  burntDolomaScope3: 1100,
  ironOreScope3: 0,
  limestoneScope3: 0,
  naturalGasScope3: 0,
  coalScope3: 0,
  bfGradePelletScope3: 137,
  drGradePelletScope3: 137 * 1.37,
  sinterScope3: 262,
  scrapScope3: 0,
  eafBofElectrodesScope3: 650,
  oxygenScope3: 0.355,
};
