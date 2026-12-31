import React, { useState, useEffect } from 'react';
import { Card, Button, Form, Row, Col, Alert, Spinner, Nav, Image, Badge } from 'react-bootstrap';
import { associago } from '../api';
import { useTranslation } from 'react-i18next';
import { AVAILABLE_LANGUAGES, languageCode } from '../languages';
import { applyLanguage } from '../i18n';
import { Save, Database, Download, Globe, Moon, Sun, Building, Upload, Edit, X, FileText, CreditCard, Plus, Trash2, Bug, PenTool, Heart, ExternalLink } from 'lucide-react';
import MemberDataTransfer from './MemberDataTransfer';
import PaymentMethodForm from './PaymentMethodForm';
import AssociationRegistryPanel from './AssociationRegistryPanel';
import SignaturePanel from './SignaturePanel';
import AuditLogPanel from './AuditLogPanel';
import DocumentRegisterPanel from './DocumentRegisterPanel';
import { History } from 'lucide-react';
import RowActions from './common/RowActions';
import { DONATION_URL } from '../support';
import PrivacyNoticeModal from './PrivacyNoticeModal';
import DatabaseRestorePanel from './DatabaseRestorePanel';
import BackupSchedulePanel from './BackupSchedulePanel';
import RemoteStoragePanel from './RemoteStoragePanel';
import PrivacyRequestsPanel from './PrivacyRequestsPanel';
import RetentionPanel from './RetentionPanel';
import MyAccountPanel from './MyAccountPanel';
import UsersPanel from './UsersPanel';
import SuitePanel from './SuitePanel';
import AssistantsPanel from './AssistantsPanel';
import { canRead, canWrite } from '../access';
import { Bot, KeyRound, Link2, Users } from 'lucide-react';
import { confirmAction, notify } from '../feedback';
import RequiredLegend from './RequiredLegend';
import { formatMoney } from '../utils/format';

import DateField from './DateField';
import StatusChip from './StatusChip';
import { ZOOM_LEVELS } from '../zoom';
import { LoadErrorState } from './ListStates';
import { askToLeave, hasUnsavedForm, useUnsavedChanges, useUnsavedForm } from '../utils/unsavedForms';
const SettingsDashboard = ({ shell }) => {
  const { t, i18n } = useTranslation();

  const role = shell.currentUser?.role;
  // What the role may open (the backend refuses the rest anyway): users, database and suite to administrators only.
  const system = canRead(role, 'SYSTEM');
  const tabAllowed = (tab) => ({ users: canRead(role, 'ACCOUNTS'), database: system, suite: system, audit: canRead(role, 'AUDIT') }[tab] ?? true);
  const [activeTab, setActiveTab] = useState(() => {
    const wanted = shell.navTarget?.page === 'settings' ? shell.navTarget.tab : null;
    return wanted && tabAllowed(wanted) ? wanted : 'association';
  });
  const [isEditing, setIsEditing] = useState(false);
  const { form: profileForm, onInput: onProfileInput } = useUnsavedForm(isEditing);
  const [appVersion, setAppVersion] = useState(''); // Loaded from Electron
  const [backendVersion, setBackendVersion] = useState('');

  // Profile State
  const [profile, setProfile] = useState({
    nome: '', email: '', tipo: 'APS', codice_fiscale: '',
    descrizione: '', indirizzo: '', citta: '', provincia: '', cap: '',
    telefono: '', partita_iva: '',
    presidente: '', vice_presidente: '', segretario: '', tesoriere: '',
    numero_tesseramento: 'YYYY-####', quota_associativa_base: 0,
    statuto_path: '', regolamento_path: '', data_fondazione: ''
  });

  // Database State
  const [dbConfig, setDbConfig] = useState({
    useRemoteDb: false, dbType: 'sqlite', dbHost: '', dbPort: 3306,
    dbName: '', dbUser: '', dbPassword: '', dbSsl: false
  });
  const [savedDbConfig, setSavedDbConfig] = useState(dbConfig);
  const databaseForm = useUnsavedChanges(dbConfig !== savedDbConfig);
  const [logoUrl, setLogoUrl] = useState(null);

  // Finance State
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState(null);

  // General State
  const [loading, setLoading] = useState(false);
  // Without what is saved there is no form: saving empty fields would erase it.
  const [loadFailed, setLoadFailed] = useState(false);
  const [message, setMessage] = useState(null);
  // A remote database puts the registry on someone else's server: the privacy duty is restated every time.
  const [privacyPrompt, setPrivacyPrompt] = useState(false);
  const [backupPath, setBackupPath] = useState(null);

  const [localTheme, setLocalTheme] = useState('light');
  const currentTheme = shell?.theme || localTheme;
  const setTheme = shell?.setTheme || setLocalTheme;

  // Read once per association, not at every tab: what is being written in the profile or in the database settings stays.
  useEffect(() => {
    if (shell.currentAssociationId) loadData();
    if (window.api && window.api.getAppVersion) {
        window.api.getAppVersion().then(v => setAppVersion(v));
    }
    associago.getBackendInfo().then(info => {
        if (info?.version) setBackendVersion(info.version);
    }).catch(() => {});
  }, [shell.currentAssociationId]);

  useEffect(() => {
    if (shell.currentAssociationId && activeTab === 'finance') loadPaymentMethods();
  }, [shell.currentAssociationId, activeTab]);

  const loadData = async ({ database = system } = {}) => {
    setLoading(true);
    setLoadFailed(false);
    try {
      const assocData = await associago.getAssociationProfile(shell.currentAssociationId);
      if (assocData) {
        setProfile({
            nome: assocData.name || '',
            email: assocData.email || '',
            tipo: assocData.type || 'APS',
            codice_fiscale: assocData.taxCode || '',
            descrizione: assocData.description || '',
            indirizzo: assocData.address || '',
            citta: assocData.city || '',
            provincia: assocData.province || '',
            cap: assocData.zipCode || '',
            telefono: assocData.phone || '',
            partita_iva: assocData.vatNumber || '',
            presidente: assocData.president || '',
            vice_presidente: assocData.vicePresident || '',
            segretario: assocData.secretary || '',
            tesoriere: assocData.treasurer || '',
            numero_tesseramento: assocData.membershipNumberFormat || 'YYYY-####',
            quota_associativa_base: assocData.baseMembershipFee || 0,
            statuto_path: assocData.statutePath || '',
            regolamento_path: assocData.regulationPath || '',
            data_fondazione: assocData.foundationDate || ''
        });
        if (database) {
            const config = await associago.database.get();
            setDbConfig(config);
            setSavedDbConfig(config);
        }
        setLogoUrl(await associago.getLogoUrl(shell.currentAssociationId));
      }
    } catch (error) {
      console.error("Error loading settings:", error);
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  };

  const loadPaymentMethods = async () => {
      try {
          const methods = await associago.paymentMethods.getAll(shell.currentAssociationId);
          setPaymentMethods(methods);
      } catch (error) {
          console.error("Error loading payment methods:", error);
          notify.error(t('list.loadError'));
      }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const updateData = {
          name: profile.nome,
          email: profile.email,
          type: profile.tipo,
          taxCode: profile.codice_fiscale,
          description: profile.descrizione,
          address: profile.indirizzo,
          city: profile.citta,
          province: profile.provincia,
          zipCode: profile.cap,
          phone: profile.telefono,
          vatNumber: profile.partita_iva,
          president: profile.presidente,
          vicePresident: profile.vice_presidente,
          secretary: profile.segretario,
          treasurer: profile.tesoriere,
          membershipNumberFormat: profile.numero_tesseramento,
          baseMembershipFee: profile.quota_associativa_base,
          statutePath: profile.statuto_path,
          regulationPath: profile.regolamento_path,
          foundationDate: profile.data_fondazione || null
      };

      await associago.updateAssociationProfile(shell.currentAssociationId, updateData);

      // Update local storage cache for login screen consistency
      associago.updateKnownAssociation(shell.currentAssociationId, {
          nome: profile.nome,
          email: profile.email,
          tipo: profile.tipo
      });

      setMessage({ type: 'success', text: t('settings.associationProfileUpdatedSuccessfully') });
      setIsEditing(false);
    } catch (error) {
      setMessage({ type: 'error', text: error.message });
    } finally {
      setLoading(false);
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setLoading(true);
    try {
        await associago.uploadLogo(shell.currentAssociationId, file);
        const newUrl = await associago.getLogoUrl(shell.currentAssociationId);
        setLogoUrl(newUrl);
        setMessage({ type: 'success', text: t('settings.logoUploadedSuccessfully') });
    } catch (error) {
        setMessage({ type: 'error', text: t('settings.failedToUploadLogo') });
    } finally {
        setLoading(false);
    }
  };

  const handleBackup = async () => {
    setLoading(true);
    try {
      setBackupPath(null);
      setMessage(null);
      const backup = await associago.createBackup();
      setBackupPath(backup.path);
      setMessage({ type: 'success', text: t('settings.backupCreatedSuccessfully') });
    } catch (error) {
      setMessage({ type: 'error', text: error.message });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteMethod = async (id, name) => {
      if (!(await confirmAction({ title: t('confirm.paymentMethod.title', { name: name }), message: t('confirm.cannotUndo'), confirmLabel: t('confirm.paymentMethod.action'), danger: true }))) return;
      try {
          await associago.paymentMethods.delete(id);
          loadPaymentMethods();
      } catch (error) {
          notify.error(t('settings.errorDeletingPaymentMethod'));
      }
  };

  const handleReportBug = () => {
      const subject = encodeURIComponent(t('bugReport.subject'));
      const body = encodeURIComponent(t('bugReport.body', { version: appVersion }));
      window.location.href = `mailto:commercial.lorenzodm@gmail.com?subject=${subject}&body=${body}`;
  };

  const handleSavePreferences = () => {
      if (shell.savePreferences) {
          shell.savePreferences();
      }
  };

  // What was typed in the database form and not saved stays.
  const readAgain = () => loadData({ database: system && dbConfig === savedDbConfig });

  const renderAssociationTab = () => loadFailed ? <LoadErrorState onRetry={readAgain} /> : (
    <Form onSubmit={handleSaveProfile} onInput={onProfileInput}>
        <RequiredLegend />
        <div className="d-flex justify-content-end mb-3">
            {!isEditing ? (
                <Button variant="outline-primary" onClick={() => setIsEditing(true)}>
                    <Edit size={16} className="me-2" /> {t('settings.editProfile')}
                </Button>
            ) : (
                <div className="d-flex gap-2">
                    <Button variant="outline-secondary" onClick={() => { setIsEditing(false); loadData({ database: false }); }}>
                        <X size={16} className="me-2" /> {t('common.cancel')}
                    </Button>
                    <Button variant="primary" type="submit" disabled={loading}>
                        {loading ? <Spinner as="span" animation="border" size="sm" className="me-2" /> : <Save size={16} className="me-2" />}
                        {t('common.saveChanges')}
                    </Button>
                </div>
            )}
        </div>

        <Row className="g-4">
            {/* Logo Section */}
            <Col md={12} className="mb-4">
                <div className="d-flex align-items-center">
                    <div className="me-4 position-relative">
                        <div className="border rounded bg-light d-flex align-items-center justify-content-center overflow-hidden"
                             style={{width: '100px', height: '100px'}}>
                            {logoUrl ? (
                                <Image src={logoUrl} alt={t('common.associationLogo')} style={{width: '100%', height: '100%', objectFit: 'cover'}}
                                       onError={() => setLogoUrl(null)} />
                            ) : (
                                <Building size={40} className="text-muted" />
                            )}
                        </div>
                    </div>
                    <div>
                        <h2 className="h6 mb-2">{t('common.associationLogo')}</h2>
                        {isEditing && (
                            <div className="d-flex gap-2">
                                <Button variant="outline-primary" size="sm" className="position-relative">
                                    <Upload size={14} className="me-2" /> {t('settings.uploadNew')}
                                    {/* The logo is saved at once: it does not count as something written. */}
                                    <input type="file" accept="image/*" onChange={handleLogoUpload} onInput={e => e.stopPropagation()}
                                           className="position-absolute top-0 start-0 w-100 h-100 opacity-0 cursor-pointer" />
                                </Button>
                            </div>
                        )}
                        <Form.Text className="text-muted d-block mt-1">
                            {t('settings.logoSizeHint')}
                        </Form.Text>
                        <Alert variant="warning" className="small mt-3 mb-0">
                            {t('settings.signaturesReminder')}
                        </Alert>
                    </div>
                </div>
            </Col>

            {/* Dati Identificativi */}
            <Col md={12}>
                <h2 className="h6 text-primary mb-3 fw-bold">{t('settings.identity')}</h2>
                <Row>
                    <Col md={6}>
                        <Form.Group className="mb-3">
                            <Form.Label className="ag-required" htmlFor="settings-dashboard-nome">{t('common.associationName')}</Form.Label>
                            <Form.Control id="settings-dashboard-nome" type="text" value={profile.nome} onChange={e => setProfile({...profile, nome: e.target.value})} required disabled={!isEditing} />
                        </Form.Group>
                    </Col>
                    <Col md={3}>
                        <Form.Group className="mb-3">
                            <Form.Label htmlFor="settings-dashboard-tipo">{t('common.type')}</Form.Label>
                            <Form.Select id="settings-dashboard-tipo" value={profile.tipo} onChange={e => setProfile({...profile, tipo: e.target.value})} disabled={!isEditing}>
                                <option value="APS">APS</option>
                                <option value="ASD">ASD</option>
                                <option value="ODV">ODV</option>
                                <option value="ETS">ETS</option>
                                <option value="Altro">{t('common.other')}</option>
                            </Form.Select>
                        </Form.Group>
                    </Col>
                    <Col md={3}>
                        <Form.Group className="mb-3">
                            <Form.Label htmlFor="settings-dashboard-codice-fiscale">{t('common.fiscalCode')}</Form.Label>
                            <Form.Control id="settings-dashboard-codice-fiscale" type="text" value={profile.codice_fiscale} onChange={e => setProfile({...profile, codice_fiscale: e.target.value})} disabled={!isEditing} />
                        </Form.Group>
                    </Col>
                    <Col md={4}>
                        <Form.Group className="mb-3">
                            <Form.Label htmlFor="settings-dashboard-partita-iva">{t('common.vatNumber')}</Form.Label>
                            <Form.Control id="settings-dashboard-partita-iva" type="text" value={profile.partita_iva} onChange={e => setProfile({...profile, partita_iva: e.target.value})} placeholder={t('common.optional')} disabled={!isEditing} />
                        </Form.Group>
                    </Col>
                    <Col md={4}>
                        <Form.Group className="mb-3">
                            <Form.Label htmlFor="settings-dashboard-email">{t('common.email')}</Form.Label>
                            <Form.Control id="settings-dashboard-email" type="email" value={profile.email} onChange={e => setProfile({...profile, email: e.target.value})} disabled={!isEditing} />
                        </Form.Group>
                    </Col>
                    <Col md={4}>
                        <Form.Group className="mb-3">
                            <Form.Label htmlFor="settings-dashboard-telefono">{t('common.phone')}</Form.Label>
                            <Form.Control id="settings-dashboard-telefono" type="text" value={profile.telefono} onChange={e => setProfile({...profile, telefono: e.target.value})} disabled={!isEditing} />
                        </Form.Group>
                    </Col>
                    <Col md={12}>
                        <Form.Group className="mb-3">
                            <Form.Label htmlFor="settings-dashboard-indirizzo">{t('common.address')}</Form.Label>
                            <Form.Control id="settings-dashboard-indirizzo" type="text" value={profile.indirizzo} onChange={e => setProfile({...profile, indirizzo: e.target.value})} placeholder={t('memberForm.addressPlaceholder')} disabled={!isEditing} />
                        </Form.Group>
                    </Col>
                    <Col md={4}>
                        <Form.Group className="mb-3">
                            <Form.Label htmlFor="settings-dashboard-citta">{t('common.city')}</Form.Label>
                            <Form.Control id="settings-dashboard-citta" type="text" value={profile.citta} onChange={e => setProfile({...profile, citta: e.target.value})} disabled={!isEditing} />
                        </Form.Group>
                    </Col>
                    <Col md={4}>
                        <Form.Group className="mb-3">
                            <Form.Label htmlFor="settings-dashboard-provincia">{t('settings.province')}</Form.Label>
                            <Form.Control id="settings-dashboard-provincia" type="text" value={profile.provincia} onChange={e => setProfile({...profile, provincia: e.target.value})} placeholder={t('e.g. RM')} disabled={!isEditing} />
                        </Form.Group>
                    </Col>
                    <Col md={4}>
                        <Form.Group className="mb-3">
                            <Form.Label htmlFor="settings-dashboard-cap">{t('common.zipCode')}</Form.Label>
                            <Form.Control id="settings-dashboard-cap" type="text" value={profile.cap} onChange={e => setProfile({...profile, cap: e.target.value})} disabled={!isEditing} />
                        </Form.Group>
                    </Col>
                </Row>
            </Col>

            <hr className="my-2 opacity-10" />

            {/* Documenti */}
            <Col md={12}>
                <h2 className="h6 text-primary mb-3 fw-bold">{t('common.documents')}</h2>
                <Row>
                    <Col md={6}>
                        <Form.Group className="mb-3">
                            <Form.Label htmlFor="settings-dashboard-statuto-path">{t('settings.statutePathLink')}</Form.Label>
                            <div className="input-group">
                                <span className="input-group-text bg-light"><FileText size={16} /></span>
                                <Form.Control id="settings-dashboard-statuto-path" type="text" value={profile.statuto_path} onChange={e => setProfile({...profile, statuto_path: e.target.value})} placeholder={t('settingsUi.statutePlaceholder')} disabled={!isEditing} />
                            </div>
                        </Form.Group>
                    </Col>
                    <Col md={6}>
                        <Form.Group className="mb-3">
                            <Form.Label htmlFor="settings-dashboard-regolamento-path">{t('settings.regulationPathLink')}</Form.Label>
                            <div className="input-group">
                                <span className="input-group-text bg-light"><FileText size={16} /></span>
                                <Form.Control id="settings-dashboard-regolamento-path" type="text" value={profile.regolamento_path} onChange={e => setProfile({...profile, regolamento_path: e.target.value})} placeholder={t('settingsUi.regulationPlaceholder')} disabled={!isEditing} />
                            </div>
                        </Form.Group>
                    </Col>
                </Row>
            </Col>

            <hr className="my-2 opacity-10" />

            {/* Organigramma */}
            <Col md={12}>
                <h2 className="h6 text-primary mb-3 fw-bold">{t('settings.organizationChart')}</h2>
                <Row>
                    <Col md={6}>
                        <Form.Group className="mb-3">
                            <Form.Label htmlFor="settings-dashboard-presidente">{t('common.president')}</Form.Label>
                            <Form.Control id="settings-dashboard-presidente" type="text" value={profile.presidente} onChange={e => setProfile({...profile, presidente: e.target.value})} disabled={!isEditing} />
                        </Form.Group>
                    </Col>
                    <Col md={6}>
                        <Form.Group className="mb-3">
                            <Form.Label htmlFor="settings-dashboard-vice-presidente">{t('settings.vicePresident')}</Form.Label>
                            <Form.Control id="settings-dashboard-vice-presidente" type="text" value={profile.vice_presidente} onChange={e => setProfile({...profile, vice_presidente: e.target.value})} disabled={!isEditing} />
                        </Form.Group>
                    </Col>
                    <Col md={6}>
                        <Form.Group className="mb-3">
                            <Form.Label htmlFor="settings-dashboard-segretario">{t('common.secretary')}</Form.Label>
                            <Form.Control id="settings-dashboard-segretario" type="text" value={profile.segretario} onChange={e => setProfile({...profile, segretario: e.target.value})} disabled={!isEditing} />
                        </Form.Group>
                    </Col>
                    <Col md={6}>
                        <Form.Group className="mb-3">
                            <Form.Label htmlFor="settings-dashboard-tesoriere">{t('common.treasurer')}</Form.Label>
                            <Form.Control id="settings-dashboard-tesoriere" type="text" value={profile.tesoriere} onChange={e => setProfile({...profile, tesoriere: e.target.value})} disabled={!isEditing} />
                        </Form.Group>
                    </Col>
                </Row>
            </Col>

            <hr className="my-2 opacity-10" />

            {/* Configurazione */}
            <Col md={12}>
                <h2 className="h6 text-primary mb-3 fw-bold">{t('settings.configuration')}</h2>
                <Row>
                    <Col md={4}>
                        <Form.Group className="mb-3">
                            <Form.Label htmlFor="settings-dashboard-data-fondazione">{t('settings.foundationDate')}</Form.Label>
                            <DateField id="settings-dashboard-data-fondazione" value={profile.data_fondazione} onChange={e => setProfile({...profile, data_fondazione: e.target.value})} disabled={!isEditing} />
                        </Form.Group>
                    </Col>
                    <Col md={4}>
                        <Form.Group className="mb-3">
                            <Form.Label htmlFor="settings-dashboard-numero-tesseramento">{t('settings.membershipNumberFormat')}</Form.Label>
                            <Form.Control id="settings-dashboard-numero-tesseramento" type="text" value={profile.numero_tesseramento} onChange={e => setProfile({...profile, numero_tesseramento: e.target.value})} disabled={!isEditing} />
                            <Form.Text className="text-muted">{t('settings.numberFormatHint')}</Form.Text>
                        </Form.Group>
                    </Col>
                    <Col md={4}>
                        <Form.Group className="mb-3">
                            <Form.Label htmlFor="settings-dashboard-quota-associativa-base">{t('settings.baseMembershipFee')} (&euro;)</Form.Label>
                            <Form.Control id="settings-dashboard-quota-associativa-base" type="number" step="0.01" value={profile.quota_associativa_base} onChange={e => setProfile({...profile, quota_associativa_base: parseFloat(e.target.value)})} disabled={!isEditing} />
                        </Form.Group>
                    </Col>
                </Row>
            </Col>
        </Row>
    </Form>
  );

  const renderGeneralTab = () => (
    <Row className="g-4">
        <Col xs={12}><MemberDataTransfer associationId={shell.currentAssociationId} /></Col>
        <Col md={system ? 6 : 12}>
            <Card className="h-100 border-0 shadow-sm">
                <Card.Body>
                    <h2 className="h6 mb-3">{t('settings.appearance')}</h2>
                    <Form.Group className="mb-3" controlId="interface-zoom">
                        <Form.Label>{t('settings.interfaceZoom')}</Form.Label>
                        <Form.Select value={shell.zoom} onChange={e => shell.setZoom(Number(e.target.value))}>
                            {ZOOM_LEVELS.map(value => <option key={value} value={value}>{value}%</option>)}
                        </Form.Select>
                    </Form.Group>
                    <Form.Group className="mb-3" controlId="interface-density">
                        <Form.Label>{t('density.label')}</Form.Label>
                        <Form.Select value={shell.density} aria-describedby="interface-density-hint" onChange={e => shell.setDensity(e.target.value)}>
                            <option value="comfortable">{t('density.comfortable')}</option>
                            <option value="compact">{t('density.compact')}</option>
                        </Form.Select>
                        <Form.Text id="interface-density-hint">{t('density.hint')}</Form.Text>
                    </Form.Group>
                    <Form.Group className="mb-3">
                        <Form.Label htmlFor="settings-dashboard-language">{t('common.language')}</Form.Label>
                        <Form.Select id="settings-dashboard-language" value={languageCode(i18n.language) || 'it'} onChange={(e) => applyLanguage(e.target.value)}>
                            {AVAILABLE_LANGUAGES.map(({ code, name }) => <option key={code} value={code} lang={code}>{name}</option>)}
                        </Form.Select>
                    </Form.Group>
                    <Form.Group className="mb-3">
                        <Form.Label>{t('settings.theme')}</Form.Label>
                        <div className="d-flex gap-2">
                            <Button variant={currentTheme === 'light' ? 'primary' : 'outline-secondary'} onClick={() => setTheme('light')} className="flex-grow-1">
                                <Sun size={18} className="me-2" /> {t('common.light')}
                            </Button>
                            <Button variant={currentTheme === 'dark' ? 'primary' : 'outline-secondary'} onClick={() => setTheme('dark')} className="flex-grow-1">
                                <Moon size={18} className="me-2" /> {t('common.dark')}
                            </Button>
                        </div>
                    </Form.Group>
                    <Button variant="primary" className="w-100 mt-3" onClick={handleSavePreferences}>
                        <Save size={16} className="me-2" /> {t('settings.savePreferences')}
                    </Button>
                </Card.Body>
            </Card>
        </Col>
        {system && <Col md={6}>
            <Card className="h-100 border-0 shadow-sm">
                <Card.Body>
                    <h2 className="h6 mb-3">{t('settings.dataManagement')}</h2>
                    <p className="text-muted small">{t('settings.backupScope')}</p>
                    <Button variant="outline-primary" className="w-100 mb-3" onClick={handleBackup} disabled={loading}>
                        <Download size={18} className="me-2" /> {t('settings.backupNow')}
                    </Button>
                    {backupPath && <Alert variant="success" className="small py-2">{t('settings.savedTo')} {backupPath}</Alert>}
                    <BackupSchedulePanel />
                    <RemoteStoragePanel />
                    <DatabaseRestorePanel local={dbConfig.activeType !== 'mariadb'} />
                </Card.Body>
            </Card>
        </Col>}
        <Col md={12}>
            <Card className="ag-support-panel">
                <Card.Body className="d-flex flex-wrap justify-content-between align-items-center gap-3">
                    <div>
                        <h2 className="h6 mb-2"><Heart size={18} className="me-2 text-success" />{t('support.title')}</h2>
                        <p className="text-muted mb-0 small">{t('support.description')}</p>
                    </div>
                    <Button as="a" href={DONATION_URL} target="_blank" rel="noopener noreferrer" variant="outline-primary" data-testid="support-associago">
                        {t('support.title')} <ExternalLink size={16} className="ms-2" />
                    </Button>
                </Card.Body>
            </Card>
        </Col>
        <Col md={12}>
            <Card className="border-0 shadow-sm">
                <Card.Body>
                    <h2 className="h6 mb-3">{t('common.appInfo')}</h2>
                    <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
                        <div>
                            <p className="mb-1"><strong>AssociaGo</strong> v{appVersion || backendVersion}</p>
                            {backendVersion && backendVersion !== appVersion && (
                                <p className="mb-1 text-muted small">Backend: v{backendVersion}</p>
                            )}
                            <p className="mb-1 text-muted small">Copyright © Lorenzo De Marco (Lorenzo DM)</p>
                            <p className="mb-1 text-muted small">{t('common.license')}: AGPLv3</p>
                            <p className="mb-3 text-muted small">
                                <a href="https://www.lorenzodm.it" target="_blank" rel="noopener noreferrer" className="text-decoration-none d-inline-block py-1">
                                    www.lorenzodm.it
                                </a>
                            </p>
                            <p><Button as="a" href={DONATION_URL} target="_blank" rel="noopener noreferrer" variant="outline-primary">{t('common.donateToSupport')}</Button></p>
                            <p className="ag-app-info-notice d-inline-block">
                                <strong>{t('about.appInfoNoticeLabel')}:</strong> {t('about.appInfoNotice')}
                            </p>
                        </div>
                        <Button variant="outline-secondary" className="text-nowrap" onClick={handleReportBug}>
                            <Bug size={18} className="me-2" /> {t('settings.reportBug')}
                        </Button>
                    </div>
                </Card.Body>
            </Card>
        </Col>
    </Row>
  );

  /** What is written in the profile and in the database settings is still there on the way back; the rest is not. */
  const openTab = async (tab) => {
    if (tab !== activeTab && (!hasUnsavedForm(profileForm, databaseForm) || await askToLeave(t))) setActiveTab(tab);
  };

  const renderFinanceTab = () => {
      if (showPaymentForm) {
          return (
              <Card className="border-0 shadow-sm">
                  <Card.Header className="bg-white border-bottom-0 pt-4 pb-0">
                      <h2 className="h5 mb-0">{selectedMethod ? t('settings.editPaymentMethod') : t('settings.newPaymentMethod')}</h2>
                  </Card.Header>
                  <Card.Body>
                      <PaymentMethodForm
                          associationId={shell.currentAssociationId}
                          method={selectedMethod}
                          onSuccess={() => { setShowPaymentForm(false); loadPaymentMethods(); }}
                          onCancel={() => setShowPaymentForm(false)}
                      />
                  </Card.Body>
              </Card>
          );
      }

      return (
        <div>
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h2 className="h6 mb-0">{t('settings.paymentMethods')}</h2>
                <Button variant="outline-primary" size="sm" onClick={() => { setSelectedMethod(null); setShowPaymentForm(true); }}>
                    <Plus size={16} className="me-2" /> {t('settings.addMethod')}
                </Button>
            </div>
            <Alert variant="info" className="small mb-4">
                {t('settings.configurePaymentMethodsAndCommissions')}
            </Alert>
            <div className="list-group shadow-sm">
                {paymentMethods.length > 0 ? (
                    paymentMethods.map(method => (
                        <div key={method.id} className="list-group-item d-flex justify-content-between align-items-center p-3">
                            <div>
                                <div className="fw-bold">{method.name}</div>
                                <div className="small text-muted">
                                    {method.hasCommission
                                        ? `${method.percentageCommission}% + ${formatMoney(method.fixedCommission, i18n.language)}`
                                        : t('settings.noCommission')}
                                </div>
                            </div>
                            <div className="d-flex align-items-center gap-3">
                                <StatusChip domain="active" value={!!method.active}>
                                    {method.active ? t('common.active') : t('common.inactive')}
                                </StatusChip>
                                <RowActions actions={[
                                    {
                                        key: 'edit',
                                        icon: <Edit size={16} />,
                                        label: t('common.edit'),
                                        onClick: () => { setSelectedMethod(method); setShowPaymentForm(true); },
                                    },
                                    {
                                        key: 'delete',
                                        icon: <Trash2 size={16} />,
                                        label: t('common.delete'),
                                        textClass: 'text-danger',
                                        onClick: () => handleDeleteMethod(method.id, method.name),
                                    },
                                ]} />

                            </div>
                        </div>
                    ))
                ) : (
                    <div className="text-center p-4 text-muted">{t('settings.noPaymentMethodsConfigured')}</div>
                )}
            </div>
        </div>
      );
  };

  const handleSaveDbConfig = async (acknowledged = false) => {
      if (dbConfig.useRemoteDb && !acknowledged) { setPrivacyPrompt(true); return; }
      setPrivacyPrompt(false);
      setLoading(true);
      setMessage(null);
      try {
          await associago.database.save({...dbConfig, dbType: dbConfig.useRemoteDb ? 'MARIADB' : 'SQLITE', dbPort: String(dbConfig.dbPort)});
          setSavedDbConfig(dbConfig);
          setMessage({ type: 'success', text: t('databaseUi.saved') });
      } catch (error) {
          setMessage({ type: 'error', text: error.message });
      } finally {
          setLoading(false);
      }
  };

  const renderDatabaseTab = () => loadFailed ? <LoadErrorState onRetry={readAgain} /> : (
    <div>
        <Alert variant="warning" className="small mb-4">
            {t('databaseUi.restartNotice')}
        </Alert>
        <div className="d-flex align-items-center gap-3 mb-4">
            <Form.Check
                type="switch"
                id="useRemoteDb"
                label={t('settings.useRemoteDatabase')}
                checked={dbConfig.useRemoteDb}
                onChange={e => setDbConfig({...dbConfig, useRemoteDb:e.target.checked, dbType:e.target.checked ? "mariadb" : "sqlite"})}
                className="mb-0"
            />
            <Badge bg="secondary" className="px-3 py-2">
                {t(dbConfig.activeType === 'mariadb' ? 'databaseUi.activeRemote' : 'databaseUi.activeLocal')}
            </Badge>
        </div>
        {dbConfig.useRemoteDb && (
            <Card className="border-0 shadow-sm mb-4">
                <Card.Body>
                    <Row>
                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Label htmlFor="settings-dashboard-db-type">{t('settings.databaseType')}</Form.Label>
                                <Form.Select id="settings-dashboard-db-type" value={dbConfig.dbType} onChange={e => setDbConfig({...dbConfig, dbType: e.target.value})}>
                                    <option value="mariadb">MariaDB</option>
                                </Form.Select>
                            </Form.Group>
                        </Col>
                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Label>{t('settings.host')}</Form.Label>
                                <Form.Control type="text" aria-label={t("databaseUi.dbHost")} name="dbHost" value={dbConfig.dbHost} onChange={e => setDbConfig({...dbConfig, dbHost: e.target.value})} placeholder="localhost" />
                            </Form.Group>
                        </Col>
                        <Col md={4}>
                            <Form.Group className="mb-3">
                                <Form.Label>{t('settings.port')}</Form.Label>
                                <Form.Control type="number" aria-label={t("databaseUi.dbPort")} name="dbPort" value={dbConfig.dbPort} onChange={e => setDbConfig({...dbConfig, dbPort: e.target.value})} placeholder="3306" />
                            </Form.Group>
                        </Col>
                        <Col md={8}>
                            <Form.Group className="mb-3">
                                <Form.Label>{t('settings.databaseName')}</Form.Label>
                                <Form.Control type="text" aria-label={t("databaseUi.dbName")} name="dbName" value={dbConfig.dbName} onChange={e => setDbConfig({...dbConfig, dbName: e.target.value})} />
                            </Form.Group>
                        </Col>
                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Label>{t('settings.username')}</Form.Label>
                                <Form.Control type="text" aria-label={t("databaseUi.dbUser")} name="dbUser" value={dbConfig.dbUser} onChange={e => setDbConfig({...dbConfig, dbUser: e.target.value})} />
                            </Form.Group>
                        </Col>
                        <Col md={6}>
                            <Form.Group className="mb-3">
                                <Form.Label>{t('common.password')}</Form.Label>
                                <Form.Control type="password" aria-label={t("databaseUi.dbPassword")} name="dbPassword" value={dbConfig.dbPassword} onChange={e => setDbConfig({...dbConfig, dbPassword: e.target.value})} />
                            </Form.Group>
                        </Col>
                        <Col md={12}>
                            <Form.Check
                                type="switch"
                                id="dbSsl"
                                label={t('settings.useSslConnection')}
                                checked={dbConfig.dbSsl}
                                onChange={e => setDbConfig({...dbConfig, dbSsl: e.target.checked})}
                                className="mb-3"
                            />
                        </Col>
                    </Row>
                </Card.Body>
            </Card>
        )}
        {dbConfig.useRemoteDb && <Button variant="outline-primary" className="me-2 mb-2" disabled={loading} onClick={async () => {
            setLoading(true); setMessage(null);
            try { await associago.database.test({...dbConfig, dbPort:String(dbConfig.dbPort)}); setMessage({type:'success',text:t('databaseUi.connected')}); }
            catch(error) { setMessage({type:'error',text:error.message}); }
            finally { setLoading(false); }
        }}>{t('databaseUi.test')}</Button>}
        <Button variant="primary" onClick={() => handleSaveDbConfig()} disabled={loading}>
            {loading ? <Spinner as="span" animation="border" size="sm" className="me-2" /> : <Save size={16} className="me-2" />}
            {t('settings.saveDatabaseSettings')}
        </Button>
        <PrivacyNoticeModal show={privacyPrompt} reason="remote" associationId="remote-database"
            onAcknowledge={() => handleSaveDbConfig(true)} onClose={() => setPrivacyPrompt(false)} />
    </div>
  );

  return (
    <div className="fade-in ag-page-narrow">
      {message && (
        <Alert variant={message.type === 'success' ? 'success' : 'danger'} onClose={() => setMessage(null)} dismissible className="mb-4 shadow-sm">
          {message.text}
        </Alert>
      )}

      <p className="text-muted mb-4">{t('settings.manageAssociationProfileAndPreferences')}</p>

      <Card className="border-0 shadow-sm">
        <Card.Header className="bg-white border-bottom-0 pt-0 px-0">
            <Nav variant="tabs" className="px-3 pt-3" activeKey={activeTab} onSelect={openTab}>
                <Nav.Item>
                    <Nav.Link eventKey="association" className="d-flex align-items-center gap-2">
                        <Building size={18} /> {t('settings.associationProfile')}
                    </Nav.Link>
                </Nav.Item>
                <Nav.Item>
                    <Nav.Link eventKey="finance" className="d-flex align-items-center gap-2">
                        <CreditCard size={18} /> {t('settings.finance')}
                    </Nav.Link>
                </Nav.Item>
                <Nav.Item>
                    <Nav.Link eventKey="general" className="d-flex align-items-center gap-2">
                        <Globe size={18} /> {t('common.general')}
                    </Nav.Link>
                </Nav.Item>
                <Nav.Item>
                    <Nav.Link eventKey="registry" className="d-flex align-items-center gap-2">
                        <FileText size={18} /> {t('settings.registry')}
                    </Nav.Link>
                </Nav.Item>
                <Nav.Item>
                    <Nav.Link eventKey="signatures" className="d-flex align-items-center gap-2">
                        <PenTool size={18} /> {t('settings.signatures')}
                    </Nav.Link>
                </Nav.Item>
                {tabAllowed('database') && <Nav.Item>
                    <Nav.Link eventKey="database" className="d-flex align-items-center gap-2">
                        <Database size={18} /> {t('settings.database')}
                    </Nav.Link>
                </Nav.Item>}
                {tabAllowed('suite') && <Nav.Item>
                    <Nav.Link eventKey="suite" className="d-flex align-items-center gap-2">
                        <Link2 size={18} aria-hidden="true" /> {t('suite.tab')}
                    </Nav.Link>
                </Nav.Item>}
                <Nav.Item>
                    <Nav.Link eventKey="assistants" className="d-flex align-items-center gap-2">
                        <Bot size={18} aria-hidden="true" /> {t('assistants.tab')}
                    </Nav.Link>
                </Nav.Item>
                {tabAllowed('audit') && <Nav.Item>
                    <Nav.Link eventKey="audit" className="d-flex align-items-center gap-2">
                        <History size={18} /> {t('auditLog.tab')}
                    </Nav.Link>
                </Nav.Item>}
                {tabAllowed('users') && <Nav.Item>
                    <Nav.Link eventKey="users" className="d-flex align-items-center gap-2">
                        <Users size={18} aria-hidden="true" /> {t('accounts.tab')}
                    </Nav.Link>
                </Nav.Item>}
                <Nav.Item>
                    <Nav.Link eventKey="account" className="d-flex align-items-center gap-2">
                        <KeyRound size={18} aria-hidden="true" /> {t('profile.myAccount')}
                    </Nav.Link>
                </Nav.Item>
            </Nav>
        </Card.Header>
        <Card.Body className="p-4">
            {activeTab === 'association' && renderAssociationTab()}
            {activeTab === 'finance' && renderFinanceTab()}
            {activeTab === 'general' && renderGeneralTab()}
            {activeTab === 'registry' && (
                <div className="d-flex flex-column gap-4">
                    <AssociationRegistryPanel associationId={shell.currentAssociationId} />
                    {canRead(role, 'PRIVACY') && <PrivacyRequestsPanel associationId={shell.currentAssociationId} canAnonymize={canWrite(role, 'RETENTION')} />}
                    {canRead(role, 'RETENTION') && <RetentionPanel associationId={shell.currentAssociationId} />}
                </div>
            )}
            {activeTab === 'signatures' && <SignaturePanel associationId={shell.currentAssociationId} />}
            {activeTab === 'database' && tabAllowed('database') && renderDatabaseTab()}
            {activeTab === 'users' && tabAllowed('users') && <UsersPanel currentUser={shell.currentUser} />}
            {activeTab === 'suite' && tabAllowed('suite') && <SuitePanel navigate={shell.navigate} />}
            {activeTab === 'assistants' && <AssistantsPanel />}
            {activeTab === 'account' && <MyAccountPanel user={shell.currentUser} />}
            {activeTab === 'audit' && tabAllowed('audit') && (
                <>
                    <AuditLogPanel associationId={shell.currentAssociationId} />
                    <DocumentRegisterPanel associationId={shell.currentAssociationId} />
                </>
            )}
        </Card.Body>
      </Card>
    </div>
  );
};

export default SettingsDashboard;
