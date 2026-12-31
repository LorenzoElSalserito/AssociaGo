/**
 * AssociaGo API Client
 *
 * Gestisce la comunicazione con il backend Java (Spring Boot).
 * Mappa completa dei Controller REST v1.
 *
 * @module associago
 */

// ========================================
// Configuration & Core
// ========================================

let API_BASE_URL = null;
// Per-launch token of the local backend (ADR-014), from the trusted IPC channel.
let API_TOKEN = null;
const API_TOKEN_HEADER = 'X-AssociaGo-Token';
let _initInFlight = null;
let CURRENT_ASSOCIATION_ID = null;
// Signed-in account (named accounts and roles): kept in memory only, so a reload or a restart asks
// for the password again unless "Keep me signed in" stored a remember token.
const SESSION_HEADER = 'X-Session-Token';
let SESSION = null;
let _resumeInFlight = null;
const DEFAULT_PORT = 8080;

const STORAGE_KEY_AUTOLOGIN = 'associago_autologin_v1';
const STORAGE_KEY_ASSOCIATIONS = 'associago_associations_list';
const STORAGE_KEY_LANGUAGE = 'associago_language';
const STORAGE_KEY_USERNAMES = 'associago_usernames_v1';

// The UI registers i18next here; api.js stays dependency-free (tests import it standalone).
let translate = (key) => key;
export function setTranslator(fn) { translate = fn; }
// Sent as Accept-Language so backend messages and PDFs follow the UI language.
let uiLanguage = null;
export function setRequestLanguage(language) { uiLanguage = language || null; }
function requestLanguage() {
    if (uiLanguage) return uiLanguage;
    try { return globalThis.localStorage?.getItem(STORAGE_KEY_LANGUAGE) || 'it'; } catch { return 'it'; }
}

async function initializeApi() {
    if (API_BASE_URL) return API_BASE_URL;
    if (_initInFlight) return _initInFlight;

    _initInFlight = (async () => {
        try {
            if (window.api && window.api.getBackendInfo) {
                const info = await window.api.getBackendInfo();
                API_TOKEN = info?.apiToken || null;
                if (info?.apiBaseUrl) {
                    API_BASE_URL = info.apiBaseUrl;
                    return API_BASE_URL;
                }
                if (info?.host && info?.port) {
                    const protocol = info.protocol || 'http';
                    API_BASE_URL = `${protocol}://${info.host}:${info.port}/api`;
                    return API_BASE_URL;
                }
            }
        } catch (e) {
            console.warn('[API] BackendInfo Electron non disponibile:', e);
        }

        try {
            if (window.api && window.api.getBackendPort) {
                const port = await window.api.getBackendPort();
                if (port) {
                    API_BASE_URL = `http://127.0.0.1:${port}/api`;
                    return API_BASE_URL;
                }
            }
        } catch (e) {
            console.warn('[API] BackendPort Electron non disponibile:', e);
        }

        API_BASE_URL = `http://127.0.0.1:${DEFAULT_PORT}/api`;
        return API_BASE_URL;
    })();

    try {
        return await _initInFlight;
    } finally {
        _initInFlight = null;
    }
}

function shouldRetryNetworkError(error, options) {
    const method = String(options.method || 'GET').toUpperCase();
    return error instanceof TypeError && ['GET', 'HEAD', 'OPTIONS'].includes(method);
}

async function performFetch(endpoint, options = {}) {
    const baseUrl = await getApiUrl();
    const url = `${baseUrl}${endpoint}`;
    const headers = { 'Accept': 'application/json', 'Accept-Language': requestLanguage(), ...options.headers };

    if (!(options.body instanceof FormData) && !headers['Content-Type']) {
        headers['Content-Type'] = 'application/json';
    }
    if (CURRENT_ASSOCIATION_ID) headers['X-Association-Id'] = CURRENT_ASSOCIATION_ID;
    if (API_TOKEN) headers[API_TOKEN_HEADER] = API_TOKEN;
    if (SESSION?.sessionToken && !headers[SESSION_HEADER]) headers[SESSION_HEADER] = SESSION.sessionToken;

    // The token travels in a header, not in a cookie: no credentials (ADR-014).
    const config = { ...options, headers, credentials: 'omit' };
    if (options.body && typeof options.body === 'object' && !(options.body instanceof FormData)) {
        config.body = JSON.stringify(options.body);
    }

    delete config._tokenRefreshed;
    delete config._sessionResumed;
    const response = await fetch(url, { ...config, signal: options.signal || AbortSignal.timeout(30000) });
    window.dispatchEvent(new CustomEvent('associago:connection', { detail: { connected: true } }));
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        if (response.status === 401 && (!errorData.code || errorData.code === 'API_TOKEN') && !options._tokenRefreshed) {
            // The backend restarted with a new token: read it again and replay once.
            // A 401 is returned before the request is processed, so replay is safe.
            API_BASE_URL = null;
            API_TOKEN = null;
            return performFetch(endpoint, { ...options, _tokenRefreshed: true });
        }
        if (response.status === 401 && errorData.code === 'SESSION_REQUIRED' && SESSION) {
            // The session expired (idle time or a backend restart). A stored remember token signs in again
            // once, without asking; otherwise the app goes back to the sign-in page.
            if (!options._sessionResumed && await resumeStoredSession()) {
                return performFetch(endpoint, { ...options, _sessionResumed: true });
            }
            endSession('expired');
        }
        const failure = new Error(errorData.message || translate('errors.http', { status: response.status }));
        failure.status = response.status;
        if (errorData.code) failure.code = errorData.code;
        // Technical text behind a generic message, shown only on request (DESIGN_BRIEF §8.4).
        if (typeof errorData.detail === 'string' && errorData.detail.trim()) failure.detail = errorData.detail;
        throw failure;
    }
    if (response.status === 204) return null;

    const contentType = response.headers.get("content-type");
    if (contentType && (contentType.includes("pdf") || contentType.includes("image") || contentType.includes("octet-stream") || contentType.includes("text/csv") || contentType.includes("spreadsheetml") || contentType.includes("opendocument"))) {
        const blob = await response.blob();
        // The backend names its documents (type, detail, date and time): saveBlob uses that name.
        const fileName = /filename="?([^";]+)"?/i.exec(response.headers.get('content-disposition') || '')?.[1];
        if (fileName) blob.fileName = fileName;
        return blob;
    }

    const text = await response.text();
    return text ? JSON.parse(text) : null;
}

function connectionFailure(error, endpoint, options) {
    if (!(error instanceof TypeError) && error.name !== 'TimeoutError') return error;
    // A failed write may have reached the server: never automatically replay it.
    API_BASE_URL = null;
    window.dispatchEvent(new CustomEvent('associago:connection', { detail: { connected: false } }));
    console.error('[API] Backend connection failed', JSON.stringify({ endpoint: endpoint.split('?')[0], method: options.method || 'GET', cause: error.message }));
    const failure = new Error(translate('errors.backendUnreachable'));
    failure.code = 'BACKEND_UNREACHABLE';
    failure.cause = error;
    return failure;
}

async function apiRequest(endpoint, options = {}) {
    try {
        return await performFetch(endpoint, options);
    } catch (error) {
        if (shouldRetryNetworkError(error, options)) {
            API_BASE_URL = null;
            try { return await performFetch(endpoint, options); }
            catch (retryError) { throw connectionFailure(retryError, endpoint, options); }
        }
        throw connectionFailure(error, endpoint, options);
    }
}

function startSession(result, association) {
    SESSION = {
        sessionToken: result.sessionToken,
        account: result.account,
        association: association || result.association || null,
        mustChangePassword: Boolean(result.mustChangePassword),
    };
    if (SESSION.association?.id) CURRENT_ASSOCIATION_ID = SESSION.association.id;
    shareSession();
    return SESSION;
}

// The main process calls the backend for restores: it acts with the same session.
function shareSession() {
    try { window.api?.setSession?.(SESSION?.sessionToken || null)?.catch?.(() => {}); } catch { /* outside Electron */ }
}

function endSession(reason) {
    if (!SESSION) return;
    SESSION = null;
    shareSession();
    if (reason) window.dispatchEvent(new CustomEvent('associago:session-ended', { detail: { reason } }));
}

function readRemember() {
    try {
        const stored = JSON.parse(localStorage.getItem(STORAGE_KEY_AUTOLOGIN) || 'null');
        // Versions before named accounts stored a session id here: it no longer signs anyone in.
        return stored?.rememberToken ? stored : null;
    } catch {
        return null;
    }
}

async function resumeStoredSession() {
    const stored = readRemember();
    if (!stored || stored.associationId !== SESSION?.association?.id) return false;
    _resumeInFlight ||= (async () => {
        try {
            const result = await performFetch('/v1/auth/resume', { method: 'POST', body: { rememberToken: stored.rememberToken },
                _sessionResumed: true });
            startSession(result, SESSION?.association);
            return true;
        } catch {
            return false;
        } finally {
            _resumeInFlight = null;
        }
    })();
    return _resumeInFlight;
}

function signedIn(result) {
    if (!result || result.setupRequired) return result;
    const association = result.association ? {
        id: result.association.id, nome: result.association.name, email: result.association.email, tipo: result.association.type,
    } : null;
    startSession(result, association);
    try {
        const names = JSON.parse(localStorage.getItem(STORAGE_KEY_USERNAMES) || '{}');
        if (association?.id && result.account?.username) {
            names[association.id] = result.account.username;
            localStorage.setItem(STORAGE_KEY_USERNAMES, JSON.stringify(names));
        }
        if (result.rememberToken && association?.id) {
            localStorage.setItem(STORAGE_KEY_AUTOLOGIN, JSON.stringify({ associationId: association.id, rememberToken: result.rememberToken }));
        }
    } catch { /* storage full or unavailable: signing in still works */ }
    return SESSION;
}

async function getApiUrl() {
    if (!API_BASE_URL) await initializeApi();
    return API_BASE_URL;
}

// Backend images need the API token, which <img src> cannot send: they are
// downloaded with apiRequest and shown as blob: URLs. One live URL per image;
// the previous one is released when the image is loaded again.
const imageObjectUrls = new Map();
async function authenticatedImageUrl(endpoint) {
    let blob;
    try {
        blob = await apiRequest(endpoint, { headers: { Accept: 'image/*' } });
    } catch {
        return null; // no image (404) or backend unreachable: the UI shows its placeholder
    }
    if (!(blob instanceof Blob) || blob.size === 0) return null;
    const previous = imageObjectUrls.get(endpoint);
    if (previous) URL.revokeObjectURL(previous);
    const objectUrl = URL.createObjectURL(blob);
    imageObjectUrls.set(endpoint, objectUrl);
    return objectUrl;
}

// ========================================
// DOMAIN MODULES
// ========================================

const activities = {
    getAll: (assocId) => apiRequest(`/v1/activities?associationId=${assocId || CURRENT_ASSOCIATION_ID}`),
    getById: (id) => apiRequest(`/v1/activities/${id}`),
    create: (data) => apiRequest('/v1/activities', { method: 'POST', body: data }),
    update: (id, data) => apiRequest(`/v1/activities/${id}`, { method: 'PUT', body: data }),
    delete: (id) => apiRequest(`/v1/activities/${id}`, { method: 'DELETE' }),

    // Advanced Stats
    getDetails: (id) => apiRequest(`/v1/activities/${id}/details`),
    getFinancialSummary: (id) => apiRequest(`/v1/activities/${id}/financial-summary`),

    // Sub-resources: Costs
    getCosts: (id) => apiRequest(`/v1/activities/${id}/costs`),
    addCost: (id, data) => apiRequest(`/v1/activities/${id}/costs`, { method: 'POST', body: data }),
    updateCost: (costId, data) => apiRequest(`/v1/activities/costs/${costId}`, { method: 'PUT', body: data }),
    deleteCost: (costId) => apiRequest(`/v1/activities/costs/${costId}`, { method: 'DELETE' }),

    // Sub-resources: Instructors
    getInstructors: (id) => apiRequest(`/v1/activities/${id}/instructors`),
    addInstructor: (id, data) => apiRequest(`/v1/activities/${id}/instructors`, { method: 'POST', body: data }),
    updateInstructor: (instId, data) => apiRequest(`/v1/activities/instructors/${instId}`, { method: 'PUT', body: data }),
    deleteInstructor: (instId) => apiRequest(`/v1/activities/instructors/${instId}`, { method: 'DELETE' }),

    // Sub-resources: Schedules
    getSchedules: (id) => apiRequest(`/v1/activities/${id}/schedules`),
    addSchedule: (id, data) => apiRequest(`/v1/activities/${id}/schedules`, { method: 'POST', body: data }),
    updateSchedule: (schId, data) => apiRequest(`/v1/activities/schedules/${schId}`, { method: 'PUT', body: data }),
    deleteSchedule: (schId) => apiRequest(`/v1/activities/schedules/${schId}`, { method: 'DELETE' }),

    // Sub-resources: Participants
    getParticipants: (id) => apiRequest(`/v1/activities/${id}/participants`),
    addParticipant: (id, data) => apiRequest(`/v1/activities/${id}/participants`, { method: 'POST', body: data }),
    removeParticipant: (partId) => apiRequest(`/v1/activities/participants/${partId}`, { method: 'DELETE' }),
};

const events = {
    getAll: () => apiRequest('/v1/events'),
    getById: (id) => apiRequest(`/v1/events/${id}`),
    create: (data) => apiRequest('/v1/events', { method: 'POST', body: data }),
    update: (id, data) => apiRequest(`/v1/events/${id}`, { method: 'PUT', body: data }),
    delete: (id) => apiRequest(`/v1/events/${id}`, { method: 'DELETE' }),

    // Stats
    getSummary: (id) => apiRequest(`/v1/events/${id}/summary`),
    getGlobalStats: () => apiRequest('/v1/events/stats/global'),

    // Participants
    getParticipants: (id) => apiRequest(`/v1/events/${id}/participants`),
    addParticipant: (id, data) => apiRequest(`/v1/events/${id}/participants`, { method: 'POST', body: data }),
    removeParticipant: (partId) => apiRequest(`/v1/events/participants/${partId}`, { method: 'DELETE' }),
    checkInParticipant: (id, partId) => apiRequest(`/v1/events/${id}/participants/${partId}/check-in`, { method: 'POST' }),
    undoCheckIn: (id, partId) => apiRequest(`/v1/events/${id}/participants/${partId}/check-in`, { method: 'DELETE' }),
    updateParticipantPayment: (id, partId, paymentStatus) => apiRequest(`/v1/events/${id}/participants/${partId}/payment-status`, { method: 'PUT', body: { paymentStatus } }),
};

const assemblies = {
    getAll: () => apiRequest('/v1/assemblies'),
    getById: (id) => apiRequest(`/v1/assemblies/${id}`),
    create: (data) => apiRequest('/v1/assemblies', { method: 'POST', body: data }),
    update: (id, data) => apiRequest(`/v1/assemblies/${id}`, { method: 'PUT', body: data }),
    delete: (id) => apiRequest(`/v1/assemblies/${id}`, { method: 'DELETE' }),

    // Details & Live
    getDetails: (id) => apiRequest(`/v1/assemblies/${id}/details`),

    // Sub-resources
    getParticipants: (id) => apiRequest(`/v1/assemblies/${id}/participants`),
    addParticipant: (id, data) => apiRequest(`/v1/assemblies/${id}/participants`, { method: 'POST', body: data }),
    updateParticipant: (partId, data) => apiRequest(`/v1/assemblies/participants/${partId}`, { method: 'PUT', body: data }),
    removeParticipant: (partId) => apiRequest(`/v1/assemblies/participants/${partId}`, { method: 'DELETE' }),

    getMotions: (id) => apiRequest(`/v1/assemblies/${id}/motions`),
    addMotion: (id, data) => apiRequest(`/v1/assemblies/${id}/motions`, { method: 'POST', body: data }),
    updateMotion: (mId, data) => apiRequest(`/v1/assemblies/motions/${mId}`, { method: 'PUT', body: data }),
    recordMotionVotes: (mId, data) => apiRequest(`/v1/assemblies/motions/${mId}/result`, { method: 'PUT', body: data }),
    clearMotionVotes: (mId) => apiRequest(`/v1/assemblies/motions/${mId}/result`, { method: 'DELETE' }),
    deleteMotion: (mId) => apiRequest(`/v1/assemblies/motions/${mId}`, { method: 'DELETE' }),

    getDocuments: (id) => apiRequest(`/v1/assemblies/${id}/documents`),
    addDocument: (id, data) => apiRequest(`/v1/assemblies/${id}/documents`, { method: 'POST', body: data }),
    deleteDocument: (docId) => apiRequest(`/v1/assemblies/documents/${docId}`, { method: 'DELETE' }),

    castVote: (motionId, data) => apiRequest(`/v1/assemblies/motions/${motionId}/votes`, { method: 'POST', body: data }),
    getVotes: (motionId) => apiRequest(`/v1/assemblies/motions/${motionId}/votes`),
};

const inventory = {
    getAll: () => apiRequest('/v1/inventory'),
    getById: (id) => apiRequest(`/v1/inventory/${id}`),
    create: (data) => apiRequest('/v1/inventory', { method: 'POST', body: data }),
    update: (id, data) => apiRequest(`/v1/inventory/${id}`, { method: 'PUT', body: data }),
    delete: (id) => apiRequest(`/v1/inventory/${id}`, { method: 'DELETE' }),

    // Loans
    getLoansByItem: (id) => apiRequest(`/v1/inventory/${id}/loans`),
    createLoan: (data) => apiRequest('/v1/inventory/loans', { method: 'POST', body: data }),
    returnLoan: (loanId) => apiRequest(`/v1/inventory/loans/${loanId}/return`, { method: 'PUT' }),
};

const volunteers = {
    getAll: () => apiRequest('/v1/volunteers'),
    getById: (id) => apiRequest(`/v1/volunteers/${id}`),
    create: (data) => apiRequest('/v1/volunteers', { method: 'POST', body: data }),
    update: (id, data) => apiRequest(`/v1/volunteers/${id}`, { method: 'PUT', body: data }),
    delete: (id) => apiRequest(`/v1/volunteers/${id}`, { method: 'DELETE' }),

    // Shifts
    getShiftsByVolunteer: (id) => apiRequest(`/v1/volunteers/${id}/shifts`),
    createShift: (data) => apiRequest('/v1/volunteers/shifts', { method: 'POST', body: data }),
    updateShift: (id, data) => apiRequest(`/v1/volunteers/shifts/${id}`, { method: 'PUT', body: data }),

    // Expenses
    getExpensesByVolunteer: (id) => apiRequest(`/v1/volunteers/${id}/expenses`),
    createExpense: (data) => apiRequest('/v1/volunteers/expenses', { method: 'POST', body: data }),
    updateExpenseStatus: (id, status) => apiRequest(`/v1/volunteers/expenses/${id}/status?status=${status}`, { method: 'PUT' }),
};

// Members of the active association: persons with a membership (ADR-015).
// Read-only: persons are written through users, memberships through memberships.
const members = {
    getAll: () => apiRequest('/v1/members'),
    getById: (userId) => apiRequest(`/v1/members/${userId}`),

    // Utils
    calculateFiscalCode: (data) => apiRequest('/v1/members/calculate-fiscal-code', { method: 'POST', body: data }),

    // Duplicates
    checkDuplicates: (email, fiscalCode) => {
        const params = new URLSearchParams();
        if (email) params.append('email', email);
        if (fiscalCode) params.append('fiscalCode', fiscalCode);
        return apiRequest(`/v1/members/check-duplicates?${params}`);
    },

    // Consents
    getConsents: (userId) => apiRequest(`/v1/members/${userId}/consents`),
    // expiresOn: last day of the consent (YYYY-MM-DD), optional.
    grantConsent: (userId, consentType, lawfulBasis, expiresOn) => {
        const params = new URLSearchParams({ consentType });
        if (lawfulBasis) params.append('lawfulBasis', lawfulBasis);
        if (expiresOn) params.append('expiresOn', expiresOn);
        return apiRequest(`/v1/members/${userId}/consents?${params}`, { method: 'POST' });
    },
    revokeConsent: (consentId) => apiRequest(`/v1/members/consents/${consentId}/revoke`, { method: 'POST' }),
};

const users = {
    update: (id, data) => apiRequest(`/v1/users/${id}`, { method: 'PUT', body: data }),
    create: (data) => apiRequest('/v1/users', { method: 'POST', body: data }),
    getAll: () => apiRequest('/v1/users'),
    // The person with this tax code, in any association of this installation (null if none).
    lookup: (taxCode) => apiRequest(`/v1/users/lookup?taxCode=${encodeURIComponent(taxCode)}`),
};

const memberships = {
    getById: id => apiRequest(`/v1/memberships/${id}`),
    update: (id, data) => apiRequest(`/v1/memberships/${id}`, { method: 'PUT', body: data }),
    getByAssociation: (assocId) => apiRequest(`/v1/memberships/association/${assocId || CURRENT_ASSOCIATION_ID}`),
    create: (data) => apiRequest('/v1/memberships', { method: 'POST', body: data }),
    delete: (id) => apiRequest(`/v1/memberships/${id}`, { method: 'DELETE' }),
    renew: (id, newExpirationDate) => apiRequest(`/v1/memberships/${id}/renew?newExpirationDate=${newExpirationDate}`, { method: 'POST' }),
    // Ends a membership; the person stays in the members register (ADR-015).
    cease: (id, { status, exitDate, exitReason }) => apiRequest(`/v1/memberships/${id}/cease`, { method: 'POST', body: { status, exitDate, exitReason } }),
    reinstate: (id) => apiRequest(`/v1/memberships/${id}/reinstate`, { method: 'POST' }),
    register: (year) => apiRequest(`/v1/memberships/register${year ? `?year=${year}` : ''}`),
    registerEvents: () => apiRequest('/v1/memberships/register/events'),
    exportRegister: (format, year) => apiRequest(`/v1/memberships/register/export?format=${format}${year ? `&year=${year}` : ''}`),
};

const reports = {
    downloadFinancialReport: (year) => apiRequest(`/v1/reports/finance/year/${year || new Date().getFullYear()}`),
    downloadComparisonReport: (year1, year2) => apiRequest(`/v1/reports/finance/comparison?year1=${year1}&year2=${year2}`),
    downloadActivityReport: (id) => apiRequest(`/v1/reports/activities/${id}/report`),
    downloadActivitySpreadsheet: (id) => apiRequest(`/v1/reports/activities/${id}/xlsx`),
    downloadFinanceSpreadsheet: (year) => apiRequest(`/v1/reports/finance/year/${year || new Date().getFullYear()}/xlsx`),
    downloadAssemblyMinutes: (id) => apiRequest(`/v1/reports/assemblies/${id}/minutes`),
    downloadTransactionReceipt: (id) => apiRequest(`/v1/reports/finance/transactions/${id}/receipt`),
    downloadMembershipCard: (id) => apiRequest(`/v1/reports/members/${id}/card`),
};

const dashboard = {
    getStats: (assocId) => apiRequest(`/dashboard/stats`, { headers: { 'X-Association-Id': assocId } }),
};

const finance = {
    getAllTransactions: (filters = {}) => {
        const queryParams = new URLSearchParams();
        Object.keys(filters).forEach(key => {
            if (filters[key]) queryParams.append(key, filters[key]);
        });
        return apiRequest(`/v1/finance/transactions?${queryParams.toString()}`);
    },
    createTransaction: (data) => apiRequest('/v1/finance/transactions', { method: 'POST', body: data }),
    updateTransaction: (id, data) => apiRequest(`/v1/finance/transactions/${id}`, { method: 'PUT', body: data }),
    deleteTransaction: (id) => apiRequest(`/v1/finance/transactions/${id}`, { method: 'DELETE' }),
    getYoyComparison: (year) => apiRequest(`/v1/finance/yoy-comparison?year=${year}`),
    getCustomComparison: (year1, year2) => apiRequest(`/v1/finance/comparison?year1=${year1}&year2=${year2}`),

    // Journal Entries
    getJournalEntries: (filters = {}) => {
        const queryParams = new URLSearchParams();
        Object.keys(filters).forEach(key => {
            if (filters[key]) queryParams.append(key, filters[key]);
        });
        return apiRequest(`/v1/finance/journal-entries?${queryParams.toString()}`);
    },
};

const coupons = {
    getByAssociation: (assocId) => apiRequest(`/v1/coupons/association/${assocId || CURRENT_ASSOCIATION_ID}`),
    create: (data) => apiRequest('/v1/coupons', { method: 'POST', body: data }),
    update: (id, data) => apiRequest(`/v1/coupons/${id}`, { method: 'PUT', body: data }),
    delete: (id) => apiRequest(`/v1/coupons/${id}`, { method: 'DELETE' }),
    validate: (data) => apiRequest('/v1/coupons/validate', { method: 'POST', body: { associationId: CURRENT_ASSOCIATION_ID, ...data } }),
};

const paymentMethods = {
    getAll: (assocId) => apiRequest(`/v1/payment-methods?associationId=${assocId || CURRENT_ASSOCIATION_ID}`),
    getActive: (assocId) => apiRequest(`/v1/payment-methods/active?associationId=${assocId || CURRENT_ASSOCIATION_ID}`),
    create: (data) => apiRequest('/v1/payment-methods', { method: 'POST', body: data }),
    update: (id, data) => apiRequest(`/v1/payment-methods/${id}`, { method: 'PUT', body: data }),
    delete: (id) => apiRequest(`/v1/payment-methods/${id}`, { method: 'DELETE' }),
};

const stats = {
    getGeneral: () => apiRequest('/stats/general'),
    getActivity: (id) => apiRequest(`/stats/activities/${id}`),
    getAssembly: (id) => apiRequest(`/stats/assemblies/${id}`),
    getFinancial: (assocId, year) => apiRequest(`/stats/financial?associationId=${assocId}&year=${year}`),
};

const notifications = {
    list: (limit = 50) => apiRequest(`/v1/notifications?limit=${limit}`),
    unreadCount: () => apiRequest('/v1/notifications/unread-count'),
    markAllRead: () => apiRequest('/v1/notifications/read-all', { method: 'PUT' }),
    getUserNotifications: (userId) => apiRequest(`/v1/notifications/user/${userId}`),
    getUnreadUserNotifications: (userId) => apiRequest(`/v1/notifications/user/${userId}/unread`),
    markAsRead: (id) => apiRequest(`/v1/notifications/${id}/read`, { method: 'PUT' }),
    markAllAsRead: (userId) => apiRequest(`/v1/notifications/user/${userId}/read-all`, { method: 'PUT' }),
};

const budgets = {
    getAll: (assocId) => apiRequest(`/v1/budgets?associationId=${assocId}`),
    getById: (id) => apiRequest(`/v1/budgets/${id}`),
    create: (data) => apiRequest('/v1/budgets', { method: 'POST', body: data }),
    update: (id, data) => apiRequest(`/v1/budgets/${id}`, { method: 'PUT', body: data }),
    delete: (id) => apiRequest(`/v1/budgets/${id}`, { method: 'DELETE' }),
    approve: (id, approvedBy) => apiRequest(`/v1/budgets/${id}/approve?approvedBy=${approvedBy}`, { method: 'POST' }),
    syncActuals: (id) => apiRequest(`/v1/budgets/${id}/sync-actuals`, { method: 'POST' }),
    getLines: (budgetId) => apiRequest(`/v1/budgets/${budgetId}/lines`),
    addLine: (budgetId, data) => apiRequest(`/v1/budgets/${budgetId}/lines`, { method: 'POST', body: data }),
    updateLine: (lineId, data) => apiRequest(`/v1/budgets/lines/${lineId}`, { method: 'PUT', body: data }),
    deleteLine: (lineId) => apiRequest(`/v1/budgets/lines/${lineId}`, { method: 'DELETE' }),
};

const balances = {
    getAll: (assocId) => apiRequest(`/v1/balances?associationId=${assocId}`),
    getById: (id) => apiRequest(`/v1/balances/${id}`),
    getLines: (id) => apiRequest(`/v1/balances/${id}/lines`),
    compute: (assocId, year) => apiRequest(`/v1/balances/compute?associationId=${assocId}&year=${year}`, { method: 'POST' }),
    approve: (id, approvedBy, signatories) => apiRequest(`/v1/balances/${id}/approve?approvedBy=${approvedBy}`, { method: 'POST', body: signatories }),
    delete: (id) => apiRequest(`/v1/balances/${id}`, { method: 'DELETE' }),
    downloadPdf: (id) => apiRequest(`/v1/balances/${id}/pdf`),
    checkSigners: (id) => apiRequest(`/v1/balances/${id}/check-signers`),
};

const certificates = {
    getTemplates: (assocId) => apiRequest(`/v1/certificates/templates?associationId=${assocId}`),
    getTemplate: (id) => apiRequest(`/v1/certificates/templates/${id}`),
    createTemplate: (data) => apiRequest('/v1/certificates/templates', { method: 'POST', body: data }),
    updateTemplate: (id, data) => apiRequest(`/v1/certificates/templates/${id}`, { method: 'PUT', body: data }),
    deleteTemplate: (id) => apiRequest(`/v1/certificates/templates/${id}`, { method: 'DELETE' }),
    getIssued: (assocId) => apiRequest(`/v1/certificates?associationId=${assocId}`),
    issue: (params) => apiRequest(`/v1/certificates/issue?${new URLSearchParams(params)}`, { method: 'POST' }),
    batchActivity: (activityId, templateId, assocId) => apiRequest(`/v1/certificates/batch/activity/${activityId}?templateId=${templateId}&associationId=${assocId}`, { method: 'POST' }),
    batchEvent: (eventId, templateId, assocId) => apiRequest(`/v1/certificates/batch/event/${eventId}?templateId=${templateId}&associationId=${assocId}`, { method: 'POST' }),
    downloadPdf: (id) => apiRequest(`/v1/certificates/${id}/pdf`, { raw: true }),
    revoke: (id, reason) => apiRequest(`/v1/certificates/${id}/revoke`, { method: 'POST', body: { reason } }),
    replace: (id, reason) => apiRequest(`/v1/certificates/${id}/replace`, { method: 'POST', body: { reason } }),
    eligibility: (activityId, templateId) => apiRequest(`/v1/certificates/eligibility/activity/${activityId}?templateId=${templateId}`),
    verify: (number, code) => apiRequest(`/v1/certificates/verify?${new URLSearchParams({ number, code })}`),
};

const resources = {
    getAll: (assocId) => apiRequest(`/v1/resources?associationId=${assocId}`),
    getById: (id) => apiRequest(`/v1/resources/${id}`),
    create: (data) => apiRequest('/v1/resources', { method: 'POST', body: data }),
    update: (id, data) => apiRequest(`/v1/resources/${id}`, { method: 'PUT', body: data }),
    delete: (id) => apiRequest(`/v1/resources/${id}`, { method: 'DELETE' }),
    getBookings: (assocId) => apiRequest(`/v1/resources/bookings?associationId=${assocId}`),
    getCalendar: (assocId, start, end) => apiRequest(`/v1/resources/bookings/calendar?associationId=${assocId}&start=${start}&end=${end}`),
    createBooking: (data) => apiRequest('/v1/resources/bookings', { method: 'POST', body: data }),
    updateBooking: (id, data) => apiRequest(`/v1/resources/bookings/${id}`, { method: 'PUT', body: data }),
    cancelBooking: (id) => apiRequest(`/v1/resources/bookings/${id}/cancel`, { method: 'POST' }),
    approveBooking: (id, approvedBy) => apiRequest(`/v1/resources/bookings/${id}/approve?approvedBy=${approvedBy}`, { method: 'POST' }),
};

const cashRegisters = {
    getAll: (assocId) => apiRequest(`/v1/cash-registers?associationId=${assocId}`),
    getById: (id) => apiRequest(`/v1/cash-registers/${id}`),
    getOpen: (assocId) => apiRequest(`/v1/cash-registers/open?associationId=${assocId}`),
    open: (assocId, openedBy) => apiRequest(`/v1/cash-registers/open?associationId=${assocId}&openedBy=${openedBy}`, { method: 'POST' }),
    close: (id, closedBy) => apiRequest(`/v1/cash-registers/${id}/close?closedBy=${closedBy}`, { method: 'POST' }),
    getEntries: (registerId) => apiRequest(`/v1/cash-registers/${registerId}/entries`),
    addEntry: (registerId, data) => apiRequest(`/v1/cash-registers/${registerId}/entries`, { method: 'POST', body: data }),
    deleteEntry: (entryId) => apiRequest(`/v1/cash-registers/entries/${entryId}`, { method: 'DELETE' }),
};

// Requests about personal data (access, erasure…) of the active association, with deadlines and outcomes.
const privacyRequests = {
    list: () => apiRequest('/v1/privacy/requests'),
    create: (draft) => apiRequest('/v1/privacy/requests', { method: 'POST', body: draft }),
    extend: (id, reason) => apiRequest(`/v1/privacy/requests/${id}/extend`, { method: 'POST', body: { reason } }),
    close: (id, closing) => apiRequest(`/v1/privacy/requests/${id}/close`, { method: 'POST', body: closing }),
    erasablePeople: () => apiRequest('/v1/privacy/requests/erasable-people'),
    anonymize: (id, erasure) => apiRequest(`/v1/privacy/requests/${id}/anonymize`, { method: 'POST', body: erasure }),
};

// AI assistants: the association's switches (administrators) and the personal connections of the signed-in account.
const assistants = {
    status: () => apiRequest('/v1/assistants'),
    update: (settings) => apiRequest('/v1/assistants/settings', { method: 'PUT', body: settings }),
    connect: (connection) => apiRequest('/v1/assistants/tokens', { method: 'POST', body: connection }),
    revoke: (id) => apiRequest(`/v1/assistants/tokens/${id}`, { method: 'DELETE' }),
};

// Suite channel with LibrePM (administrators): pairing, state and the adoption wizard.
const suite = {
    status: () => apiRequest('/v1/suite/status'),
    pairingCode: () => apiRequest('/v1/suite/pairing-code', { method: 'POST' }),
    pairWith: (code, suiteBaseUrl, certFingerprint) => apiRequest('/v1/suite/pair-with', { method: 'POST', body: { code, suiteBaseUrl, certFingerprint } }),
    lan: () => apiRequest('/v1/suite/lan'),
    setLan: (body) => apiRequest('/v1/suite/lan', { method: 'PUT', body }),
    regenerateLan: () => apiRequest('/v1/suite/lan/regenerate', { method: 'POST' }),
    lanFingerprint: (suiteBaseUrl) => apiRequest('/v1/suite/lan/fingerprint', { method: 'POST', body: { suiteBaseUrl } }),
    unpair: (id) => apiRequest(`/v1/suite/peers/${id}`, { method: 'DELETE' }),
    fetchTypes: () => apiRequest('/v1/suite/peer-types', { method: 'POST' }),
    propose: (types) => apiRequest('/v1/suite/proposals', { method: 'POST', body: { types } }),
};

// Retention of personal data: who is due for anonymization, and the confirmed run.
const privacyRetention = {
    overview: () => apiRequest('/v1/privacy/retention'),
    anonymize: (userIds) => apiRequest('/v1/privacy/retention/anonymize', { method: 'POST', body: { userIds } }),
};

// Register of exported documents (PDF and spreadsheets) of the active association.
const documents = {
    exports: (limit = 50) => apiRequest(`/v1/documents/exports?limit=${limit}`),
    verify: (sha256) => apiRequest(`/v1/documents/verify?sha256=${sha256}`),
};

const audit = {
    getByAssociation: (assocId, page = 0, size = 50) => apiRequest(`/v1/audit?associationId=${assocId}&page=${page}&size=${size}`),
    search: (assocId, { area, action, from, to, page = 0, size = 25 } = {}) => {
        const params = new URLSearchParams({ associationId: assocId, page, size });
        if (area) params.append('area', area);
        if (action) params.append('action', action);
        if (from) params.append('from', from);
        if (to) params.append('to', to);
        return apiRequest(`/v1/audit?${params}`);
    },
    getByEntity: (entityType, entityId) => apiRequest(`/v1/audit/entity/${entityType}/${entityId}`),
    getByDateRange: (assocId, from, to) => apiRequest(`/v1/audit/range?associationId=${assocId}&from=${from}&to=${to}`),
    count: (assocId) => apiRequest(`/v1/audit/count?associationId=${assocId}`),
};

const signatures = {
    getAll: (assocId) => apiRequest(`/v1/signatures?associationId=${assocId}`),
    getActive: (assocId) => apiRequest(`/v1/signatures/active?associationId=${assocId}`),
    upsert: (data) => apiRequest('/v1/signatures', { method: 'POST', body: data }),
    uploadImage: async (sigId, file) => {
        const formData = new FormData();
        formData.append('file', file);
        return apiRequest(`/v1/signatures/${sigId}/image`, { method: 'POST', body: formData });
    },
    getImageUrl: (sigId) => authenticatedImageUrl(`/v1/signatures/${sigId}/image`),
    deleteImage: (sigId) => apiRequest(`/v1/signatures/${sigId}/image`, { method: 'DELETE' }),
    delete: (sigId) => apiRequest(`/v1/signatures/${sigId}`, { method: 'DELETE' }),
};

const communications = {
    getTemplates: (assocId) => apiRequest(`/v1/communications/templates?associationId=${assocId}`),
    createTemplate: (data) => apiRequest('/v1/communications/templates', { method: 'POST', body: data }),
    updateTemplate: (id, data) => apiRequest(`/v1/communications/templates/${id}`, { method: 'PUT', body: data }),
    deleteTemplate: (id) => apiRequest(`/v1/communications/templates/${id}`, { method: 'DELETE' }),
    getAll: (assocId) => apiRequest(`/v1/communications?associationId=${assocId}`),
    getById: (id) => apiRequest(`/v1/communications/${id}`),
    create: (data) => apiRequest('/v1/communications', { method: 'POST', body: data }),
    update: (id, data) => apiRequest(`/v1/communications/${id}`, { method: 'PUT', body: data }),
    delete: (id) => apiRequest(`/v1/communications/${id}`, { method: 'DELETE' }),
    resolveRecipients: (id) => apiRequest(`/v1/communications/${id}/resolve-recipients`, { method: 'POST' }),
    getRecipients: (id) => apiRequest(`/v1/communications/${id}/recipients`),
    send: (id, sentBy) => apiRequest(`/v1/communications/${id}/send?sentBy=${sentBy}`, { method: 'POST' }),
};

const database = {
    get: () => apiRequest('/v1/database'),
    test: config => apiRequest('/v1/database/test', {method: 'POST', body: config}),
    save: config => apiRequest('/v1/database', {method: 'POST', body: config})
};

// Guided completion of data a migration or import could not place (ADR-015).
const dataReview = {
    list: (status) => apiRequest(`/v1/data-review${status ? `?status=${status}` : ''}`),
    count: () => apiRequest('/v1/data-review/count'),
    resolve: (id, resolution) => apiRequest(`/v1/data-review/${id}/resolve`, { method: 'POST', body: resolution }),
};

const memberData = {
    download: (id, format, example) => apiRequest(`/v1/data/members/${example ? 'template' : 'export'}?associationId=${id}&format=${format}`),
    upload: (id, file, preview) => {
        const body = new FormData(); body.append('file', file);
        return apiRequest(`/v1/data/members/${preview ? 'preview' : 'import'}?associationId=${id}`, { method: 'POST', body });
    }
};

const csvImport = {
    getHistory: (assocId) => apiRequest(`/v1/imports?associationId=${assocId}`),
    previewMembers: (file, assocId) => {
        const formData = new FormData();
        formData.append('file', file);
        return apiRequest(`/v1/members/import-csv/preview?associationId=${assocId}`, { method: 'POST', body: formData });
    },
    previewActivityParticipants: (file, assocId, activityId) => {
        const formData = new FormData();
        formData.append('file', file);
        return apiRequest(`/v1/activities/${activityId}/import-csv?associationId=${assocId}`, { method: 'POST', body: formData });
    },
    previewEventParticipants: (file, assocId, eventId) => {
        const formData = new FormData();
        formData.append('file', file);
        return apiRequest(`/v1/events/${eventId}/import-csv?associationId=${assocId}`, { method: 'POST', body: formData });
    },
    importMembers: (file, assocId) => {
        const formData = new FormData();
        formData.append('file', file);
        return apiRequest(`/v1/members/import-csv?associationId=${assocId}`, { method: 'POST', body: formData });
    },
    confirmImport: (id) => apiRequest(`/v1/imports/${id}/confirm`, { method: 'POST' }),
};

const fiscal = {
    closeYear: (assocId, year, userId) => apiRequest(`/v1/fiscal/close-year?associationId=${assocId}&year=${year}&userId=${userId}`, { method: 'POST' }),
    getClosure: (assocId, year) => apiRequest(`/v1/fiscal/closure?associationId=${assocId}&year=${year}`),
    runInvoiceCheck: (assocId, year, userId) => apiRequest(`/v1/fiscal/invoice-check?associationId=${assocId}&year=${year}&userId=${userId}`, { method: 'POST' }),
    getInvoiceCheckHistory: (assocId) => apiRequest(`/v1/fiscal/invoice-checks?associationId=${assocId}`),
};

const medicalCertificates = {
    getByMember: (userId, assocId) => apiRequest(`/v1/medical-certificates?userId=${userId}&associationId=${assocId}`),
    getByAssociation: (assocId) => apiRequest(`/v1/medical-certificates/by-association?associationId=${assocId}`),
    getExpiring: (assocId, days = 30) => apiRequest(`/v1/medical-certificates/expiring?associationId=${assocId}&days=${days}`),
    getExpired: (assocId) => apiRequest(`/v1/medical-certificates/expired?associationId=${assocId}`),
    save: (data) => apiRequest('/v1/medical-certificates', { method: 'POST', body: data }),
    upload: (id, file) => {
        const formData = new FormData();
        formData.append('file', file);
        return apiRequest(`/v1/medical-certificates/${id}/upload`, { method: 'POST', body: formData });
    },
    delete: (id) => apiRequest(`/v1/medical-certificates/${id}`, { method: 'DELETE' }),
};

const federation = {
    getProviders: () => apiRequest('/v1/federation/providers'),
    register: (data, providerCode = 'CONI_IT') => apiRequest(`/v1/federation/register?providerCode=${providerCode}`, { method: 'POST', body: data }),
    verify: (number, checksum, providerCode = 'CONI_IT') => apiRequest(`/v1/federation/verify?number=${number}&checksum=${checksum}&providerCode=${providerCode}`),
};

// ========================================
// EXPORT
// ========================================

export const associago = {
    // Readiness probe: the sign-in list answers before anyone signs in.
    init: async () => { await initializeApi(); await apiRequest('/auth/associations'); return { baseUrl: API_BASE_URL }; },
    reconnect: async () => { API_BASE_URL = null; await apiRequest('/auth/associations'); return true; },
    setCurrentAssociation: (id) => { CURRENT_ASSOCIATION_ID = id; },
    getApiUrl,
    attendance: {
        sessions: activityId => apiRequest(`/v1/attendance/activity/${activityId}`),
        createSession: data => apiRequest('/v1/attendance/session', { method: 'POST', body: data }),
        updateSession: (id, data) => apiRequest(`/v1/attendance/session/${id}`, { method: 'PUT', body: data }),
        deleteSession: id => apiRequest(`/v1/attendance/session/${id}`, { method: 'DELETE' }),
        records: id => apiRequest(`/v1/attendance/session/${id}/records`),
        createRecord: data => apiRequest('/v1/attendance/record', { method: 'POST', body: data }),
        updateRecord: (id, data) => apiRequest(`/v1/attendance/record/${id}`, { method: 'PUT', body: data })
    },
    createBackup: () => apiRequest('/v1/backup/create', { method: 'POST' }),
    backupSchedule: () => apiRequest('/v1/backup/schedule'),
    saveBackupSchedule: (schedule) => apiRequest('/v1/backup/schedule', { method: 'PUT', body: schedule }),
    remoteStorage: {
        get: () => apiRequest('/v1/storage/remote'),
        folders: () => apiRequest('/v1/storage/remote/folders'),
        test: (settings) => apiRequest('/v1/storage/remote/test', { method: 'POST', body: settings }),
        save: (settings) => apiRequest('/v1/storage/remote', { method: 'PUT', body: settings }),
        remove: () => apiRequest('/v1/storage/remote', { method: 'DELETE' }),
    },
    exportDatabase: () => apiRequest('/v1/backup/export'),

    // Sign-in: named accounts per association, with roles the backend enforces.
    // login answers either a signed-in session or, for an association still on the single password of
    // earlier versions, a short-lived setup token for the mandatory creation of the first named account.
    listAssociationsForSignIn: () => apiRequest('/auth/associations'),
    login: async (associationId, username, password, remember = false) => {
        const result = await apiRequest('/auth/login', { method: 'POST', body: { associationId, username, password, remember } });
        return signedIn(result);
    },
    setupFirstAccount: async ({ setupToken, username, displayName, password, remember = false }) => {
        const result = await apiRequest('/v1/auth/setup-account', { method: 'POST', body: { setupToken, username, displayName, password, remember } });
        return signedIn(result);
    },
    resume: async () => {
        const stored = readRemember();
        if (!stored) return null;
        try {
            const result = await apiRequest('/v1/auth/resume', { method: 'POST', body: { rememberToken: stored.rememberToken } });
            return signedIn(result);
        } catch (error) {
            if (error.status === 401) localStorage.removeItem(STORAGE_KEY_AUTOLOGIN);
            throw error;
        }
    },
    logout: async () => {
        const stored = readRemember();
        localStorage.removeItem(STORAGE_KEY_AUTOLOGIN);
        // Forgotten first, so an already expired session does not announce itself as "expired" on the way out.
        const ending = SESSION;
        SESSION = null;
        shareSession();
        if (ending) {
            try {
                await apiRequest('/v1/auth/logout', { method: 'POST', body: stored ? { rememberToken: stored.rememberToken } : {},
                    headers: { [SESSION_HEADER]: ending.sessionToken } });
            } catch { /* the session is closed on this side anyway */ }
        }
    },
    getSession: () => SESSION,
    me: () => apiRequest('/v1/auth/me'),
    changePassword: async (currentPassword, newPassword) => {
        const result = await apiRequest('/v1/auth/change-password', { method: 'POST', body: { currentPassword, newPassword } });
        if (SESSION) SESSION = { ...SESSION, mustChangePassword: false };
        // The backend ends every remember token of the account with the old password.
        localStorage.removeItem(STORAGE_KEY_AUTOLOGIN);
        return result;
    },
    accounts: {
        list: () => apiRequest('/v1/accounts'),
        create: (data) => apiRequest('/v1/accounts', { method: 'POST', body: data }),
        update: (id, data) => apiRequest(`/v1/accounts/${id}`, { method: 'PUT', body: data }),
        resetPassword: (id, password) => apiRequest(`/v1/accounts/${id}/password`, { method: 'POST', body: { password } }),
    },
    rememberedUsername: (associationId) => {
        try { return JSON.parse(localStorage.getItem(STORAGE_KEY_USERNAMES) || '{}')[associationId] || ''; } catch { return ''; }
    },

    getRecoveryAssociations: () => apiRequest('/auth/recovery/associations'),
    getRecoveryAdmins: (associationId, fiscalCode) => apiRequest('/auth/recovery/admins', { method: 'POST', body: { associationId, fiscalCode } }),

    resetPassword: async (associationId, fiscalCode, newPassword, username) => {
        const result = await apiRequest('/auth/recovery/reset-password', {
            method: 'POST',
            body: { associationId, fiscalCode, newPassword, username }
        });
        return result.association;
    },

    setupAssociation: async (data) => {
        const result = await apiRequest('/associations/setup', { method: 'POST', body: data });
        const list = JSON.parse(localStorage.getItem(STORAGE_KEY_ASSOCIATIONS) || '[]');
        list.push({ id: result.id, nome: result.name, email: result.email, tipo: result.type });
        localStorage.setItem(STORAGE_KEY_ASSOCIATIONS, JSON.stringify(list));
        return { id: result.id, nome: result.name, email: result.email, tipo: result.type };
    },

    // Local Storage Helpers
    getKnownAssociations: () => JSON.parse(localStorage.getItem(STORAGE_KEY_ASSOCIATIONS) || '[]'),

    upsertKnownAssociation: (association) => {
        const list = JSON.parse(localStorage.getItem(STORAGE_KEY_ASSOCIATIONS) || '[]');
        const normalized = {
            id: association.id,
            nome: association.nome || association.name,
            email: association.email,
            tipo: association.tipo || association.type
        };
        const index = list.findIndex(a => a.id === normalized.id);
        if (index === -1) {
            list.push(normalized);
        } else {
            list[index] = { ...list[index], ...normalized };
        }
        localStorage.setItem(STORAGE_KEY_ASSOCIATIONS, JSON.stringify(list));
        return normalized;
    },

    updateKnownAssociation: (id, newData) => {
        const list = JSON.parse(localStorage.getItem(STORAGE_KEY_ASSOCIATIONS) || '[]');
        const index = list.findIndex(a => a.id === id);
        if (index !== -1) {
            // Aggiorna solo i campi forniti, mantenendo gli altri (es. id)
            if (newData.nome) list[index].nome = newData.nome;
            if (newData.email) list[index].email = newData.email;
            if (newData.tipo) list[index].tipo = newData.tipo;
            localStorage.setItem(STORAGE_KEY_ASSOCIATIONS, JSON.stringify(list));
        }
    },

    removeKnownAssociation: (id) => {
        const list = JSON.parse(localStorage.getItem(STORAGE_KEY_ASSOCIATIONS) || '[]');
        const newList = list.filter(a => a.id !== id);
        localStorage.setItem(STORAGE_KEY_ASSOCIATIONS, JSON.stringify(newList));
        return newList;
    },
    getPreferences: () => {
        const autologin = localStorage.getItem(STORAGE_KEY_AUTOLOGIN);
        return {
            autologin: autologin ? JSON.parse(autologin) : null,
            language: localStorage.getItem(STORAGE_KEY_LANGUAGE) || 'it',
            theme: localStorage.getItem('associago_theme') === 'dark' ? 'dark' : 'light'
        };
    },
    setPreferences: (prefs) => {
        if (Object.prototype.hasOwnProperty.call(prefs, 'autologin')) {
            if (prefs.autologin) {
                localStorage.setItem(STORAGE_KEY_AUTOLOGIN, JSON.stringify(prefs.autologin));
            } else {
                localStorage.removeItem(STORAGE_KEY_AUTOLOGIN);
            }
        }
        if (prefs.language) localStorage.setItem(STORAGE_KEY_LANGUAGE, prefs.language);
        if (['light', 'dark'].includes(prefs.theme)) localStorage.setItem('associago_theme', prefs.theme);
    },
    // An association is still there if the sign-in list (open before signing in) names it.
    validateAssociation: async (id) => {
        const list = await apiRequest('/auth/associations');
        return Array.isArray(list) && list.some(association => association.id === id);
    },

    getAssociationProfile: (id) => apiRequest(`/associations/${id}`),
    updateAssociationProfile: (id, data) => apiRequest(`/associations/${id}`, { method: 'PUT', body: data }),

    // Locations
    getLocations: (assocId) => apiRequest(`/v1/associations/${assocId}/locations`),
    createLocation: (assocId, data) => apiRequest(`/v1/associations/${assocId}/locations`, { method: 'POST', body: data }),
    updateLocation: (assocId, locId, data) => apiRequest(`/v1/associations/${assocId}/locations/${locId}`, { method: 'PUT', body: data }),
    deleteLocation: (assocId, locId) => apiRequest(`/v1/associations/${assocId}/locations/${locId}`, { method: 'DELETE' }),

    // Documents
    getDocuments: (assocId) => apiRequest(`/v1/associations/${assocId}/documents`),
    uploadDocument: (assocId, file, docType, title) => {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('documentType', docType);
        if (title) formData.append('title', title);
        return apiRequest(`/v1/associations/${assocId}/documents`, { method: 'POST', body: formData });
    },
    deleteDocument: (assocId, docId) => apiRequest(`/v1/associations/${assocId}/documents/${docId}`, { method: 'DELETE' }),

    // Deadlines
    getDeadlines: (assocId) => apiRequest(`/v1/associations/${assocId}/deadlines`),
    getPendingDeadlines: (assocId) => apiRequest(`/v1/associations/${assocId}/deadlines/pending`),
    createDeadline: (assocId, data) => apiRequest(`/v1/associations/${assocId}/deadlines`, { method: 'POST', body: data }),
    updateDeadline: (assocId, dlId, data) => apiRequest(`/v1/associations/${assocId}/deadlines/${dlId}`, { method: 'PUT', body: data }),
    completeDeadline: (assocId, dlId) => apiRequest(`/v1/associations/${assocId}/deadlines/${dlId}/complete`, { method: 'POST' }),
    deleteDeadline: (assocId, dlId) => apiRequest(`/v1/associations/${assocId}/deadlines/${dlId}`, { method: 'DELETE' }),
    uploadLogo: (id, file) => {
        const formData = new FormData();
        formData.append('file', file);
        return apiRequest(`/associations/${id}/logo`, { method: 'POST', body: formData });
    },
    getLogoUrl: (id) => authenticatedImageUrl(`/associations/${id}/logo`),

    // Domains
    activities,
    events,
    assemblies,
    members,
    users,
    memberships,
    reports,
    dashboard,
    finance,
    inventory,
    volunteers,
    coupons,
    paymentMethods,
    stats,
    notifications,
    budgets,
    balances,
    certificates,
    resources,
    cashRegisters,
    audit,
    documents,
    privacyRequests,
    privacyRetention,
    suite,
    assistants,
    signatures,
    communications,
    csvImport,
    memberData,
    database,
    fiscal,
    medicalCertificates,
    dataReview,
    federation,

    // App metadata
    getBackendInfo: () => apiRequest('/v1/app/info'),
};

export default associago;
