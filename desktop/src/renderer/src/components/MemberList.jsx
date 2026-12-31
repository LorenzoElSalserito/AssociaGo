import React, { useState, useEffect, useMemo } from 'react';
import { Card, Button, Form, InputGroup, Badge, Alert } from 'react-bootstrap';
import { Search, Plus, Edit, UserMinus, UserCheck, RefreshCw, AlertTriangle, BookOpen, ListChecks, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { associago } from '../api';
import { canRead } from '../access';
import MemberDataTransfer from './MemberDataTransfer';
import { formatRoles } from '../utils/memberRoles';
import { translateMemberStatus } from '../utils/enumTranslations';
import RowActions from './common/RowActions';
import PrivacyNoticeModal from './PrivacyNoticeModal';
import { privacyAcknowledgedAt } from '../utils/privacyNotice';
import { confirmAction, notify } from '../feedback';

import StatusChip from './StatusChip';
import PageToolbar from './PageToolbar';
import { ResultCount } from './ListStates';
import DataTable from './DataTable';
import { localDay } from '../utils/localDate';
const EXIT_STATUSES = ['RESIGNED', 'EXCLUDED', 'DECEASED'];

const MemberList = ({ associationId, shell }) => {
    const { t, i18n } = useTranslation();
    const [members, setMembers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [showImport, setShowImport] = useState(false);
    const [medicalAlerts, setMedicalAlerts] = useState({ expiring: [], expired: [] });
    const [openReviews, setOpenReviews] = useState(0);
    const [showLeft, setShowLeft] = useState(false);
    // First visit of the registry for this association: the privacy duty is the user's (disclaimer).
    const [privacyPrompt, setPrivacyPrompt] = useState(false);

    const isASD = shell?.currentAssociation?.tipo === 'ASD';

    useEffect(() => {
        if (associationId) {
            fetchMembers();
            if (isASD && canRead(shell?.currentUser?.role, 'MEDICAL')) fetchMedicalAlerts();
            associago.dataReview.count().then(r => setOpenReviews(r?.open || 0)).catch(() => setOpenReviews(0));
            setPrivacyPrompt(!privacyAcknowledgedAt(associationId));
        }
    }, [associationId]);

    useEffect(() => {
        const target = shell?.navTarget;
        if (target?.page === 'members' && target.membershipId) {
            shell.clearNavTarget();
            shell.openModal('member-form', { associationId, associationType: shell?.currentAssociation?.tipo, memberId: target.membershipId, onSuccess: fetchMembers });
        }
    }, [shell?.navTarget]);

    const fetchMembers = async () => {
        setLoading(true);
        setFailed(false);
        try {
            // Use memberships endpoint to get UserAssociation data which includes User details
            const data = await associago.memberships.getByAssociation(associationId);
            setMembers(data);
        } catch (error) {
            console.error("Error fetching members:", error);
            setFailed(true);
        } finally {
            setLoading(false);
        }
    };

    // Members leave, they are not deleted: the register keeps them with the exit date (ADR-015).
    const handleCease = (member) => shell.openModal('cease-membership', {
        membership: member, title: t('cease.title'), onSuccess: fetchMembers,
    });

    const handleReinstate = async (member) => {
        if (!(await confirmAction({ title: t('confirm.reinstate.title', { name: `${member.user?.firstName} ${member.user?.lastName}` }), message: t('cease.reinstateConfirm', { name: `${member.user?.firstName} ${member.user?.lastName}` }), confirmLabel: t('confirm.reinstate.action') }))) return;
        try {
            await associago.memberships.reinstate(member.id);
            fetchMembers();
        } catch (error) {
            notify.error(error.message);
        }
    };

    const handleRenew = async (memberId, name) => {
        if (!(await confirmAction({ title: t('confirm.renew.title', { name }), confirmLabel: t('confirm.renew.action') }))) return;

        try {
            const nextYear = new Date();
            nextYear.setFullYear(nextYear.getFullYear() + 1);
            const newExpirationDate = localDay(nextYear);

            await associago.memberships.renew(memberId, newExpirationDate);
            fetchMembers();
            notify.success(t("members.membershipRenewedSuccessfully"));
        } catch (error) {
            console.error("Error renewing membership:", error);
            notify.error(t("members.errorRenewingMembership"));
        }
    };

    const fetchMedicalAlerts = async () => {
        try {
            const [expiring, expired] = await Promise.all([
                associago.medicalCertificates.getExpiring(associationId, 30),
                associago.medicalCertificates.getExpired(associationId)
            ]);
            setMedicalAlerts({ expiring: expiring || [], expired: expired || [] });
        } catch (e) { console.error('Error fetching medical alerts:', e); notify.error(t('list.loadError')); }
    };

    const getMedicalBadge = (memberId) => {
        if (!isASD) return null;
        const userId = members.find(m => m.id === memberId)?.user?.id;
        if (!userId) return null;
        if (medicalAlerts.expired.some(c => c.userId === userId)) {
            return <Badge bg="danger" className="ms-2 fw-normal" title={t('members.medicalCertificateExpired')}>{t('members.certExpired')}</Badge>;
        }
        if (medicalAlerts.expiring.some(c => c.userId === userId)) {
            return <Badge bg="warning" text="dark" className="ms-2 fw-normal" title={t('members.medicalCertificateExpiringSoon')}>{t('members.certExpiring')}</Badge>;
        }
        return null;
    };

    const leftCount = members.filter(member => EXIT_STATUSES.includes(member.status)).length;
    const filteredMembers = members.filter(member => showLeft || !EXIT_STATUSES.includes(member.status)).filter(member =>
        member.user?.firstName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        member.user?.lastName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        member.user?.email?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const fullName = (member) => `${member.user?.firstName || ''} ${member.user?.lastName || ''}`.trim();
    const openMember = (member) => shell.openModal('member-form', { associationId, associationType: shell?.currentAssociation?.tipo, memberId: member.id, onSuccess: fetchMembers });

    // Members sort by surname by default (DESIGN_BRIEF §5.7); the name itself opens the member, from the keyboard too.
    const columns = useMemo(() => [
        { id: 'name', header: t('common.name'), accessorFn: m => `${m.user?.lastName || ''} ${m.user?.firstName || ''}`, meta: { className: 'ps-4' },
            cell: ({ row: { original: member } }) => (
                <div className="d-flex align-items-center">
                    <div className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{width: '36px', height: '36px', fontSize: '0.9rem'}} aria-hidden="true">
                        {member.user?.firstName?.[0]}{member.user?.lastName?.[0]}
                    </div>
                    <div>
                        <div><button type="button" className="ag-cell-link" onClick={() => openMember(member)}>{fullName(member)}</button>{getMedicalBadge(member.id)}</div>
                        <div className="small text-muted">{member.user?.taxCode}</div>
                    </div>
                </div>
            ) },
        { id: 'email', header: t('common.email'), accessorFn: m => m.user?.email || '', cell: ({ getValue }) => <span className="text-muted">{getValue()}</span> },
        { id: 'status', header: t('common.status'), accessorFn: m => translateMemberStatus(m.status || 'ACTIVE', t),
            cell: ({ row: { original: member }, getValue }) => <StatusChip domain="member" value={member.status || 'ACTIVE'}>{getValue()}</StatusChip> },
        { id: 'expiration', header: t('members.expiration'), accessorFn: m => m.expirationDate || '',
            cell: ({ getValue }) => <span className="text-muted small">{getValue() ? new Date(getValue()).toLocaleDateString(i18n.language) : '-'}</span> },
        { id: 'role', header: t('common.role'), accessorFn: m => formatRoles(m.role, t) },
        { id: 'actions', header: t('common.actions'), enableSorting: false, meta: { align: 'end', className: 'pe-4' },
            cell: ({ row: { original: member } }) => (
                <RowActions actions={[
                    ...(EXIT_STATUSES.includes(member.status) ? [] : [{
                        key: 'renew', icon: <RefreshCw size={16} />, label: t('members.renewMembership'), textClass: 'text-success',
                        onClick: () => handleRenew(member.id, fullName(member)),
                    }]),
                    { key: 'edit', icon: <Edit size={16} />, label: t('common.edit'), onClick: () => openMember(member) },
                    EXIT_STATUSES.includes(member.status)
                        ? { key: 'reinstate', icon: <UserCheck size={16} />, label: t('cease.reinstate'), onClick: () => handleReinstate(member) }
                        : { key: 'cease', icon: <UserMinus size={16} />, label: t('cease.action'), textClass: 'text-danger', onClick: () => handleCease(member) },
                ]} />
            ) },
    ], [t, i18n.language, members, medicalAlerts]);

    return (
        <div className="fade-in">
            <div className="ag-page-heading">
                <p className="text-muted mb-0">{t('members.manageAssociationMembers')}</p>
                <PageToolbar actions={[
                    { id: 'add', primary: true, icon: Plus, label: t('members.addMember'),
                        onClick: () => shell.openModal('member-form', { associationId, associationType: shell?.currentAssociation?.tipo, onSuccess: fetchMembers }) },
                    { id: 'register', icon: BookOpen, label: t('register.open'), onClick: () => shell.navigate('register') },
                    { id: 'privacy', icon: ShieldCheck, label: t('privacyNotice.open'), onClick: () => setPrivacyPrompt(true), testId: 'privacy-notice-open' },
                ]} />
            </div>

            <PrivacyNoticeModal show={privacyPrompt} associationId={associationId}
                onAcknowledge={() => setPrivacyPrompt(false)}
                onClose={privacyAcknowledgedAt(associationId) ? () => setPrivacyPrompt(false) : undefined} />

            {openReviews > 0 && (
                <Alert variant="info" className="d-flex flex-wrap align-items-center gap-2 shadow-sm mb-3" data-testid="data-review-banner">
                    <ListChecks size={18} aria-hidden="true" />
                    <span className="me-auto">{t('dataReview.banner', { count: openReviews })}</span>
                    <Button size="sm" variant="primary" onClick={() => shell.navigate('data-review')}>{t('dataReview.start')}</Button>
                </Alert>
            )}

            {isASD && (medicalAlerts.expired.length > 0 || medicalAlerts.expiring.length > 0) && (
                <Alert variant="warning" className="d-flex align-items-center gap-2 shadow-sm mb-3">
                    <AlertTriangle size={18} />
                    <div>
                        {medicalAlerts.expired.length > 0 && (
                            <span className="fw-bold text-danger">{medicalAlerts.expired.length} {t('members.expiredMedicalCertificates')}</span>
                        )}
                        {medicalAlerts.expired.length > 0 && medicalAlerts.expiring.length > 0 && ' — '}
                        {medicalAlerts.expiring.length > 0 && (
                            <span className="fw-bold text-warning">{medicalAlerts.expiring.length} {t('members.expiringWithin30Days')}</span>
                        )}
                    </div>
                </Alert>
            )}

            {showImport && (
                <div className="mb-4">
                    <MemberDataTransfer associationId={associationId} onImported={fetchMembers} />
                </div>
            )}

            <Card className="border-0 shadow-sm">
                <Card.Header className="bg-white border-bottom-0 pt-4 pb-0">
                    <div className="ag-list-toolbar">
                        <div className="ag-list-search">
                            <InputGroup>
                                <InputGroup.Text className="bg-light border-end-0">
                                    <Search size={16} className="text-muted" />
                                </InputGroup.Text>
                                <Form.Control aria-label={t('members.searchMembers')}
                                    placeholder={t('members.searchMembers')}
                                    className="bg-light border-start-0 ps-0"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </InputGroup>
                            <ResultCount count={filteredMembers.length} total={members.length} active={searchQuery !== ''} />
                        </div>
                        <div className="d-flex flex-wrap align-items-center gap-3">
                            {leftCount > 0 && (
                                <Form.Check type="switch" id="members-show-left" checked={showLeft}
                                    onChange={e => setShowLeft(e.target.checked)}
                                    label={t('cease.showLeft', { count: leftCount })} />
                            )}
                            <Button variant="outline-primary" onClick={() => setShowImport((current) => !current)}>
                                {showImport ? t('dataTransfer.hide') : t('dataTransfer.show')}
                            </Button>
                        </div>
                    </div>
                </Card.Header>
                <Card.Body className="p-0">
                    <DataTable id="members" caption={t('members.manageAssociationMembers')} columns={columns} data={filteredMembers}
                        getRowId={member => String(member.id)} loading={loading} failed={failed} onRetry={fetchMembers} initialSort={[{ id: 'name', desc: false }]}
                        filtered={searchQuery !== ''} emptyText={t('members.noMembersFound')} onClearFilters={() => setSearchQuery('')} />
                </Card.Body>
            </Card>
        </div>
    );
};

export default MemberList;
