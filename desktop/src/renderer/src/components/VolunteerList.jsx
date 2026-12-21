import React, { useState, useEffect, useMemo } from 'react';
import { Card, Button, Form, InputGroup, Alert } from 'react-bootstrap';
import { Search, Plus, Filter, Edit, Trash2, UserCheck, Clock, Eye } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';
import RowActions from './common/RowActions';
import VolunteerDetail from './VolunteerDetail';
import { confirmAction } from '../feedback';

import StatusChip from './StatusChip';
import { ResultCount } from './ListStates';
import DataTable from './DataTable';
const VolunteerList = ({ associationId, shell }) => {
    const { t, i18n } = useTranslation();
    const [volunteers, setVolunteers] = useState([]);
    const [selectedId, setSelectedId] = useState(null);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        if (associationId) {
            fetchVolunteers();
        }
    }, [associationId]);

    const fetchVolunteers = async () => {
        setLoading(true);
        try {
            setError(null);
            const [data, members] = await Promise.all([associago.volunteers.getAll(), associago.members.getAll()]);
            setVolunteers(data.map(volunteer => {
                const member = members.find(m => m.id === volunteer.userId);
                return { ...volunteer, name: member ? `${member.firstName} ${member.lastName}` : `#${volunteer.userId ?? volunteer.id}`, email: member?.email };
            }));
        } catch (error) {
            console.error("Error fetching volunteers:", error);
            setError(error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleAddVolunteer = () => {
        shell.openModal('volunteer-form', { associationId, onSuccess: fetchVolunteers });
    };

    const filteredVolunteers = volunteers.filter(volunteer =>
        volunteer.name?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // Volunteers sort by name; the name opens the detail, from the keyboard too (DESIGN_BRIEF §5.7).
    const columns = useMemo(() => [
        { id: 'name', header: t('common.name'), accessorFn: v => v.name || '', meta: { className: 'ps-4' },
            cell: ({ row: { original: volunteer } }) => (
                <div className="d-flex align-items-center">
                    <div className="rounded bg-success bg-opacity-10 text-success d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{width: '40px', height: '40px'}} aria-hidden="true">
                        <UserCheck size={20} />
                    </div>
                    <div>
                        <button type="button" className="ag-cell-link" onClick={() => setSelectedId(volunteer.id)}>{volunteer.name}</button>
                        <div className="small text-muted">{volunteer.email}</div>
                    </div>
                </div>
            ) },
        { id: 'skills', header: t('volunteers.skills'), accessorFn: v => v.skills || '', cell: ({ getValue }) => getValue() || '—' },
        { id: 'hours', header: t('volunteers.hours'), accessorFn: v => Number(v.hours || 0), sortingFn: 'basic', meta: { align: 'end' },
            cell: ({ getValue }) => <span className="text-muted small"><Clock size={14} className="me-1" aria-hidden="true" />{getValue().toLocaleString(i18n.language)}h</span> },
        { id: 'status', header: t('common.status'), accessorFn: v => t(v.status === 'INACTIVE' ? 'common.inactive' : 'common.active'),
            cell: ({ row: { original: volunteer }, getValue }) => <StatusChip domain="volunteer" value={volunteer.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE'}>{getValue()}</StatusChip> },
        { id: 'actions', header: t('common.actions'), enableSorting: false, meta: { align: 'end', className: 'pe-4' },
            cell: ({ row: { original: volunteer } }) => (
                <RowActions actions={[
                    { key: 'view', icon: <Eye size={16} />, label: t('common.viewDetails'), onClick: () => setSelectedId(volunteer.id) },
                    { key: 'edit', icon: <Edit size={16} />, label: t('common.edit'), onClick: () => shell.openModal('volunteer-form', { associationId, volunteerId: volunteer.id, onSuccess: fetchVolunteers }) },
                    { key: 'delete', icon: <Trash2 size={16} />, label: t('common.delete'), textClass: 'text-danger', onClick: () => handleDelete(volunteer.id, volunteer.name) },
                ]} />
            ) },
    ], [t, i18n.language, volunteers]);

    const handleDelete = async (id, name) => {
        if (!(await confirmAction({ title: t('confirm.volunteer.title', { name: name }), message: t('confirm.cannotUndo'), confirmLabel: t('confirm.volunteer.action'), danger: true }))) return;
        try { await associago.volunteers.delete(id); await fetchVolunteers(); }
        catch (error) { setError(error.message); }
    };
    if (selectedId) return <VolunteerDetail volunteerId={selectedId} shell={shell} onBack={() => { setSelectedId(null); fetchVolunteers(); }} />;

    return (
        <div className="fade-in">
            {error && <Alert variant="danger">{error}</Alert>}
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <p className="text-muted mb-0">{t('volunteers.manageVolunteerActivities')}</p>
                </div>
                <Button variant="primary" className="d-flex align-items-center" onClick={handleAddVolunteer}>
                    <Plus size={18} className="me-2" />
                    {t('volunteers.addVolunteer')}
                </Button>
            </div>

            <Card className="border-0 shadow-sm">
                <Card.Header className="bg-white border-bottom-0 pt-4 pb-0">
                    <div className="ag-list-toolbar">
                        <div className="ag-list-search">
                            <InputGroup>
                                <InputGroup.Text className="bg-light border-end-0">
                                    <Search size={16} className="text-muted" />
                                </InputGroup.Text>
                                <Form.Control aria-label={t('volunteers.searchVolunteers')}
                                    placeholder={t('volunteers.searchVolunteers')}
                                    className="bg-light border-start-0 ps-0"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </InputGroup>
                            <ResultCount count={filteredVolunteers.length} total={volunteers.length} active={searchQuery !== ''} />
                        </div>
                    </div>
                </Card.Header>
                <Card.Body className="p-0">
                    <DataTable id="volunteers" caption={t('volunteers.volunteers')} columns={columns} data={filteredVolunteers}
                        getRowId={v => String(v.id)} loading={loading} initialSort={[{ id: 'name', desc: false }]}
                        filtered={searchQuery !== ''} emptyText={t('volunteers.noVolunteersFound')} onClearFilters={() => setSearchQuery('')} />
                </Card.Body>
            </Card>
        </div>
    );
};

export default VolunteerList;
