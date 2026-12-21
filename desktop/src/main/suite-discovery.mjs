/**
 * Discovery of the suite apps on the same computer (suite contract INT1, owner decision 2026-12-17). When its
 * backend is ready each app writes <appData>/associago-librepm-suite/<app>.json with the address of its suite API
 * and its process id, readable by the same user only, and removes it on exit. The file never holds a token: the
 * suite API answers only the paired app (pairing code, then a token of its own). A file whose process is gone
 * counts as "app closed".
 */
import path from "node:path";

export const DIRECTORY = "associago-librepm-suite";
const APPS = new Set(["associago", "librepm"]);
const LOOPBACK = /^http:\/\/(127\.0\.0\.1|localhost|\[::1\]):([0-9]{1,5})\/api\/suite\/v1$/;

export function discoveryFile(appData, app) {
    if (!APPS.has(app)) throw new Error(`Unknown suite app: ${app}`);
    return path.join(appData, DIRECTORY, `${app}.json`);
}

/** The suite address of a backend whose API base is http://127.0.0.1:<port>/api (null when not on loopback). */
export function suiteBaseUrl(apiBaseUrl) {
    const candidate = `${String(apiBaseUrl || "").replace(/\/+$/, "")}/suite/v1`;
    return LOOPBACK.test(candidate) ? candidate : null;
}

export function writeOwn({ appData, app, apiBaseUrl, pid, fs, now = () => new Date() }) {
    const address = suiteBaseUrl(apiBaseUrl);
    if (!address) return false;
    const file = discoveryFile(appData, app);
    fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
    const temporary = `${file}.${pid}.tmp`;
    fs.writeFileSync(temporary, JSON.stringify({ schema: 1, app, suiteBaseUrl: address, pid, updatedAt: now().toISOString() }), { mode: 0o600 });
    fs.renameSync(temporary, file);
    return true;
}

/** Removes this app's file, only if it is still ours (another instance may have replaced it). */
export function removeOwn({ appData, app, pid, fs }) {
    const file = discoveryFile(appData, app);
    try {
        const current = JSON.parse(fs.readFileSync(file, "utf8"));
        if (current?.pid === pid) fs.unlinkSync(file);
    } catch {
        // Already gone or unreadable: nothing to remove.
    }
}

/** The other app's suite address, or null when it is not running on this computer. */
export function readPeer({ appData, app, fs, isAlive }) {
    let data;
    try {
        data = JSON.parse(fs.readFileSync(discoveryFile(appData, app), "utf8"));
    } catch {
        return null;
    }
    if (data?.schema !== 1 || data.app !== app || typeof data.suiteBaseUrl !== "string" || !LOOPBACK.test(data.suiteBaseUrl)) return null;
    if (!Number.isInteger(data.pid) || data.pid <= 0 || !isAlive(data.pid)) return null;
    return { app, suiteBaseUrl: data.suiteBaseUrl };
}

/** Whether a process id is running (signal 0 checks without touching the process). */
export function processAlive(pid) {
    try {
        process.kill(pid, 0);
        return true;
    } catch (error) {
        return error?.code === "EPERM";
    }
}
