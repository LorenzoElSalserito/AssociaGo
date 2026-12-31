import React, { useState, useEffect, useMemo } from 'react';
import { Card, Button, Form, InputGroup } from 'react-bootstrap';
import { Search, Plus, Edit, Trash2, FileText, Users, Eye } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';
import AssemblyDetail from './AssemblyDetail';
import RowActions from './common/RowActions';
import { confirmAction, notify } from '../feedback';

import StatusChip from './StatusChip';
import { statusLabel } from '../utils/status.js';
import { ResultCount } from './ListStates';
import DataTable from './DataTable';
const AssemblyList = ({ associationId, shell }) => {
    const { t, i18n } = useTranslation();
    const [assemblies, setAssemblies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedAssemblyId, setSelectedAssemblyId] = useState(null);

    useEffect(() => {
        if (associationId) {
            fetchAssemblies();
        }
    }, [associationId]);

    const fetchAssemblies = async () => {
        setLoading(true);
        setFailed(false);
        try {
            const data = await associago.assemblies.getAll();
            setAssemblies(data);
        } catch (error) {
            console.error("Error fetching assemblies:", error);
            setFailed(true);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id, name) => {
        if (!(await confirmAction({ title: t('confirm.assembly.title', { name: name }), message: t('confirm.cannotUndo'), confirmLabel: t('confirm.assembly.action'), danger: true }))) return;
        try {
            await associago.assemblies.delete(id);
            fetchAssemblies();
        } catch (error) {
            notify.error(t('assemblies.errorDeletingAssembly'));
        }
    };

    const filteredAssemblies = assemblies.filter(assembly =>
        assembly.title?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // Sorted by title; the title opens the detail from the keyboard too, the row stays a mouse shortcut (DESIGN_BRIEF §5.7).
    const columns = useMemo(() => [
        { id: 'name', header: t('common.title'), accessorFn: x => x.title || '', meta: { className: 'ps-4' },
            cell: ({ row: { original: assembly } }) => (
                <div className="d-flex align-items-center">
                    <div className="rounded bg-info bg-opacity-10 text-info d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{width: '40px', height: '40px'}} aria-hidden="true">
                        <FileText size={20} />
                    </div>
                    <div>
                        <button type="button" className="ag-cell-link" onClick={() => setSelectedAssemblyId(assembly.id)}>{assembly.title}</button>
                        <div className="small text-muted">{assembly.type ? t(`statusCode.${assembly.type}`, { defaultValue: assembly.type }) : ""}</div>
                    </div>
                </div>
            ) },
        { id: 'date', header: t('common.date'), accessorFn: a => a.date || '',
            cell: ({ getValue }) => getValue() ? <span className="text-muted small">{new Date(getValue()).toLocaleDateString(i18n.language)} {new Date(getValue()).toLocaleTimeString(i18n.language, {hour: '2-digit', minute:'2-digit'})}</span> : '-' },
        { id: 'quorum', header: t('assemblies.quorum'), accessorFn: a => Number(a.firstCallQuorum || 0), sortingFn: 'basic', meta: { align: 'end' },
            cell: ({ row: { original: assembly } }) => <span className="text-muted small"><Users size={14} className="me-1" aria-hidden="true" />{assembly.firstCallQuorum ? `${assembly.firstCallQuorum}%` : '-'}</span> },
        { id: 'status', header: t('common.status'), accessorFn: a => statusLabel('assembly', a.status, t),
            cell: ({ row: { original: assembly }, getValue }) => <StatusChip domain="assembly" value={assembly.status}>{getValue()}</StatusChip> },
        { id: 'actions', header: t('common.actions'), enableSorting: false, meta: { align: 'end', className: 'pe-4' },
            cell: ({ row: { original: assembly } }) => (
                <RowActions actions={[
                    { key: 'view', icon: <Eye size={16} />, label: t('common.viewDetails'), textClass: 'text-primary', onClick: () => setSelectedAssemblyId(assembly.id) },
                    { key: 'edit', icon: <Edit size={16} />, label: t('common.edit'), onClick: () => shell.openModal('assembly-form', { associationId, assemblyId: assembly.id, onSuccess: fetchAssemblies }) },
                    { key: 'delete', icon: <Trash2 size={16} />, label: t('common.delete'), textClass: 'text-danger', onClick: () => handleDelete(assembly.id, assembly.title) },
                ]} />
            ) },
    ], [t, i18n.language]);

    // --- RENDER DETAIL VIEW ---
    if (selectedAssemblyId) {
        return (
            <AssemblyDetail
                assemblyId={selectedAssemblyId}
                shell={shell}
                onBack={() => {
                    setSelectedAssemblyId(null);
                    fetchAssemblies();
                }}
            />
        );
    }

    // --- RENDER LIST VIEW ---
    return (
        <div className="fade-in">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <p className="text-muted mb-0">{t('assemblies.manageOfficialAssemblies')}</p>
                </div>
                <Button variant="primary" className="d-flex align-items-center" onClick={() => shell.openModal('assembly-form', { associationId, onSuccess: fetchAssemblies })}>
                    <Plus size={18} className="me-2" />
                    {t('assemblies.newAssembly')}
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
                                <Form.Control aria-label={t('assemblies.searchAssemblies')}
                                    placeholder={t('assemblies.searchAssemblies')}
                                    className="bg-light border-start-0 ps-0"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </InputGroup>
                            <ResultCount count={filteredAssemblies.length} total={assemblies.length} active={searchQuery !== ''} />
                        </div>
                    </div>
                </Card.Header>
                <Card.Body className="p-0">
                    <DataTable id="assemblies" caption={t('assemblies.assemblies')} columns={columns} data={filteredAssemblies}
                        getRowId={x => String(x.id)} loading={loading} failed={failed} onRetry={fetchAssemblies} initialSort={[{ id: 'date', desc: true }]} onRowClick={x => setSelectedAssemblyId(x.id)}
                        filtered={searchQuery !== ''} emptyText={t('assemblies.noAssembliesFound')} onClearFilters={() => setSearchQuery('')} />
                </Card.Body>
            </Card>
        </div>
    );
};

export default AssemblyList;
