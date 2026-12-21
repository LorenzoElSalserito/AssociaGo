import { useCallback, useEffect, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';
import { confirmAction, notify } from '../feedback';
import { formatDate } from '../utils/format';
import StatusChip from './StatusChip';
import DateField from './DateField';
import { CONSENT_TYPES, LAWFUL_BASES, consentState } from '../utils/consents';

// The consent registry of a person in this association (values and states: utils/consents.js).
// Older records may hold free-text types or bases: shown as they are.
const label = (t, prefix, value) => (value ? t(`${prefix}.${value}`, { defaultValue: value }) : '–');

const EMPTY = { type: 'COMMUNICATIONS_EMAIL', basis: 'CONSENT', expiresOn: '' };

/** Lives inside the member form: its buttons never submit that form, and Enter in its fields does not either. */
const MemberConsents = ({ personId }) => {
    const { t, i18n } = useTranslation();
    const headingId = useId();
    const [consents, setConsents] = useState(null);
    const [draft, setDraft] = useState(EMPTY);
    const [busy, setBusy] = useState(false);

    const load = useCallback(() => associago.members.getConsents(personId)
        .then(list => setConsents([...(list || [])].sort((a, b) => String(b.grantedAt || '').localeCompare(String(a.grantedAt || '')))))
        .catch(error => { setConsents([]); notify.error(error.message); }), [personId]);
    useEffect(() => { load(); }, [load]);

    const record = async () => {
        setBusy(true);
        try {
            await associago.members.grantConsent(personId, draft.type, draft.basis, draft.expiresOn || null);
            notify.success(t('consents.recorded'));
            setDraft(EMPTY);
            await load();
        } catch (error) {
            notify.error(error.message);
        } finally {
            setBusy(false);
        }
    };

    const revoke = async (consent) => {
        const type = label(t, 'consents.type', consent.consentType);
        if (!(await confirmAction({ title: t('consents.revokeTitle', { type }), message: t('consents.revokeMessage'), confirmLabel: t('consents.revokeAction'), danger: true }))) return;
        try {
            await associago.members.revokeConsent(consent.id);
            notify.success(t('consents.revoked'));
            await load();
        } catch (error) {
            notify.error(error.message);
        }
    };

    const keepFormClosed = (event) => {
        if (event.key === 'Enter' && event.target.tagName === 'INPUT') event.preventDefault();
    };

    return (
        <section className="ag-consents card mb-3" aria-labelledby={headingId} onKeyDown={keepFormClosed}>
            <div className="card-header">
                <h3 id={headingId} className="h6 mb-0">{t('consents.title')}</h3>
            </div>
            <div className="card-body">
                <p className="text-muted small">{t('consents.intro')}</p>
                {consents === null ? (
                    <p className="text-muted small" role="status">{t('common.loading')}</p>
                ) : consents.length === 0 ? (
                    <p className="text-muted small">{t('consents.none')}</p>
                ) : (
                    <div className="table-responsive">
                        <table className="table table-sm align-middle ag-consents-table">
                            <caption className="visually-hidden">{t('consents.title')}</caption>
                            <thead>
                                <tr>
                                    <th scope="col">{t('consents.typeLabel')}</th>
                                    <th scope="col">{t('consents.basisLabel')}</th>
                                    <th scope="col">{t('consents.givenOn')}</th>
                                    <th scope="col">{t('consents.expiresOn')}</th>
                                    <th scope="col">{t('common.status')}</th>
                                    <th scope="col"><span className="visually-hidden">{t('common.actions')}</span></th>
                                </tr>
                            </thead>
                            <tbody>
                                {consents.map(consent => {
                                    const state = consentState(consent);
                                    return (
                                        <tr key={consent.id}>
                                            <td>{label(t, 'consents.type', consent.consentType)}</td>
                                            <td>{label(t, 'consents.basis', consent.lawfulBasis)}</td>
                                            <td>{consent.grantedAt ? formatDate(consent.grantedAt, i18n.language) : '–'}</td>
                                            <td>{consent.expiresAt ? formatDate(new Date(new Date(consent.expiresAt).getTime() - 1), i18n.language) : t('consents.noEnd')}</td>
                                            <td><StatusChip domain="consent" value={state}>{t(`consents.state.${state}`)}</StatusChip></td>
                                            <td className="text-end">
                                                {state === 'ACTIVE' && (
                                                    <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => revoke(consent)}
                                                        aria-label={`${t('consents.revokeAction')}: ${label(t, 'consents.type', consent.consentType)}`}>
                                                        {t('consents.revoke')}
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
                <fieldset className="ag-consents-new">
                    <legend className="h6 fs-6 fw-semibold">{t('consents.add')}</legend>
                    <div className="row g-3 align-items-end">
                        <div className="col-md-4">
                            <label htmlFor={`${headingId}-type`} className="form-label">{t('consents.typeLabel')}</label>
                            <select id={`${headingId}-type`} className="form-select" value={draft.type} onChange={e => setDraft({ ...draft, type: e.target.value })}>
                                {CONSENT_TYPES.map(type => <option key={type} value={type}>{t(`consents.type.${type}`)}</option>)}
                            </select>
                        </div>
                        <div className="col-md-4">
                            <label htmlFor={`${headingId}-basis`} className="form-label">{t('consents.basisLabel')}</label>
                            <select id={`${headingId}-basis`} className="form-select" value={draft.basis} onChange={e => setDraft({ ...draft, basis: e.target.value })}>
                                {LAWFUL_BASES.map(basis => <option key={basis} value={basis}>{t(`consents.basis.${basis}`)}</option>)}
                            </select>
                        </div>
                        <div className="col-md-4">
                            <label htmlFor={`${headingId}-expires`} className="form-label">{t('consents.expiresOnOptional')}</label>
                            <DateField id={`${headingId}-expires`} className="form-control" value={draft.expiresOn} onChange={e => setDraft({ ...draft, expiresOn: e.target.value })} />
                        </div>
                    </div>
                    <div className="d-flex justify-content-end mt-3">
                        <button type="button" className="btn btn-outline-primary" onClick={record} disabled={busy}>{t('consents.record')}</button>
                    </div>
                </fieldset>
            </div>
        </section>
    );
};

export default MemberConsents;
