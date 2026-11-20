/**
 * Chart-only shortening of pathway names.
 *
 * Twelve of the 32 pathway names end in the same verbose clause — e.g.
 * "H2-DRI-ESF-BOF – Natural Gas for H2 Preheating" (46 chars). On a category
 * axis that wraps to two or three lines, which is the single reason the pathway
 * charts run to ~1,000px tall. Compressing the clause to "(NG preheat)" puts
 * every name on one line.
 *
 * The full workbook name is deliberately left untouched everywhere else — the
 * results table shows it verbatim, since that is what a user cross-checking
 * against the .xlsx will be looking for. This is presentation, not data.
 */

/** "<base> – <source> for H2 Preheating" — the only repetitive clause in the set. */
const PREHEAT_CLAUSE = /\s*[–-]\s*(Electricity|Natural Gas|Hydrogen) for H2 Preheating\s*$/;

const PREHEAT_SHORT: Record<string, string> = {
  Electricity: 'elec. preheat',
  'Natural Gas': 'NG preheat',
  Hydrogen: 'H2 preheat',
};

/** Compact label for a pathway, for use on chart axes and legends. */
export function shortPathwayLabel(pathway: string): string {
  const shortened = pathway.replace(PREHEAT_CLAUSE, (_, source: string) => ` (${PREHEAT_SHORT[source]})`);
  // Typographic subscript, matching the CO₂ / H₂ usage elsewhere in the UI.
  return shortened.replace(/H2/g, 'H₂');
}
