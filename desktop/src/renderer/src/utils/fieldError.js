/** aria-invalid/aria-describedby for a field with a react-hook-form error (DS-FRM-003); pairs with FieldError. */
export const fieldErrorProps = (errors, name, id) =>
    errors[name] ? { 'aria-invalid': 'true', 'aria-describedby': `${id}-error` } : {};
