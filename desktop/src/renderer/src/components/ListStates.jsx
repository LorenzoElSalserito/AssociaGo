import React from 'react';
import { Alert, Button, Spinner } from 'react-bootstrap';
import { SearchX } from 'lucide-react';
import { useTranslation } from 'react-i18next';

/** Loading (shell grammar §8): announced to screen readers, not only drawn. */
export function LoadingState() {
    const { t } = useTranslation();
    return (
        <div className="text-center p-5" role="status">
            <Spinner animation="border" variant="primary" aria-hidden="true" />
            <span className="visually-hidden">{t('app.loading')}</span>
        </div>
    );
}

/** Why there is nothing to show, and how to try again: a list that could not be read must not look empty (DS-P5). */
export function LoadErrorState({ onRetry }) {
    const { t } = useTranslation();
    return (
        <Alert variant="danger" role="alert" className="mb-0">
            <p>{t('list.loadError')}</p>
            <Button type="button" variant="outline-primary" size="sm" onClick={onRetry}>{t('common.retry')}</Button>
        </Alert>
    );
}

/**
 * The row a table shows when it has nothing to list. With filters on it says so and offers
 * "Clear filters" as the single action; without them it states that the list is empty.
 */
export function TableEmptyRow({ colSpan, filtered, emptyText, onClearFilters }) {
    const { t } = useTranslation();
    return (
        <tr>
            <td colSpan={colSpan} className="ag-table-empty">
                {filtered ? (
                    <>
                        <SearchX size={24} aria-hidden="true" className="ag-table-empty-icon" />
                        <p className="mb-2">{t('list.noResults')}</p>
                        <Button type="button" variant="outline-secondary" size="sm" onClick={onClearFilters}>{t('list.clearFilters')}</Button>
                    </>
                ) : (
                    <p className="mb-0">{emptyText}</p>
                )}
            </td>
        </tr>
    );
}

/** How many rows the search leaves, in a polite live region that exists before the search starts. */
export function ResultCount({ count, total, active }) {
    const { t } = useTranslation();
    return (
        <span className="ag-result-count" role="status" aria-live="polite">
            {active ? t('list.count', { count, total }) : ''}
        </span>
    );
}
