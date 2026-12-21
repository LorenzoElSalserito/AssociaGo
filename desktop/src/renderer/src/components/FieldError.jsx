import React from 'react';

/** The message under the field, linked by fieldErrorProps (utils/fieldError.js); `field` is the id of the field it belongs to. */
export default function FieldError({ error, field }) {
    return error ? <span id={`${field}-error`} className="text-danger small">{error.message}</span> : null;
}
