import { useState } from 'react';
import { Alert, Button, Form } from 'react-bootstrap';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';
import ErrorSummary from './ErrorSummary';
import FieldError from './FieldError';
import { fieldErrorProps } from '../utils/fieldError';
import useFormValidation from '../utils/useFormValidation';

import DateField from './DateField';
import { localDay } from '../utils/localDate';
const REASONS = ['RESIGNED', 'EXCLUDED', 'DECEASED'];

/**
 * Ends a membership (ADR-015). The person is not deleted: the members register
 * keeps them with the exit date and reason, as the law requires.
 */
export default function CeaseMembershipForm({ membership, onSuccess, onCancel }) {
    const { t } = useTranslation();
    const { errors, submitCount, validate, formProps } = useFormValidation({
        exitDate: (validity) => (validity.rangeUnderflow ? t('form.validation.exitBeforeJoin')
            : validity.valueMissing ? t('form.validation.exitDate') : undefined),
    });
    const today = localDay();
    const [status, setStatus] = useState('RESIGNED');
    const [exitDate, setExitDate] = useState(today);
    const [exitReason, setExitReason] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const name = `${membership?.user?.firstName || ''} ${membership?.user?.lastName || ''}`.trim();

    const submit = async (event) => {
        event.preventDefault();
        if (!validate(event.currentTarget)) return;
        setBusy(true);
        setError('');
        try {
            await associago.memberships.cease(membership.id, { status, exitDate, exitReason });
            onSuccess?.();
        } catch (e) {
            setError(e.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <Form {...formProps} onSubmit={submit} className="p-2" data-testid="cease-membership-form">
            <ErrorSummary errors={errors} submitCount={submitCount} />
            <p className="mb-3">{t('cease.intro', { name })}</p>
            <Alert variant="info" className="small">{t('cease.registerNote')}</Alert>
            {error && <Alert variant="danger" role="alert">{error}</Alert>}
            <fieldset className="mb-3">
                <legend className="form-label fs-6">{t('cease.reasonLabel')}</legend>
                {REASONS.map(reason => (
                    <Form.Check
                        key={reason}
                        type="radio"
                        id={`cease-${reason}`}
                        name="cease-status"
                        className="mb-2"
                        checked={status === reason}
                        onChange={() => setStatus(reason)}
                        label={<><span className="fw-semibold">{t(`cease.status.${reason}`)}</span><span className="d-block small text-muted">{t(`cease.help.${reason}`)}</span></>}
                    />
                ))}
            </fieldset>
            <Form.Group className="mb-3" controlId="cease-exit-date">
                <Form.Label className="ag-required">{t('cease.exitDate')}</Form.Label>
                <DateField name="exitDate" required value={exitDate} min={membership?.joinDate || undefined}
                    onChange={e => setExitDate(e.target.value)} {...fieldErrorProps(errors, 'exitDate', 'cease-exit-date')} />
                <FieldError error={errors.exitDate} field="cease-exit-date" />
            </Form.Group>
            <Form.Group className="mb-4" controlId="cease-exit-reason">
                <Form.Label>{t('cease.notes')}</Form.Label>
                <Form.Control as="textarea" rows={2} maxLength={500} value={exitReason}
                    placeholder={t('cease.notesPlaceholder')} onChange={e => setExitReason(e.target.value)} />
            </Form.Group>
            <div className="d-flex justify-content-end gap-2">
                <Button variant="outline-secondary" onClick={onCancel} disabled={busy}>{t('common.cancel')}</Button>
                <Button type="submit" variant="danger" disabled={busy}>{t('cease.confirm')}</Button>
            </div>
        </Form>
    );
}
