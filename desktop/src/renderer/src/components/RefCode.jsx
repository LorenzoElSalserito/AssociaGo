import { referenceCode, referenceLabel } from '../utils/reference';
import { useTranslation } from 'react-i18next';

/**
 * A formal reference code (suite §Shell §6): tabular figures in the reference style.
 * `full` adds the translated prefix ("Libro soci n. 0042"); otherwise the bare code is
 * shown, with the full reference as its tooltip (the table header gives the context).
 */
export default function RefCode({ type, data, full = false, className = '' }) {
    const { t } = useTranslation();
    const code = referenceCode(type, data);
    if (!code) return null;
    const label = referenceLabel(type, data, t);
    return <span className={`ag-ref ${className}`.trim()} title={full ? undefined : label}>
        {full ? label : code}
    </span>;
}
