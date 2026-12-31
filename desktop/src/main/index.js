/**
 * AssociaGo Electron Main Process
 *
 * @author Lorenzo DM
 * @since 0.2.0
 * @updated 0.6.2 - Added Splash Screen & Custom Logo
 */

const { app, BrowserWindow, ipcMain, dialog, shell, Menu, safeStorage, screen } = require("electron");
const path = require("path");
const fs = require("fs");
const http = require("http");
const os = require("os");
const { spawn, spawnSync } = require("child_process");
const { electronApp, optimizer, is } = require('@electron-toolkit/utils');
import { chromiumLocale, createTranslator, normalizeLanguage } from "./i18n.mjs";
import { createAppUrlMatcher, isSafeExternalUrl } from "./security.mjs";
import { claimSupportReminder, SUPPORT_STATE_FILE } from "./support-reminder.mjs";
import { loadSecretKey, SECRET_KEY_ENV } from "./secret-key.mjs";
import { stageRestore, applyRestore, clearStaging } from "./database-restore.mjs";
import { backendJvmArgs, stopBackendProcess } from "./backend-process.mjs";
import { readStartupFailure, clearStartupFailure, restorableBackup, restorePreUpgradeBackup, diagnostics } from "./startup-recovery.mjs";
import { pruneDailyLogs } from "./log-retention.mjs";
import { initialWindowSize } from "./window-size.mjs";
import { SCHEME, parseDeepLink, findDeepLink } from "./deep-link.mjs";
import { locatePeer, launchPeer, readRegistry } from "./suite-peer.mjs";
import { assistantLaunch, ownAppImage, refreshAssistantServer } from "./assistant-launch.mjs";
import { writeOwn as writeSuiteDiscovery, removeOwn as removeSuiteDiscovery, readPeer as readSuitePeer, processAlive } from "./suite-discovery.mjs";

const APP_SYSTEM_NAME = "associago-desktop";
const APP_DISPLAY_NAME = "AssociaGo";
const APP_USER_MODEL_ID = "com.lorenzodm.associago.desktop";

const isDev = process.env.NODE_ENV === "development" || !app.isPackaged;

// =========================================================
// File logging — su Windows il binario Electron gira con
// subsystem "windows", quindi console.log non ha terminale
// quando l'app è lanciata da shortcut. Senza file log non
// possiamo diagnosticare nulla.
// =========================================================
const LOG_DIR = path.join(getAssociaGoHome(), "logs");
let LOG_FILE_PATH = null;

(function setupFileLogging() {
    try {
        if (!fs.existsSync(LOG_DIR)) fs.mkdirSync(LOG_DIR, { recursive: true });
        pruneDailyLogs(LOG_DIR);
        const stamp = new Date().toISOString().slice(0, 10);
        LOG_FILE_PATH = path.join(LOG_DIR, `electron-main-${stamp}.log`);
        const stream = fs.createWriteStream(LOG_FILE_PATH, { flags: "a" });

        const stringify = (a) => {
            if (typeof a === "string") return a;
            if (a instanceof Error) return a.stack || a.message;
            try { return JSON.stringify(a); } catch (_) { return String(a); }
        };
        const fmt = (level, args) =>
            `[${new Date().toISOString()}] [${level}] ${args.map(stringify).join(" ")}\n`;
        const wrap = (level, original) => (...args) => {
            try { stream.write(fmt(level, args)); } catch (_) {}
            try { original.apply(console, args); } catch (_) {}
        };
        console.log = wrap("INFO", console.log);
        console.warn = wrap("WARN", console.warn);
        console.error = wrap("ERROR", console.error);

        // A monitor only records: Electron's own handling of the crash (its error dialog) stays as it is.
        // A plain "uncaughtException" listener would swallow the error and leave the app running half-broken.
        process.on("uncaughtExceptionMonitor", (err) => {
            try { stream.write(fmt("FATAL", ["uncaughtException:", err && (err.stack || err.message)])); } catch (_) {}
        });
        process.on("unhandledRejection", (reason) => {
            try { stream.write(fmt("FATAL", ["unhandledRejection:", reason && (reason.stack || reason.message || String(reason))])); } catch (_) {}
        });

        console.log(`[Main] File logging enabled at: ${LOG_FILE_PATH}`);
        console.log(`[Main] Platform: ${process.platform} ${process.arch}, Node ${process.versions.node}, Electron ${process.versions.electron}`);
        console.log(`[Main] resourcesPath: ${process.resourcesPath}`);
        console.log(`[Main] homedir: ${os.homedir()}`);
    } catch (e) {
        try { console.error("[Main] Failed to setup file logging:", e.message); } catch (_) {}
    }
})();

// Se ti ricompaiono problemi GPU/ANGLE su Linux, avvia con:
// ASSOCIAGO_DISABLE_GPU=1 npm run dev
if (process.env.ASSOCIAGO_DISABLE_GPU === "1") {
    app.disableHardwareAcceleration();
    app.commandLine.appendSwitch("disable-gpu");
}

// Disable hardware acceleration to prevent libva errors on Linux (default for now)
app.disableHardwareAcceleration();

// UI language for dialogs/splash: the renderer's last choice (persisted here),
// otherwise the OS locale once the app is ready.
const UI_LANGUAGE_FILE = path.join(getAssociaGoHome(), "config", "ui-language.json");
function readSavedLanguage() {
    try { return normalizeLanguage(JSON.parse(fs.readFileSync(UI_LANGUAGE_FILE, "utf-8")).language); }
    catch (_) { return null; }
}
const savedLanguage = readSavedLanguage();
const tr = createTranslator(savedLanguage);
// AUD-30, DESIGN_BRIEF §5.4: Chromium formats native date and time fields with its own locale,
// so it starts in the language chosen in the app (a change applies from the next start).
// On Linux Chromium ignores --lang and reads LANGUAGE while it starts: set it only until then, so the
// backend and the programs opened from the app (browser, mail) keep the user's own environment.
const systemLanguageEnv = process.env.LANGUAGE;
if (savedLanguage) {
    app.commandLine.appendSwitch("lang", chromiumLocale(savedLanguage));
    if (process.platform === "linux") process.env.LANGUAGE = chromiumLocale(savedLanguage).replace("-", "_");
}
function restoreSystemLanguageEnv() {
    if (systemLanguageEnv === undefined) delete process.env.LANGUAGE;
    else process.env.LANGUAGE = systemLanguageEnv;
}

const BACKEND_DEFAULT_PORT = 8080;

let mainWindow = null;
let splashWindow = null;
let lastSplashStatus = null;
let backendPort = BACKEND_DEFAULT_PORT;
let backendInfo = null;
let backendProcess = null;
let backendManaged = false;

// =========================================================
// Focus Broker v2.1 (Conservativo + webContents key focus)
// =========================================================
let _hardFocusCount = 0;

function hardFocus(win, reason = 'unknown', force = false) {
    if (!win || win.isDestroyed()) return false;

    const focusId = ++_hardFocusCount;

    try {
        if (!force && win.isFocused()) {
            console.log(`[Main] hardFocus #${focusId} SKIPPED (already focused) reason: ${reason}`);
            return true;
        }

        if (win.isMinimized()) {
            win.restore();
        }

        if (!win.isVisible()) {
            win.show();
        }

        if (process.platform === 'darwin') {
            try { app.focus({ steal: true }); } catch {}
        }

        win.setFocusable(true);
        try { win.moveTop(); } catch {}
        win.focus();

        console.log(`[Main] hardFocus #${focusId} EXECUTED reason: ${reason}`);

        setTimeout(() => {
            if (!win || win.isDestroyed()) return;
            if (win.isFocused()) return;

            console.log(`[Main] hardFocus #${focusId} FALLBACK (window still not focused)`);

            const wasAOT = win.isAlwaysOnTop();
            win.setAlwaysOnTop(true, 'screen-saver');
            win.show();
            try { win.moveTop(); } catch {}
            win.focus();

            setTimeout(() => {
                if (!win.isDestroyed()) win.setAlwaysOnTop(wasAOT);
            }, 120);
        }, 50);

        return true;
    } catch (e) {
        console.warn(`[Main] hardFocus #${focusId} FAILED:`, e);
        return false;
    }
}

// ----------------------------
// Backend Management (Spawn & Port Reading)
// ----------------------------

function getAssociaGoHome() {
    return process.env.ASSOCIAGO_DATA_PATH ? path.resolve(process.env.ASSOCIAGO_DATA_PATH) : path.join(os.homedir(), ".associago");
}

function ensureDir(dirPath) {
    if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
    }
}

function getUserDataPath() {
    return process.env.ASSOCIAGO_DATA_PATH ? path.join(getAssociaGoHome(), "electron") : path.join(app.getPath("appData"), APP_SYSTEM_NAME);
}

function getRuntimeAssetPath(...segments) {
    if (isDev) {
        return path.join(__dirname, "..", "..", ...segments);
    }

    return path.join(process.resourcesPath, ...segments);
}

function getWindowIconPath() {
    const packagedRuntimeAsset = (fileName) => path.join(process.resourcesPath, "runtime-assets", fileName);

    if (process.platform === "darwin") {
        return app.isPackaged ? path.join(process.resourcesPath, "icon.icns") : getRuntimeAssetPath("resources", "icon.icns");
    }

    if (process.platform === "win32") {
        return app.isPackaged ? packagedRuntimeAsset("icon.ico") : getRuntimeAssetPath("resources", "icon.ico");
    }

    return app.isPackaged ? packagedRuntimeAsset("icon.png") : getRuntimeAssetPath("resources", "icon.png");
}

function resolveRendererEntry(pageName) {
    if (isDev && process.env['ELECTRON_RENDERER_URL']) {
        const baseUrl = process.env['ELECTRON_RENDERER_URL'];
        return new URL(`${pageName}.html`, baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`).toString();
    }

    return path.join(__dirname, `../renderer/${pageName}.html`);
}

function getBackendPortFile() {
    return path.join(getAssociaGoHome(), "config", "connection.json");
}

function normalizeBackendHost(host) {
    if (!host || String(host).toLowerCase() === "localhost") return "127.0.0.1";
    return String(host);
}

function buildBackendInfo(raw = {}) {
    const port = Number(raw?.port ?? backendPort ?? BACKEND_DEFAULT_PORT);
    if (!Number.isInteger(port) || port <= 0 || port >= 65536) return null;

    const protocol = raw?.protocol || "http";
    const host = normalizeBackendHost(raw?.host || "127.0.0.1");
    const baseUrl = raw?.baseUrl && !String(raw.baseUrl).includes("localhost")
        ? raw.baseUrl
        : `${protocol}://${host}:${port}`;

    return {
        schemaVersion: Number(raw?.schemaVersion) || 1,
        protocol,
        host,
        port,
        baseUrl,
        apiBaseUrl: raw?.apiBaseUrl && !String(raw.apiBaseUrl).includes("localhost")
            ? raw.apiBaseUrl
            : `${baseUrl}/api`,
        healthUrl: raw?.healthUrl && !String(raw.healthUrl).includes("localhost")
            ? raw.healthUrl
            : `${baseUrl}/actuator/health`,
        // Per-launch API token (ADR-014); reaches the renderer only through
        // the trusted get-backend-info channel.
        apiToken: typeof raw?.apiToken === "string" && raw.apiToken ? raw.apiToken : null
    };
}

function readBackendInfoFromDisk() {
    const portFile = getBackendPortFile();
    try {
        if (!fs.existsSync(portFile)) return null;

        const content = fs.readFileSync(portFile, "utf-8").trim();
        if (!content) return null;

        if (content.startsWith("{")) {
            const info = buildBackendInfo(JSON.parse(content));
            if (info) return info;
        }

        const port = Number(content);
        if (Number.isInteger(port) && port > 0 && port < 65536) {
            return buildBackendInfo({ port });
        }
    } catch (e) {
        console.warn(`[Main] Error reading backend info: ${e.message}`);
    }

    return null;
}

function tryParseBackendPort(content) {
    const s = (content ?? "").trim();
    if (!s) return null;

    if (s.startsWith("{")) {
        try {
            const obj = JSON.parse(s);
            const p = Number(obj?.port);
            if (Number.isInteger(p) && p > 0 && p < 65536) return p;
        } catch (_) {
            // ignore
        }
    }

    const p = Number(s);
    if (Number.isInteger(p) && p > 0 && p < 65536) return p;

    return null;
}

function sendSplashStatus(message) {
    lastSplashStatus = message;
    if (splashWindow && !splashWindow.isDestroyed()) {
        splashWindow.webContents.executeJavaScript(
            `document.getElementById('status').textContent = ${JSON.stringify(message)};`
        ).catch(() => {});
    }
}

// 30 minuti: su Windows con Defender/antivirus aggressivo l'estrazione del
// fat-JAR e l'inizializzazione di Flyway/SQLite possono essere molto lente.
// Tipicamente Linux/Mac escono in ~10s, Windows "sano" in ~50s.
function waitForBackendInfo(retries = 1800, delay = 1000) {
    return new Promise((resolve) => {
        let attempts = 0;

        const check = () => {
            attempts++;
            const elapsed = attempts;
            sendSplashStatus(tr('splash.startingBackendElapsed', { seconds: elapsed }));

            // Early-abort: se il processo Java è già morto, inutile aspettare.
            if (backendManaged && backendProcess === null) {
                console.error("[Main] Backend process exited before writing port file. Aborting wait.");
                resolve(null);
                return;
            }

            try {
                const info = readBackendInfoFromDisk();
                if (info) {
                    backendInfo = info;
                    backendPort = info.port;
                    console.log(`[Main] Backend info found: ${info.baseUrl} (attempt ${attempts})`);
                    resolve(info);
                    return;
                }
            } catch (e) {
                console.warn(`[Main] Error reading port file: ${e.message}`);
            }

            if (attempts >= retries) {
                console.error(`[Main] Timeout waiting for backend port after ${retries}s.`);
                resolve(null);
            } else {
                setTimeout(check, delay);
            }
        };

        check();
    });
}

function waitForBackendPort(retries = 1800, delay = 1000) {
    return waitForBackendInfo(retries, delay).then((info) => info?.port || null);
}

function waitForBackendReady(infoOrPort, retries = 1800, delay = 1000) {
    return new Promise((resolve) => {
        let attempts = 0;
        const info = typeof infoOrPort === "object"
            ? infoOrPort
            : buildBackendInfo({ port: infoOrPort });
        const healthUrl = info?.healthUrl || `http://127.0.0.1:${backendPort}/actuator/health`;

        const check = () => {
            attempts++;
            sendSplashStatus(tr('splash.healthCheck', { seconds: attempts }));

            // Early-abort: se il processo Java è già morto, inutile aspettare.
            if (backendManaged && backendProcess === null) {
                console.error("[Main] Backend process exited before health check passed. Aborting wait.");
                resolve(false);
                return;
            }

            const req = http.get(healthUrl, { timeout: 2000 }, (res) => {
                let body = '';
                res.on('data', chunk => body += chunk);
                res.on('end', () => {
                    if (res.statusCode === 200) {
                        console.log(`[Main] Backend health OK at ${healthUrl} (attempt ${attempts})`);
                        sendSplashStatus(tr('splash.ready'));
                        resolve(true);
                    } else {
                        retry();
                    }
                });
            });

            req.on('error', () => retry());
            req.on('timeout', () => req.destroy(new Error('Backend health timeout')));

            function retry() {
                if (attempts >= retries) {
                    console.error(`[Main] Timeout waiting for backend health after ${retries}s.`);
                    resolve(false);
                } else {
                    setTimeout(check, delay);
                }
            }
        };

        check();
    });
}

function isExecutable(binPath) {
    try {
        const result = spawnSync(binPath, ["-version"], { stdio: "ignore" });
        return !result.error && (result.status === 0 || result.status === 1);
    } catch (_) {
        return false;
    }
}

function dumpDir(label, dir, depth = 1) {
    try {
        if (!fs.existsSync(dir)) {
            console.log(`[Main] ${label}: ${dir} (does not exist)`);
            return;
        }
        const entries = fs.readdirSync(dir);
        console.log(`[Main] ${label}: ${dir} (${entries.length} entries) -> ${entries.slice(0, 30).join(", ")}${entries.length > 30 ? " ..." : ""}`);
        if (depth > 0) {
            for (const e of entries.slice(0, 10)) {
                const p = path.join(dir, e);
                try {
                    if (fs.statSync(p).isDirectory()) dumpDir(`${label}/${e}`, p, depth - 1);
                } catch (_) {}
            }
        }
    } catch (e) {
        console.warn(`[Main] dumpDir(${label}) failed: ${e.message}`);
    }
}

function getJavaExecutable() {
    // In dev mode, assume 'java' is in PATH
    if (isDev) return "java";

    // 1. Preferred: bundled JRE shipped inside the package
    //    Structure: <resources>/jre/bin/java[.exe]
    const jreDir = path.join(process.resourcesPath, "jre");
    const javaRelative = process.platform === "win32" ? "bin/java.exe" : "bin/java";
    const bundledJava = path.join(jreDir, javaRelative);

    console.log(`[Main] Java probe: looking for bundled JRE at ${bundledJava}`);
    dumpDir("jreDir", jreDir, 1);

    if (fs.existsSync(bundledJava)) {
        try {
            const st = fs.statSync(bundledJava);
            console.log(`[Main] Bundled java: size=${st.size}, mode=${(st.mode & 0o777).toString(8)}`);
        } catch (_) {}
        // Make sure the file is executable on POSIX (extraResources should preserve
        // permissions, but some packagers strip them).
        if (process.platform !== "win32") {
            try { fs.chmodSync(bundledJava, 0o755); } catch (_) {}
        }
        console.log("[Main] Using bundled JRE:", bundledJava);
        return bundledJava;
    }

    // Cross-build trap: on Windows, if jre/bin/java exists (no .exe), it means
    // the JRE was built on Linux/macOS and shipped to Windows by mistake.
    if (process.platform === "win32") {
        const wrongPlatform = path.join(jreDir, "bin", "java");
        if (fs.existsSync(wrongPlatform)) {
            console.error(`[Main] CROSS-BUILD ERROR: bundled JRE contains POSIX 'java' (no .exe) — wrong platform image. Expected ${bundledJava}.`);
        }
    }

    console.warn("[Main] Bundled JRE not found at", bundledJava);

    // 2. Fallback: system java on PATH
    const systemJava = process.platform === "win32" ? "java.exe" : "java";
    if (isExecutable(systemJava)) {
        console.warn("[Main] Falling back to system java on PATH");
        return systemJava;
    }

    // 3. Last resort: JAVA_HOME
    if (process.env.JAVA_HOME) {
        const fromJavaHome = path.join(process.env.JAVA_HOME, javaRelative);
        if (fs.existsSync(fromJavaHome) && isExecutable(fromJavaHome)) {
            console.warn("[Main] Falling back to JAVA_HOME:", fromJavaHome);
            return fromJavaHome;
        }
    }

    // 4. Nothing available — return null so the caller can show a clear error.
    console.error("[Main] No usable Java runtime found (bundled, PATH, or JAVA_HOME).");
    return null;
}

function getBackendJar() {
    if (isDev) {
        const dir = path.resolve(__dirname, '../../../build/libs');
        if (!fs.existsSync(dir)) return null;
        const jars = fs.readdirSync(dir).filter(file => file.endsWith('.jar') && !file.endsWith('-plain.jar'));
        jars.sort((a, b) => fs.statSync(path.join(dir, b)).mtimeMs - fs.statSync(path.join(dir, a)).mtimeMs);
        return jars[0] ? path.join(dir, jars[0]) : null;
    }

    // In production, look for the bundled backend in the known resource locations.
    const fixedJarPath = path.join(process.resourcesPath, "backend", "backend.jar");
    if (fs.existsSync(fixedJarPath)) {
        console.log("[Main] Found backend JAR:", fixedJarPath);
        return fixedJarPath;
    }

    const candidateDirs = [
        path.join(process.resourcesPath, "backend"),
        path.join(process.resourcesPath, "backend-libs")
    ];

    for (const dir of candidateDirs) {
        if (!fs.existsSync(dir)) continue;

        const jarFile = fs.readdirSync(dir)
            .find((file) => file.endsWith(".jar") && !file.endsWith("-plain.jar"));

        if (jarFile) {
            const resolved = path.join(dir, jarFile);
            console.log("[Main] Found backend JAR:", resolved);
            return resolved;
        }
    }

    console.error("[Main] Backend JAR not found in packaged resources.");
    return null;
}

async function startBackend() {
    if (isDev && process.env.ASSOCIAGO_MANAGED_BACKEND !== '1') {
        // Reuse an external development backend only after a successful health check.
        backendInfo = readBackendInfoFromDisk() || buildBackendInfo({ port: BACKEND_DEFAULT_PORT });
        backendPort = backendInfo.port;
        if (await waitForBackendReady(backendInfo, 2, 250)) {
            console.log('[Main] Using healthy external development backend');
            publishSuiteDiscovery();
            return;
        }
        console.log('[Main] Development backend unavailable; starting local JAR.');
    }

    const javaExec = getJavaExecutable();
    const jarPath = getBackendJar();

    if (!javaExec) {
        const message = tr('javaMissing.message', { log: LOG_FILE_PATH || LOG_DIR });
        console.error("[Main] " + message);
        dialog.showErrorBox(tr('javaMissing.title'), message);
        throw new Error(message);
    }

    if (!jarPath) {
        const message = tr('backendMissing.message', {
            hint: tr(isDev ? 'backendMissing.devHint' : 'backendMissing.packageHint'),
            log: LOG_FILE_PATH || LOG_DIR
        });
        console.error("[Main] Cannot start backend: JAR not found.");
        dialog.showErrorBox(tr('backendMissing.title'), message);
        throw new Error(message);
    }

    // Diagnostic: capture java -version output (Java prints version on stderr)
    try {
        const v = spawnSync(javaExec, ["-version"], { encoding: "utf-8" });
        console.log(`[Main] java -version exit=${v.status}, error=${v.error ? v.error.message : "none"}`);
        if (v.stdout) console.log(`[Main] java -version stdout: ${v.stdout.trim()}`);
        if (v.stderr) console.log(`[Main] java -version stderr: ${v.stderr.trim()}`);
    } catch (e) {
        console.error("[Main] java -version probe failed:", e.message);
    }

    console.log(`[Main] Spawning backend: ${javaExec} -jar ${jarPath}`);
    sendSplashStatus(tr('splash.startingJava'));

    // Ensure data directory exists
    const dataPath = getAssociaGoHome();
    ensureDir(dataPath);
    ensureDir(path.join(dataPath, "config"));
    ensureDir(path.join(dataPath, "logs"));
    ensureDir(path.join(dataPath, "logs", "archived"));
    ensureDir(path.join(dataPath, "assets"));

    // Delete old port file to ensure we read the new one
    const portFile = getBackendPortFile();
    if (fs.existsSync(portFile)) {
        try { fs.unlinkSync(portFile); } catch(e) {}
    }
    // Only a report written by this start counts.
    try { clearStartupFailure(dataPath); } catch (e) { console.warn(`[Main] Could not clear the startup report: ${e.message}`); }

    // Key for the secrets at rest (ADR-017), from the system keyring when there is one.
    const backendEnv = { ...process.env };
    delete backendEnv[SECRET_KEY_ENV];
    try {
        const secretKey = loadSecretKey(app.getPath("userData"), safeStorage, (message) => console.log(message));
        if (secretKey) backendEnv[SECRET_KEY_ENV] = secretKey;
    } catch (e) {
        console.error(`[Main] secret key unavailable, backend uses its key file: ${e.message}`);
    }

    try {
        backendManaged = true;
        // B-35: heap cap (ARC-054), parent PID watched by the backend (ARC-053).
        backendProcess = spawn(javaExec, backendJvmArgs({
            dataPath,
            jarPath,
            parentPid: process.pid,
            heap: process.env.ASSOCIAGO_BACKEND_HEAP
        }), {
            cwd: path.dirname(jarPath),
            detached: false,
            env: backendEnv,
            stdio: 'pipe'
        });
    } catch (e) {
        console.error(`[Main] spawn() threw: ${e.code || ""} ${e.message}`);
        dialog.showErrorBox(
            tr('spawnFailed.title'),
            tr('spawnFailed.message', { error: e.message, log: LOG_FILE_PATH || LOG_DIR })
        );
        throw e;
    }

    backendProcess.on('error', (err) => {
        console.error(`[Main] Backend spawn error: code=${err.code || ""} msg=${err.message}`);
    });

    backendProcess.stdout.on('data', (data) => {
        console.log(`[Backend] ${data}`);
    });

    backendProcess.stderr.on('data', (data) => {
        console.error(`[Backend] ${data}`);
    });

    // A restarted backend (restore) must not lose its handle when the old process closes late.
    const spawnedBackend = backendProcess;
    backendProcess.on('close', (code) => {
        console.log(`[Backend] Process exited with code ${code}`);
        if (backendProcess === spawnedBackend) backendProcess = null;
    });

    // Step 1: Wait for port file
    sendSplashStatus(tr('splash.startingBackend'));
    const info = await waitForBackendInfo();
    if (!info) {
        console.error("[Main] Failed to retrieve backend port after spawn — backend never wrote connection.json.");
        if (backendProcess) { try { backendProcess.kill(); } catch (_) {} }
        const failure = readStartupFailure(dataPath);
        if (failure) {
            await showStartupRecovery(dataPath, failure);
        } else {
            dialog.showErrorBox(
                tr('backendTimeout.title'),
                tr('backendTimeout.message', { log: LOG_FILE_PATH || LOG_DIR })
            );
        }
        // app.exit() è sincrono e termina subito: evita che createWindow venga
        // comunque chiamato dopo il return.
        app.exit(1);
        return;
    }
    backendInfo = info;
    backendPort = info.port;

    // Step 2: Health check — wait for Spring Boot to be fully ready
    sendSplashStatus(tr('splash.checkingBackend'));
    const ready = await waitForBackendReady(backendInfo);
    if (!ready) {
        console.error("[Main] Backend never became healthy.");
        if (backendProcess) { try { backendProcess.kill(); } catch (_) {} }
        throw new Error(tr('backendUnhealthy.message', { log: LOG_FILE_PATH || LOG_DIR }));
    }
    publishSuiteDiscovery();
}

// Suite discovery on this computer (INT1): the other app finds where AssociaGo's suite API answers. No token
// in the file: the suite API answers only an app paired with a one-time code.
function publishSuiteDiscovery() {
    try {
        writeSuiteDiscovery({ appData: app.getPath("appData"), app: "associago", apiBaseUrl: backendInfo?.apiBaseUrl, pid: process.pid, fs });
    } catch (error) {
        console.warn("[Suite] Discovery file not written:", error?.message);
    }
}

// The splash stays on top of everything: hide it so a dialog is not covered. Hidden, not
// closed: closing the last window would quit the app before the user can choose.
function closeSplashForDialog() {
    if (splashWindow && !splashWindow.isDestroyed()) splashWindow.hide();
}

// The database upgrade failed (backup or migration): the data were not changed. Offers the
// four ways out, in this order, until the user restores or quits.
async function showStartupRecovery(dataPath, failure) {
    closeSplashForDialog();
    const backup = restorableBackup(dataPath, failure);
    const actions = [...(backup ? ['restore'] : []), 'openLogs', 'exportDiagnostics', 'quit'];
    const detail = tr('startupFailure.detail', {
        from: failure.fromVersion ?? '—',
        target: failure.targetVersion ?? '—',
        backup: backup ? path.basename(backup) : tr('startupFailure.noBackup'),
        error: failure.error || '—'
    });
    for (;;) {
        const { response } = await dialog.showMessageBox({
            type: 'error',
            title: tr('startupFailure.title'),
            message: tr(failure.phase === 'backup' ? 'startupFailure.backupMessage' : 'startupFailure.migrationMessage'),
            detail,
            buttons: actions.map((action) => tr(`startupFailure.${action}`)),
            defaultId: actions.indexOf('exportDiagnostics'),
            cancelId: actions.indexOf('quit'),
            noLink: true
        });
        const action = actions[response] ?? 'quit';
        if (action === 'quit') return;
        if (action === 'openLogs') {
            await shell.openPath(LOG_DIR);
        } else if (action === 'exportDiagnostics') {
            const stampText = new Date().toISOString().slice(0, 16).replace(/[-:]/g, '').replace('T', '-');
            const { canceled, filePath } = await dialog.showSaveDialog({
                title: tr('startupFailure.diagnosticsTitle'),
                defaultPath: path.join(app.getPath('downloads'), `associago-diagnostics-${stampText}.txt`)
            });
            if (canceled || !filePath) continue;
            let logText = '';
            try { logText = LOG_FILE_PATH ? fs.readFileSync(LOG_FILE_PATH, 'utf8') : ''; } catch (_) { /* no log yet */ }
            fs.writeFileSync(filePath, diagnostics({
                failure,
                logText,
                versions: { app: app.getVersion(), electron: process.versions.electron, os: `${os.platform()} ${os.release()} ${os.arch()}` }
            }));
            await dialog.showMessageBox({ type: 'info', title: tr('startupFailure.title'), message: tr('startupFailure.diagnosticsSaved', { file: filePath }), buttons: ['OK'] });
        } else if (action === 'restore') {
            const { response: confirmed } = await dialog.showMessageBox({
                type: 'warning',
                title: tr('startupFailure.title'),
                message: tr('startupFailure.restoreConfirm'),
                detail: tr('startupFailure.restoreConfirmDetail'),
                buttons: [tr('startupFailure.restoreConfirmButton'), tr('startupFailure.cancel')],
                defaultId: 1,
                cancelId: 1,
                noLink: true
            });
            if (confirmed !== 0) continue;
            try {
                const { kept } = restorePreUpgradeBackup({ dataPath, failure });
                console.log(`[Main] Restored the backup taken before the upgrade; previous database kept in ${kept}`);
                await dialog.showMessageBox({ type: 'info', title: tr('startupFailure.title'), message: tr('startupFailure.restoreDone'), detail: kept ? tr('startupFailure.restoreKept', { file: kept }) : undefined, buttons: ['OK'] });
                return;
            } catch (e) {
                console.error(`[Main] Restore of the pre-upgrade backup failed: ${e.message}`);
                dialog.showErrorBox(tr('startupFailure.title'), tr('startupFailure.restoreFailed', { error: e.message }));
            }
        }
    }
}

// Asks the managed backend to stop in order (TRD-ARC-052). Resolves true when accepted.
async function requestBackendShutdown() {
    const info = readBackendInfoFromDisk() || backendInfo;
    if (!info?.apiBaseUrl) return false;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    try {
        const response = await fetch(`${info.apiBaseUrl}/v1/system/shutdown`, {
            method: "POST",
            headers: info.apiToken ? { "X-AssociaGo-Token": info.apiToken } : {},
            signal: controller.signal
        });
        return response.status === 202;
    } finally {
        clearTimeout(timer);
    }
}

// Stops the backend and waits until the process has really exited (SQLite file closed):
// ordered stop request, then SIGTERM, then SIGKILL (B-35).
let backendStopping = null;
function stopBackendAndWait(timeoutMs = 15000) {
    const child = backendProcess;
    if (!child) return Promise.resolve();
    if (backendStopping) return backendStopping;
    console.log("[Main] Stopping backend process...");
    backendStopping = stopBackendProcess(child, {
        requestShutdown: requestBackendShutdown,
        termAfterMs: Math.round(timeoutMs * 0.6),
        timeoutMs,
        log: (message) => console.log(`[Main] ${message}`)
    }).then((step) => {
        console.log(`[Main] Backend stopped (${step}).`);
        if (backendProcess === child) backendProcess = null;
    }).finally(() => { backendStopping = null; });
    return backendStopping;
}

// Session of the person signed in to the window (named accounts): the main process calls the backend on
// their behalf, so the backend checks their role. Kept in memory only, never written anywhere.
let rendererSession = null;

// Calls the managed backend from the main process, with the per-launch token (ADR-014).
async function backendCall(method, endpoint, body) {
    const info = readBackendInfoFromDisk() || backendInfo;
    if (!info?.apiBaseUrl) throw new Error(tr("restore.backendUnavailable"));
    const response = await fetch(`${info.apiBaseUrl}${endpoint}`, {
        method,
        headers: {
            "Content-Type": "application/json",
            "Accept-Language": savedLanguage,
            ...(info.apiToken ? { "X-AssociaGo-Token": info.apiToken } : {}),
            ...(rendererSession ? { "X-Session-Token": rendererSession } : {})
        },
        body: body ? JSON.stringify(body) : undefined
    });
    const text = await response.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (_) { data = null; }
    if (!response.ok) throw new Error(data?.message || `HTTP ${response.status}`);
    return data;
}

// ----------------------------
// Window
// ----------------------------

function createSplashWindow() {
    // Same size as LibrePM's startup window, so the two apps of the suite open alike.
    splashWindow = new BrowserWindow({
        width: 520,
        height: 560,
        frame: false,
        transparent: false,
        // --ag-sidebar-bg, so the window opens navy instead of flashing white before the page paints.
        backgroundColor: "#0b2559",
        alwaysOnTop: true,
        resizable: false,
        icon: getWindowIconPath(),
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            sandbox: true
        }
    });

    // B-40: the splash declares the same language as its text.
    const splashEntry = resolveRendererEntry("splash");
    const splashLanguage = tr.getLanguage();
    if (splashEntry.startsWith("http")) splashWindow.loadURL(`${splashEntry}?lang=${encodeURIComponent(splashLanguage)}`);
    else splashWindow.loadFile(splashEntry, { query: { lang: splashLanguage } });

    splashWindow.webContents.once('did-finish-load', () => sendSplashStatus(lastSplashStatus || tr('splash.loading')));
    splashWindow.center();

    splashWindow.on('closed', () => {
        splashWindow = null;
    });
}

function createWindow() {
    // 720p baseline, clamped to the screen's work area (dev and packaged alike).
    const { width, height } = initialWindowSize(screen.getPrimaryDisplay().workAreaSize);
    mainWindow = new BrowserWindow({
        width,
        height,
        center: true,
        // Small screens: the window may get this small; below 320 × 480 CSS px the app scrolls instead of clipping.
        minWidth: 480,
        minHeight: 360,
        title: APP_DISPLAY_NAME,
        icon: getWindowIconPath(),
        show: false, // Hidden initially, shown when ready
        autoHideMenuBar: true,
        webPreferences: {
            preload: path.join(__dirname, "../preload/index.js"),
            nodeIntegration: false,
            contextIsolation: true,
            sandbox: true
        }
    });

    // Debug focus
    mainWindow.webContents.on('focus', () => console.log('[Main] webContents FOCUS'));
    mainWindow.webContents.on('blur', () => console.log('[Main] webContents BLUR'));

    // Notifica renderer + hook per recupero focus
    mainWindow.on('focus', () => {
        console.log('[Main] window FOCUS');
        try { mainWindow.webContents.send('app:focus'); } catch {}
    });
    mainWindow.on('blur', () => {
        console.log('[Main] window BLUR');
        try { mainWindow.webContents.send('app:blur'); } catch {}
    });

    mainWindow.webContents.on("did-fail-load", (_event, errorCode, errorDescription, validatedURL) => {
        console.error("[Main] did-fail-load", { errorCode, errorDescription, validatedURL });
    });

    const mainEntry = resolveRendererEntry("index");
    if (mainEntry.startsWith("http")) {
        mainWindow.loadURL(mainEntry);
        if (mainWindow.webContents.isDevToolsOpened()) {
            mainWindow.webContents.closeDevTools();
        }
        mainWindow.webContents.openDevTools({ mode: 'detach', activate: false });
    } else {
        mainWindow.loadFile(mainEntry);
    }

    // `ready-to-show` waits for the first frame, which may never come (locked screen, minimal graphical sessions):
    // a loaded page is enough to leave the startup screen.
    const reveal = (reason) => {
        if (splashWindow) splashWindow.close();
        mainWindow.show();
        hardFocus(mainWindow, reason, true);
    };
    mainWindow.once('ready-to-show', () => reveal('ready-to-show'));

    mainWindow.on('restore', () => hardFocus(mainWindow, 'restore'));

    mainWindow.on("closed", () => {
        mainWindow = null;
    });

    mainWindow.webContents.on("did-fail-load", (_e, code, desc, url) => {
        console.error("[Main] did-fail-load", { code, desc, url });
    });

    mainWindow.webContents.on("render-process-gone", (_e, details) => {
        console.error("[Main] render-process-gone", details);
    });

    mainWindow.webContents.on("console-message", (_e, level, message, line, sourceId) => {
        console.log(`[Renderer][L${level}] ${message} (${sourceId}:${line})`);
    });

    let didFinishLoadCalled = false;
    mainWindow.webContents.on("did-finish-load", () => {
        console.log("[Main] did-finish-load URL =", mainWindow.webContents.getURL());
        if (!didFinishLoadCalled) {
            didFinishLoadCalled = true;
            reveal('did-finish-load');
        }
    });
}

// ----------------------------
// Suite deep links and the other app (contract §3.2, SUITE_CONTRACTS §Installation identity)
// ----------------------------

// associago://open/<type>/<id>. The installed app runs once: a second launch, or a link opened while AssociaGo
// runs, reaches the open window. The link waits here until the signed-in shell takes it, so the sign-in always
// comes first. Development runs register nothing, so they never take over the installed app.
let pendingDeepLink = null;
function receiveDeepLink(raw) {
    if (!raw) return;
    const link = parseDeepLink(raw);
    if (!link) {
        console.warn("[DeepLink] Ignored a link outside the allowed list");
        return;
    }
    console.log(`[DeepLink] ${link.type}`);
    pendingDeepLink = link;
    if (mainWindow && !mainWindow.isDestroyed()) {
        try { mainWindow.webContents.send("app:deep-link"); } catch { /* The window may be closing. */ }
        hardFocus(mainWindow, "deep-link", true);
    }
}
if (app.isPackaged) {
    if (!app.requestSingleInstanceLock()) app.exit(0);
    app.on("second-instance", (_event, argv) => {
        receiveDeepLink(findDeepLink(argv));
        if (mainWindow && !mainWindow.isDestroyed()) hardFocus(mainWindow, "second-instance", true);
    });
    app.setAsDefaultProtocolClient(SCHEME);
}
app.on("open-url", (event, url) => { event.preventDefault(); receiveDeepLink(url); });
receiveDeepLink(findDeepLink(process.argv));

// The rail offers "Open LibrePM" only when LibrePM is installed (owner, 2026-12-12), so people who use one app
// never see the other. Only a program on disk counts: a registered librepm:// link survives uninstalling. The rail asks again whenever the window gets focus; the answer is kept for half a minute.
let peerLookup = { at: 0, found: null };
function findPeer() {
    if (Date.now() - peerLookup.at < 30_000) return peerLookup.found;
    let found = null;
    try {
        found = locatePeer({
            platform: process.platform,
            env: process.env,
            home: os.homedir(),
            registry: (key, value) => readRegistry(spawnSync, key, value),
            fs: { exists: (file) => fs.existsSync(file), readdir: (dir) => fs.readdirSync(dir), readFile: (file) => fs.readFileSync(file, "utf8") },
        });
    } catch (error) {
        console.warn("[Suite] LibrePM lookup failed:", error?.message);
    }
    peerLookup = { at: Date.now(), found };
    return found;
}

// ----------------------------
// App lifecycle
// ----------------------------

app.whenReady().then(async () => {
    app.setName(APP_SYSTEM_NAME);
    app.setPath("userData", getUserDataPath());
    electronApp.setAppUserModelId(APP_USER_MODEL_ID);
    Menu.setApplicationMenu(null);
    restoreSystemLanguageEnv();
    if (!savedLanguage) tr.setLanguage(app.getLocale());

    app.on('browser-window-created', (_, window) => {
        optimizer.watchWindowShortcuts(window);
    });

    console.log("[Main] AssociaGo starting...");
    console.log("[Main] isDev:", isDev);
    console.log("[Main] cwd:", process.cwd());
    console.log("[Main] userData:", app.getPath("userData"));
    console.log("[Main] Data path:", getAssociaGoHome());

    try {
        refreshAssistantServer(assistantServer());
    } catch (error) {
        console.warn("[Assistants] Could not update the server files:", error?.message);
    }

    // 1. Show Splash Screen immediately
    createSplashWindow();

    // 2. Start Backend (heavy lifting)
    // We use a small delay to ensure splash is rendered
    setTimeout(async () => {
        try {
            await startBackend();
            console.log("[Main] Backend port:", backendPort);

            // 3. Create Main Window (this will close splash when ready-to-show)
            createWindow();
        } catch (e) {
            console.error("[Main] Failed to start backend:", e);
            dialog.showErrorBox(tr('startupError.title'), tr('startupError.message', { error: e.message }));
            app.quit();
        }
    }, 500);

    app.on("activate", () => {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
        else hardFocus(mainWindow, 'app-activate');
    });
});

app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
});

// Quit waits for the ordered stop of the backend (B-35, TRD-ARC-052): the database is
// closed before the app exits, and no Java process is left behind.
let quitAfterBackendStop = false;
app.on("before-quit", (event) => {
    removeSuiteDiscovery({ appData: app.getPath("appData"), app: "associago", pid: process.pid, fs });
    if (quitAfterBackendStop || !backendProcess) return;
    event.preventDefault();
    quitAfterBackendStop = true;
    stopBackendAndWait().finally(() => app.quit());
});

// ----------------------------
// Navigation and window policy (ADR-011)
// ----------------------------

const isAppUrl = createAppUrlMatcher({
    rendererDir: path.join(__dirname, "../renderer"),
    devServerUrl: isDev ? process.env["ELECTRON_RENDERER_URL"] || null : null
});

app.on("web-contents-created", (_event, contents) => {
    // New windows are never created by the renderer: safe links go to the
    // system browser or mail client, everything else is dropped.
    contents.setWindowOpenHandler(({ url }) => {
        if (isSafeExternalUrl(url)) shell.openExternal(url).catch((e) => console.warn("[Main] openExternal failed:", e.message));
        else console.warn("[Main] blocked window.open to", url);
        return { action: "deny" };
    });
    // The app is a single page: any navigation away from it is refused.
    const blockForeignNavigation = (event, url) => {
        if (isAppUrl(url)) return;
        event.preventDefault();
        console.warn("[Main] blocked navigation to", url);
    };
    contents.on("will-navigate", blockForeignNavigation);
    contents.on("will-redirect", blockForeignNavigation);
    contents.on("will-attach-webview", (event) => event.preventDefault());
});

// IPC is accepted only from the app's own top-level pages.
function handleTrusted(channel, handler) {
    ipcMain.handle(channel, (event, ...args) => {
        const frameUrl = event.senderFrame?.url;
        if (!frameUrl || !isAppUrl(frameUrl) || event.senderFrame.parent) {
            throw new Error(`IPC ${channel} refused for ${frameUrl || "unknown sender"}`);
        }
        return handler(event, ...args);
    });
}

/** Where the files of the assistants' server are in this copy of the app, and where they are copied. */
const assistantServer = () => ({ userData: app.getPath("userData"), source: path.join(app.getAppPath(), "assistant"), fs });

// ----------------------------
// IPC - Core
// ----------------------------

handleTrusted("get-backend-port", () => {
    try {
        const info = readBackendInfoFromDisk();
        if (info) {
            backendInfo = info;
            backendPort = info.port;
            return info.port;
        }
    } catch (e) {
        console.warn("[Main] Failed to read port file on request:", e);
    }
    return backendPort;
});

handleTrusted("get-backend-info", () => {
    const info = readBackendInfoFromDisk();
    if (info) {
        backendInfo = info;
        backendPort = info.port;
        return info;
    }

    if (backendInfo) return backendInfo;
    return buildBackendInfo({ port: backendPort });
});

// Same list as the renderer's ZOOM_LEVELS (src/renderer/src/zoom.js); a unit test keeps them equal.
const ZOOM_LEVELS = [25, 50, 75, 100, 125, 150, 200];
handleTrusted('ui:set-zoom', (event, percent) => {
    if (!ZOOM_LEVELS.includes(percent)) {
        throw new Error(`Zoom must be one of ${ZOOM_LEVELS.join(', ')}`);
    }
    event.sender.setZoomFactor(percent / 100);
    return percent;
});

handleTrusted('ui:set-language', (_event, language) => {
    const next = normalizeLanguage(language);
    if (!next) return tr.getLanguage();
    tr.setLanguage(next);
    try {
        fs.mkdirSync(path.dirname(UI_LANGUAGE_FILE), { recursive: true });
        fs.writeFileSync(UI_LANGUAGE_FILE, JSON.stringify({ language: next }), "utf-8");
    } catch (e) {
        console.warn("[Main] Cannot persist UI language:", e.message);
    }
    return next;
});

// Add getAppVersion handler
handleTrusted("getAppVersion", () => {
    return app.getVersion();
});

// Monthly / after-update support appeal: the main process owns the state so it
// survives renderer storage resets and is shared by dev and packaged builds.
handleTrusted("deep-link:take", () => {
    const link = pendingDeepLink;
    pendingDeepLink = null;
    return link;
});
handleTrusted("suite:peer-installed", () => findPeer() !== null);
// Where LibrePM's suite API answers on this computer, when LibrePM is running (for pairing from Settings › Suite).
handleTrusted("suite:discover-peer", () => readSuitePeer({ appData: app.getPath("appData"), app: "librepm", fs, isAlive: processAlive }));
handleTrusted("suite:open-peer", async () => {
    try { return await launchPeer(findPeer(), { shell, spawn }); } catch (error) {
        console.warn("[Suite] Could not open LibrePM:", error?.message);
        return false;
    }
});
// How an AI assistant starts AssociaGo's MCP server (Settings › AI assistants); AssociaGo never starts it itself.
handleTrusted("assistants:launch", () => {
    try {
        return assistantLaunch({ ...assistantServer(), dataPath: getAssociaGoHome(), execPath: process.execPath, appImage: ownAppImage(process) });
    } catch (error) {
        console.warn("[Assistants] Could not prepare the server files:", error?.message);
        return null;
    }
});
handleTrusted("support:claim-reminder", () => {
    try {
        return claimSupportReminder(path.join(getAssociaGoHome(), "config", SUPPORT_STATE_FILE), { version: app.getVersion() });
    } catch (e) {
        console.warn("[Main] Support reminder state unavailable:", e.message);
        return null; // never block the app because of the appeal
    }
});

// Remote storage: the folder a cloud client keeps in sync (Google Drive, OneDrive, Dropbox, iCloud…).
handleTrusted("storage:choose-folder", async () => {
    const choice = await dialog.showOpenDialog(mainWindow, {
        title: tr("storage.chooseFolderTitle"),
        properties: ["openDirectory", "createDirectory"]
    });
    return choice.canceled || !choice.filePaths?.length ? null : choice.filePaths[0];
});

// Verified database restore (B-10): choose and check, then confirm in the renderer.
let pendingRestore = null;

handleTrusted("data:restore-choose", async () => {
    const choice = await dialog.showOpenDialog(mainWindow, {
        title: tr("restore.chooseTitle"),
        properties: ["openFile"],
        filters: [{ name: "AssociaGo (.db)", extensions: ["db"] }]
    });
    if (choice.canceled || !choice.filePaths?.length) return { canceled: true };
    try {
        pendingRestore = await stageRestore({ dataPath: getAssociaGoHome(), source: choice.filePaths[0], backend: backendCall });
        return { ok: true, fileName: pendingRestore.sourceName, check: pendingRestore.check };
    } catch (e) {
        pendingRestore = null;
        return { ok: false, message: e.message };
    }
});

handleTrusted("auth:set-session", (_event, token) => {
    rendererSession = typeof token === "string" && /^[A-Za-z0-9_-]{20,200}$/.test(token) ? token : null;
    return true;
});

handleTrusted("data:restore-cancel", () => {
    pendingRestore = null;
    clearStaging(getAssociaGoHome());
    return true;
});

handleTrusted("data:restore-apply", async () => {
    if (!pendingRestore) return { ok: false, message: tr("restore.nothingPending") };
    const staged = pendingRestore;
    pendingRestore = null;
    try {
        const result = await applyRestore({
            ...staged,
            dataPath: getAssociaGoHome(),
            backend: backendCall,
            stop: () => stopBackendAndWait(),
            start: () => startBackend(),
            log: (message) => console.log(message)
        });
        // The renderer reloads itself once it has shown the outcome.
        return { ok: true, rolledBack: result.rolledBack, backup: path.basename(result.backup) };
    } catch (e) {
        console.error("[Main] Restore failed:", e.message);
        return { ok: false, message: e.message };
    }
});

console.log("[Main] IPC handlers registered");
