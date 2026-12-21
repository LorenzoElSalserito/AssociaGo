import React, { forwardRef, useId } from 'react';
import { Form } from 'react-bootstrap';
import { useTranslation } from 'react-i18next';
import { datePattern } from '../utils/format';

/**
 * A date field (DESIGN_BRIEF §5.4): the native date input, plus the expected format in the interface
 * language under it ("Formato: gg/mm/aaaa"), linked to the field for screen readers. Takes every prop of
 * an input, including react-hook-form's register(); without `id` it takes the controlId of its Form.Group; `compact` keeps the format
 * for screen readers and as a tooltip only, for filter bars.
 */
const DateField = forwardRef(function DateField({ id, compact = false, className, 'aria-describedby': describedBy, ...props }, ref) {
    const { t, i18n } = useTranslation();
    const hintId = useId();
    const pattern = datePattern(i18n.language, {
        day: t('dateField.day'), month: t('dateField.month'), year: t('dateField.year')
    });
    const hint = t('dateField.format', { pattern });
    const cssClass = (className || '').split(' ').filter(name => name && name !== 'form-control').join(' ') || undefined;
    return (
        <>
            <Form.Control
                ref={ref}
                id={id}
                type="date"
                className={cssClass}
                title={compact ? hint : undefined}
                aria-describedby={[describedBy, hintId].filter(Boolean).join(' ')}
                {...props}
            />
            <Form.Text id={hintId} className={compact ? 'visually-hidden' : 'ag-date-hint'}>{hint}</Form.Text>
        </>
    );
});

export default DateField;
