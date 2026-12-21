// Verified database restore (B-10, TRD-SYN-003, TRD-DAT-041).
//
// 1. stageRestore: the chosen file is copied into the data folder, so the file
//    the backend checks is the file that gets restored, then the backend checks
//    it (SQLite header, PRAGMA integrity_check, AssociaGo schema no newer than
//    the app). Nothing is replaced yet: the user sees the result and confirms.
// 2. applyRestore: the backend saves the current data (pre-restore backup) and
//    names the live file; the backend is stopped; the staged file replaces the
//    live one (same folder, atomic rename; stale -wal/-shm removed); a marker
//    lets the next start write the audit entry; the backend starts again. If it
//    does not start, the previous data are put back and the backend restarted.
import fs from "node:fs";
import path from "node:path";

export const RESTORE_MARKER = path.join("config", "restore-done.json");
const STAGING_PREFIX = "restore-staging-";

function removeSidecars(databaseFile) {
    for (const suffix of ["-wal", "-shm", "-journal"]) {
        fs.rmSync(`${databaseFile}${suffix}`, { force: true });
    }
}

/** Deletes staged copies left by a restore that was never confirmed. */
export function clearStaging(dataPath) {
    for (const name of fs.existsSync(dataPath) ? fs.readdirSync(dataPath) : []) {
        if (name.startsWith(STAGING_PREFIX)) fs.rmSync(path.join(dataPath, name), { force: true });
    }
}

/** Copies the chosen file into the data folder and has the backend check it. */
export async function stageRestore({ dataPath, source, backend, now = () => new Date() }) {
    clearStaging(dataPath);
    const staging = path.join(dataPath, `${STAGING_PREFIX}${now().getTime()}.db`);
    fs.copyFileSync(source, staging);
    try {
        const check = await backend("POST", "/v1/backup/restore/check", { path: staging });
        return { staging, check, sourceName: path.basename(source) };
    } catch (error) {
        fs.rmSync(staging, { force: true });
        throw error;
    }
}

/** Replaces the live database with the staged one, with the backend stopped. */
export async function applyRestore({ dataPath, staging, sourceName, backend, stop, start, now = () => new Date(), log = () => {} }) {
    if (!staging || !fs.existsSync(staging) || path.dirname(path.resolve(staging)) !== path.resolve(dataPath)) {
        throw new Error("No checked file to restore");
    }
    const { backup, database } = await backend("POST", "/v1/backup/restore/prepare");
    if (!database || path.dirname(path.resolve(database)) !== path.resolve(dataPath)) {
        throw new Error("Unexpected database location");
    }
    await stop();
    const marker = path.join(dataPath, RESTORE_MARKER);
    const putBack = async (reason) => {
        log(`[Restore] ${reason}: putting the previous data back`);
        // Each step on its own: whatever fails, the backend is started again.
        const attempt = (what, step) => { try { step(); } catch (e) { log(`[Restore] ${what} failed: ${e.message}`); } };
        try { await stop(); } catch { /* already down */ }
        attempt("removing stale journal files", () => removeSidecars(database));
        attempt("putting the previous data back", () => fs.copyFileSync(backup, database));
        attempt("removing the restore marker", () => fs.rmSync(marker, { force: true }));
        await start();
    };
    try {
        removeSidecars(database);
        fs.renameSync(staging, database);
        fs.mkdirSync(path.dirname(marker), { recursive: true });
        fs.writeFileSync(marker, JSON.stringify({ source: sourceName, restoredAt: now().toISOString(), backup: path.basename(backup) }));
    } catch (error) {
        // The backend is down: never leave the app without its data.
        await putBack(`swap failed (${error.message})`);
        throw error;
    }
    log(`[Restore] ${sourceName} restored; previous data in ${backup}`);
    try {
        await start();
        return { backup, rolledBack: false };
    } catch (error) {
        await putBack(`backend did not start on the restored data (${error.message})`);
        return { backup, rolledBack: true };
    }
}
