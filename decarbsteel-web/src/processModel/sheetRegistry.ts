/**
 * Declarative spec for the "Process model (sheets 1-14)" drill-down.
 *
 * Same philosophy as inputConfig.ts: the view renders entirely from this data,
 * so adding or re-labelling a sheet never means touching JSX. Each entry says
 * what the sheet does, which input cells it consumes (rendered inline as the
 * same editable controls the Advanced panel uses, bound to the same state),
 * and how to turn that sheet's engine intermediates into displayable sections.
 *
 * Navigation follows workbook numbering: cost and emissions (1-5), production
 * cost (6), hydrogen supply (7-8), then mass and energy balances (9-14).
 * Sheet 14 is an explanatory, read-only reference page rather than a table of
 * editable inputs or a reproduction of the complete Excel enthalpy sheet.
 */
import type { ProcessModel, MaterialRollup, DriVariantRollups } from '../engine';
import { DRI_VARIANT_KEYS, DRI_VARIANT_LABELS } from '../engine';

export const SHEET_GROUP_ORDER = [
  'Cost & Emissions',
  'Production Cost',
  'Hydrogen Supply',
  'Mass & Energy Balances',
] as const;

export type SheetGroup = (typeof SHEET_GROUP_ORDER)[number];

export interface ValueRow {
  label: string;
  /** One entry per column. A single-element array renders as one value column. */
  values: (number | string)[];
  unit?: string;
  /** Decimal places. Default 2. */
  precision?: number;
  /** Optional caveat shown under the label — used for the preserved workbook quirks. */
  note?: string;
}

export interface SheetSection {
  title: string;
  description?: string;
  /** Column headers. Omit for a single unlabelled value column. */
  columns?: string[];
  rows: ValueRow[];
}

export interface SheetSpec {
  /** Stable id used for nav state and as the URL-ish key. */
  id: string;
  /** Source workbook sheet number, for traceability back to the .xlsx. */
  sheetNumber: number;
  title: string;
  group: SheetGroup;
  /** Plain-language summary of what this sheet computes. */
  description: string;
  /** InputState cell IDs this sheet consumes, rendered as editable controls. */
  inputCells: readonly string[];
  build: (pm: ProcessModel) => SheetSection[];
}

// --- shared row builders -------------------------------------------------

const ROLLUP_ROWS: { label: string; key: keyof MaterialRollup; unit: string; precision: number }[] = [
  { label: 'Variable cost', key: 'variableCost', unit: '$/tLS', precision: 2 },
  { label: 'Scope 1', key: 'scope1', unit: 'kg CO₂/tLS', precision: 1 },
  { label: 'Scope 2', key: 'scope2', unit: 'kg CO₂/tLS', precision: 1 },
  { label: 'Scope 3', key: 'scope3', unit: 'kg CO₂/tLS', precision: 1 },
];

/** Cost/emissions rows for one or more MaterialRollups, one column each. */
function rollupRows(rollups: MaterialRollup[]): ValueRow[] {
  return ROLLUP_ROWS.map(r => ({
    label: r.label,
    values: rollups.map(x => x[r.key]),
    unit: r.unit,
    precision: r.precision,
  }));
}

/** A section showing all six DRI reduction variants side by side. */
function driVariantSection(title: string, variants: DriVariantRollups, description?: string): SheetSection {
  return {
    title,
    description,
    columns: DRI_VARIANT_KEYS.map(k => DRI_VARIANT_LABELS[k]),
    rows: rollupRows(DRI_VARIANT_KEYS.map(k => variants[k])),
  };
}

/** Per-grade DRI composition rows (sheet 10), BF-Grade vs DR-Grade columns. */
const DRI_COMPOSITION_ROWS: { label: string; key: 'feFractionDri' | 'feOFractionDri' | 'gangueFractionDri' | 'cFractionDri' | 'driYieldPerBasis'; unit: string; precision: number }[] = [
  { label: 'Fe fraction of DRI', key: 'feFractionDri', unit: 'mass frac.', precision: 4 },
  { label: 'FeO fraction of DRI', key: 'feOFractionDri', unit: 'mass frac.', precision: 4 },
  { label: 'Gangue fraction of DRI', key: 'gangueFractionDri', unit: 'mass frac.', precision: 4 },
  { label: 'Carbon fraction of DRI', key: 'cFractionDri', unit: 'mass frac.', precision: 4 },
  { label: 'DRI yield', key: 'driYieldPerBasis', unit: 'kg / 1000 kg feed', precision: 1 },
];

// --- the 13 sheet pages ---------------------------------------------------

export const SHEET_REGISTRY: readonly SheetSpec[] = [
  // ===== Mass & Energy Balances =====
  {
    id: 'sheet09',
    sheetNumber: 9,
    title: 'BF Operational Constraints',
    group: 'Mass & Energy Balances',
    description:
      'Resolves how much scrap or DRI the blast furnace can actually take. The "MAX" setting on the scrap and DRI ratio inputs is resolved here, and each burden is checked against coke, slag, flame-temperature and thermochemical-energy limits via the model’s regression fits.',
    inputCells: ['B33', 'B34', 'B36'],
    build: pm => {
      const c = pm.bfConstraints;
      const blocks = [c.scrapBlock, c.driBlock, c.h2OnlyBlock];
      return [
        {
          title: 'Resolved burden ratios',
          description: 'What "MAX" resolves to for the current settings.',
          rows: [
            { label: 'Scrap ratio in BF', values: [c.scrapRatioResolved], unit: 'ratio', precision: 3 },
            { label: 'DRI ratio in BF', values: [c.driRatioResolved], unit: 'ratio', precision: 3 },
          ],
        },
        {
          title: 'Per-burden operating point',
          description: 'The three burden cases the model evaluates, each per tonne of hot metal.',
          columns: ['Scrap burden', 'DRI burden', 'H₂-injection only'],
          rows: [
            { label: 'Burden ratio', values: blocks.map(b => b.ratio), unit: 'ratio', precision: 3 },
            { label: 'Iron mass', values: blocks.map(b => b.massIron), unit: 'kg/tHM', precision: 1 },
            { label: 'Pellet mass', values: blocks.map(b => b.massPellet), unit: 'kg/tHM', precision: 1 },
            { label: 'Coke rate', values: blocks.map(b => b.cokeKgPerThm), unit: 'kg/tHM', precision: 1 },
            { label: 'Limestone rate', values: blocks.map(b => b.limestoneKgPerThm), unit: 'kg/tHM', precision: 1 },
            { label: 'Slag rate', values: blocks.map(b => b.slagKgPerThm), unit: 'kg/tHM', precision: 1 },
            { label: 'H₂ injection', values: blocks.map(b => b.h2InjectionQtyKgPerThm), unit: 'kg/tHM', precision: 2 },
          ],
        },
        {
          title: 'Feasibility checks',
          description: 'Regression-predicted operating conditions used to bound the burden ratios above.',
          columns: ['Scrap burden', 'DRI burden', 'H₂-injection only'],
          rows: [
            { label: 'Productivity', values: blocks.map(b => b.productivityThmPerDay), unit: 'tHM/day', precision: 0 },
            { label: 'Adiabatic flame temp.', values: blocks.map(b => b.aftC), unit: '°C', precision: 0 },
            { label: 'Top gas temp.', values: blocks.map(b => b.topGasTempC), unit: '°C', precision: 0 },
            { label: 'Thermochemical energy', values: blocks.map(b => b.tceGj), unit: 'GJ', precision: 2 },
            { label: 'O₂ enrichment', values: blocks.map(b => b.o2EnrichM3PerThm), unit: 'm³/tHM', precision: 1 },
          ],
        },
      ];
    },
  },
  {
    id: 'sheet10',
    sheetNumber: 10,
    title: 'DRI Mass & Energy Balance',
    group: 'Mass & Energy Balances',
    description:
      'Composition and yield of direct-reduced iron for both pellet grades, plus the natural-gas / hydrogen split of the reducing gas and the energy needed to preheat it.',
    inputCells: ['B41', 'B42', 'B47', 'B48', 'B50'],
    build: pm => {
      const { bfGrade, drGrade, ngH2Split, h2PreheatBfGrade, h2PreheatDrGrade } = pm.driMassEnergy;
      return [
        {
          title: 'DRI composition & yield',
          columns: ['BF-Grade pellets', 'DR-Grade pellets'],
          rows: DRI_COMPOSITION_ROWS.map(r => ({
            label: r.label,
            values: [bfGrade[r.key], drGrade[r.key]],
            unit: r.unit,
            precision: r.precision,
          })),
        },
        {
          title: 'Reducing-gas split',
          description: 'How the shaft’s reducing gas divides between reformed natural gas and hydrogen.',
          rows: [
            { label: 'Reformer gas quantity', values: [ngH2Split.reformerGasQty], precision: 3 },
            { label: 'Final NG quantity', values: [ngH2Split.finalNgQty], precision: 3 },
            { label: 'CO equivalent', values: [ngH2Split.coEquivalent], precision: 3 },
            { label: 'NG-linked split output', values: [ngH2Split.ngSplitOutput], precision: 3 },
            { label: 'Electricity-linked split output', values: [ngH2Split.electricitySplitOutput], precision: 3 },
            { label: 'Combined split output', values: [ngH2Split.combinedSplitOutput], precision: 3 },
          ],
        },
        {
          title: 'H₂ preheat energy',
          description: 'Energy to bring the hydrogen feed up to shaft temperature, per preheat source.',
          columns: ['BF-Grade pellets', 'DR-Grade pellets'],
          rows: [
            { label: 'Electricity preheat', values: [h2PreheatBfGrade.h2PreheatEnergyLowScenario, h2PreheatDrGrade.h2PreheatEnergyLowScenario], precision: 3 },
            { label: 'NG-equivalent preheat', values: [h2PreheatBfGrade.ngEquivalentEnergy, h2PreheatDrGrade.ngEquivalentEnergy], precision: 3 },
            { label: 'H₂-equivalent preheat', values: [h2PreheatBfGrade.h2EquivalentEnergy, h2PreheatDrGrade.h2EquivalentEnergy], precision: 3 },
          ],
        },
      ];
    },
  },
  {
    id: 'sheet11',
    sheetNumber: 11,
    title: 'ESF Mass & Energy Balance',
    group: 'Mass & Energy Balances',
    description:
      'The electric smelting furnace that melts DRI into hot metal: iron, gangue and flux balance across the vessel, the resulting slag, and the electricity required (which draws on the enthalpy tables of sheet 14).',
    inputCells: ['B31', 'B54', 'B62'],
    build: pm => {
      const bf = pm.esfMassEnergy.bfGrade;
      const dr = pm.esfMassEnergy.drGrade;
      const pair = <K extends keyof typeof bf.mass>(k: K) => [bf.mass[k], dr.mass[k]];
      return [
        {
          title: 'Feed into the furnace',
          columns: ['BF-Grade pellets', 'DR-Grade pellets'],
          rows: [
            { label: 'DRI basis', values: pair('massDriBasis'), unit: 'kg/tLS', precision: 1 },
            { label: 'Fe in', values: pair('massFeIn'), unit: 'kg', precision: 1 },
            { label: 'FeO in', values: pair('massFeOIn'), unit: 'kg', precision: 1 },
            { label: 'Gangue in', values: pair('massGangueIn'), unit: 'kg', precision: 1 },
          ],
        },
        {
          title: 'Products & consumables',
          columns: ['BF-Grade pellets', 'DR-Grade pellets'],
          rows: [
            { label: 'Total carbon', values: pair('massCarbonTotal'), unit: 'kg', precision: 1 },
            { label: 'CO off-gas', values: pair('massCoGas'), unit: 'kg', precision: 1 },
            { label: 'Total flux', values: pair('massFluxTotal'), unit: 'kg', precision: 1 },
            { label: 'Net slag', values: pair('massSlagNet'), unit: 'kg', precision: 1 },
          ],
        },
        {
          title: 'Energy',
          description: 'Enthalpy-derived electricity demand — the DRI feed temperature inputs drive this.',
          columns: ['BF-Grade pellets', 'DR-Grade pellets'],
          rows: [
            { label: 'Electricity', values: [bf.electricityKwhPerTls, dr.electricityKwhPerTls], unit: 'kWh/tLS', precision: 1 },
          ],
        },
      ];
    },
  },
  {
    id: 'sheet12',
    sheetNumber: 12,
    title: 'EAF Mass & Energy Balance',
    group: 'Mass & Energy Balances',
    description:
      'The electric arc furnace across all four charge types it can run on. Each column is a different metallic charge; the charge-share inputs below decide how much of the primary feed goes in alongside scrap.',
    inputCells: ['B26', 'B27', 'B28', 'B31', 'B58', 'B61', 'B62', 'B65'],
    build: pm => {
      const e = pm.eafMassEnergy;
      const blocks = [e.scrapOnly, e.driDirectBf, e.driDirectDr, e.hotMetalFromEsf, e.pigIron];
      const columns = ['Scrap only', 'DRI (BF-Grade)', 'DRI (DR-Grade)', 'Hot metal from ESF', 'Pig iron'];
      return [
        {
          title: 'Metallic charge',
          columns,
          rows: [
            { label: 'Primary charge', values: blocks.map(b => b.massPrimaryPerTls), unit: 'kg/tLS', precision: 1, note: 'Scrap-only has no primary charge.' },
            { label: 'Scrap', values: blocks.map(b => b.massScrapPerTls), unit: 'kg/tLS', precision: 1 },
          ],
        },
        {
          title: 'Consumables & off-gas',
          columns,
          rows: [
            { label: 'Injected carbon', values: blocks.map(b => b.massInjectedCarbonPerTls), unit: 'kg/tLS', precision: 2 },
            { label: 'Oxygen', values: blocks.map(b => b.nm3O2PerTls), unit: 'Nm³/tLS', precision: 2 },
            { label: 'Burnt lime', values: blocks.map(b => b.massLimePerTls), unit: 'kg/tLS', precision: 2 },
            { label: 'Burnt doloma', values: blocks.map(b => b.massDolomaPerTls), unit: 'kg/tLS', precision: 2 },
            { label: 'CO from primary charge', values: blocks.map(b => b.massCoFromPrimaryPerTls), unit: 'kg/tLS', precision: 2 },
            { label: 'CO from injected carbon', values: blocks.map(b => b.massCoFromInjectedCarbonPerTls), unit: 'kg/tLS', precision: 2 },
          ],
        },
        {
          title: 'Energy',
          columns,
          rows: [
            { label: 'Electricity', values: blocks.map(b => b.electricityKwhPerTls), unit: 'kWh/tLS', precision: 1 },
          ],
        },
      ];
    },
  },

  {
    id: 'sheet13',
    sheetNumber: 13,
    title: 'BOF Mass Balance',
    group: 'Mass & Energy Balances',
    description:
      'The basic oxygen furnace charge split: how much hot metal and how much scrap are needed per tonne of liquid steel, from an iron and carbon balance across the vessel.',
    inputCells: ['B26', 'B27', 'B31'],
    build: pm => [
      {
        title: 'Charge per tonne liquid steel',
        rows: [
          { label: 'Hot metal', values: [pm.bofMassBalance.massHmPerTls], unit: 'kg/tLS', precision: 1 },
          { label: 'Scrap', values: [pm.bofMassBalance.massScrapPerTls], unit: 'kg/tLS', precision: 1 },
        ],
      },
    ],
  },

  {
    id: 'sheet14',
    sheetNumber: 14,
    title: 'Enthalpy Calculations',
    group: 'Mass & Energy Balances',
    description:
      'Read-only reference: the thermodynamic calculations that support the furnace energy balances. There are no configurable values on this page, and no values should be changed under sheet 14.',
    inputCells: [],
    build: () => [
      {
        title: 'What this sheet contains',
        description:
          'The Excel sheet contains heat-capacity coefficients, reference temperatures and enthalpy calculations for materials in the furnace balances. Enthalpy describes the heat content of a material at a given temperature.',
        rows: [],
      },
      {
        title: 'Where it is used',
        description:
          'Sheets 11 and 12 use these calculations in the electric smelting furnace (ESF) and electric arc furnace (EAF) energy balances. The web model implements the enthalpy calculations needed for its pathway results; this page explains their role rather than reproducing the complete Excel sheet.',
        rows: [],
      },
      {
        title: 'No inputs to configure',
        description:
          'Use Base inputs, Advanced inputs or the relevant process sheet to change a scenario. The model applies the enthalpy calculations automatically, including temperature-dependent values where required. Sheet 14 is supporting reference material, not a separate process to configure.',
        rows: [],
      },
    ],
  },

  // ===== Hydrogen Supply =====
  {
    id: 'sheet07',
    sheetNumber: 7,
    title: 'Hydrogen Options & Inputs',
    group: 'Hydrogen Supply',
    description:
      'Blends purchased (off-site) and self-produced (on-site) hydrogen into the single cost and emissions figures every H₂-consuming pathway uses. On-site production counts as the plant’s own Scope 1 and 2; purchased hydrogen stays Scope 3.',
    inputCells: ['B68', 'B70', 'B71', 'B72', 'B74', 'B75'],
    build: pm => [
      {
        title: 'Blended hydrogen supply',
        description: 'What the rest of the model actually consumes, after the on-site / off-site split.',
        rows: [
          { label: 'Cost', values: [pm.h2Supply.costUsdPerKg], unit: '$/kg H₂', precision: 4 },
          { label: 'Scope 1 (from on-site production)', values: [pm.h2Supply.onsiteScope1KgPerKg], unit: 'kg CO₂/kg H₂', precision: 4 },
          { label: 'Scope 2 (from on-site production)', values: [pm.h2Supply.onsiteScope2KgPerKg], unit: 'kg CO₂/kg H₂', precision: 4 },
          { label: 'Scope 3 (from purchased H₂)', values: [pm.h2Supply.offsiteScope3KgPerKg], unit: 'kg CO₂/kg H₂', precision: 4 },
        ],
      },
    ],
  },
  {
    id: 'sheet08',
    sheetNumber: 8,
    title: 'Hydrogen Production',
    group: 'Hydrogen Supply',
    description:
      'The techno-economics of producing hydrogen at the plant. These are the unblended figures for the selected on-site method — sheet 7 then scales them by the on-site production share.',
    inputCells: ['B69', 'B73', 'B76', 'B46'],
    build: pm => [
      {
        title: 'Selected on-site method (unblended)',
        rows: [
          { label: 'Cost', values: [pm.onsiteH2.costUsdPerKg], unit: '$/kg H₂', precision: 4 },
          { label: 'Scope 1', values: [pm.onsiteH2.scope1KgPerKg], unit: 'kg CO₂/kg H₂', precision: 4 },
          { label: 'Scope 2', values: [pm.onsiteH2.scope2KgPerKg], unit: 'kg CO₂/kg H₂', precision: 4 },
        ],
      },
    ],
  },

  // ===== Cost & Emissions =====
  {
    id: 'sheet01',
    sheetNumber: 1,
    title: 'Blast Furnace',
    group: 'Cost & Emissions',
    description:
      'Cost and emissions of hot metal from the blast furnace, for each way of running it: conventional, with carbon capture, with a scrap or DRI burden, and with hydrogen injection.',
    inputCells: ['B16', 'B31', 'B37', 'B38'],
    build: pm => {
      const bf = pm.blastFurnace;
      return [
        {
          title: 'Hot metal by furnace configuration',
          columns: ['Conventional', 'With CCS', 'With scrap', 'With H₂ injection'],
          rows: rollupRows([bf.conventional, bf.withCcs, bf.withScrap, bf.withH2Injection]),
        },
        driVariantSection('BF with a DRI burden — BF-Grade pellets', bf.withDriBfGrade),
        driVariantSection('BF with a DRI burden — DR-Grade pellets', bf.withDriDrGrade),
      ];
    },
  },
  {
    id: 'sheet02',
    sheetNumber: 2,
    title: 'Direct Reduction',
    group: 'Cost & Emissions',
    description:
      'Cost and emissions of producing DRI, for each of the six reduction routes and both pellet grades. These feed every downstream route that consumes DRI — the EAF directly, the ESF, or the blast furnace as a burden.',
    inputCells: ['B16', 'B44', 'B50'],
    build: pm => [
      driVariantSection('DRI production — BF-Grade pellets', pm.directReduction.bfGrade),
      driVariantSection('DRI production — DR-Grade pellets', pm.directReduction.drGrade),
    ],
  },
  {
    id: 'sheet03',
    sheetNumber: 3,
    title: 'Electric Smelting Furnace',
    group: 'Cost & Emissions',
    description:
      'Cost and emissions of melting DRI into hot metal in the ESF, with the upstream DRI variant already blended in. Note the ESF’s electricity is always priced at the conventional rate in the source model, even when Green Electricity is on — a quirk preserved deliberately for fidelity.',
    inputCells: ['B16'],
    build: pm => [
      driVariantSection('ESF hot metal — BF-Grade pellets', pm.esf.bfGrade),
      driVariantSection('ESF hot metal — DR-Grade pellets', pm.esf.drGrade),
    ],
  },
  {
    id: 'sheet04',
    sheetNumber: 4,
    title: 'Basic Oxygen Furnace',
    group: 'Cost & Emissions',
    description:
      'The BOF’s own cost and emissions, before a hot-metal source is blended in. Each BOF pathway adds the cost of its upstream hot metal (from sheet 1 or sheet 3) on top of this base.',
    inputCells: ['B16', 'B26', 'B31'],
    build: pm => [
      {
        title: 'BOF base (excludes hot metal)',
        rows: rollupRows([pm.bof.base]),
      },
    ],
  },
  {
    id: 'sheet05',
    sheetNumber: 5,
    title: 'Electric Arc Furnace',
    group: 'Cost & Emissions',
    description:
      'The EAF’s own cost and emissions per charge type, before the DRI or ESF variant is blended in. Scrap-only and pig-iron routes are complete as shown; the DRI and hot-metal columns still need their upstream variant added.',
    inputCells: ['B16'],
    build: pm => [
      {
        title: 'EAF by charge type',
        columns: ['Scrap only', 'DRI (BF-Grade)', 'DRI (DR-Grade)', 'Hot metal from ESF', 'Pig iron'],
        rows: rollupRows([
          pm.eaf.scrapOnly, pm.eaf.driCommonBfGrade, pm.eaf.driCommonDrGrade, pm.eaf.hotMetalCommon, pm.eaf.pigIron,
        ]),
      },
    ],
  },

  // ===== Production Cost =====
  {
    id: 'sheet06',
    sheetNumber: 6,
    title: 'Production Cost',
    group: 'Production Cost',
    description:
      'Annualised capital, maintenance and labour for each of the 18 plant configurations. Equipment is sized from live mass-balance quantities — how much CO₂ is captured, how much DRI or ESF hot metal is consumed — so these move with the process inputs, not just with the cost inputs.',
    inputCells: ['PC_B30', 'PC_B31', 'PC_B33', 'PC_B34', 'B3', 'B5', 'B11', 'B12', 'B13'],
    build: pm => {
      const rows = Object.keys(pm.productionCost.byConfigRow).map(Number).sort((a, b) => a - b);
      const s = pm.productionCost.sizing;
      return [
        {
          title: 'Per plant configuration',
          description: 'Config rows 4-21 of the source sheet. Every pathway maps onto one of these.',
          columns: rows.map(r => `Config ${r}`),
          rows: [
            { label: 'CAPEX', values: rows.map(r => pm.productionCost.byConfigRow[r].capex), unit: '$/tLS', precision: 2 },
            { label: 'Maintenance', values: rows.map(r => pm.productionCost.byConfigRow[r].maintenance), unit: '$/tLS', precision: 2 },
            { label: 'Labour', values: rows.map(r => pm.productionCost.byConfigRow[r].labor), unit: '$/tLS', precision: 2 },
          ],
        },
        {
          title: 'Equipment sizing quantities',
          description: 'The live values that size the capital equipment above.',
          rows: [
            { label: 'BOF hot metal', values: [s.bofHotMetalMassTonsPerTls], unit: 't/tLS', precision: 4 },
            { label: 'BF DRI burden', values: [s.bfDriMassTonsPerThm], unit: 't/tHM', precision: 4 },
            { label: 'EAF DRI (BF-Grade)', values: [s.eafDriMassTonsPerTls.bfGrade], unit: 't/tLS', precision: 4 },
            { label: 'EAF DRI (DR-Grade)', values: [s.eafDriMassTonsPerTls.drGrade], unit: 't/tLS', precision: 4 },
            { label: 'ESF hot metal to EAF', values: [s.esfEafHotMetalMassTonsPerTls], unit: 't/tLS', precision: 4 },
            { label: 'ESF DRI basis (BF-Grade)', values: [s.esfDriBasisTonsPerTls.bfGrade], unit: 't/tLS', precision: 4 },
            { label: 'ESF DRI basis (DR-Grade)', values: [s.esfDriBasisTonsPerTls.drGrade], unit: 't/tLS', precision: 4 },
            { label: 'BF Scope 1 before capture', values: [s.bfScope1BeforeCapture], unit: 'kg CO₂/tHM', precision: 1 },
            { label: 'BF Scope 1 after capture', values: [s.bfScope1AfterCapture], unit: 'kg CO₂/tHM', precision: 1 },
          ],
        },
      ];
    },
  },
];

/** Sheets belonging to a group, in source-workbook order. */
export function sheetsInGroup(group: SheetGroup): SheetSpec[] {
  return SHEET_REGISTRY.filter(s => s.group === group).sort((a, b) => a.sheetNumber - b.sheetNumber);
}

export function findSheet(id: string): SheetSpec | undefined {
  return SHEET_REGISTRY.find(s => s.id === id);
}
