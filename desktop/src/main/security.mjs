/**
 * Electron security policy (ADR-011): which URLs the app may open or load and
 * which renderer frames may talk to the main process. Pure functions, so the
 * policy is unit-tested without Electron (test/main-security.test.mjs).
 */

import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// Schemes handed to the operating system. Anything else (file:, javascript:,
// smb:, custom protocol handlers...) could run local programs or leak data.
const EXTERNAL_SCHEMES = new Set(["http:", "https:", "mailto:"]);

/** True when `rawUrl` may be passed to shell.openExternal. */
export function isSafeExternalUrl(rawUrl) {
    let url;
    try {
        url = new URL(String(rawUrl));
    } catch {
        return false;
    }
    if (!EXTERNAL_SCHEMES.has(url.protocol)) return false;
    if (url.protocol === "mailto:") return url.pathname.length > 0;
    // Credentials in a link are a phishing pattern; a host is mandatory.
    return url.hostname.length > 0 && url.username === "" && url.password === "";
}

/**
 * Builds the predicate that recognises the app's own pages.
 * Packaged/preview: files under `rendererDir`. Development: the Vite dev
 * server origin given by ELECTRON_RENDERER_URL.
 */
export function createAppUrlMatcher({ rendererDir, devServerUrl = null }) {
    const root = path.resolve(rendererDir);
    const devOrigin = devServerUrl ? new URL(devServerUrl).origin : null;
    return (rawUrl) => {
        let url;
        try {
            url = new URL(String(rawUrl));
        } catch {
            return false;
        }
        if (devOrigin && url.origin === devOrigin) return true;
        if (url.protocol !== "file:") return false;
        const file = path.resolve(fileURLToPath(url));
        return file === root || file.startsWith(root + path.sep);
    };
}

/** File URL of a renderer page, used in tests and for diagnostics. */
export function rendererPageUrl(rendererDir, page) {
    return pathToFileURL(path.join(rendererDir, `${page}.html`)).toString();
}
