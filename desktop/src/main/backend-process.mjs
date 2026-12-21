// Backend process lifecycle (B-35: TRD-ARC-052, TRD-ARC-053, TRD-ARC-054, NFR-08).
// Kept free of Electron imports so node:test can exercise it directly.

/** Default heap ceiling: keeps Electron + Java under NFR-08 (500 MB) on a typical archive. */
export const DEFAULT_BACKEND_HEAP = "512m";
const HEAP_PATTERN = /^[1-9][0-9]{0,5}[mMgG]$/;

/**
 * JVM arguments for the managed backend. `-Xmx` caps memory (ARC-054), Serial GC keeps a
 * small desktop heap cheap on CPU and RSS, and the parent PID lets the backend stop by
 * itself if the app disappears (ARC-053). ASSOCIAGO_BACKEND_HEAP overrides the heap
 * ("768m", "1g"); an invalid value falls back to the default instead of breaking startup.
 */
export function backendJvmArgs({ dataPath, jarPath, parentPid, heap }) {
    const chosenHeap = typeof heap === "string" && HEAP_PATTERN.test(heap.trim()) ? heap.trim() : DEFAULT_BACKEND_HEAP;
    return [
        `-Xmx${chosenHeap}`,
        "-XX:+UseSerialGC",
        `-Dassociago.data.path=${dataPath}`,
        `-Dassociago.parent-pid=${parentPid}`,
        "-Dspring.profiles.active=desktop",
        "-Dserver.address=127.0.0.1",
        "-Dfile.encoding=UTF-8",
        "-jar",
        jarPath
    ];
}

function isRunning(child) {
    return Boolean(child) && child.exitCode === null && child.signalCode === null;
}

/**
 * Stops the backend in order and resolves once the process has really exited
 * (database file closed). Three steps, each only if the previous one did not end it:
 *   1. ask the backend to stop (`POST /api/v1/system/shutdown`, ordered on every OS,
 *      including Windows where a kill is a TerminateProcess without shutdown hooks);
 *   2. after `termAfterMs`, SIGTERM (Spring's graceful shutdown on Linux and macOS);
 *   3. after `timeoutMs`, SIGKILL.
 * Resolves with the step that ended the process: "exited", "requested", "terminated", "killed".
 */
export function stopBackendProcess(child, { requestShutdown, termAfterMs = 8000, timeoutMs = 15000, log = () => {} } = {}) {
    if (!isRunning(child)) return Promise.resolve("exited");
    return new Promise((resolve) => {
        let step = "requested";
        const timers = [];
        const finish = () => { timers.forEach(clearTimeout); resolve(step); };
        child.once("exit", finish);
        const terminate = (why) => {
            if (!isRunning(child) || step !== "requested") return;
            step = "terminated";
            log(`backend stop: SIGTERM (${why})`);
            try { child.kill("SIGTERM"); } catch (_) { /* already gone */ }
        };
        timers.push(setTimeout(() => terminate(`no exit after ${termAfterMs} ms`), termAfterMs));
        timers.push(setTimeout(() => {
            if (!isRunning(child)) return;
            step = "killed";
            log(`backend stop: SIGKILL after ${timeoutMs} ms`);
            try { child.kill("SIGKILL"); } catch (_) { /* already gone */ }
        }, timeoutMs));
        Promise.resolve()
            .then(() => (requestShutdown ? requestShutdown() : false))
            .then((accepted) => { if (!accepted) terminate("shutdown request not accepted"); })
            .catch((e) => terminate(`shutdown request failed: ${e && e.message}`));
    });
}
