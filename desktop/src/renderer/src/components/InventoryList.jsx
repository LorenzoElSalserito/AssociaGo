import React, { useState, useEffect, useMemo } from 'react';
import { Card, Button, Form, InputGroup } from 'react-bootstrap';
import { Search, Plus, Edit, Trash2, Package, Eye } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';
import InventoryDetail from './InventoryDetail';
import RowActions from './common/RowActions';
import { confirmAction, notify } from '../feedback';

import StatusChip from './StatusChip';
import { ResultCount } from './ListStates';
import DataTable from './DataTable';
const InventoryList = ({ associationId, shell }) => {
    const { t, i18n } = useTranslation();
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedItemId, setSelectedItemId] = useState(null);

    useEffect(() => {
        if (associationId) {
            fetchInventory();
        }
    }, [associationId]);

    const fetchInventory = async () => {
        setLoading(true);
        setFailed(false);
        try {
            const data = await associago.inventory.getAll();
            setItems(data);
        } catch (error) {
            console.error("Error fetching inventory:", error);
            setFailed(true);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id, name) => {
        if (!(await confirmAction({ title: t('confirm.inventoryItem.title', { name: name }), message: t('confirm.cannotUndo'), confirmLabel: t('confirm.inventoryItem.action'), danger: true }))) return;
        try {
            await associago.inventory.delete(id);
            fetchInventory();
        } catch (error) {
            notify.error(t('common.errorDeletingItem'));
        }
    };

    const filteredItems = items.filter(item =>
        item.name?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // Items sort by name; the name opens the item from the keyboard too, the row stays a mouse shortcut (DESIGN_BRIEF §5.7).
    const columns = useMemo(() => [
        { id: 'name', header: t('inventory.itemName'), accessorFn: x => x.name || '', meta: { className: 'ps-4' },
            cell: ({ row: { original: item } }) => (
                <div className="d-flex align-items-center">
                    <div className="rounded bg-secondary bg-opacity-10 text-secondary d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{width: '40px', height: '40px'}} aria-hidden="true">
                        <Package size={20} />
                    </div>
                    <div>
                        <button type="button" className="ag-cell-link" onClick={() => setSelectedItemId(item.id)}>{item.name}</button>
                        <div className="small text-muted">{item.inventoryCode}</div>
                    </div>
                </div>
            ) },
        { id: 'category', header: t('common.category'), accessorFn: x => x.category || '' },
        { id: 'quantity', header: t('inventory.quantity'), accessorFn: x => Number(x.quantity || 0), sortingFn: 'basic', meta: { align: 'end' },
            cell: ({ getValue }) => getValue().toLocaleString(i18n.language) },
        { id: 'status', header: t('common.status'), accessorFn: x => (x.status ? t(`statusCode.${x.status}`, { defaultValue: x.status }) : ''),
            cell: ({ row: { original: item }, getValue }) => <StatusChip domain="item" value={item.status}>{getValue()}</StatusChip> },
        { id: 'actions', header: t('common.actions'), enableSorting: false, meta: { align: 'end', className: 'pe-4' },
            cell: ({ row: { original: item } }) => (
                <RowActions actions={[
                    { key: 'view', icon: <Eye size={16} />, label: t('common.viewDetails'), textClass: 'text-primary', onClick: () => setSelectedItemId(item.id) },
                    { key: 'edit', icon: <Edit size={16} />, label: t('common.edit'), onClick: () => shell.openModal('inventory-form', { associationId, itemId: item.id, onSuccess: fetchInventory }) },
                    { key: 'delete', icon: <Trash2 size={16} />, label: t('common.delete'), textClass: 'text-danger', onClick: () => handleDelete(item.id, item.name) },
                ]} />
            ) },
    ], [t, i18n.language]);

    // --- RENDER DETAIL VIEW ---
    if (selectedItemId) {
        return (
            <InventoryDetail
                itemId={selectedItemId}
                shell={shell}
                onBack={() => {
                    setSelectedItemId(null);
                    fetchInventory();
                }}
            />
        );
    }

    // --- RENDER LIST VIEW ---
    return (
        <div className="fade-in">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <p className="text-muted mb-0">{t('inventory.manageAssetsAndEquipment')}</p>
                </div>
                <Button variant="primary" className="d-flex align-items-center" onClick={() => shell.openModal('inventory-form', { associationId, onSuccess: fetchInventory })}>
                    <Plus size={18} className="me-2" />
                    {t('inventory.addItem')}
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
                                <Form.Control aria-label={t('inventory.searchItems')}
                                    placeholder={t('inventory.searchItems')}
                                    className="bg-light border-start-0 ps-0"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </InputGroup>
                            <ResultCount count={filteredItems.length} total={items.length} active={searchQuery !== ''} />
                        </div>
                    </div>
                </Card.Header>
                <Card.Body className="p-0">
                    <DataTable id="inventory" caption={t('inventory.inventory')} columns={columns} data={filteredItems}
                        getRowId={x => String(x.id)} loading={loading} failed={failed} onRetry={fetchInventory} initialSort={[{ id: 'name', desc: false }]} onRowClick={x => setSelectedItemId(x.id)}
                        filtered={searchQuery !== ''} emptyText={t('inventory.noItemsFound')} onClearFilters={() => setSearchQuery('')} />
                </Card.Body>
            </Card>
        </div>
    );
};

export default InventoryList;
