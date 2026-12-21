// Key for the secrets the backend keeps at rest (ADR-017, B-07).
//
// The backend encrypts secrets such as the remote database password with
// AES-256-GCM. The key is generated once, kept encrypted by the operating
// system keyring through Electron safeStorage (Keychain, DPAPI, libsecret or
// KWallet), and handed to the backend at every launch in the environment
// variable ASSOCIAGO_SECRET_KEY. When no real keyring is available (Linux
// "basic_text" backend, or encryption unavailable) nothing is passed and the
// backend falls back to its own key file, readable by the user only.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export const SECRET_KEY_FILE = "secret-key.bin";
export const SECRET_KEY_ENV = "ASSOCIAGO_SECRET_KEY";

/** True when safeStorage is backed by a real keyring, not a hardcoded password. */
export function hasRealKeyring(safeStorage) {
    try {
        if (!safeStorage || !safeStorage.isEncryptionAvailable()) return false;
        if (typeof safeStorage.getSelectedStorageBackend === "function") {
            const backend = safeStorage.getSelectedStorageBackend();
            return backend !== "basic_text" && backend !== "unknown";
        }
        return true;
    } catch {
        return false;
    }
}

/**
 * Returns the base64 key, creating and storing it on first use, or null when
 * the keyring cannot protect it (the backend then uses its own key file).
 * A stored key that can no longer be read is kept aside, never overwritten:
 * the secrets encrypted with it stay recoverable if the keyring comes back.
 */
export function loadSecretKey(userDataDir, safeStorage, log = () => {}) {
    if (!hasRealKeyring(safeStorage)) {
        log("[SecretKey] no system keyring: the backend uses its own key file");
        return null;
    }
    const file = path.join(userDataDir, SECRET_KEY_FILE);
    if (fs.existsSync(file)) {
        try {
            const key = safeStorage.decryptString(fs.readFileSync(file));
            if (Buffer.from(key, "base64").length === 32) return key;
            throw new Error("unexpected key length");
        } catch (error) {
            const aside = `${file}.unreadable-${Date.now()}`;
            fs.renameSync(file, aside);
            log(`[SecretKey] stored key unreadable (${error.message}), kept as ${path.basename(aside)}`);
        }
    }
    const key = crypto.randomBytes(32).toString("base64");
    fs.mkdirSync(userDataDir, { recursive: true });
    fs.writeFileSync(file, safeStorage.encryptString(key), { mode: 0o600 });
    log("[SecretKey] new key created in the system keyring");
    return key;
}
