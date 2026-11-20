/**
 * Shared "gray input table -> red cost/emissions rollup" pattern used by
 * every process cost/emissions sheet (1, 2, 3, 4, 5): each material row is
 * quantity (per tLS or tHM) x price/emissions-factor; the row's Excel
 * IFERROR(...,0) around each product is mirrored by treating NaN/undefined
 * factors as contributing 0.
 */
export interface MaterialRow {
  quantity: number;
  price?: number;
  scope1Factor?: number;
  scope2Factor?: number;
  scope3Factor?: number;
}

export interface MaterialRollup {
  variableCost: number;
  scope1: number;
  scope2: number;
  scope3: number;
}

function safeProduct(quantity: number, factor: number | undefined): number {
  if (factor === undefined || Number.isNaN(factor)) return 0;
  return quantity * factor;
}

/** Sums a list of material rows into {variableCost, scope1, scope2, scope3}, plus any flat
 * adjustment terms (e.g. a fixed pellet-Scope3 credit) passed via `extraTerms`. */
export function rollupMaterials(rows: readonly MaterialRow[], extraTerms: Partial<MaterialRollup> = {}): MaterialRollup {
  let variableCost = extraTerms.variableCost ?? 0;
  let scope1 = extraTerms.scope1 ?? 0;
  let scope2 = extraTerms.scope2 ?? 0;
  let scope3 = extraTerms.scope3 ?? 0;

  for (const row of rows) {
    variableCost += safeProduct(row.quantity, row.price);
    scope1 += safeProduct(row.quantity, row.scope1Factor);
    scope2 += safeProduct(row.quantity, row.scope2Factor);
    scope3 += safeProduct(row.quantity, row.scope3Factor);
  }

  return { variableCost, scope1, scope2, scope3 };
}

export function addRollups(...rollups: MaterialRollup[]): MaterialRollup {
  return rollups.reduce(
    (acc, r) => ({
      variableCost: acc.variableCost + r.variableCost,
      scope1: acc.scope1 + r.scope1,
      scope2: acc.scope2 + r.scope2,
      scope3: acc.scope3 + r.scope3,
    }),
    { variableCost: 0, scope1: 0, scope2: 0, scope3: 0 },
  );
}
