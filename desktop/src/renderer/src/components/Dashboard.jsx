import React, { useEffect, useState } from 'react';
import { Card, Button, Row, Col, Spinner, Alert, Image } from 'react-bootstrap';
import { associago } from '../api';
import { useTranslation } from 'react-i18next';
import { TrendingUp, TrendingDown, Euro, Download, Calendar, Users, Activity, ArrowRight, Building } from 'lucide-react';
import { formatMoney } from '../utils/format';

const Dashboard = ({ shell, associationId }) => {
  const { t, i18n } = useTranslation();
  const [showAllActivity, setShowAllActivity] = useState(false);
  const [error, setError] = useState(null);
  const activityDestination = type => ({ PAYMENT: 'fiscal', MEMBER_NEW: 'members', EVENT: 'events' }[type] || 'activities');
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [logoUrl, setLogoUrl] = useState(null);

  useEffect(() => {
    loadDashboard();
    loadLogo();
  }, [associationId]);

  const loadDashboard = async () => {
    if (!associationId) return;

    setLoading(true);
    setError(null);
    try {
      const data = await associago.dashboard.getStats(associationId);
      setStats(data);
    } catch (error) {
      console.error("Failed to fetch dashboard data", error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const loadLogo = async () => {
      if (!associationId) return;
      try {
          const url = await associago.getLogoUrl(associationId);
          setLogoUrl(url);
      } catch (error) {
          console.error("Failed to load logo", error);
      }
  };

  if (loading) return (
    <div className="d-flex flex-column align-items-center justify-content-center py-5" style={{minHeight: '60vh'}}>
      <Spinner animation="border" variant="primary" className="mb-3" />
      <p className="text-muted">{t('dashboard.loadingDashboard')}</p>
    </div>
  );

  if (error || !stats) return <Alert variant="danger" role="alert">
    <p>{t('dashboard.loadError')}</p>
    <Button variant="outline-primary" onClick={loadDashboard}>{t('common.retry')}</Button>
  </Alert>;

  return (
    <div className="fade-in ag-dashboard">
      {/* Welcome Header */}
      <div className="ag-page-heading">
        <div className="d-flex align-items-center">
            <div className="me-3 position-relative">
                <div className="border rounded bg-light d-flex align-items-center justify-content-center overflow-hidden shadow-sm"
                     style={{width: '64px', height: '64px'}}>
                    {logoUrl ? (
                        <Image src={logoUrl} alt={t('common.associationLogo')} style={{width: '100%', height: '100%', objectFit: 'cover'}}
                               onError={() => setLogoUrl(null)} />
                    ) : (
                        <Building size={32} className="text-muted" />
                    )}
                </div>
            </div>
            <div>
                <p className="ag-dossier-name mb-0">{shell.currentAssociation?.nome || t('auditLog.area.ASSOCIATION')}</p>
            </div>
        </div>
        <div className="text-end">
            <span className="badge bg-light text-dark border px-3 py-2 rounded-pill">
                <Calendar size={14} className="me-2 text-muted" />
                {new Date().toLocaleDateString(i18n.language, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </span>
        </div>
      </div>

      {/* KPI Cards */}
      <Row className="g-4 mb-4 ag-dashboard-kpis">
        {/* Members KPI */}
        <Col md={4}>
            <Card className="border-0 shadow-sm h-100 overflow-hidden">
                <Card.Body className="position-relative">
                    <div className="d-flex justify-content-between align-items-start mb-4">
                        <div>
                            <p className="ag-kpi-label text-muted small fw-semibold mb-1">{t('dashboard.activeMembers')}</p>
                            <p className="ag-kpi-value fw-bold mb-0">{stats.members.active}</p>
                        </div>
                        <div className="bg-primary bg-opacity-10 text-primary rounded-circle p-3">
                            <Users size={24} />
                        </div>
                    </div>
                    <div className="d-flex align-items-center text-muted small">
                        <span className="text-success fw-bold me-2">+{stats.members.newThisMonth}</span>
                        {t('dashboard.newThisMonth')}
                    </div>
                    <div className="ag-kpi-link"><Button variant="link" className="p-0" onClick={() => shell.navigate('members')}>{t('nav.members')} <ArrowRight size={16} /></Button></div>
                </Card.Body>
            </Card>
        </Col>

        {/* Treasury KPI */}
        <Col md={4}>
            <Card className="border-0 shadow-sm h-100 overflow-hidden">
                <Card.Body className="position-relative">
                    <div className="d-flex justify-content-between align-items-start mb-4">
                        <div>
                            <p className="ag-kpi-label text-muted small fw-semibold mb-1">{t('dashboard.treasuryBalance')}</p>
                            <p className="ag-kpi-value fw-bold mb-0">{formatMoney(stats.treasury.balance, i18n.language)}</p>
                        </div>
                        <div className="bg-success bg-opacity-10 text-success rounded-circle p-3">
                            <Euro size={24} />
                        </div>
                    </div>
                    <div className="d-flex align-items-center text-muted small">
                        <span className="text-success fw-bold me-2">
                            <TrendingUp size={14} className="me-1"/>
                            {formatMoney(stats.treasury.incomeMonth, i18n.language, { signed: true })}
                        </span>
                        <span className="mx-2">•</span>
                        <span className="text-danger fw-bold">
                            <TrendingDown size={14} className="me-1"/>
                            {formatMoney(-stats.treasury.expenseMonth, i18n.language)}
                        </span>
                    </div>
                    <div className="ag-kpi-link"><Button variant="link" className="p-0" onClick={() => shell.navigate('fiscal')}>{t('nav.fiscal')} <ArrowRight size={16} /></Button></div>
                </Card.Body>
            </Card>
        </Col>

        {/* Events KPI */}
        <Col md={4}>
            <Card className="border-0 shadow-sm h-100 overflow-hidden">
                <Card.Body className="position-relative">
                    <div className="d-flex justify-content-between align-items-start mb-4">
                        <div>
                            <p className="ag-kpi-label text-muted small fw-semibold mb-1">{t('dashboard.upcomingEvents')}</p>
                            <p className="ag-kpi-value fw-bold mb-0">{stats.events.upcoming}</p>
                        </div>
                        <div className="bg-info bg-opacity-10 text-info rounded-circle p-3">
                            <Calendar size={24} />
                        </div>
                    </div>
                    {stats.events.nextEvent ? (
                        <div className="text-muted small text-truncate">
                            <span className="fw-bold text-dark">{t('dashboard.next')}:</span> {stats.events.nextEvent.title}
                            <br/>
                            <span>{new Date(stats.events.nextEvent.date).toLocaleDateString(i18n.language)}</span>
                        </div>
                    ) : (
                        <div className="text-muted small">{t('dashboard.noUpcomingEvents')}</div>
                    )}
                    <div className="ag-kpi-link"><Button variant="link" className="p-0" onClick={() => shell.navigate('events')}>{t('nav.events')} <ArrowRight size={16} /></Button></div>
                </Card.Body>
            </Card>
        </Col>
      </Row>

      {/* Recent Activity & Quick Actions */}
      <Row className="g-4">
        <Col lg={8}>
            <Card className="border-0 shadow-sm h-100">
                <Card.Header className="bg-white border-bottom-0 pt-4 pb-0 d-flex justify-content-between align-items-center">
                    <h2 className="h5 mb-0 fw-bold">{t('dashboard.recentActivity')}</h2>
                    <Button variant="link" className="text-decoration-none small p-0" onClick={() => setShowAllActivity(!showAllActivity)} aria-expanded={showAllActivity}>
                        {t(showAllActivity ? 'dashboard.less' : 'dashboard.viewAll')} <ArrowRight size={16} />
                    </Button>
                </Card.Header>
                <Card.Body>
                    <div className="list-group list-group-flush">
                        {(showAllActivity ? stats.recentActivity : stats.recentActivity.slice(0, 5)).map(activity => (
                            <div key={activity.id} className="ag-activity-row">
                                <div className={`rounded-circle p-2 me-3 ${
                                    activity.type === 'PAYMENT' ? 'bg-success bg-opacity-10 text-success' :
                                    activity.type === 'MEMBER_NEW' ? 'bg-primary bg-opacity-10 text-primary' :
                                    'bg-secondary bg-opacity-10 text-secondary'
                                }`}>
                                    {activity.type === 'PAYMENT' && <Euro size={18} />}
                                    {activity.type === 'MEMBER_NEW' && <Users size={18} />}
                                    {activity.type === 'EVENT' && <Calendar size={18} />}
                                </div>
                                <div className="flex-grow-1">
                                    <div className="fw-medium text-dark">{activity.description}</div>
                                    <small className="text-muted">
                                        {new Date(activity.date).toLocaleString(i18n.language, { dateStyle: 'medium', timeStyle: 'short' })}
                                    </small>
                                </div>
                                <Button variant="light" size="sm" aria-label={`${t('dashboard.open')}: ${activity.description}`} onClick={() => shell.navigate(activityDestination(activity.type))}><ArrowRight size={16} /></Button>
                            </div>
                        ))}
                        {stats.recentActivity.length === 0 && (
                            <div className="text-center py-5 text-muted">
                                <Activity size={32} className="mb-2 opacity-50" />
                                <p>{t('common.noRecentActivity')}</p>
                            </div>
                        )}
                    </div>
                </Card.Body>
            </Card>
        </Col>

        <Col lg={4}>
            <Card className="ag-quick-actions h-100">
                <Card.Body className="d-flex flex-column justify-content-center p-4">
                    <h2 className="h5 fw-bold mb-3">{t('dashboard.quickActions')}</h2>
                    <div className="d-grid gap-3">
                        <Button variant="primary" onClick={() => shell.openModal('member-form', { associationId, associationType: shell.currentAssociation?.tipo, onSuccess: loadDashboard })}>
                            <Users size={18} className="me-2" /> {t('dashboard.registerNewMember')}
                        </Button>
                        <Button variant="outline-primary" onClick={() => shell.openModal('event-form', { associationId, onSuccess: loadDashboard })}>
                            <Calendar size={18} className="me-2" /> {t('dashboard.createEvent')}
                        </Button>
                        <Button variant="outline-primary" onClick={() => shell.navigate('fiscal')}>
                            <Euro size={18} className="me-2" /> {t('dashboard.recordPayment')}
                        </Button>
                    </div>
                </Card.Body>
            </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;
