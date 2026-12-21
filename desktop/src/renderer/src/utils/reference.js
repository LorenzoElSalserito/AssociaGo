// Reference edition (suite §Shell §6): formal reference codes built only from real data
// (register numbers, card numbers, record ids). Never an invented sequence.

/** Zero-padded register number, at least four digits: 42 → "0042". */
export function padNumber(value, width = 4) {
    if (value === null || value === undefined || value === '') return '';
    const text = String(value).trim();
    return /^\d+$/.test(text) ? text.padStart(width, '0') : text;
}

const FORMATS = {
    register: (data) => padNumber(data.registerNumber),
    transaction: (data) => (data.id ? String(data.id) : ''),
};

/** The bare code of a record (no label), or '' when the record has no real number. */
export function referenceCode(type, data = {}) {
    const format = FORMATS[type];
    return format ? format(data) : '';
}

/** The full reference with its translated prefix, e.g. "Libro soci n. 0042". */
export function referenceLabel(type, data, t) {
    const code = referenceCode(type, data);
    return code ? t(`reference.${type}`, { code }) : '';
}
