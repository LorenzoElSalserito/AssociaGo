import React, { useState, useEffect, useMemo } from 'react';
import { Card, Button } from 'react-bootstrap';
import { Plus, Edit, Trash2, Tag } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';
import CouponForm from './CouponForm'; // Import the form component
import RowActions from './common/RowActions';
import { confirmAction, notify } from '../feedback';
import { formatMoney } from '../utils/format';
import { couponAppliesTo } from '../utils/coupons';

import StatusChip from './StatusChip';
import DataTable from './DataTable';
const CouponList = ({ associationId, shell }) => {
    const { t, i18n } = useTranslation();
    const [coupons, setCoupons] = useState([]);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [selectedCoupon, setSelectedCoupon] = useState(null);
    // Coupons valid for one activity or event, when opened from its page ("Valid coupons").
    const [scope, setScope] = useState(null);
    // The button that led here, or "Show all", disappears: focus goes to the page title instead of being lost.
    // The view title is the h1 of the command bar (suite §Shell §2.2).
    const focusHeading = () => requestAnimationFrame(() => document.querySelector('.top-header h1')?.focus());

    useEffect(() => {
        const target = shell?.navTarget;
        if (target?.page === 'coupons' && (target.activityId || target.eventId)) {
            setScope({ activityId: target.activityId, eventId: target.eventId, name: target.name });
            shell.clearNavTarget();
            focusHeading();
        }
    }, [shell?.navTarget]);

    useEffect(() => {
        if (associationId) {
            fetchCoupons();
        }
    }, [associationId]);

    const fetchCoupons = async () => {
        setLoading(true);
        setFailed(false);
        try {
            const data = await associago.coupons.getByAssociation(associationId);
            setCoupons(data);
        } catch (error) {
            console.error("Error fetching coupons:", error);
            setFailed(true);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id, name) => {
        if (!(await confirmAction({ title: t('confirm.coupon.title', { name: name }), message: t('confirm.cannotUndo'), confirmLabel: t('confirm.coupon.action'), danger: true }))) return;
        try {
            await associago.coupons.delete(id);
            fetchCoupons();
        } catch (error) {
            notify.error(t('coupons.errorDeletingCoupon'));
        }
    };

    const handleEdit = (coupon) => {
        setSelectedCoupon(coupon);
        setShowForm(true);
    };

    const handleCreate = () => {
        setSelectedCoupon(null);
        setShowForm(true);
    };

    const handleFormSuccess = () => {
        setShowForm(false);
        fetchCoupons();
    };

    const shown = scope ? coupons.filter(coupon => couponAppliesTo(coupon, scope)) : coupons;

    // Coupons sort by code; the code opens the coupon from the keyboard too (DESIGN_BRIEF §5.7).
    const columns = useMemo(() => [
        { id: 'code', header: t('coupons.code'), accessorFn: c => c.code || '', meta: { className: 'ps-4' },
            cell: ({ row: { original: coupon } }) => (
                <span className="d-inline-flex align-items-center"><Tag size={16} className="me-2 text-primary" aria-hidden="true" />
                    <button type="button" className="ag-cell-link" onClick={() => handleEdit(coupon)}>{coupon.code}</button></span>
            ) },
        { id: 'discount', header: t('coupons.discount'), accessorFn: c => Number(c.discountValue || 0), sortingFn: 'basic',
            cell: ({ row: { original: coupon } }) => (
                <>
                    {coupon.discountType === 'PERCENTAGE' ? `${coupon.discountValue}%` : formatMoney(coupon.discountValue, i18n.language)}
                    {coupon.minAmount > 0 && <div className="small text-muted">{t('couponList.minAmount', { amount: coupon.minAmount })}</div>}
                </>
            ) },
        { id: 'validity', header: t('coupons.validity'), accessorFn: c => c.startDate || '',
            cell: ({ row: { original: coupon } }) => <span className="small text-muted">{coupon.startDate} - {coupon.endDate || '∞'}</span> },
        { id: 'uses', header: t('coupons.uses'), accessorFn: c => Number(c.currentUses || 0), sortingFn: 'basic', meta: { align: 'end' },
            cell: ({ row: { original: coupon } }) => `${coupon.currentUses} / ${coupon.maxUses > 0 ? coupon.maxUses : '∞'}` },
        { id: 'status', header: t('common.status'), accessorFn: c => (c.isActive ? t('common.active') : t('common.inactive')),
            cell: ({ row: { original: coupon }, getValue }) => <StatusChip domain="active" value={!!coupon.isActive}>{getValue()}</StatusChip> },
        { id: 'actions', header: t('common.actions'), enableSorting: false, meta: { align: 'end', className: 'pe-4' },
            cell: ({ row: { original: coupon } }) => (
                <RowActions actions={[
                    { key: 'edit', icon: <Edit size={16} />, label: t('common.edit'), onClick: () => handleEdit(coupon) },
                    { key: 'delete', icon: <Trash2 size={16} />, label: t('common.delete'), textClass: 'text-danger', onClick: () => handleDelete(coupon.id, coupon.code) },
                ]} />
            ) },
    ], [t, i18n.language]);

    if (showForm) {
        return (
            <Card className="border-0 shadow-sm">
                <Card.Header className="bg-white border-bottom-0 pt-4 pb-0">
                    <h2 className="h5 mb-0">{selectedCoupon ? t('coupons.editCoupon') : t('coupons.newCoupon')}</h2>
                </Card.Header>
                <Card.Body>
                    <CouponForm
                        associationId={associationId}
                        coupon={selectedCoupon}
                        onSuccess={handleFormSuccess}
                        onCancel={() => setShowForm(false)}
                    />
                </Card.Body>
            </Card>
        );
    }

    return (
        <div className="fade-in">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <p className="text-muted mb-0">{t('coupons.manageDiscountCoupons')}</p>
                </div>
                <Button variant="primary" className="d-flex align-items-center" onClick={handleCreate}>
                    <Plus size={18} className="me-2" />
                    {t('coupons.addCoupon')}
                </Button>
            </div>

            {scope && (
                <div className="ag-scope-banner d-flex align-items-center flex-wrap gap-2 mb-3" role="status">
                    <span>{t(scope.activityId ? 'couponList.applicableToActivity' : 'couponList.applicableToEvent', { name: scope.name })}</span>
                    <Button variant="link" className="p-0" onClick={() => { setScope(null); focusHeading(); }}>{t('couponList.showAll')}</Button>
                </div>
            )}

            <Card className="border-0 shadow-sm">
                <Card.Body className="p-0">
                    <DataTable id="coupons" caption={t('coupons.manageDiscountCoupons')} columns={columns} data={shown}
                        getRowId={c => String(c.id)} loading={loading} failed={failed} onRetry={fetchCoupons} initialSort={[{ id: 'code', desc: false }]}
                        emptyText={scope ? t('couponList.noneApplicable') : t('coupons.noCouponsFound')} />
                </Card.Body>
            </Card>
        </div>
    );
};

export default CouponList;
