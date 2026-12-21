import React from 'react';
import { useTranslation } from 'react-i18next';

/**
 * "Fields marked * are required" for forms outside the shared Modal (B-37, AUD-17, DS-FRM-001).
 * CSS shows it only when the form has a required field; inside a modal the Modal's own legend is used.
 */
export default function RequiredLegend() {
    const { t } = useTranslation();
    return <p className="ag-required-legend ag-required-legend-inline">{t('form.requiredLegend')}</p>;
}
