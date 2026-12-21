const iso = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/** First and last day of the common ranges (DESIGN_BRIEF §5.4); the financial year is the calendar year. */
export function rangeFor(kind, today = new Date()) {
    const year = today.getFullYear();
    if (kind === 'month') return [iso(new Date(year, today.getMonth(), 1)), iso(new Date(year, today.getMonth() + 1, 0))];
    if (kind === 'year') return [iso(new Date(year, 0, 1)), iso(new Date(year, 11, 31))];
    return [iso(new Date(year - 1, 0, 1)), iso(new Date(year - 1, 11, 31))];
}
