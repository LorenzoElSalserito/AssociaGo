import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { loadSecretKey, hasRealKeyring, SECRET_KEY_FILE } from "../src/main/secret-key.mjs";

// A stand-in for Electron safeStorage: reversible, marks what it encrypted.
function fakeStorage(backend = "gnome_libsecret", available = true) {
    return {
        isEncryptionAvailable: () => available,
        getSelectedStorageBackend: () => backend,
        encryptString: (text) => Buffer.from(`ENC:${text}`),
        decryptString: (buffer) => {
            const text = buffer.toString();
            if (!text.startsWith("ENC:")) throw new Error("bad ciphertext");
            return text.slice(4);
        }
    };
}
const tempDir = () => fs.mkdtempSync(path.join(os.tmpdir(), "associago-key-"));

test("creates a 256-bit key once, stored only encrypted, then reuses it", () => {
    const dir = tempDir();
    const storage = fakeStorage();
    const key = loadSecretKey(dir, storage);
    assert.equal(Buffer.from(key, "base64").length, 32);
    const stored = fs.readFileSync(path.join(dir, SECRET_KEY_FILE));
    assert.equal(stored.toString(), `ENC:${key}`);
    assert.equal(fs.statSync(path.join(dir, SECRET_KEY_FILE)).mode & 0o777, 0o600);
    assert.equal(loadSecretKey(dir, storage), key);
});

test("no real keyring: no key, the backend uses its own key file", () => {
    assert.equal(loadSecretKey(tempDir(), fakeStorage("basic_text")), null);
    assert.equal(loadSecretKey(tempDir(), fakeStorage("gnome_libsecret", false)), null);
    assert.equal(hasRealKeyring(undefined), false);
});

test("an unreadable stored key is kept aside, never overwritten", () => {
    const dir = tempDir();
    fs.writeFileSync(path.join(dir, SECRET_KEY_FILE), "garbage");
    const key = loadSecretKey(dir, fakeStorage());
    assert.equal(Buffer.from(key, "base64").length, 32);
    const aside = fs.readdirSync(dir).filter((name) => name.startsWith(`${SECRET_KEY_FILE}.unreadable-`));
    assert.equal(aside.length, 1);
    assert.equal(fs.readFileSync(path.join(dir, aside[0]), "utf8"), "garbage");
});
