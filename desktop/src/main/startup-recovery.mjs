// Recovery when the backend stops while upgrading the database (backup or migration failed).
// The backend leaves config/startup-failure.json; the window offers four ways out:
// restore the copy taken before the upgrade, open the logs folder, export diagnostics
// with personal data removed (e-mails, tax codes, IBANs, numbers, quoted values), quit.
import fs from "node:fs";
import path from "node:path";

export const STARTUP_FAILURE = path.join("config", "startup-failure.json");
const SIDECARS = ["-wal", "-shm", "-journal"];

/** The report of the last failed start, or null. */
export function readStartupFailure(dataPath) {
    try {
        const failure = JSON.parse(fs.readFileSync(path.join(dataPath, STARTUP_FAILURE), "utf8"));
        return failure && typeof failure.phase === "string" ? failure : null;
    } catch {
        return null;
    }
}

export function clearStartupFailure(dataPath) {
    fs.rmSync(path.join(dataPath, STARTUP_FAILURE), { force: true });
}

/** The live database file, as the backend picks it: associago.db once configured, setup.db before. */
export function liveDatabase(dataPath) {
    const configured = path.join(dataPath, "associago.db");
    return fs.existsSync(configured) ? configured : path.join(dataPath, "setup.db");
}

/** The pre-upgrade backup named in the report, if it is a SQLite copy inside the backups folder. */
export function restorableBackup(dataPath, failure) {
    if (!failure?.backup || !String(failure.backup).endsWith(".db")) return null;
    const backup = path.resolve(failure.backup);
    const folder = path.resolve(dataPath, "backups");
    if (path.dirname(backup) !== folder || !fs.existsSync(backup)) return null;
    // A link could point the restore at any file: only a real file, really inside backups/.
    try {
        if (fs.lstatSync(backup).isSymbolicLink()) return null;
        return path.dirname(fs.realpathSync(backup)) === fs.realpathSync(folder) ? backup : null;
    } catch {
        return null;
    }
}

function stamp(date) {
    return date.toISOString().replace(/[-:]/g, "").replace("T", "_").slice(0, 15);
}

/**
 * Puts back the copy taken before the upgrade. The database as it is now is kept beside the
 * backups (with its journal files), so nothing is overwritten without a copy.
 */
export function restorePreUpgradeBackup({ dataPath, failure, now = () => new Date() }) {
    const backup = restorableBackup(dataPath, failure);
    if (!backup) throw new Error("No backup taken before the upgrade");
    const database = liveDatabase(dataPath);
    const kept = path.join(dataPath, "backups", `failed-upgrade_${stamp(now())}.db`);
    if (fs.existsSync(database)) {
        fs.copyFileSync(database, kept);
        for (const suffix of SIDECARS) {
            if (fs.existsSync(database + suffix)) fs.copyFileSync(database + suffix, kept + suffix);
        }
    }
    // Copy beside the database and swap it in with one rename: an interrupted restore never leaves
    // a half-written database behind (the staging file is simply left over and replaced next time).
    const staging = `${database}.restoring`;
    try {
        fs.copyFileSync(backup, staging);
        const handle = fs.openSync(staging, "r+");
        try { fs.fsyncSync(handle); } finally { fs.closeSync(handle); }
    } catch (error) {
        fs.rmSync(staging, { force: true });
        throw error;
    }
    for (const suffix of SIDECARS) fs.rmSync(database + suffix, { force: true });
    fs.renameSync(staging, database);
    clearStartupFailure(dataPath);
    return { database, kept: fs.existsSync(kept) ? kept : null };
}

const PERSONAL = [
    [/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email]"],
    [/\b[A-Z]{6}\d{2}[A-Z]\d{2}[A-Z]\d{3}[A-Z]\b/gi, "[tax code]"],
    [/\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,7}(?:\s?[A-Z0-9]{1,3})?\b/g, "[iban]"],
    // Phone-like runs of 9+ digits; dates and times (with - and :) stay readable.
    [/\+?\d(?:[ /]?\d){8,}/g, "[number]"],
    [/(['"])(?:(?!\1).){1,200}\1/g, "$1…$1"],
    [/(\/home\/|\/Users\/|[A-Z]:\\Users\\)[^/\\\s]+/gi, "$1[user]"]
];

/** Removes e-mails, tax codes, IBANs, phone-like numbers, quoted values and the user name in paths. */
export function redact(text) {
    return PERSONAL.reduce((out, [pattern, replacement]) => out.replace(pattern, replacement), String(text ?? ""));
}

/**
 * Plain-text report for support: versions, the failure and the warning/error lines of the log,
 * all redacted. Rows, names and values never leave the computer.
 */
export function diagnostics({ failure, versions = {}, logText = "", maxLines = 200 }) {
    const lines = String(logText).split(/\r?\n/)
        .filter((line) => /ERROR|WARN|Exception|Caused by|Flyway|[Mm]igrat|Backend\]/.test(line))
        .slice(-maxLines)
        .map(redact);
    const report = {
        phase: failure?.phase ?? null,
        fromVersion: failure?.fromVersion ?? null,
        targetVersion: failure?.targetVersion ?? null,
        backupTaken: Boolean(failure?.backup),
        at: failure?.at ?? null,
        error: redact(failure?.error ?? "")
    };
    return [
        "AssociaGo diagnostics",
        ...Object.entries(versions).map(([name, value]) => `${name}: ${value}`),
        "",
        "Startup failure:",
        JSON.stringify(report, null, 2),
        "",
        "Log (warnings and errors):",
        ...lines
    ].join("\n") + "\n";
}
