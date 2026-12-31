// One meaning per colour (DESIGN_BRIEF §5.10, AUD-11): every domain state maps to a tone and an icon here,
// and StatusChip draws it. Tones: success, warning, danger, info, neutral. Unknown values are neutral.
const MAPS = {
    member: { ACTIVE: 'success', EXPIRING: 'warning', EXPIRED: 'danger', SUSPENDED: 'warning', RESIGNED: 'neutral', EXCLUDED: 'neutral', DECEASED: 'neutral', REMOVED: 'neutral' },
    payment: { PAID: 'success', PENDING: 'warning', REFUNDED: 'info', WAIVED: 'neutral' },
    participant: { REGISTERED: 'info', CHECKED_IN: 'success', WAITLIST: 'warning', WAITLISTED: 'warning', CANCELLED: 'neutral' },
    budget: { DRAFT: 'neutral', APPROVED: 'success', ACTIVE: 'info', CLOSED: 'neutral' },
    balance: { DRAFT: 'neutral', COMPUTED: 'neutral', GENERATED: 'info', APPROVED: 'success', SIGNED: 'success', ARCHIVED: 'neutral' },
    loan: { ACTIVE: 'info', RETURNED: 'success', OVERDUE: 'danger' },
    item: { AVAILABLE: 'success', LOANED: 'info', IN_USE: 'info', MAINTENANCE: 'warning', BROKEN: 'danger', LOST: 'danger', DISPOSED: 'neutral' },
    volunteer: { ACTIVE: 'success', INACTIVE: 'neutral' },
    communication: { DRAFT: 'neutral', SCHEDULED: 'info', SENDING: 'info', SENT: 'success', FAILED: 'danger', PARTIAL: 'warning', PENDING: 'neutral', EXCLUDED: 'neutral' },
    consent: { ACTIVE: 'success', EXPIRED: 'warning', REVOKED: 'neutral' },
    certificate: { ISSUED: 'success', REVOKED: 'danger', REPLACED: 'neutral' },
    deadline: { pending: 'info', completed: 'success', overdue: 'danger' },
    privacyRequest: { OPEN: 'info', EXTENDED: 'warning', COMPLETED: 'success', REJECTED: 'neutral', OVERDUE: 'danger' },
    suite: { PAIRED: 'success', NOT_PAIRED: 'neutral', REVOKED: 'neutral' },
    suiteLan: { ON: 'success', OFF: 'neutral' },
    assistants: { ON: 'success', OFF: 'neutral' },
    event: { DRAFT: 'neutral', PLANNED: 'info', CONFIRMED: 'success', IN_PROGRESS: 'warning', COMPLETED: 'neutral', CANCELLED: 'neutral' },
    assembly: { DRAFT: 'neutral', CALLED: 'info', IN_PROGRESS: 'warning', CLOSED: 'neutral', CANCELLED: 'neutral' },
    account: { MUST_CHANGE: 'warning' },
    active: { true: 'success', false: 'neutral' }
};

/** The tone of a state: statusTone('loan', 'ACTIVE') → 'info'. */
export function statusTone(domain, value) {
    return MAPS[domain]?.[String(value)] || 'neutral';
}

export const STATUS_DOMAINS = Object.keys(MAPS);

// Labels of the states that have no translator in enumTranslations.js (the same keys as their form's options).
const LABELS = {
    event: { DRAFT: 'common.draft', PLANNED: 'common.planned', CONFIRMED: 'common.confirmed', IN_PROGRESS: 'common.inProgress', COMPLETED: 'common.completed', CANCELLED: 'common.cancelled' },
    assembly: { DRAFT: 'common.draft', CALLED: 'common.called', IN_PROGRESS: 'common.inProgress', CLOSED: 'common.closed', CANCELLED: 'common.cancelled' }
};

/** The translated label of an event or assembly state; unknown values are shown as they are. */
export function statusLabel(domain, value, t) {
    const key = LABELS[domain]?.[value];
    return key ? t(key) : String(value ?? '');
}
