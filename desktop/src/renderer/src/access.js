// Roles of the named accounts and what each may read or change, area by area.
// The backend enforces the same table on every request (AccessPolicy.java): the app only uses it to
// hide what a role cannot open and to say so, never as the only guard.

export const ROLES = ['ADMIN', 'PRESIDENT', 'SECRETARY', 'TREASURER', 'OPERATOR', 'AUDITOR', 'READ_ONLY'];

const ALL = new Set(ROLES);
const set = (...roles) => new Set(roles);

const AREAS = {
    SETTINGS: { readers: ALL, writers: set('ADMIN', 'PRESIDENT') },
    SYSTEM: { readers: set('ADMIN'), writers: set('ADMIN') },
    ACCOUNTS: { readers: set('ADMIN'), writers: set('ADMIN') },
    AUDIT: { readers: set('ADMIN', 'PRESIDENT', 'AUDITOR'), writers: set() },
    MEMBERS: { readers: ALL, writers: set('ADMIN', 'PRESIDENT', 'SECRETARY') },
    MEDICAL: { readers: set('ADMIN', 'PRESIDENT', 'SECRETARY'), writers: set('ADMIN', 'PRESIDENT', 'SECRETARY') },
    PRIVACY: { readers: set('ADMIN', 'PRESIDENT', 'SECRETARY', 'AUDITOR'), writers: set('ADMIN', 'PRESIDENT', 'SECRETARY') },
    RETENTION: { readers: set('ADMIN', 'PRESIDENT', 'SECRETARY', 'AUDITOR'), writers: set('ADMIN', 'PRESIDENT') },
    ACTIVITIES: { readers: ALL, writers: set('ADMIN', 'PRESIDENT', 'SECRETARY', 'OPERATOR') },
    GOVERNANCE: { readers: ALL, writers: set('ADMIN', 'PRESIDENT', 'SECRETARY') },
    FINANCE: { readers: ALL, writers: set('ADMIN', 'PRESIDENT', 'TREASURER') },
};

/** Roles that read everything they may open and never change anything. */
export const isReadOnlyRole = (role) => role === 'AUDITOR' || role === 'READ_ONLY';

export function canRead(role, area) {
    const rule = AREAS[area];
    return Boolean(role && rule && rule.readers.has(role));
}

export function canWrite(role, area) {
    const rule = AREAS[area];
    return Boolean(role && rule && rule.writers.has(role) && !isReadOnlyRole(role));
}

// Same rules as the backend: lowercase letters, digits, dot, hyphen and underscore, 3 to 64 characters.
export const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._-]{2,63}$/;
export const ACCOUNT_PASSWORD_MIN = 10;

export const normalizeUsername = (value) => (value || '').trim().toLowerCase();
