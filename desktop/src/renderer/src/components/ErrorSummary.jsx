import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

// react-hook-form keeps nested errors (membership.cardNumber) as nested objects.
function flatten(errors, prefix = '') {
    return Object.entries(errors || {}).flatMap(([key, value]) => {
        const name = prefix ? `${prefix}.${key}` : key;
        if (value && typeof value === 'object' && 'type' in value) return [{ name, message: value.message }];
        return value && typeof value === 'object' ? flatten(value, name) : [];
    });
}

/**
 * Error summary at the top of a form after a failed submit (DS-FRM-003, AUD-17): role="alert",
 * one link per invalid field, focus on the summary. The field messages stay under each field.
 */
export default function ErrorSummary({ errors, submitCount }) {
    const { t } = useTranslation();
    const ref = useRef(null);
    const titleId = useId();
    const [labels, setLabels] = useState({});
    // The list is the one of the last submit and changes only at the next one: if it shrank while the
    // user fixes fields, pressing "Save" (which leaves the last field) would move the button away
    // from under the pointer and lose the click. The messages under the fields stay live.
    const [snapshot, setSnapshot] = useState({ count: 0, items: [] });
    if (submitCount !== snapshot.count) setSnapshot({ count: submitCount, items: flatten(errors) });
    const items = submitCount === snapshot.count ? snapshot.items : flatten(errors);
    const hasErrors = items.length > 0;
    const names = items.map((item) => item.name).join('|');

    const fieldOf = (name) => ref.current?.closest('form')?.querySelector(`[name="${CSS.escape(name)}"]`);

    // Labels are read from the DOM once the summary is mounted inside its form.
    useLayoutEffect(() => {
        if (!names) return;
        const found = {};
        for (const name of names.split('|')) {
            const field = fieldOf(name);
            const label = field?.id && document.querySelector(`label[for="${CSS.escape(field.id)}"]`)?.textContent;
            if (label) found[name] = label;
        }
        setLabels(found);
    }, [names, submitCount]);

    // Focus once per failed submit.
    const focusedSubmit = useRef(0);
    useEffect(() => {
        if (submitCount > focusedSubmit.current && hasErrors) {
            focusedSubmit.current = submitCount;
            ref.current?.focus();
        }
    }, [submitCount, hasErrors]);

    if (!submitCount || !hasErrors) return null;

    const jump = (event, name) => {
        event.preventDefault();
        fieldOf(name)?.focus();
    };

    return (
        <div ref={ref} className="ag-error-summary" role="alert" tabIndex={-1} aria-labelledby={titleId}>
            <p id={titleId} className="ag-error-summary-title">{t('form.errorSummary', { count: items.length })}</p>
            <ul className="ag-error-summary-list">
                {items.map(({ name, message }) => (
                    <li key={name}>
                        <a href={`#${name}`} onClick={(event) => jump(event, name)}>{message || (labels[name] ? t('form.fieldInvalid', { field: labels[name] }) : t('form.validation.unnamedField'))}</a>
                    </li>
                ))}
            </ul>
        </div>
    );
}
