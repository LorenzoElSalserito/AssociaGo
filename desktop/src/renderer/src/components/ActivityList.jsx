import React, { useState, useEffect, useMemo } from 'react';
import { Card, Form, InputGroup } from 'react-bootstrap';
import { Search, Plus, Edit, Trash2, Calendar, Users, Eye, Ticket } from 'lucide-react';
import RowActions from './common/RowActions';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';
import ActivityDetail from './ActivityDetail';
import { confirmAction, notify } from '../feedback';

import StatusChip from './StatusChip';
import { translateActivityCategory } from '../utils/enumTranslations';
import { formatDate } from '../utils/format.js';
import { ResultCount } from './ListStates';
import DataTable from './DataTable';
import PageToolbar from './PageToolbar';
const ActivityList = ({ associationId, shell }) => {
    const { t, i18n } = useTranslation();
    const [activities, setActivities] = useState([]);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedActivityId, setSelectedActivityId] = useState(null);

    useEffect(() => {
        if (associationId) {
            fetchActivities();
        }
    }, [associationId]);

    const fetchActivities = async () => {
        setLoading(true);
        setFailed(false);
        try {
            const data = await associago.activities.getAll(associationId);
            setActivities(data);
        } catch (error) {
            console.error("Error fetching activities:", error);
            setFailed(true);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id, name) => {
        if (!(await confirmAction({ title: t('confirm.activity.title', { name: name }), message: t('confirm.cannotUndo'), confirmLabel: t('confirm.activity.action'), danger: true }))) return;
        try {
            await associago.activities.delete(id);
            fetchActivities();
        } catch (error) {
            notify.error(t('activities.errorDeletingActivity'));
        }
    };

    const filteredActivities = activities.filter(activity =>
        activity.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        activity.description?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // Sorted by name; the name opens the detail from the keyboard too, the row stays a mouse shortcut (DESIGN_BRIEF §5.7).
    const columns = useMemo(() => [
        { id: 'name', header: t('common.name'), accessorFn: x => x.name || '', meta: { className: 'ps-4' },
            cell: ({ row: { original: activity } }) => (
                <div className="d-flex align-items-center">
                    <div className="rounded bg-primary bg-opacity-10 text-primary d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{width: '40px', height: '40px'}} aria-hidden="true">
                        <Calendar size={20} />
                    </div>
                    <div>
                        <button type="button" className="ag-cell-link" onClick={() => setSelectedActivityId(activity.id)}>{activity.name}</button>
                        <div className="small text-muted">{translateActivityCategory(activity.category, t)}</div>
                    </div>
                </div>
            ) },
        { id: 'schedule', header: t('activities.schedule'), accessorFn: a => a.startDate || '',
            cell: ({ row: { original: activity } }) => <span className="text-muted small">{[activity.startDate, activity.endDate].filter(Boolean).map(day => formatDate(day, i18n.language)).join(' – ')}</span> },
        { id: 'participants', header: t('common.participants'), accessorFn: a => a.maxParticipants || Infinity, sortingFn: 'basic',
            cell: ({ row: { original: activity } }) => <span className="text-muted small"><Users size={14} className="me-1" aria-hidden="true" />{activity.maxParticipants ? t('activityList.maxParticipants', { count: activity.maxParticipants }) : t('common.unlimited')}</span> },
        { id: 'status', header: t('common.status'), accessorFn: a => (a.active ? t('common.active') : t('activities.archived')),
            cell: ({ row: { original: activity }, getValue }) => <StatusChip domain="active" value={!!activity.active}>{getValue()}</StatusChip> },
        { id: 'actions', header: t('common.actions'), enableSorting: false, meta: { align: 'end', className: 'pe-4' },
            cell: ({ row: { original: activity } }) => (
                <RowActions actions={[
                    { key: 'view', icon: <Eye size={16} />, label: t('common.viewDetails'), textClass: 'text-primary', onClick: () => setSelectedActivityId(activity.id) },
                    { key: 'edit', icon: <Edit size={16} />, label: t('common.edit'), onClick: () => shell.openModal('activity-form', { associationId, activityId: activity.id, onSuccess: fetchActivities }) },
                    { key: 'delete', icon: <Trash2 size={16} />, label: t('common.delete'), textClass: 'text-danger', onClick: () => handleDelete(activity.id, activity.name) },
                ]} />
            ) },
    ], [t, i18n.language]);

    // --- RENDER DETAIL VIEW ---
    if (selectedActivityId) {
        return (
            <ActivityDetail
                activityId={selectedActivityId}
                shell={shell}
                onBack={() => {
                    setSelectedActivityId(null);
                    fetchActivities(); // Refresh list on back
                }}
            />
        );
    }

    const renderHeader = () => (
        <div className="ag-page-heading">
            <p className="text-muted mb-0">{t('activityList.subtitle')}</p>
            <PageToolbar actions={[
                { id: 'add', primary: true, icon: Plus, label: t('activities.addActivity'), onClick: () => shell.openModal('activity-form', { associationId, onSuccess: fetchActivities }) },
                { id: 'coupons', icon: Ticket, label: t('common.coupons'), onClick: () => shell.navigate('coupons') },
            ]} />
        </div>
    );

    // --- RENDER LIST VIEW (ACTIVITIES) ---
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
                                <Form.Control aria-label={t('activities.searchActivities')}
                                    placeholder={t('activities.searchActivities')}
                                    className="bg-light border-start-0 ps-0"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </InputGroup>
                            <ResultCount count={filteredActivities.length} total={activities.length} active={searchQuery !== ''} />
                        </div>
                    </div>
                </Card.Header>
                <Card.Body className="p-0">
                    <DataTable id="activities" caption={t('activities.activities')} columns={columns} data={filteredActivities}
                        getRowId={x => String(x.id)} loading={loading} failed={failed} onRetry={fetchActivities} initialSort={[{ id: 'name', desc: false }]} onRowClick={x => setSelectedActivityId(x.id)}
                        filtered={searchQuery !== ''} emptyText={t('common.noActivitiesFound')} onClearFilters={() => setSearchQuery('')} />
                </Card.Body>
            </Card>
        </div>
    );
};

export default ActivityList;
