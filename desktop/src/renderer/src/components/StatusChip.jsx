import React from 'react';
import {
    CheckCircle2, Clock, AlertCircle, Info, MinusCircle, PauseCircle, LogOut, Check, Hourglass, Undo2,
    UserCheck, LogIn, ListOrdered, X, FileSignature, ArrowRightLeft, AlertTriangle, Send, AlertOctagon
} from 'lucide-react';
import { statusTone } from '../utils/status.js';

// The icon says the tone too, so the state never relies on colour alone (DS-COL-001).
const TONE_ICONS = { success: CheckCircle2, warning: Clock, danger: AlertCircle, info: Info, neutral: MinusCircle };

// States with their own icon in DESIGN_BRIEF §5.10; the others take their tone's icon.
const VALUE_ICONS = {
    'member:SUSPENDED': PauseCircle,
    'member:RESIGNED': LogOut,
    'payment:PAID': Check,
    'payment:PENDING': Hourglass,
    'payment:REFUNDED': Undo2,
    'participant:REGISTERED': UserCheck,
    'participant:CHECKED_IN': LogIn,
    'participant:WAITLIST': ListOrdered,
    'participant:WAITLISTED': ListOrdered,
    'participant:CANCELLED': X,
    'balance:SIGNED': FileSignature,
    'loan:ACTIVE': ArrowRightLeft,
    'loan:RETURNED': Check,
    'loan:OVERDUE': AlertTriangle,
    'communication:SENT': Send,
    'communication:FAILED': AlertOctagon
};

/** A domain state with the same colour everywhere (DESIGN_BRIEF §5.10): <StatusChip domain="loan" value={l.status}>{label}</StatusChip>. */
export default function StatusChip({ domain, value, className = '', children }) {
    const tone = statusTone(domain, value);
    const Icon = VALUE_ICONS[`${domain}:${value}`] || TONE_ICONS[tone];
    return (
        <span className={`ag-status-chip ag-tone-${tone} ${className}`.trim()} data-tone={tone}>
            <Icon size={14} aria-hidden="true" />
            {children}
        </span>
    );
}
