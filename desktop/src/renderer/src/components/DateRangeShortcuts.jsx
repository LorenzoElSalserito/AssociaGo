import React from 'react';
import { Button } from 'react-bootstrap';
import { useTranslation } from 'react-i18next';
import { rangeFor } from '../utils/dateRanges.js';

/** "This month", "Current financial year", "Previous financial year" for a pair of date fields: onPick(from, to). */
export default function DateRangeShortcuts({ onPick }) {
    const { t } = useTranslation();
    return (
        <div className="d-flex flex-wrap gap-2" role="group" aria-label={t('dateRange.shortcuts')}>
            {['month', 'year', 'previousYear'].map(kind => (
                <Button key={kind} size="sm" variant="outline-secondary" onClick={() => onPick(...rangeFor(kind))}>
                    {t(`dateRange.${kind}`)}
                </Button>
            ))}
        </div>
    );
}
