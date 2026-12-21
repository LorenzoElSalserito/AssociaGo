import React, { useState, useEffect } from "react";
import { useTranslation } from 'react-i18next';
import LanguageMenu from './LanguageMenu';
import { applyLanguage } from '../i18n';
import icon6 from '../assets/brand-mark.png';
import { associago } from "../api.js";
import { Lock, Building, Mail, ArrowRight, Plus, Trash2, Hash, Eye, EyeOff, ShieldCheck, AlertCircle, ChevronRight, User, UserCheck } from 'lucide-react';
import { ACCOUNT_PASSWORD_MIN, USERNAME_PATTERN, normalizeUsername } from '../access';
import { confirmAction } from '../feedback';
import RequiredLegend from './RequiredLegend';
import ErrorSummary from './ErrorSummary';
import FieldError from './FieldError';
import { fieldErrorProps } from '../utils/fieldError';
import useFormValidation from '../utils/useFormValidation';

// Per-language fiscal code / VAT rules used by the entity registration form.
// Country prefix (DE/FR/ES) is optional where the user might enter only the
// numeric/alphanumeric part. The UK has multiple valid identifier formats
// (Charity, CRN, UTR, VAT) so it uses a custom validator instead of a regex.
const UK_FISCAL_CODE_PATTERNS = [
    { name: "Charity Number",         regex: /^[0-9]{6,7}$/ },         // 6 or 7 digits
    { name: "Company Reg. Number",    regex: /^[0-9]{8}$/ },           // 8 digits
    { name: "Company Reg. Number",    regex: /^[A-Z]{2}[0-9]{6}$/ },   // 2 letters + 6 digits (e.g. CE123456)
    { name: "Unique Taxpayer Ref.",   regex: /^[0-9]{10}$/ },          // UTR: 10 digits
    { name: "VAT Number",             regex: /^GB[0-9]{9}$/ }          // VAT: GB + 9 digits
];

function normalizeFiscalCode(value) {
    return (value || "").trim().toUpperCase().replace(/\s+/g, "");
}

function validateUkFiscalCode(value) {
    const v = normalizeFiscalCode(value);
    return UK_FISCAL_CODE_PATTERNS.some(p => p.regex.test(v));
}

const FISCAL_CODE_RULES = {
    it: { regex: /^[0-9]{11}$/,                  maxLength: 11, example: "12345678901" },
    de: { regex: /^(DE)?[0-9]{9}$/,              maxLength: 11, example: "DE123456789" },
    fr: { regex: /^(FR)?[A-Z0-9]{2}[0-9]{9}$/,   maxLength: 13, example: "FRXX123456789" },
    es: { regex: /^(ES)?[A-Z][0-9]{7}[A-Z0-9]$/, maxLength: 11, example: "ESA1234567B" },
    en: {
        validator: validateUkFiscalCode,
        maxLength: 11,
        // The UI hint lists every accepted UK identifier so the user knows
        // they can enter Charity Number, CRN, UTR or VAT Number.
        example: "GB123456789 / 12345678 / 1234567 / CE123456"
    }
};

function validateFiscalCodeForLanguage(value, language) {
    const rule = FISCAL_CODE_RULES[language] || FISCAL_CODE_RULES.it;
    if (typeof rule.validator === "function") {
        return rule.validator(value);
    }
    return rule.regex.test(normalizeFiscalCode(value));
}

export default function LoginPage({ onLogin }) {
    const { t, i18n } = useTranslation();
    const wizardValidation = useFormValidation({
        name: t('form.validation.associationName'),
        fiscalCode: t('form.validation.taxCode'),
        email: (validity) => t(validity.valueMissing ? 'form.validation.email' : 'form.validation.emailFormat'),
        adminName: t('auth.nameRequired'),
        adminUsername: t('auth.usernameFormat'),
        password: (validity) => t(validity.valueMissing ? 'form.validation.password' : 'auth.passwordMinLengthCount', { count: ACCOUNT_PASSWORD_MIN }),
    });
    const { errors: wizardErrors } = wizardValidation;

    const [view, setView] = useState("loading");
    const [associations, setAssociations] = useState([]);
    const [selectedAssoc, setSelectedAssoc] = useState(null);

    // Form Data Esteso
    const [formData, setFormData] = useState({
        name: "",
        slug: "",
        email: "",
        password: "",
        type: "APS", // Default
        fiscalCode: "",
        adminName: "",
        adminUsername: ""
    });

    const [usernameInput, setUsernameInput] = useState("");
    const [passwordInput, setPasswordInput] = useState("");
    // Whether each association already has named accounts (false: still on the single password of
    // earlier versions, so the first sign-in leads to the mandatory creation of a personal account).
    const [accountsReady, setAccountsReady] = useState({});
    const [setupToken, setSetupToken] = useState(null);
    const [setupForm, setSetupForm] = useState({ displayName: "", username: "", password: "", confirm: "" });
    const [changeForm, setChangeForm] = useState({ password: "", confirm: "" });
    const [signedInPassword, setSignedInPassword] = useState("");
    const [rememberMe, setRememberMe] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showSetupPassword, setShowSetupPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [failedAttempts, setFailedAttempts] = useState({});
    const [recoveryOpen, setRecoveryOpen] = useState(false);
    const [recoveryReason, setRecoveryReason] = useState("manual");
    const [recoveryStep, setRecoveryStep] = useState("ownership");
    const [recoveryAssociations, setRecoveryAssociations] = useState([]);
    const [recoverySelectedId, setRecoverySelectedId] = useState(null);
    const [recoveryFiscalCode, setRecoveryFiscalCode] = useState("");
    const [recoveryPassword, setRecoveryPassword] = useState("");
    const [recoveryPasswordConfirm, setRecoveryPasswordConfirm] = useState("");
    const [recoveryError, setRecoveryError] = useState(null);
    const [recoveryLoading, setRecoveryLoading] = useState(false);
    // After the tax code: { accountsReady, admins } of the association being recovered.
    const [recoveryTarget, setRecoveryTarget] = useState(null);
    const [recoveryUsername, setRecoveryUsername] = useState("");

    useEffect(() => { bootstrap(); }, []);
    // The wizard form remounts at each visit and must start clean: reset on leaving it, so the next
    // visit never renders (and focuses) the summary of the last one, not even for one frame.
    const resetWizard = wizardValidation.reset;
    useEffect(() => { if (view !== 'create') resetWizard(); }, [view, resetWizard]);

    const bootstrap = async () => {
        let list = associago.getKnownAssociations();
        // The sign-in list is open before signing in: it drops associations deleted meanwhile and says
        // which ones still use the single password. Unreachable backend: keep the cache as it is.
        try {
            const remote = await associago.listAssociationsForSignIn();
            if (Array.isArray(remote)) {
                const present = new Set(remote.map(a => a.id));
                list.filter(a => !present.has(a.id)).forEach(a => associago.removeKnownAssociation(a.id));
                list = associago.getKnownAssociations();
                setAccountsReady(Object.fromEntries(remote.map(a => [a.id, Boolean(a.accountsReady)])));
            }
        } catch (e) {
            // offline: the list stays as cached
        }
        setAssociations(list);

        // "Keep me signed in": a remember token of a known association signs in without the password.
        const stored = associago.getPreferences().autologin;
        if (stored?.rememberToken && list.some(a => a.id === stored.associationId)) {
            try {
                const session = await associago.resume();
                if (session) {
                    enterApp(session, false);
                    return;
                }
            } catch (e) {
                // expired or revoked: sign in with the password
            }
        }

        setView(list.length === 0 ? "create" : "list");
    };

    const handleAssociationClick = (assoc) => {
        setSelectedAssoc(assoc);
        setView("login-password");
        setError(null);
        setUsernameInput(associago.rememberedUsername(assoc.id));
        setPasswordInput("");
    };

    // An association still on the single password of earlier versions signs in with that password alone.
    const usesSinglePassword = (assoc) => accountsReady[assoc?.id] === false;

    const handlePasswordSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        const legacy = usesSinglePassword(selectedAssoc);
        try {
            const result = await associago.login(selectedAssoc.id, legacy ? null : normalizeUsername(usernameInput), passwordInput, rememberMe);
            if (result?.setupRequired) {
                openAccountSetup(result.setupToken);
                return;
            }
            setSignedInPassword(passwordInput);
            enterApp(result, true);
        } catch (err) {
            setLoading(false);
            if (err.status !== 401 && err.status !== 429) {
                setError(err.message || t("auth.invalidPassword"));
                return;
            }
            setError(err.message || t("auth.invalidPassword"));
            const nextAttempts = (failedAttempts[selectedAssoc.id] || 0) + 1;
            setFailedAttempts({ ...failedAttempts, [selectedAssoc.id]: nextAttempts });
            if (nextAttempts >= 2) {
                await openRecovery("too-many");
            }
        }
    };

    const openAccountSetup = (token) => {
        setSetupToken(token);
        setSetupForm({ displayName: "", username: "", password: "", confirm: "" });
        setError(null);
        setLoading(false);
        setView("setup-account");
    };

    // Mandatory step for an association coming from an earlier version: its first named account (administrator).
    const handleAccountSetupSubmit = async (e) => {
        e.preventDefault();
        const username = normalizeUsername(setupForm.username);
        if (!setupForm.displayName.trim()) { setError(t("auth.nameRequired")); return; }
        if (!USERNAME_PATTERN.test(username)) { setError(t("auth.usernameFormat")); return; }
        if (setupForm.password.length < ACCOUNT_PASSWORD_MIN) { setError(t("auth.passwordMinLengthCount", { count: ACCOUNT_PASSWORD_MIN })); return; }
        if (setupForm.password !== setupForm.confirm) { setError(t("auth.passwordsDoNotMatch")); return; }
        setLoading(true);
        setError(null);
        try {
            const session = await associago.setupFirstAccount({ setupToken, username, displayName: setupForm.displayName.trim(),
                password: setupForm.password, remember: rememberMe });
            setAccountsReady(current => ({ ...current, [selectedAssoc.id]: true }));
            enterApp(session, false);
        } catch (err) {
            setLoading(false);
            setError(err.message || t("auth.setupFailed"));
            if (err.status === 401) {
                // The setup expired: the old password opens it again.
                setPasswordInput("");
                setView("login-password");
            }
        }
    };

    const handleCreateSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        if (!wizardValidation.validate(e.currentTarget)) return;

        if (!validateFiscalCodeForLanguage(formData.fiscalCode, i18n.language)) {
            const example = (FISCAL_CODE_RULES[i18n.language] || FISCAL_CODE_RULES.it).example;
            setError(t("auth.invalidFiscalCodeFormatExpected", { example }));
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const adminUsername = normalizeUsername(formData.adminUsername);
            const payload = {
                name: formData.name,
                email: formData.email,
                password: formData.password,
                type: formData.type,
                taxCode: formData.fiscalCode,
                adminName: formData.adminName.trim(),
                adminUsername,
                slug: formData.slug || formData.name.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-')
            };

            const newAssoc = await associago.setupAssociation(payload);
            setAccountsReady(current => ({ ...current, [newAssoc.id]: true }));
            const session = await associago.login(newAssoc.id, adminUsername, formData.password, rememberMe);
            enterApp({ ...session, association: newAssoc }, false);
        } catch (err) {
            setError(err.message || t("auth.setupFailed"));
            setLoading(false);
        }
    };

    // Signed in: an account whose password an administrator assigned chooses its own first.
    const enterApp = (session, mayAskNewPassword) => {
        const association = session.association?.id
            ? associago.upsertKnownAssociation(session.association)
            : selectedAssoc;
        setAssociations(associago.getKnownAssociations());
        setSelectedAssoc(association);
        if (session.mustChangePassword && mayAskNewPassword) {
            setChangeForm({ password: "", confirm: "" });
            setError(null);
            setLoading(false);
            setView("change-password");
            return;
        }
        associago.setCurrentAssociation(association.id);
        onLogin(association);
    };

    const handleForcedChangeSubmit = async (e) => {
        e.preventDefault();
        if (changeForm.password.length < ACCOUNT_PASSWORD_MIN) { setError(t("auth.passwordMinLengthCount", { count: ACCOUNT_PASSWORD_MIN })); return; }
        if (changeForm.password !== changeForm.confirm) { setError(t("auth.passwordsDoNotMatch")); return; }
        setLoading(true);
        setError(null);
        try {
            await associago.changePassword(signedInPassword, changeForm.password);
            let session = associago.getSession();
            if (rememberMe) {
                // A new password ends the old remember tokens: sign in once more to keep this one.
                session = await associago.login(selectedAssoc.id, session.account.username, changeForm.password, true);
            }
            setSignedInPassword("");
            enterApp({ ...session, mustChangePassword: false }, false);
        } catch (err) {
            setLoading(false);
            setError(err.message || t("auth.setupFailed"));
        }
    };

    const leaveSignIn = async () => {
        await associago.logout();
        setError(null);
        setLoading(false);
        setView("list");
    };

    const openRecovery = async (reason = "manual") => {
        setRecoveryReason(reason);
        setRecoveryStep("ownership");
        setRecoveryError(null);
        setRecoveryFiscalCode("");
        setRecoveryPassword("");
        setRecoveryPasswordConfirm("");
        setRecoveryTarget(null);
        setRecoveryUsername("");
        setRecoverySelectedId(selectedAssoc?.id || null);
        setRecoveryOpen(true);
        setRecoveryLoading(true);
        try {
            const list = await associago.getRecoveryAssociations();
            setRecoveryAssociations(list || []);
            if (!selectedAssoc?.id && list?.length === 1) {
                setRecoverySelectedId(list[0].id);
            }
        } catch (err) {
            setRecoveryError(t("auth.unableToLoadRecoveryAssociations"));
        } finally {
            setRecoveryLoading(false);
        }
    };

    const closeRecovery = () => {
        setRecoveryOpen(false);
        setRecoveryError(null);
        setRecoveryLoading(false);
    };

    const confirmRecoveryOwnership = () => {
        if (!recoverySelectedId) {
            setRecoveryError(t("auth.selectTheAssociationToRecover"));
            return;
        }
        setRecoveryError(null);
        setRecoveryStep("reset");
    };

    const handleRecoverySubmit = async (e) => {
        e.preventDefault();
        if (!recoveryFiscalCode.trim()) {
            setRecoveryError(t("common.fiscalCodeIsRequired"));
            return;
        }
        if (!recoveryTarget) {
            // First the tax code: it proves the association is yours, then the administrator to recover.
            setRecoveryLoading(true);
            setRecoveryError(null);
            try {
                const target = await associago.getRecoveryAdmins(recoverySelectedId, recoveryFiscalCode);
                setRecoveryTarget(target);
                setRecoveryUsername(target?.admins?.[0] || "");
            } catch (err) {
                setRecoveryError(err.status === 429 ? err.message : t("auth.recoveryDataDoesNotMatch"));
            } finally {
                setRecoveryLoading(false);
            }
            return;
        }
        const minLength = recoveryTarget.accountsReady ? ACCOUNT_PASSWORD_MIN : 6;
        if (recoveryPassword.length < minLength) {
            setRecoveryError(recoveryTarget.accountsReady ? t("auth.passwordMinLengthCount", { count: minLength }) : t("auth.passwordMinLength"));
            return;
        }
        if (recoveryPassword !== recoveryPasswordConfirm) {
            setRecoveryError(t("auth.passwordsDoNotMatch"));
            return;
        }

        setRecoveryLoading(true);
        setRecoveryError(null);
        try {
            const username = recoveryTarget.accountsReady ? recoveryUsername : null;
            const association = await associago.resetPassword(recoverySelectedId, recoveryFiscalCode, recoveryPassword, username);
            const normalized = associago.upsertKnownAssociation(association);
            setAssociations(associago.getKnownAssociations());
            setSelectedAssoc(normalized);
            associago.setPreferences({ autologin: null });
            const result = await associago.login(normalized.id, username, recoveryPassword);
            closeRecovery();
            if (result?.setupRequired) {
                openAccountSetup(result.setupToken);
                return;
            }
            enterApp(result, false);
        } catch (err) {
            setRecoveryError(t("auth.recoveryDataDoesNotMatch"));
            setRecoveryLoading(false);
        }
    };

    const handleDelete = async (e, id, name) => {
        e.stopPropagation();
        if (await confirmAction({ title: t('confirm.knownAssociation.title', { name }), message: t('confirm.removeFromListConsequence'), confirmLabel: t('confirm.knownAssociation.action'), danger: true })) {
            const newList = associago.removeKnownAssociation(id);
            setAssociations(newList);
            if (newList.length === 0) setView("create");
        }
    };

    if (view === "loading") return <div className="ag-login d-flex vh-100 justify-content-center align-items-center"><div className="spinner-border text-light" role="status" aria-label={t("common.loading")}></div></div>;

    return (
        <div className="ag-login min-vh-100 d-flex align-items-center justify-content-center">
            <div className={`card login-card ${view === "create" || view === "setup-account" ? "is-wide" : ""}`}>
                {/* Sign-in as in LibrePM (suite): navy field, centred white card, the logo tile over the name,
                    the language as a globe button with a menu of the languages under their own names. */}
                <LanguageMenu onChange={(code) => { applyLanguage(code); associago.setPreferences({ language: code }); }} />
                <div className="ag-login-header text-center">
                    <img src={icon6} alt="" className="ag-login-brand" />
                    <h1 className="ag-login-title">AssociaGo</h1>
                    <p className="ag-login-subtitle">{t("auth.desktopEdition")}</p>
                </div>

                <div className="card-body p-0">
                    {error && <div className="alert alert-danger py-2 small d-flex align-items-center" role="alert"><AlertCircle size={16} className="me-2 flex-shrink-0" aria-hidden="true" /> {error}</div>}

                    {view === "list" && (
                        <div key="list" className="ag-view">
                            <h5 className="text-center mb-4 text-muted">{t("auth.selectAssociation")}</h5>
                            <div className="d-grid gap-2 mb-4 ag-stagger">
                                {associations.map(assoc => (
                                    <div key={assoc.id} className="ag-choice" role="button" tabIndex={0}
                                         onClick={() => handleAssociationClick(assoc)}
                                         onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); handleAssociationClick(assoc); } }}>
                                        <div className="ag-choice-avatar">{assoc.nome ? assoc.nome.substring(0,2).toUpperCase() : "??"}</div>
                                        <div className="text-truncate flex-grow-1">
                                            <div className="fw-bold text-truncate">{assoc.nome}</div>
                                            <div className="small text-muted text-truncate">{assoc.tipo} • {assoc.email}</div>
                                        </div>
                                        <button type="button" className="btn btn-link text-danger p-1 ag-choice-delete" onClick={(e) => handleDelete(e, assoc.id, assoc.nome || assoc.name)} aria-label={t("auth.removeAssociation")}>
                                            <Trash2 size={16} />
                                        </button>
                                        <ChevronRight size={18} className="ag-choice-chevron" aria-hidden="true" />
                                    </div>
                                ))}
                            </div>
                            <button className="btn btn-link w-100 text-decoration-none text-muted" onClick={() => setView("create")}>
                                <Plus size={18} className="me-1" /> {t("auth.addAnotherAssociation")}
                            </button>
                        </div>
                    )}

                    {view === "login-password" && (
                        <form key="login-password" onSubmit={handlePasswordSubmit} className="ag-view ag-stagger">
                            <div className="text-center mb-4">
                                <h5 className="fw-bold">{selectedAssoc?.nome}</h5>
                                <p className="text-muted small">{selectedAssoc?.email}</p>
                            </div>
                            {usesSinglePassword(selectedAssoc) ? (
                                <p className="ag-login-note small mb-3" id="login-legacy-note">{t("auth.legacySignInHint")}</p>
                            ) : (
                                <div className="mb-3">
                                    <label htmlFor="login-username" className="form-label small fw-bold text-muted">{t("auth.username")}</label>
                                    <div className="input-group">
                                        <span className="input-group-text bg-light border-end-0"><User size={18} className="text-muted" aria-hidden="true" /></span>
                                        <input id="login-username" type="text" className="form-control bg-light border-start-0" autoComplete="username"
                                            autoCapitalize="none" spellCheck={false} autoFocus={!usernameInput}
                                            value={usernameInput} onChange={e => setUsernameInput(e.target.value)} />
                                    </div>
                                </div>
                            )}
                            <div className="mb-3">
                                <label htmlFor="login-page-field-4" className="form-label small fw-bold text-muted">{t("common.password")}</label>
                                <div className="input-group">
                                    <span className="input-group-text bg-light border-end-0"><Lock size={18} className="text-muted"/></span>
                                    <input id="login-page-field-4" type={showPassword ? "text" : "password"} className="form-control bg-light border-start-0"
                                        autoFocus={usesSinglePassword(selectedAssoc) || Boolean(usernameInput)} autoComplete="current-password"
                                        aria-describedby={usesSinglePassword(selectedAssoc) ? "login-legacy-note" : undefined}
                                        value={passwordInput} onChange={e => setPasswordInput(e.target.value)} placeholder="••••••••" />
                                    <button type="button" className="input-group-text bg-light border-start-0" onClick={() => setShowPassword((current) => !current)} aria-label={t('form.showPassword')} aria-pressed={showPassword}>
                                        {showPassword ? <EyeOff size={18} className="text-muted" aria-hidden="true" /> : <Eye size={18} className="text-muted" aria-hidden="true" />}
                                    </button>
                                </div>
                            </div>
                            <div className="form-check mb-4">
                                <input className="form-check-input" type="checkbox" id="rem" checked={rememberMe} onChange={e => setRememberMe(e.target.checked)} />
                                <label className="form-check-label small text-muted" htmlFor="rem">{t("common.keepMeLoggedIn")}</label>
                            </div>
                            <div className="d-grid gap-2">
                                <button type="submit" className="btn btn-primary py-2 fw-bold" disabled={loading}>
                                    {loading ? <span className="spinner-border spinner-border-sm"/> : t("auth.login")}
                                </button>
                                <button type="button" className="btn btn-outline-primary" onClick={() => openRecovery("manual")}>
                                    <ShieldCheck size={16} className="me-1" /> {t("auth.forgotPassword")}
                                </button>
                                <button type="button" className="btn btn-light text-muted" onClick={() => setView("list")}>{t("common.back")}</button>
                            </div>
                        </form>
                    )}

                    {view === "setup-account" && (
                        <form key="setup-account" onSubmit={handleAccountSetupSubmit} className="ag-view ag-stagger" noValidate>
                            <div className="text-center mb-3">
                                <UserCheck size={28} className="text-primary mb-2" aria-hidden="true" />
                                <h5 className="fw-bold">{t("auth.setupAccountTitle")}</h5>
                                <p className="text-muted small mb-0">{t("auth.setupAccountIntro", { name: selectedAssoc?.nome })}</p>
                            </div>
                            <div className="mb-3">
                                <label htmlFor="setup-account-name" className="form-label small fw-bold text-muted ag-required">{t("auth.fullName")}</label>
                                <input id="setup-account-name" type="text" className="form-control bg-light" autoComplete="name" autoFocus required maxLength={200}
                                    value={setupForm.displayName} onChange={e => setSetupForm({ ...setupForm, displayName: e.target.value })} />
                            </div>
                            <div className="mb-3">
                                <label htmlFor="setup-account-username" className="form-label small fw-bold text-muted ag-required">{t("auth.username")}</label>
                                <input id="setup-account-username" type="text" className="form-control bg-light" autoComplete="username" autoCapitalize="none" spellCheck={false}
                                    required maxLength={64} aria-describedby="setup-account-username-hint"
                                    value={setupForm.username} onChange={e => setSetupForm({ ...setupForm, username: e.target.value })} />
                                <small id="setup-account-username-hint" className="text-muted">{t("auth.usernameHint")}</small>
                            </div>
                            <div className="row g-2 mb-4">
                                <div className="col-sm-6">
                                    <label htmlFor="setup-account-password" className="form-label small fw-bold text-muted ag-required">{t("auth.adminPassword")}</label>
                                    <input id="setup-account-password" type="password" className="form-control bg-light" autoComplete="new-password" required minLength={ACCOUNT_PASSWORD_MIN}
                                        aria-describedby="setup-account-password-hint"
                                        value={setupForm.password} onChange={e => setSetupForm({ ...setupForm, password: e.target.value })} />
                                    <small id="setup-account-password-hint" className="text-muted">{t("auth.passwordMinLengthCount", { count: ACCOUNT_PASSWORD_MIN })}</small>
                                </div>
                                <div className="col-sm-6">
                                    <label htmlFor="setup-account-confirm" className="form-label small fw-bold text-muted ag-required">{t("auth.confirmPassword")}</label>
                                    <input id="setup-account-confirm" type="password" className="form-control bg-light" autoComplete="new-password" required
                                        value={setupForm.confirm} onChange={e => setSetupForm({ ...setupForm, confirm: e.target.value })} />
                                </div>
                            </div>
                            <div className="d-grid gap-2">
                                <button type="submit" className="btn btn-primary py-2 fw-bold ag-btn-arrow" disabled={loading}>
                                    {loading ? <span className="spinner-border spinner-border-sm"/> : <>{t("auth.setupAccountSubmit")} <ArrowRight size={16} className="ms-1" aria-hidden="true" /></>}
                                </button>
                                <button type="button" className="btn btn-light text-muted" onClick={() => { setError(null); setView("list"); }}>{t("common.cancel")}</button>
                            </div>
                        </form>
                    )}

                    {view === "change-password" && (
                        <form key="change-password" onSubmit={handleForcedChangeSubmit} className="ag-view ag-stagger" noValidate>
                            <div className="text-center mb-3">
                                <Lock size={28} className="text-primary mb-2" aria-hidden="true" />
                                <h5 className="fw-bold">{t("auth.mustChangeTitle")}</h5>
                                <p className="text-muted small mb-0">{t("auth.mustChangeIntro")}</p>
                            </div>
                            <div className="mb-3">
                                <label htmlFor="change-password-new" className="form-label small fw-bold text-muted ag-required">{t("auth.newPassword")}</label>
                                <input id="change-password-new" type="password" className="form-control bg-light" autoComplete="new-password" autoFocus required minLength={ACCOUNT_PASSWORD_MIN}
                                    aria-describedby="change-password-hint"
                                    value={changeForm.password} onChange={e => setChangeForm({ ...changeForm, password: e.target.value })} />
                                <small id="change-password-hint" className="text-muted">{t("auth.passwordMinLengthCount", { count: ACCOUNT_PASSWORD_MIN })}</small>
                            </div>
                            <div className="mb-4">
                                <label htmlFor="change-password-confirm" className="form-label small fw-bold text-muted ag-required">{t("auth.confirmNewPassword")}</label>
                                <input id="change-password-confirm" type="password" className="form-control bg-light" autoComplete="new-password" required
                                    value={changeForm.confirm} onChange={e => setChangeForm({ ...changeForm, confirm: e.target.value })} />
                            </div>
                            <div className="d-grid gap-2">
                                <button type="submit" className="btn btn-primary py-2 fw-bold" disabled={loading}>
                                    {loading ? <span className="spinner-border spinner-border-sm"/> : t("auth.mustChangeSubmit")}
                                </button>
                                <button type="button" className="btn btn-light text-muted" onClick={leaveSignIn}>{t("common.logout")}</button>
                            </div>
                        </form>
                    )}

                    {view === "create" && (
                        <form key="create" {...wizardValidation.formProps} onSubmit={handleCreateSubmit} className="ag-view ag-stagger">
                            <div className="text-center mb-3">
                                <h5 className="fw-bold">{t("auth.setupNewAssociation")}</h5>
                                <p className="text-muted small mb-0">{t("auth.initializeYourLocalDatabase")}</p>
                                <RequiredLegend />
                            </div>
                            <ErrorSummary errors={wizardErrors} submitCount={wizardValidation.submitCount} />

                            <div className="ag-wizard-section"><span className="ag-wizard-section-index">1</span>{t("auth.associationDetails")}</div>

                            <div className="row g-2 mb-3">
                                <div className="col-8">
                                    <label htmlFor="login-page-name" className="form-label small fw-bold text-muted ag-required">{t("common.associationName")}</label>
                                    <div className="input-group">
                                        <span className="input-group-text bg-light border-end-0"><Building size={18} className="text-muted"/></span>
                                        <input id="login-page-name" type="text" className="form-control bg-light border-start-0" name="name" required {...fieldErrorProps(wizardErrors, 'name', 'login-page-name')}
                                            value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                                    </div>
                                    <FieldError error={wizardErrors.name} field="login-page-name" />
                                </div>
                                <div className="col-4">
                                    <label htmlFor="login-page-type" className="form-label small fw-bold text-muted">{t("common.type")}</label>
                                    <select id="login-page-type" className="form-select bg-light" value={formData.type} onChange={e => setFormData({...formData, type: e.target.value})}>
                                        <option value="APS">APS</option>
                                        <option value="ASD">ASD</option>
                                        <option value="ODV">ODV</option>
                                        <option value="ETS">ETS</option>
                                        <option value="Altro">{t("common.other")}</option>
                                    </select>
                                </div>
                            </div>

                            <div className="mb-3">
                                <label htmlFor="login-page-fiscal-code" className="form-label small fw-bold text-muted ag-required">{t("auth.fiscalCodeCF")}</label>
                                <div className="input-group">
                                    <span className="input-group-text bg-light border-end-0"><Hash size={18} className="text-muted"/></span>
                                    <input id="login-page-fiscal-code" type="text" className="form-control bg-light border-start-0" name="fiscalCode" required {...fieldErrorProps(wizardErrors, 'fiscalCode', 'login-page-fiscal-code')}
                                        placeholder={(FISCAL_CODE_RULES[i18n.language] || FISCAL_CODE_RULES.it).example}
                                        maxLength={(FISCAL_CODE_RULES[i18n.language] || FISCAL_CODE_RULES.it).maxLength}
                                        value={formData.fiscalCode} onChange={e => setFormData({...formData, fiscalCode: e.target.value.toUpperCase()})} />
                                </div>
                                <FieldError error={wizardErrors.fiscalCode} field="login-page-fiscal-code" />
                                <small className="text-muted">{t("auth.format")}: {(FISCAL_CODE_RULES[i18n.language] || FISCAL_CODE_RULES.it).example}</small>
                            </div>

                            <div className="ag-wizard-section mt-4"><span className="ag-wizard-section-index">2</span>{t("auth.administratorAccess")}</div>

                            <div className="row g-2 mb-3">
                                <div className="col-sm-6">
                                    <label htmlFor="login-page-admin-name" className="form-label small fw-bold text-muted ag-required">{t("auth.fullName")}</label>
                                    <div className="input-group">
                                        <span className="input-group-text bg-light border-end-0"><User size={18} className="text-muted" aria-hidden="true" /></span>
                                        <input id="login-page-admin-name" type="text" className="form-control bg-light border-start-0" name="adminName" required maxLength={200} autoComplete="name"
                                            {...fieldErrorProps(wizardErrors, 'adminName', 'login-page-admin-name')}
                                            value={formData.adminName} onChange={e => setFormData({...formData, adminName: e.target.value})} />
                                    </div>
                                    <FieldError error={wizardErrors.adminName} field="login-page-admin-name" />
                                </div>
                                <div className="col-sm-6">
                                    <label htmlFor="login-page-admin-username" className="form-label small fw-bold text-muted ag-required">{t("auth.username")}</label>
                                    <div className="input-group">
                                        <span className="input-group-text bg-light border-end-0"><UserCheck size={18} className="text-muted" aria-hidden="true" /></span>
                                        <input id="login-page-admin-username" type="text" className="form-control bg-light border-start-0" name="adminUsername" required
                                            pattern="[a-zA-Z0-9][a-zA-Z0-9._\-]{2,63}" maxLength={64} autoComplete="username" autoCapitalize="none" spellCheck={false}
                                            {...fieldErrorProps(wizardErrors, 'adminUsername', 'login-page-admin-username')}
                                            value={formData.adminUsername} onChange={e => setFormData({...formData, adminUsername: e.target.value})} />
                                    </div>
                                    <FieldError error={wizardErrors.adminUsername} field="login-page-admin-username" />
                                </div>
                            </div>

                            <div className="row g-2 mb-3">
                            <div className="col-sm-6">
                                <label htmlFor="login-page-email" className="form-label small fw-bold text-muted ag-required">{t("auth.adminEmail")}</label>
                                <div className="input-group">
                                    <span className="input-group-text bg-light border-end-0"><Mail size={18} className="text-muted"/></span>
                                    <input id="login-page-email" type="email" className="form-control bg-light border-start-0" name="email" required {...fieldErrorProps(wizardErrors, 'email', 'login-page-email')}
                                        value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
                                </div>
                                <FieldError error={wizardErrors.email} field="login-page-email" />
                            </div>
                            <div className="col-sm-6">
                                <label htmlFor="login-page-password" className="form-label small fw-bold text-muted ag-required">{t("auth.adminPassword")}</label>
                                <div className="input-group">
                                    <span className="input-group-text bg-light border-end-0"><Lock size={18} className="text-muted"/></span>
                                    <input id="login-page-password" type={showSetupPassword ? "text" : "password"} className="form-control bg-light border-start-0" name="password" required {...fieldErrorProps(wizardErrors, 'password', 'login-page-password')} minLength={ACCOUNT_PASSWORD_MIN} autoComplete="new-password"
                                        value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} />
                                    <button type="button" className="input-group-text bg-light border-start-0" onClick={() => setShowSetupPassword((current) => !current)} aria-label={t('form.showPassword')} aria-pressed={showSetupPassword}>
                                        {showSetupPassword ? <EyeOff size={18} className="text-muted" aria-hidden="true" /> : <Eye size={18} className="text-muted" aria-hidden="true" />}
                                    </button>
                                </div>
                                <FieldError error={wizardErrors.password} field="login-page-password" />
                            </div>
                            </div>

                            <div className="form-check mb-4">
                                <input className="form-check-input" type="checkbox" id="setup-rem" checked={rememberMe} onChange={e => setRememberMe(e.target.checked)} />
                                <label className="form-check-label small text-muted" htmlFor="setup-rem">{t("common.keepMeLoggedIn")}</label>
                            </div>

                            <div className="d-grid gap-2">
                                <button type="submit" className="btn btn-primary py-2 fw-bold ag-btn-arrow" disabled={loading}>
                                    {loading ? <span className="spinner-border spinner-border-sm"/> : <>{t("auth.initializeDatabase")} <ArrowRight size={16} className="ms-1"/></>}
                                </button>
                                {associations.length > 0 && (
                                    <button type="button" className="btn btn-light text-muted" onClick={() => setView("list")}>{t("common.cancel")}</button>
                                )}
                            </div>
                        </form>
                    )}
                </div>
            </div>
            <style>{`
                .login-card .lang-switch select { min-width: 64px; }
                .login-card h3 { letter-spacing: .5px; }
                .ag-login-note { background: var(--bs-tertiary-bg); border-radius: var(--ag-radius-md); padding: .6rem .75rem; color: var(--bs-body-color); }
                .recovery-modal-backdrop { background: rgba(15, 23, 42, .55); }
                .recovery-modal { width: min(560px, 94vw); max-height: 92vh; overflow: auto; }
                @media (max-width: 480px) {
                    .login-card { border-radius: 14px !important; }
                }
            `}</style>
            {recoveryOpen && (
                <div className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center recovery-modal-backdrop p-3" style={{ zIndex: 1080 }}>
                    <div className="bg-white shadow-lg recovery-modal" style={{ borderRadius: 8 }}>
                        <div className="p-4 border-bottom">
                            <div className="d-flex align-items-center gap-2">
                                <div className="bg-primary bg-opacity-10 text-primary d-flex align-items-center justify-content-center" style={{ width: 40, height: 40, borderRadius: 8 }}>
                                    <ShieldCheck size={22} />
                                </div>
                                <div>
                                    <h5 className="mb-0 fw-bold">
                                        {recoveryReason === "too-many" ? t("auth.recoverAccessSecurely") : t("auth.passwordRecovery")}
                                    </h5>
                                    <div className="small text-muted">{t("auth.localDatabaseAccessRecovery")}</div>
                                </div>
                            </div>
                        </div>

                        <div className="p-4">
                            {recoveryError && <div className="alert alert-danger py-2 small">{recoveryError}</div>}

                            {recoveryStep === "ownership" && (
                                <>
                                    <h6 className="fw-bold mb-3">{t("auth.areTheseAssociationsYours")}</h6>
                                    {recoveryLoading ? (
                                        <div className="text-center py-4"><span className="spinner-border spinner-border-sm" /></div>
                                    ) : (
                                        <div>
                                            <label htmlFor="login-page-field" className="form-label small fw-bold text-muted">{t("auth.selectAssociation")}</label>
                                            <select id="login-page-field"
                                                className="form-select bg-light"
                                                value={recoverySelectedId || ""}
                                                onChange={(e) => setRecoverySelectedId(Number(e.target.value))}
                                            >
                                                <option value="" disabled>{t("auth.selectTheAssociationToRecover")}</option>
                                                {recoveryAssociations.map((assoc) => (
                                                    <option key={assoc.id} value={assoc.id}>
                                                        {assoc.name} - {assoc.type} - {assoc.email}
                                                    </option>
                                                ))}
                                            </select>
                                            {recoveryAssociations.length === 0 && (
                                                <div className="text-muted small mt-2">{t("auth.noAssociationsFoundInThisDatabase")}</div>
                                            )}
                                        </div>
                                    )}
                                    <div className="d-flex gap-2 justify-content-end mt-4">
                                        <button type="button" className="btn btn-light" onClick={closeRecovery}>{t("auth.no")}</button>
                                        <button type="button" className="btn btn-primary" onClick={confirmRecoveryOwnership} disabled={recoveryLoading || recoveryAssociations.length === 0}>{t("auth.yes")}</button>
                                    </div>
                                </>
                            )}

                            {recoveryStep === "reset" && (
                                <form onSubmit={handleRecoverySubmit} noValidate>
                                    <h6 className="fw-bold mb-3">{t("auth.confirmTheAssociationFiscalCode")}</h6>
                                    <div className="mb-3">
                                        <label htmlFor="login-page-field-5" className="form-label small fw-bold text-muted">{t("auth.fiscalCodeCF")}</label>
                                        <div className="input-group">
                                            <span className="input-group-text bg-light border-end-0"><Hash size={18} className="text-muted"/></span>
                                            <input id="login-page-field-5"
                                                type="text"
                                                className="form-control bg-light border-start-0"
                                                value={recoveryFiscalCode}
                                                onChange={e => { setRecoveryFiscalCode(e.target.value.toUpperCase()); setRecoveryTarget(null); }}
                                                autoFocus
                                            />
                                        </div>
                                    </div>
                                    {recoveryTarget?.accountsReady && (
                                        <div className="mb-3">
                                            <label htmlFor="recovery-admin" className="form-label small fw-bold text-muted">{t("auth.recoveryAdmin")}</label>
                                            <select id="recovery-admin" className="form-select bg-light" value={recoveryUsername} onChange={e => setRecoveryUsername(e.target.value)}>
                                                {recoveryTarget.admins.map(name => <option key={name} value={name}>{name}</option>)}
                                            </select>
                                        </div>
                                    )}
                                    {recoveryTarget && (
                                        <>
                                            <div className="mb-3">
                                                <label htmlFor="login-page-field-2" className="form-label small fw-bold text-muted">{t("auth.newPassword")}</label>
                                                <input id="login-page-field-2" type="password" className="form-control bg-light" autoComplete="new-password" autoFocus
                                                    minLength={recoveryTarget.accountsReady ? ACCOUNT_PASSWORD_MIN : 6} value={recoveryPassword} onChange={e => setRecoveryPassword(e.target.value)} />
                                            </div>
                                            <div className="mb-4">
                                                <label htmlFor="login-page-field-3" className="form-label small fw-bold text-muted">{t("auth.confirmNewPassword")}</label>
                                                <input id="login-page-field-3" type="password" className="form-control bg-light" autoComplete="new-password"
                                                    value={recoveryPasswordConfirm} onChange={e => setRecoveryPasswordConfirm(e.target.value)} />
                                            </div>
                                        </>
                                    )}
                                    <div className="d-flex gap-2 justify-content-end">
                                        <button type="button" className="btn btn-light" onClick={() => setRecoveryStep("ownership")} disabled={recoveryLoading}>{t("common.back")}</button>
                                        <button type="submit" className="btn btn-primary" disabled={recoveryLoading}>
                                            {recoveryLoading ? <span className="spinner-border spinner-border-sm" /> : t(recoveryTarget ? "auth.resetPassword" : "auth.recoveryContinue")}
                                        </button>
                                    </div>
                                </form>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
