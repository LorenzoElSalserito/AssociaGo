import { useState, useEffect, useMemo, useRef, lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { associago } from './api';
import { Search, Sun, Moon } from 'lucide-react';

// Layout Components
import LeftNav from "./components/LeftNav";
import TopHeader from "./components/TopHeader";
import { sectionOf } from './navigation';
import { ZOOM_LEVELS } from './zoom';
import ProfileMenu from "./components/ProfileMenu";
import CommandPalette from "./components/CommandPalette";
import NotificationBell from "./components/NotificationBell";
import LoginPage from './components/LoginPage';
import SplashScreen from './components/SplashScreen';
import Modal from './components/Modal';
import ErrorBoundary from './components/ErrorBoundary';
import SupportAppealModal from './components/SupportAppealModal';

// Page Components
const MemberList = lazy(() => import('./components/MemberList'));
const MembersRegister = lazy(() => import('./components/MembersRegister'));
const DataReview = lazy(() => import('./components/DataReview'));
import Dashboard from './components/Dashboard';
const ActivityList = lazy(() => import('./components/ActivityList'));
const EventList = lazy(() => import('./components/EventList'));
const FiscalDashboard = lazy(() => import('./components/FiscalDashboard'));
const SettingsDashboard = lazy(() => import('./components/SettingsDashboard'));
const AssemblyList = lazy(() => import('./components/AssemblyList'));
const InventoryList = lazy(() => import('./components/InventoryList'));
const VolunteerList = lazy(() => import('./components/VolunteerList'));
const AttendanceList = lazy(() => import('./components/AttendanceList'));
const CouponList = lazy(() => import('./components/CouponList'));
const ManualDashboard = lazy(() => import('./components/ManualDashboard'));
const BudgetDashboard = lazy(() => import('./components/BudgetDashboard'));
const AnnualBalanceDashboard = lazy(() => import('./components/AnnualBalanceDashboard'));
const CertificateList = lazy(() => import('./components/CertificateList'));
const CommunicationDashboard = lazy(() => import('./components/CommunicationDashboard'));
//import ResourceBookingDashboard from './components/ResourceBookingDashboard';
//import CashRegisterDashboard from './components/CashRegisterDashboard';
//import CsvImportDashboard from './components/CsvImportDashboard';

// Form Components
const MemberForm = lazy(() => import('./components/MemberForm'));
const CeaseMembershipForm = lazy(() => import('./components/CeaseMembershipForm'));
const ActivityForm = lazy(() => import('./components/ActivityForm'));
const ActivityCostForm = lazy(() => import('./components/ActivityCostForm'));
const ActivityInstructorForm = lazy(() => import('./components/ActivityInstructorForm'));
const ActivityScheduleForm = lazy(() => import('./components/ActivityScheduleForm'));
const ActivityParticipantForm = lazy(() => import('./components/ActivityParticipantForm'));
const EventForm = lazy(() => import('./components/EventForm'));
const EventParticipantForm = lazy(() => import('./components/EventParticipantForm'));
const AssemblyForm = lazy(() => import('./components/AssemblyForm'));
const AssemblyMotionForm = lazy(() => import('./components/AssemblyMotionForm'));
const AssemblyDocumentForm = lazy(() => import('./components/AssemblyDocumentForm'));
const AssemblyParticipantForm = lazy(() => import('./components/AssemblyParticipantForm'));
const InventoryForm = lazy(() => import('./components/InventoryForm'));
const InventoryLoanForm = lazy(() => import('./components/InventoryLoanForm'));
const VolunteerForm = lazy(() => import('./components/VolunteerForm'));
const VolunteerShiftForm = lazy(() => import('./components/VolunteerShiftForm'));
const VolunteerExpenseForm = lazy(() => import('./components/VolunteerExpenseForm'));
import { notify } from './feedback';
import { suiteLinkDestination } from './utils/suiteLinks';
import { askToLeave, hasUnsavedForm } from './utils/unsavedForms';
import { applyLanguage } from './i18n';
import { isReadOnlyRole } from './access';

// Two letters for the profile button: first and last word of the person's name.
const initialsOf = (name) => {
  const words = (name || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'AG';
  return (words.length === 1 ? words[0].substring(0, 2) : words[0][0] + words[words.length - 1][0]).toUpperCase();
};

// Title of the shared modal for each type (§8.2: verb + object, AUD-19); the prop marks an edit.
const MODAL_TITLES = {
  'member-form': { key: 'member', editProp: 'memberId' },
  'event-form': { key: 'event', editProp: 'eventId' },
  'activity-form': { key: 'activity', editProp: 'activityId' },
  'assembly-form': { key: 'assembly', editProp: 'assemblyId' },
  'volunteer-form': { key: 'volunteer', editProp: 'volunteerId' },
  'inventory-form': { key: 'inventory', editProp: 'itemId' },
  'activity-schedule-form': { key: 'activitySchedule', editProp: 'schedule' },
  'activity-instructor-form': { key: 'activityInstructor', editProp: 'instructor' },
  'activity-cost-form': { key: 'activityCost', editProp: 'cost' },
  'assembly-participant-form': { key: 'assemblyParticipant', editProp: 'participant' },
  'assembly-motion-form': { key: 'assemblyMotion', editProp: 'motion' },
  'volunteer-shift-form': { key: 'volunteerShift', editProp: 'shift' },
  'activity-participant-form': { key: 'activityParticipant' },
  'event-participant-form': { key: 'eventParticipant' },
  'assembly-document-form': { key: 'assemblyDocument' },
  'inventory-loan-form': { key: 'inventoryLoan' },
  'volunteer-expense-form': { key: 'volunteerExpense' },
};

// Pages and forms load on first use, so starting the app parses only the shell and the dashboard.
// The wait is a few milliseconds from disk: the indicator appears only if it lasts.
function PageLoading({ label }) {
  return <div className="ag-page-loading" role="status" aria-label={label}><span className="spinner-border spinner-border-sm" aria-hidden="true" /></div>;
}

function App() {
  const { t, i18n } = useTranslation();

  const [appState, setAppState] = useState('LOADING');
  const [connected, setConnected] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [startupError, setStartupError] = useState(false);
  useEffect(() => {
    const update = event => setConnected(event.detail.connected);
    window.addEventListener('associago:connection', update);
    return () => window.removeEventListener('associago:connection', update);
  }, []);
  // Support appeal: first launch of the month or after an update, once logged in.
  // The main process decides and records it (support-reminder.mjs).
  const [supportAppeal, setSupportAppeal] = useState(null);
  useEffect(() => {
    if (appState !== 'DASHBOARD' || !window.api?.claimSupportReminder) return;
    let active = true;
    window.api.claimSupportReminder()
      .then(reason => { if (active && reason) setSupportAppeal(reason); })
      .catch(() => {}); // the appeal never blocks the app
    return () => { active = false; };
  }, [appState]);
  const [activeId, setActiveId] = useState('dashboard');
  const [scrolled, setScrolled] = useState(false);
  // Optional item to open once the destination page mounts, e.g. { page: 'events', eventId }.
  const [navTarget, setNavTarget] = useState(null);
  // Every navigation (sidebar, palette, links) opens the page fresh, even when it is already open:
  // a filtered or detail view never survives a click on its own menu item.
  const [navSeq, setNavSeq] = useState(0);
  const goTo = async (id, target = null) => {
    if (hasUnsavedForm()) {
      if (!await askToLeave(t)) return;
      closeModal();
    }
    setNavTarget(target ? { page: id, ...target } : null); setActiveId(id); setNavSeq(n => n + 1);
  };

  // Suite links (associago://open/<type>/<id>): the main process keeps one until the signed-in shell takes it,
  // so the sign-in always comes first (contract §3.2).
  useEffect(() => {
    if (appState !== 'DASHBOARD' || !window.api?.takeDeepLink) return;
    let active = true;
    const take = () => window.api.takeDeepLink().then(link => {
      if (!active || !link) return;
      const destination = suiteLinkDestination(link);
      if (!destination) notify.info(t('suite.linkUnsupported'));
      else if (destination.page) goTo(destination.page, destination.target);
    }).catch(() => {});
    take();
    const stop = window.api.onDeepLink?.(take);
    return () => { active = false; stop?.(); };
  }, [appState]);
  // "Open LibrePM" only when LibrePM is installed (owner, 2026-12-12); asked again when the window gets focus.
  const [peerInstalled, setPeerInstalled] = useState(false);
  useEffect(() => {
    if (appState !== 'DASHBOARD' || !window.api?.isPeerInstalled) return;
    let active = true;
    const check = () => window.api.isPeerInstalled().then(found => { if (active) setPeerInstalled(!!found); }).catch(() => {});
    check();
    window.addEventListener('focus', check);
    return () => { active = false; window.removeEventListener('focus', check); };
  }, [appState]);
  const openPeer = async () => {
    const opened = await window.api?.openPeer?.().catch(() => false);
    if (!opened) notify.info(t('suite.openPeerFailed'));
  };
  // A new view starts at its top, with the command bar flat again.
  useEffect(() => { document.getElementById('main-content')?.scrollTo?.(0, 0); setScrolled(false); }, [activeId, navSeq]);

  const [currentAssociation, setCurrentAssociation] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);

  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [theme, setTheme] = useState('light');
  const [zoom, setZoom] = useState(() => {
    const saved = Number(localStorage.getItem('associago_zoom'));
    return ZOOM_LEVELS.includes(saved) ? saved : 100;
  });
  useEffect(() => {
    localStorage.setItem('associago_zoom', String(zoom));
    if (window.api?.setZoom) window.api.setZoom(zoom).catch(console.error);
    else document.documentElement.style.zoom = String(zoom / 100);
  }, [zoom]);
  // Density (suite §Shell §7) acts on tables only, so its default is the tables' one: compact, as in LibrePM.
  const [density, setDensity] = useState(() => localStorage.getItem('associago_density') === 'comfortable' ? 'comfortable' : 'compact');
  useEffect(() => {
    localStorage.setItem('associago_density', density);
    document.documentElement.dataset.density = density;
  }, [density]);
  const [modalOpen, setModalOpen] = useState(false);
  const modalOpenNow = useRef(false); // `shell` keeps an `openModal` of an earlier render
  modalOpenNow.current = modalOpen;
  const [modalType, setModalType] = useState(null);
  const [modalSeq, setModalSeq] = useState(0); // a form that takes another's place starts with nothing written
  const [modalProps, setModalProps] = useState({});

  useEffect(() => {
    initApp();
    const handleKeyDown = (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            setCommandPaletteOpen(true);
        }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    // Load preferences
    const prefs = associago.getPreferences();
    if (prefs.language) applyLanguage(prefs.language);
    if (prefs.theme) setTheme(prefs.theme);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-bs-theme', theme);
  }, [theme]);

  const initApp = async () => {
    try {
      const { baseUrl } = await associago.init();
      console.log('API Ready:', baseUrl);
      setStartupError(false);
      setAppState('LOGIN');
    } catch (err) {
      console.error("Init failed:", err);
      setStartupError(true);
    }
  };

  const handleLogin = (association) => {
    associago.setCurrentAssociation(association.id);
    setCurrentAssociation(association);
    // The signed-in person: their named account and the role the backend enforces.
    const account = associago.getSession()?.account || {};
    setCurrentUser({
        id: account.accountId ?? account.id,
        displayName: account.displayName,
        username: account.username,
        role: account.role,
    });
    setAppState('DASHBOARD');
  };

  const leaveToSignIn = () => {
    closeModal(); // or it would come back, empty, for whoever signs in next
    setAppState('LOADING');
    associago.setCurrentAssociation(null);
    setTimeout(() => {
        setCurrentAssociation(null);
        setCurrentUser(null);
        setAppState('LOGIN');
    }, 500);
  };

  // Signing out also ends "Keep me signed in", or the sign-in page would open the app again.
  const handleLogout = async () => {
    if (hasUnsavedForm() && !await askToLeave(t)) return;
    await associago.logout();
    leaveToSignIn();
  };

  // A session that expires (idle time, restart of the backend, account deactivated) leads back to sign-in.
  useEffect(() => {
    const ended = () => {
        notify.info(t('auth.sessionEnded'));
        leaveToSignIn();
    };
    window.addEventListener('associago:session-ended', ended);
    return () => window.removeEventListener('associago:session-ended', ended);
  }, [t]);

  const savePreferences = () => {
      associago.setPreferences({
          language: i18n.language,
          theme: theme
      });
      notify.success(t('common.preferencesSavedSuccessfully'));
  };

  const openModal = async (type, props = {}) => {
      if (modalOpenNow.current && hasUnsavedForm() && !await askToLeave(t)) return;
      setModalSeq(n => n + 1);
      setModalType(type);
      setModalProps(props);
      setModalOpen(true);
  };

  const modalTitle = () => {
      const entry = MODAL_TITLES[modalType];
      if (modalProps.title || !entry) return modalProps.title || '';
      return t(`modalTitle.${entry.key}.${entry.editProp && modalProps[entry.editProp] ? 'edit' : 'new'}`);
  };

  const closeModal = () => {
      setModalOpen(false);
      setModalType(null);
      setModalProps({});
  };

  const renderModalContent = () => {
      const commonProps = { ...modalProps, onCancel: closeModal, onSuccess: () => { modalProps.onSuccess?.(); closeModal(); } };
      switch (modalType) {
          case 'member-form': return <MemberForm {...commonProps} />;
          case 'cease-membership': return <CeaseMembershipForm {...commonProps} />;
          case 'activity-form': return <ActivityForm {...commonProps} />;
          case 'activity-cost-form': return <ActivityCostForm {...commonProps} />;
          case 'activity-instructor-form': return <ActivityInstructorForm {...commonProps} />;
          case 'activity-schedule-form': return <ActivityScheduleForm {...commonProps} />;
          case 'activity-participant-form': return <ActivityParticipantForm {...commonProps} />;
          case 'event-form': return <EventForm {...commonProps} />;
          case 'event-participant-form': return <EventParticipantForm {...commonProps} />;
          case 'assembly-form': return <AssemblyForm {...commonProps} />;
          case 'assembly-motion-form': return <AssemblyMotionForm {...commonProps} />;
          case 'assembly-document-form': return <AssemblyDocumentForm {...commonProps} />;
          case 'assembly-participant-form': return <AssemblyParticipantForm {...commonProps} />;
          case 'inventory-form': return <InventoryForm {...commonProps} />;
          case 'inventory-loan-form': return <InventoryLoanForm {...commonProps} />;
          case 'volunteer-form': return <VolunteerForm {...commonProps} />;
          case 'volunteer-shift-form': return <VolunteerShiftForm {...commonProps} />;
          case 'volunteer-expense-form': return <VolunteerExpenseForm {...commonProps} />;
          default: return null;
      }
  };

  // Read once per sign-in, not on every render (scrolling re-renders the shell).
  const canSwitchAssociation = useMemo(() => associago.getKnownAssociations().length > 1, [currentAssociation]);

  const PAGES = useMemo(() => [
    { id: "dashboard", label: t('nav.dashboard'), icon: "bi-speedometer2", component: Dashboard },
    { id: "members", label: t('nav.members'), icon: "bi-people", component: MemberList },
    { id: "register", label: t('nav.register'), icon: "bi-journal-text", component: MembersRegister },
    { id: "data-review", label: t('nav.dataReview'), icon: "bi-card-checklist", component: DataReview },
    { id: "activities", label: t('nav.activities'), icon: "bi-shapes", component: ActivityList },
    { id: "events", label: t('nav.events'), icon: "bi-calendar-event", component: EventList },
    { id: "fiscal", label: t('nav.fiscal'), icon: "bi-wallet", component: FiscalDashboard },
    { id: "assemblies", label: t('nav.assemblies'), icon: "bi-file-text", component: AssemblyList },
    { id: "inventory", label: t('nav.inventory'), icon: "bi-box-seam", component: InventoryList },
    { id: "volunteers", label: t('nav.volunteers'), icon: "bi-person-check", component: VolunteerList },
    { id: "attendance", label: t('nav.attendance'), icon: "bi-check2-square", component: AttendanceList },
    { id: "coupons", label: t('nav.coupons'), icon: "bi-ticket-perforated", component: CouponList },
    { id: "budget", label: t('nav.budget'), icon: "bi-piggy-bank", component: BudgetDashboard },
    { id: "balance", label: t('nav.balance'), icon: "bi-bar-chart", component: AnnualBalanceDashboard },
    { id: "certificates", label: t('nav.certificates'), icon: "bi-award", component: CertificateList },
    { id: "communications", label: t('nav.communications'), icon: "bi-envelope", component: CommunicationDashboard },
    //{ id: "resources", label: t('nav.resources'), icon: "bi-door-open", component: ResourceBookingDashboard },
    //{ id: "cash-register", label: t('nav.cashRegister'), icon: "bi-banknote", component: CashRegisterDashboard },
    //{ id: "csv-import", label: t('nav.csvImport'), icon: "bi-upload", component: CsvImportDashboard },
    { id: "manual", label: t('common.userManual'), icon: "bi-book", component: ManualDashboard },
    { id: "settings", label: t('nav.settings'), icon: "bi-gear", component: SettingsDashboard },
  ], [t]);

  const activePage = PAGES.find(p => p.id === activeId) || PAGES[0];

  const shell = useMemo(() => ({
    navigate: goTo,
    navTarget,
    clearNavTarget: () => setNavTarget(null),
    pages: PAGES.map(({ id, label }) => ({ id, label })),
    openModal,
    closeModal,
    currentUser,
    currentAssociation,
    currentAssociationId: currentAssociation?.id, // Fix for SettingsDashboard
    theme,
    setTheme,
    zoom,
    setZoom,
    density,
    setDensity,
    savePreferences // Expose savePreferences to shell
  }), [currentUser, currentAssociation, theme, zoom, density, i18n.language, PAGES, navTarget]);

  const profileItems = [
    { id: "account", label: t('profile.myAccount'), icon: "bi-person", onClick: () => goTo("settings", { tab: 'account' }) },
    { id: "settings", label: t('nav.settings'), icon: "bi-gear", onClick: () => goTo("settings") },
    { id: "info", label: t('common.appInfo'), icon: "bi-info-circle" },
    { type: "sep" },
    { id: "logout", label: t('common.logout'), icon: "bi-box-arrow-right", danger: true, onClick: handleLogout }
  ];

  if (appState === 'LOADING') return <SplashScreen message={t(startupError ? 'connection.unavailable' : 'app.loading')} onRetry={startupError ? initApp : undefined} />;
  if (appState === 'LOGIN') return <LoginPage onLogin={handleLogin} />;

  const PageComponent = activePage.component;

  return (
    <div className="jl-root">
      <a className="ag-skip-link" href="#main-content">{t("navigation.skip")}</a>
      <div className="jl-appframe">
        <div className="jl-shell">
            <SupportAppealModal show={Boolean(supportAppeal)} reason={supportAppeal} onClose={() => setSupportAppeal(null)} />
            <CommandPalette shell={shell} isOpen={commandPaletteOpen} onClose={() => setCommandPaletteOpen(false)} />
            <LeftNav items={PAGES} activeId={activeId} onSelect={goTo} onSupport={() => setSupportAppeal('manual')}
                context={{ name: currentAssociation?.nome, onSwitch: canSwitchAssociation ? handleLogout : undefined }}
                peer={peerInstalled ? { onOpen: openPeer } : null} />
            <main className="jl-main">
                <TopHeader
                    title={activePage.label}
                    trail={[currentAssociation?.nome, sectionOf(activePage.id) && t(sectionOf(activePage.id))]}
                    scrolled={scrolled}
                    actions={
                        <>
                            <button type="button" className="btn btn-light ag-search-trigger" onClick={() => setCommandPaletteOpen(true)} aria-keyshortcuts="Control+K Meta+K"
                                title={t('navigation.search')}>
                                <Search size={18} aria-hidden="true" /><span>{t('navigation.search')}</span><kbd aria-hidden="true">Ctrl / ⌘ K</kbd>
                            </button>
                            <button type="button" className="btn btn-light" aria-label={t(theme === 'dark' ? 'common.light' : 'common.dark')} onClick={() => {
                                const nextTheme = theme === 'dark' ? 'light' : 'dark';
                                setTheme(nextTheme);
                                associago.setPreferences({ theme: nextTheme });
                            }}>{theme === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}</button>
                            <NotificationBell associationId={currentAssociation?.id} shell={shell} />
                            <ProfileMenu
                                initials={initialsOf(currentUser?.displayName || currentAssociation?.nome)}
                                title={currentUser?.displayName || currentAssociation?.nome}
                                subtitle={currentUser?.role ? `${t(`role.${currentUser.role}`)} · ${currentAssociation?.nome || ''}` : currentAssociation?.nome}
                                items={profileItems}
                            />
                        </>
                    }
                />
                {isReadOnlyRole(currentUser?.role) && <div className="alert alert-info m-3 mb-0 py-2 small" role="status" data-testid="read-only-banner">
                    {t('access.readOnlyBanner', { role: t(`role.${currentUser.role}`) })}
                </div>}
                {!connected && <div className="alert alert-warning m-3 mb-0" role="alert">
                    <span>{t('connection.unavailable')}</span>
                    <button type="button" className="btn btn-outline-primary ms-3" disabled={connecting} onClick={async () => {
                        setConnecting(true);
                        try { await associago.reconnect(); setConnected(true); }
                        catch { setConnected(false); }
                        finally { setConnecting(false); }
                    }}>{t('common.retry')}</button>
                </div>}
                <section className="jl-content" id="main-content" tabIndex={-1} data-page={activeId}
                    onScroll={event => { const next = event.currentTarget.scrollTop > 0; if (next !== scrolled) setScrolled(next); }}>
                    <div className="jl-page p-4">
                        <ErrorBoundary>
                            <Suspense fallback={<PageLoading label={t('common.loading')} />}>
                                <PageComponent key={`${activeId}:${navSeq}`} shell={shell} associationId={currentAssociation?.id} />
                            </Suspense>
                        </ErrorBoundary>
                    </div>
                </section>
            </main>
        </div>
      </div>
      <Modal key={modalSeq} isOpen={modalOpen} onClose={closeModal} title={modalTitle()}>
          <Suspense fallback={<PageLoading label={t('common.loading')} />}>{renderModalContent()}</Suspense>
      </Modal>



    </div>
  );
}

export default App;
