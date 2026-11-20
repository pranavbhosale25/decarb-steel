/**
 * Shared vertical-bar-chart layout maths for the pathway charts.
 *
 * Pathway names run from "BF-BOF" to "H2-DRI-ESF-BOF – Hydrogen for H2
 * Preheating", so the y-axis category labels wrap to a variable number of
 * lines. Recharts' answer to that is to silently drop labels that would
 * collide, which leaves anonymous bars — useless here, because colour encodes
 * scope rather than pathway, so the label is a bar's only identity.
 *
 * Instead we render every label (interval={0}) and size each row to fit the
 * tallest one, so nothing overlaps.
 */

/** Width reserved for the category (pathway name) axis. */
export const CATEGORY_AXIS_WIDTH = 260;

/** Approx. advance width of one character at the 12px tick font. */
const CHAR_PX = 6.2;
/** Line height of wrapped tick text at 12px. */
const LINE_PX = 15;
/** Padding so adjacent multi-line labels keep visible separation. */
const ROW_PADDING_PX = 12;
const MIN_ROW_PX = 28;

/** Longest label's wrapped line count, approximating Recharts' word wrap. */
function maxWrappedLines(labels: readonly string[], widthPx: number): number {
  const charsPerLine = Math.max(1, Math.floor(widthPx / CHAR_PX));
  let worst = 1;
  for (const label of labels) {
    let lines = 1;
    let used = 0;
    for (const word of label.split(' ')) {
      const wordLen = word.length;
      if (used === 0) used = wordLen;
      else if (used + 1 + wordLen <= charsPerLine) used += 1 + wordLen;
      else {
        lines += 1;
        used = wordLen;
      }
    }
    if (lines > worst) worst = lines;
  }
  return worst;
}

/** Per-category row height that fits the tallest wrapped label. */
export function categoryRowHeight(labels: readonly string[], widthPx = CATEGORY_AXIS_WIDTH): number {
  return Math.max(MIN_ROW_PX, maxWrappedLines(labels, widthPx) * LINE_PX + ROW_PADDING_PX);
}

/** Total chart height for a category chart, including axis/legend chrome. */
export function categoryChartHeight(labels: readonly string[], chromePx: number, widthPx = CATEGORY_AXIS_WIDTH): number {
  return Math.max(220, labels.length * categoryRowHeight(labels, widthPx) + chromePx);
}
