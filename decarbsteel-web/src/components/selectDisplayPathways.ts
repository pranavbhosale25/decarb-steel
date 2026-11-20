import type { EngineResults, PathwayResult } from '../engine';

/**
 * The engine always computes all 53 pathway rows — pellet-grade (B20/B21) and
 * ESF-target (B53) selectors are display-only in the source workbook (they
 * pick which pre-computed rows the dashboard plots, not any computed value).
 * This applies that same filtering for the charts, which would otherwise show
 * every pellet-grade duplicate side by side. The full ResultsTable does NOT
 * use this — it shows all 53 rows.
 *
 * One family has no dedicated selector in the 15 Tier-1 inputs: BF(DRI)-BOF's
 * own DRI pellet grade (rows 8-13 vs 14-19). It defaults to BF-Grade.
 */
const BF_DRI_BF_GRADE_ROWS = [8, 9, 10, 11, 12, 13];
const DRI_EAF_BF_GRADE_ROWS = [24, 25, 26, 27, 28, 29];
const DRI_EAF_DR_GRADE_ROWS = [30, 31, 32, 33, 34, 35];
const DRI_ESF_EAF_BF_GRADE_ROWS = [37, 38, 39, 40, 41, 42];
const DRI_ESF_EAF_DR_GRADE_ROWS = [43, 44, 45, 46, 47, 48];
const DRI_ESF_BOF_BF_GRADE_ROWS = [50, 51, 52, 53, 54, 55];
const DRI_ESF_BOF_DR_GRADE_ROWS = [56, 57, 58, 59, 60];
const ALWAYS_SHOWN_ROWS = [4, 5, 6, 7, 21, 22];

export interface DisplaySelectors {
  pelletGradeDriEaf: 'BF-Grade' | 'DR-Grade';
  pelletGradeDriEsf: 'BF-Grade' | 'DR-Grade';
  steelmakingAfterEsf: 'BOF' | 'EAF';
}

export function selectDisplayPathways(results: EngineResults, selectors: DisplaySelectors): PathwayResult[] {
  const driEafRows = selectors.pelletGradeDriEaf === 'BF-Grade' ? DRI_EAF_BF_GRADE_ROWS : DRI_EAF_DR_GRADE_ROWS;
  const esfRows =
    selectors.steelmakingAfterEsf === 'EAF'
      ? selectors.pelletGradeDriEsf === 'BF-Grade'
        ? DRI_ESF_EAF_BF_GRADE_ROWS
        : DRI_ESF_EAF_DR_GRADE_ROWS
      : selectors.pelletGradeDriEsf === 'BF-Grade'
        ? DRI_ESF_BOF_BF_GRADE_ROWS
        : DRI_ESF_BOF_DR_GRADE_ROWS;

  const wanted = new Set([...ALWAYS_SHOWN_ROWS, ...BF_DRI_BF_GRADE_ROWS, ...driEafRows, ...esfRows]);
  return results.pathways.filter((p) => wanted.has(p.row));
}
