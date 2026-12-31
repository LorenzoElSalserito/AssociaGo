import React, { useEffect, useMemo, useState } from 'react';
import { Button, Form } from 'react-bootstrap';
import Table from './common/Table';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { flexRender, getCoreRowModel, getPaginationRowModel, getSortedRowModel, useReactTable } from '@tanstack/react-table';
import { PAGE_SIZES, compareText, pageRange, validPageSize } from '../utils/table';
import { LoadErrorState, LoadingState, TableEmptyRow } from './ListStates';

const ARIA_SORT = { asc: 'ascending', desc: 'descending' };
const INTERACTIVE = 'button, a, input, select, textarea, label, [role="menu"], [role="menuitem"]';

/**
 * The data table of the suite (DESIGN_BRIEF §5.7, RD-02): TanStack Table as the engine, Bootstrap markup.
 * Sortable headers are real buttons with aria-sort on the <th>; 25/50/100 rows per page with "1–25 of 128";
 * the page and the sort survive a trip to a detail and back (session only, one key per table).
 *
 * columns: TanStack column definitions. `header` is a plain string; `meta.align: 'end'` right-aligns
 * numbers (tabular figures); `meta.className` goes on header and cells; `enableSorting: false` for actions.
 * Text columns sort in the UI language, ignoring case and accents.
 * failed, onRetry: the data could not be read; the table says so and offers to try again.
 * onRowClick: a mouse shortcut on the whole row; the keyboard path is the button in the primary cell, so
 * clicks on any control inside the row (actions, menus rendered in a portal) are left alone.
 */
export default function DataTable({ id, caption, columns, data, initialSort = [], getRowId, loading = false,
    failed = false, onRetry, filtered = false, emptyText, onClearFilters, onRowClick }) {
    const { t, i18n } = useTranslation();
    const storageKey = `associago.table.${id}`;
    const remembered = useMemo(() => {
        try { return JSON.parse(sessionStorage.getItem(storageKey)) || {}; } catch { return {}; }
    }, [storageKey]);
    const [sorting, setSorting] = useState(remembered.sorting || initialSort);
    const [pagination, setPagination] = useState({ pageIndex: remembered.pageIndex || 0, pageSize: validPageSize(remembered.pageSize) });

    const remember = (next) => sessionStorage.setItem(storageKey, JSON.stringify({ sorting, ...pagination, ...next }));
    const sortingFns = useMemo(() => ({ text: (a, b, column) => compareText(a.getValue(column), b.getValue(column), i18n.language) }), [i18n.language]);

    const table = useReactTable({
        data, columns, getRowId, sortingFns,
        defaultColumn: { sortingFn: 'text' },
        state: { sorting, pagination },
        onSortingChange: (updater) => { const next = typeof updater === 'function' ? updater(sorting) : updater; setSorting(next); remember({ sorting: next }); },
        onPaginationChange: (updater) => { const next = typeof updater === 'function' ? updater(pagination) : updater; setPagination(next); remember(next); },
        // Two states per column (ascending/descending): a third, unsorted click would only confuse.
        enableSortingRemoval: false, autoResetPageIndex: false,
        getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(), getPaginationRowModel: getPaginationRowModel(),
    });

    const total = data.length;
    // A search that leaves fewer rows must not strand the user on an empty page.
    const lastPage = Math.max(0, Math.ceil(total / pagination.pageSize) - 1);
    useEffect(() => { if (!loading && pagination.pageIndex > lastPage) table.setPageIndex(lastPage); }, [loading, lastPage, pagination.pageIndex]);
    const { from, to } = pageRange(Math.min(pagination.pageIndex, lastPage), pagination.pageSize, total);
    const rows = table.getRowModel().rows;
    const colSpan = columns.length;

    if (loading) return <LoadingState />;
    if (failed) return <LoadErrorState onRetry={onRetry} />;
    return (
        <>
            {/* Tables with more than three columns become one card per row when their space is narrow (a small
                window, a large zoom): the headers stay as a row of sort buttons and each cell shows its label. */}
            <div className="ag-data-table-frame">
                <Table hover responsive className={`mb-0 align-middle ag-data-table${columns.length > 3 ? ' ag-data-table--stack' : ''}${columns.length > 5 ? ' ag-data-table--wide' : ''}`}>
                    {caption && <caption className="visually-hidden">{caption}</caption>}
                    <thead>
                        {table.getHeaderGroups().map(group => (
                            <tr key={group.id}>
                                {group.headers.map(header => {
                                    const { column } = header;
                                    const sorted = column.getIsSorted();
                                    const meta = column.columnDef.meta || {};
                                    const label = flexRender(column.columnDef.header, header.getContext());
                                    const cls = [meta.className, meta.align === 'end' ? 'text-end' : ''].filter(Boolean).join(' ');
                                    return (
                                        <th key={header.id} scope="col" className={cls || undefined}
                                            aria-sort={column.getCanSort() ? (ARIA_SORT[sorted] || 'none') : undefined}>
                                            {column.getCanSort() ? (
                                                <button type="button" className="ag-sort" onClick={column.getToggleSortingHandler()}>
                                                    <span>{label}</span>
                                                    {sorted === 'asc' ? <ArrowUp size={14} aria-hidden="true" />
                                                        : sorted === 'desc' ? <ArrowDown size={14} aria-hidden="true" />
                                                        : <ArrowUpDown size={14} aria-hidden="true" className="ag-sort-idle" />}
                                                </button>
                                            ) : label}
                                        </th>
                                    );
                                })}
                            </tr>
                        ))}
                    </thead>
                    <tbody>
                        {rows.length > 0 ? rows.map(row => (
                            <tr key={row.id} className={onRowClick ? 'ag-row-link' : undefined}
                                onClick={onRowClick ? (event) => { if (!event.target.closest(INTERACTIVE)) onRowClick(row.original); } : undefined}>
                                {row.getVisibleCells().map(cell => {
                                    const meta = cell.column.columnDef.meta || {};
                                    const cls = [meta.className, meta.align === 'end' ? 'text-end ag-num' : ''].filter(Boolean).join(' ');
                                    const header = cell.column.columnDef.header;
                                    return <td key={cell.id} className={cls || undefined} data-label={typeof header === 'string' && header ? header : undefined}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>;
                                })}
                            </tr>
                        )) : (
                            <TableEmptyRow colSpan={colSpan} filtered={filtered} emptyText={emptyText} onClearFilters={onClearFilters} />
                        )}
                    </tbody>
                </Table>
            </div>
            {total > PAGE_SIZES[0] && (
                <nav className="ag-table-footer" aria-label={t('table.pagination')}>
                    <Form.Group className="d-flex align-items-center gap-2" controlId={`${id}-page-size`}>
                        <Form.Label className="mb-0">{t('table.rowsPerPage')}</Form.Label>
                        <Form.Select size="sm" value={pagination.pageSize} onChange={e => table.setPagination({ pageIndex: 0, pageSize: validPageSize(e.target.value) })}>
                            {PAGE_SIZES.map(size => <option key={size} value={size}>{size}</option>)}
                        </Form.Select>
                    </Form.Group>
                    <span className="ag-table-range">{t('table.range', { from, to, total })}</span>
                    <div className="d-flex gap-1">
                        <Button size="sm" variant="light" aria-label={t('table.previous')} title={t('table.previous')}
                            disabled={!table.getCanPreviousPage()} onClick={() => table.previousPage()}><ChevronLeft size={16} aria-hidden="true" /></Button>
                        <Button size="sm" variant="light" aria-label={t('table.next')} title={t('table.next')}
                            disabled={!table.getCanNextPage()} onClick={() => table.nextPage()}><ChevronRight size={16} aria-hidden="true" /></Button>
                    </div>
                </nav>
            )}
        </>
    );
}
