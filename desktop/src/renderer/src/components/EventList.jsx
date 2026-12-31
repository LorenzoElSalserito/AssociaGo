import React, { useState, useEffect, useMemo } from 'react';
import { Card, Form, InputGroup } from 'react-bootstrap';
import { Search, Plus, Edit, Trash2, Calendar, MapPin, Eye, Ticket } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';
import EventDetail from './EventDetail';
import RowActions from './common/RowActions';
import { confirmAction, notify } from '../feedback';

import StatusChip from './StatusChip';
import { translateEventType } from '../utils/enumTranslations';
import { statusLabel } from '../utils/status.js';
import { ResultCount } from './ListStates';
import DataTable from './DataTable';
import PageToolbar from './PageToolbar';
const EventList = ({ associationId, shell }) => {
    const { t, i18n } = useTranslation();
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedEventId, setSelectedEventId] = useState(null);

    useEffect(() => {
        if (associationId) {
            fetchEvents();
        }
    }, [associationId]);

    useEffect(() => {
        const target = shell?.navTarget;
        if (target?.page === 'events' && target.eventId) {
            setSelectedEventId(target.eventId);
            shell.clearNavTarget();
        }
    }, [shell?.navTarget]);

    const fetchEvents = async () => {
        setLoading(true);
        setFailed(false);
        try {
            const data = await associago.events.getAll();
            setEvents(data);
        } catch (error) {
            console.error("Error fetching events:", error);
            setFailed(true);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id, name) => {
        if (!(await confirmAction({ title: t('confirm.event.title', { name: name }), message: t('confirm.cannotUndo'), confirmLabel: t('confirm.event.action'), danger: true }))) return;
        try {
            await associago.events.delete(id);
            fetchEvents();
        } catch (error) {
            notify.error(t('events.errorDeletingEvent'));
        }
    };

    const filteredEvents = events.filter(event =>
        event.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        event.location?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // Sorted by name; the name opens the detail from the keyboard too, the row stays a mouse shortcut (DESIGN_BRIEF §5.7).
    const columns = useMemo(() => [
        { id: 'name', header: t('common.title'), accessorFn: x => x.name || '', meta: { className: 'ps-4' },
            cell: ({ row: { original: event } }) => (
                <div className="d-flex align-items-center">
                    <div className="rounded bg-warning bg-opacity-10 text-warning d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{width: '40px', height: '40px'}} aria-hidden="true">
                        <Calendar size={20} />
                    </div>
                    <div>
                        <button type="button" className="ag-cell-link" onClick={() => setSelectedEventId(event.id)}>{event.name}</button>
                        <div className="small text-muted">{translateEventType(event.type, t)}</div>
                    </div>
                </div>
            ) },
        { id: 'date', header: t('common.date'), accessorFn: e => e.startDatetime || '',
            cell: ({ getValue }) => getValue() ? <span className="text-muted small">{new Date(getValue()).toLocaleDateString(i18n.language)} {new Date(getValue()).toLocaleTimeString(i18n.language, {hour: '2-digit', minute:'2-digit'})}</span> : '-' },
        { id: 'location', header: t('common.location'), accessorFn: e => e.location || '',
            cell: ({ getValue }) => <span className="text-muted small"><MapPin size={14} className="me-1" aria-hidden="true" />{getValue() || t('eventList.locationTbd')}</span> },
        { id: 'status', header: t('common.status'), accessorFn: e => statusLabel('event', e.status, t),
            cell: ({ row: { original: event }, getValue }) => <StatusChip domain="event" value={event.status}>{getValue()}</StatusChip> },
        { id: 'actions', header: t('common.actions'), enableSorting: false, meta: { align: 'end', className: 'pe-4' },
            cell: ({ row: { original: event } }) => (
                <RowActions actions={[
                    { key: 'view', icon: <Eye size={16} />, label: t('common.viewDetails'), textClass: 'text-primary', onClick: () => setSelectedEventId(event.id) },
                    { key: 'edit', icon: <Edit size={16} />, label: t('common.edit'), onClick: () => shell.openModal('event-form', { associationId, eventId: event.id, onSuccess: fetchEvents }) },
                    { key: 'delete', icon: <Trash2 size={16} />, label: t('common.delete'), textClass: 'text-danger', onClick: () => handleDelete(event.id, event.name) },
                ]} />
            ) },
    ], [t, i18n.language]);

    // --- RENDER DETAIL VIEW ---
    if (selectedEventId) {
        return (
            <EventDetail
                eventId={selectedEventId}
                shell={shell}
                onBack={() => {
                    setSelectedEventId(null);
                    fetchEvents();
                }}
            />
        );
    }

    const renderHeader = () => (
        <div className="ag-page-heading">
            <p className="text-muted mb-0">{t('eventList.subtitle')}</p>
            <PageToolbar actions={[
                { id: 'add', primary: true, icon: Plus, label: t('events.addEvent'), onClick: () => shell.openModal('event-form', { associationId, onSuccess: fetchEvents }) },
                { id: 'coupons', icon: Ticket, label: t('common.coupons'), onClick: () => shell.navigate('coupons') },
            ]} />
        </div>
    );

    // --- RENDER LIST VIEW ---
    return (
        <div className="fade-in">
            {renderHeader()}


            <Card className="border-0 shadow-sm">
                <Card.Header className="bg-white border-bottom-0 pt-4 pb-0">
                    <div className="ag-list-toolbar">
                        <div className="ag-list-search">
                            <InputGroup>
                                <InputGroup.Text className="bg-light border-end-0">
                                    <Search size={16} className="text-muted" />
                                </InputGroup.Text>
                                <Form.Control aria-label={t('events.searchEvents')}
                                    placeholder={t('events.searchEvents')}
                                    className="bg-light border-start-0 ps-0"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </InputGroup>
                            <ResultCount count={filteredEvents.length} total={events.length} active={searchQuery !== ''} />
                        </div>
                    </div>
                </Card.Header>
                <Card.Body className="p-0">
                    <DataTable id="events" caption={t('events.events')} columns={columns} data={filteredEvents}
                        getRowId={x => String(x.id)} loading={loading} failed={failed} onRetry={fetchEvents} initialSort={[{ id: 'date', desc: true }]} onRowClick={x => setSelectedEventId(x.id)}
                        filtered={searchQuery !== ''} emptyText={t('events.noEventsFound')} onClearFilters={() => setSearchQuery('')} />
                </Card.Body>
            </Card>
        </div>
    );
};

export default EventList;
