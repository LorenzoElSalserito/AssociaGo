// Support appeal cadence (DESIGN_BRIEF §6.12, TRD-A11Y-012): the appeal to donate
// appears once, after login, at the first launch of every calendar month and
// at the first launch after an update. It has no off switch by owner decision.
// The month of installation counts too, and every change of month shows it
// again, whatever happened before (installed 31 Dec -> shown 31 Dec and 1 Jan).
// A state recorded without the appeal ever being shown (lastShownAt missing,
// written by 0.2.0 at its first launch) is due as well. Rule shared with LibrePM.
import fs from "node:fs";
import path from "node:path";

export const SUPPORT_STATE_FILE = "support-reminder.json";

/** Calendar month in local time, "YYYY-MM". */
export function monthKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function readState(file) {
    try {
        const state = JSON.parse(fs.readFileSync(file, "utf8"));
        return state && typeof state === "object" ? state : {};
    } catch (error) {
        return error.code === "ENOENT" ? null : {}; // unreadable: treat as due, then rewrite
    }
}

function writeState(file, state) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = `${file}.tmp-${process.pid}`;
    fs.writeFileSync(tmp, JSON.stringify(state, null, 2), { mode: 0o600 });
    fs.renameSync(tmp, file);
}

/**
 * Decides whether the appeal is shown now and records it, so that it appears
 * at most once per month and per version. Returns the reason, or null.
 * @returns {"month"|"update"|null}
 */
export function claimSupportReminder(file, { now = new Date(), version = "" } = {}) {
    const month = monthKey(now);
    const state = readState(file);
    const neverShown = state === null || !state.lastShownAt;
    const reason = neverShown || state.lastShownMonth !== month ? "month"
        : (version && state.lastShownVersion !== version ? "update" : null);
    if (reason) {
        writeState(file, { firstSeenMonth: state?.firstSeenMonth || month, ...state, lastShownMonth: month,
            lastShownVersion: version, lastShownAt: now.toISOString() });
    }
    return reason;
}
