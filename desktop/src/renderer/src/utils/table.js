/** Rows-per-page choices of every data table (DESIGN_BRIEF §5.7). */
export const PAGE_SIZES = Object.freeze([25, 50, 100]);

/** First and last row shown on a page, 1-based, for "1–25 of 128". An empty table shows 0–0. */
export function pageRange(pageIndex, pageSize, total) {
    if (!total) return { from: 0, to: 0 };
    const from = pageIndex * pageSize + 1;
    return { from: Math.min(from, total), to: Math.min(from + pageSize - 1, total) };
}

/** A remembered page size is used only if it is one of the offered ones. */
export function validPageSize(value) {
    const size = Number(value);
    return PAGE_SIZES.includes(size) ? size : PAGE_SIZES[0];
}

/** Text compare in the UI language: case and accents do not split "Élena" from "elena". */
export function compareText(a, b, locale) {
    return String(a ?? '').localeCompare(String(b ?? ''), locale, { sensitivity: 'base', numeric: true });
}
