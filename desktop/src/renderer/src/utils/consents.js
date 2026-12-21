// The consent registry (TRD-MEM-005, DAT-032): the same values as the backend enums ConsentType and LawfulBasis.
// Informational messages reach only people with a valid COMMUNICATIONS_EMAIL consent (TRD-COM-005).
export const CONSENT_TYPES = ['COMMUNICATIONS_EMAIL', 'PRIVACY', 'IMAGES', 'THIRD_PARTIES'];
export const LAWFUL_BASES = ['CONSENT', 'CONTRACT', 'LEGAL_OBLIGATION', 'LEGITIMATE_INTERESTS', 'VITAL_INTERESTS', 'PUBLIC_TASK'];
export const COMMUNICATION_PURPOSES = ['INSTITUTIONAL', 'INFORMATIONAL'];

/** ACTIVE, EXPIRED or REVOKED: the state of a consent at `now`. */
export function consentState(consent, now = new Date()) {
    if (consent.revokedAt || !consent.granted) return 'REVOKED';
    if (consent.expiresAt && new Date(consent.expiresAt) <= now) return 'EXPIRED';
    return 'ACTIVE';
}
