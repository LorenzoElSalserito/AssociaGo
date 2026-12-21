import fs from "node:fs";
import path from "node:path";

/** Days the desktop keeps its own daily logs; the backend keeps its archives as long (logback maxHistory). */
export const LOG_RETENTION_DAYS = 30;

const DAILY = /^electron-main-(\d{4}-\d{2}-\d{2})\.log$/;

/**
 * Deletes the desktop's daily logs older than `days`. Logs can hold names and addresses, so they
 * are not kept for ever. Only files named like ours are touched; anything else in the folder stays.
 * Returns the names removed.
 */
export function pruneDailyLogs(dir, { days = LOG_RETENTION_DAYS, now = new Date() } = {}) {
    let names;
    try {
        names = fs.readdirSync(dir);
    } catch {
        return [];
    }
    const cutoff = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - days * 86_400_000;
    const removed = [];
    for (const name of names) {
        const match = DAILY.exec(name);
        if (!match) continue;
        const day = Date.parse(`${match[1]}T00:00:00Z`);
        if (Number.isNaN(day) || day >= cutoff) continue;
        const file = path.join(dir, name);
        try {
            if (fs.lstatSync(file).isFile()) {
                fs.rmSync(file);
                removed.push(name);
            }
        } catch {
            // A file in use or already gone is left for the next start.
        }
    }
    return removed;
}
