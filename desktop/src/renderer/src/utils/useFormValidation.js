import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDate } from './format.js';

/** The interface language, which the app keeps on <html lang> (DS-A11Y): dates in messages follow it. */
const pageLanguage = field => field.ownerDocument?.documentElement?.lang || undefined;

/** Our message for a constraint the browser found broken (required, min, max, step, type, minLength, badInput). */
export function constraintMessage(t, field) {
    const validity = field.validity;
    if (validity.valueMissing) return t('form.validation.required');
    if (validity.badInput) return t('form.validation.badInput');
    if (validity.rangeUnderflow) return field.type === 'date'
        ? t('form.validation.dateMin', { min: formatDate(field.min, pageLanguage(field)) })
        : t('form.validation.min', { min: field.min });
    if (validity.rangeOverflow) return field.type === 'date'
        ? t('form.validation.dateMax', { max: formatDate(field.max, pageLanguage(field)) })
        : t('form.validation.max', { max: field.max });
    if (validity.stepMismatch) {
        const decimals = (String(field.step || '1').split('.')[1] || '').length;
        return decimals ? t('form.validation.decimals', { count: decimals }) : t('form.validation.integer');
    }
    if (validity.typeMismatch && field.type === 'email') return t('form.validation.emailFormat');
    if (validity.tooShort) return t('form.validation.minLength', { count: field.minLength });
    return t('form.validation.invalid');
}

/**
 * Form errors for forms without react-hook-form (DS-FRM-002/003, contract §4 "Errori dei moduli"):
 * the browser's constraint validation decides, the messages are ours and translated. Same shape as
 * react-hook-form's `errors`, so ErrorSummary and FieldError work unchanged.
 *
 * messages: { fieldName: 'text when empty' | (validity, field) => 'text' | undefined }
 * Every other broken constraint gets a generic message (out of range, too many decimals, incomplete…).
 * Usage: <form {...formProps} onSubmit={e => { e.preventDefault(); if (!validate(e.currentTarget)) return; ... }}>
 */
export default function useFormValidation(messages) {
    const { t } = useTranslation();
    const [errors, setErrors] = useState({});
    const [submitCount, setSubmitCount] = useState(0);
    const edited = useRef(new Set());

    // Read through a ref so the handlers stay stable while messages and language follow each render.
    const errorOf = useRef(null);
    errorOf.current = (field) => {
        if (!field.name || !field.willValidate || field.validity.valid) return null;
        const custom = messages[field.name];
        const message = typeof custom === 'function'
            ? custom(field.validity, field)
            : (field.validity.valueMissing ? custom : undefined);
        return { type: 'validation', message: message || constraintMessage(t, field) };
    };

    const setFieldError = useCallback((name, error) => setErrors((previous) => {
        if (!error && !previous[name]) return previous;
        const next = { ...previous };
        if (error) next[name] = error; else delete next[name];
        return next;
    }), []);

    // Checked on leaving a field the user has edited, never while typing (DS-FRM-002). Not when focus
    // goes to a button of the same form: the message would push the button away from under the
    // pointer between press and release and the click would be lost; submit checks everything anyway.
    const onBlur = useCallback((event) => {
        const field = event.target;
        if (!field.name || !field.willValidate || !edited.current.has(field.name)) return;
        const next = event.relatedTarget;
        if (next?.tagName === 'BUTTON' && next.form === event.currentTarget) return;
        setFieldError(field.name, errorOf.current(field));
    }, [setFieldError]);

    // A field with an error clears it as soon as it is fixed; typing never adds errors.
    const onInput = useCallback((event) => {
        const field = event.target;
        if (!field.name) return;
        edited.current.add(field.name);
        if (!errorOf.current(field)) setFieldError(field.name, null);
    }, [setFieldError]);

    /** Checks every field of the form; returns true when it can be saved. */
    const validate = useCallback((form) => {
        const next = {};
        for (const field of form.elements) {
            const error = errorOf.current(field);
            if (error && !next[field.name]) next[field.name] = error;
        }
        setErrors(next);
        setSubmitCount((count) => count + 1);
        return Object.keys(next).length === 0;
    }, []);

    /** Back to a pristine form, e.g. when the same form is shown again. */
    const reset = useCallback(() => {
        edited.current.clear();
        setErrors({});
        setSubmitCount(0);
    }, []);

    return { errors, submitCount, validate, reset, formProps: { noValidate: true, onBlur, onInput } };
}
