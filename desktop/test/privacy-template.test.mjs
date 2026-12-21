import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

// The privacy notice template is shared byte for byte with LibrePM: a change
// here must land in both apps in the same sprint, with this hash updated.
const SHARED_SHA256 = "4477ef67fb6979a2e049ec4bdfeae87bde0a2d3cb9ca5866da20f063b00bf474";
const shipped = new URL("../src/renderer/public/templates/informativa-privacy-modello.odt", import.meta.url);
const generator = new URL("../scripts/privacy-template/build_privacy_template.py", import.meta.url);
const sha256 = (bytes) => crypto.createHash("sha256").update(bytes).digest("hex");

test("the shipped privacy template is the one shared with LibrePM", () => {
    assert.equal(sha256(fs.readFileSync(shipped)), SHARED_SHA256);
});

test("the privacy template is an OpenDocument text with the mimetype first and stored", () => {
    const bytes = fs.readFileSync(shipped);
    assert.equal(bytes.readUInt32LE(0), 0x04034b50, "zip local header");
    assert.equal(bytes.readUInt16LE(8), 0, "mimetype stored, not deflated");
    const nameLength = bytes.readUInt16LE(26);
    assert.equal(bytes.subarray(30, 30 + nameLength).toString(), "mimetype");
    const extra = bytes.readUInt16LE(28);
    const start = 30 + nameLength + extra;
    assert.equal(bytes.subarray(start, start + 39).toString(), "application/vnd.oasis.opendocument.text");
});

test("the generator reproduces the shipped template byte for byte", (t) => {
    const python = process.platform === "win32" ? "python" : "python3";
    if (spawnSync(python, ["--version"]).status !== 0) {
        t.skip("python not available");
        return;
    }
    const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "associago-privacy-")), "template.odt");
    const run = spawnSync(python, [generator.pathname.replace(/^\/([A-Za-z]:)/, "$1"), out], { encoding: "utf8" });
    assert.equal(run.status, 0, run.stderr);
    assert.equal(sha256(fs.readFileSync(out)), SHARED_SHA256);
});
