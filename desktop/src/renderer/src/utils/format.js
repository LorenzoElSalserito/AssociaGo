// Number formats of DESIGN_BRIEF §8.2: amounts with Intl currency in the interface language,
// negative amounts with the true minus sign (U+2212), never "€ " + toLocaleString (AUD-12).
const euroFormats = new Map();

function euro(language) {
    let format = euroFormats.get(language);
    if (!format) {
        format = new Intl.NumberFormat(language, { style: 'currency', currency: 'EUR' });
        euroFormats.set(language, format);
    }
    return format;
}

/** "1.234,50 €" (it, de, es, fr), "€1,234.50" (en); `signed` adds "+" to positive amounts. */
export function formatMoney(value, language, { signed = false } = {}) {
    const amount = Number(value) || 0;
    const text = euro(language).format(Math.abs(amount));
    if (amount < 0) return `−${text}`;
    return signed && amount > 0 ? `+${text}` : text;
}

/** A date-only ISO value ("2026-12-11") as a local date, so no time zone moves it to the day before. */
function localDate(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''));
    return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : new Date(value);
}

/** "11/12/2026" (it), "12/11/2026" (en), "11.12.2026" (de): the short date of the interface language. */
export function formatDate(value, language) {
    const date = localDate(value);
    return Number.isNaN(date.getTime()) ? String(value ?? '') : date.toLocaleDateString(language, { day: '2-digit', month: '2-digit', year: 'numeric' });
}

/**
 * The order and separators of a date in the interface language, with the letters of that language:
 * "gg/mm/aaaa" (it), "mm/dd/yyyy" (en), "TT.MM.JJJJ" (de). Date fields follow the same format (DESIGN_BRIEF §5.4).
 */
export function datePattern(language, letters) {
    const parts = new Intl.DateTimeFormat(language, { day: '2-digit', month: '2-digit', year: 'numeric' })
        .formatToParts(new Date(2026, 11, 31));
    return parts.map(part => letters[part.type] ?? part.value).join('');
}
