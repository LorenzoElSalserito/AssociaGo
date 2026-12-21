import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const desktop = path.join(here, "..");
const root = path.join(desktop, "..");
const { assetsUrl, selectJreAsset, parseChecksumFile, verifyArchive } = require("../scripts/lib/jre-integrity.js");

// B-30 (TRD-REL-006): npm ci from the lockfile on every OS.

test("the lockfile carries the Rollup native binary for every CI build OS", () => {
    const packages = JSON.parse(fs.readFileSync(path.join(desktop, "package-lock.json"), "utf8")).packages;
    const rollup = packages["node_modules/rollup"];
    assert.ok(rollup, "rollup must be in the lockfile");
    for (const name of ["linux-x64-gnu", "win32-x64-msvc", "darwin-x64", "darwin-arm64"]) {
        const entry = packages[`node_modules/@rollup/rollup-${name}`];
        assert.ok(entry, `@rollup/rollup-${name} missing: npm ci would fail on that OS (npm/cli#4828)`);
        assert.equal(entry.version, rollup.version, `@rollup/rollup-${name} must match rollup ${rollup.version}`);
        assert.equal(entry.optional, true);
    }
});

test("no workflow deletes the lockfile or installs without it", () => {
    const dir = path.join(root, ".github/workflows");
    for (const file of fs.readdirSync(dir).filter((name) => name.endsWith(".yml"))) {
        const text = fs.readFileSync(path.join(dir, file), "utf8");
        assert.doesNotMatch(text, /rm\s+(-\w+\s+)*package-lock\.json/, `${file} deletes the lockfile`);
        assert.doesNotMatch(text, /^\s*(run:\s*)?npm install\b(?!.*--package-lock-only)/m, `${file} uses npm install instead of npm ci`);
    }
});

// B-31 (TRD-REL-009): JRE archive verified before extraction.

const asset = (overrides = {}) => ({
    release_name: "jdk-21.0.13.1+2",
    binary: {
        image_type: "jre",
        os: "linux",
        architecture: "x64",
        package: { name: "jre.tar.gz", link: "https://example.invalid/jre.tar.gz", checksum: "a".repeat(64), checksum_link: "https://example.invalid/jre.tar.gz.sha256.txt", size: 10, ...overrides }
    }
});

test("the assets URL asks Adoptium for the eclipse JRE of the target", () => {
    const url = new URL(assetsUrl({ javaVersion: "21", platform: "mac", arch: "aarch64" }));
    assert.equal(url.host, "api.adoptium.net");
    assert.equal(url.pathname, "/v3/assets/latest/21/hotspot");
    assert.deepEqual(Object.fromEntries(url.searchParams), { architecture: "aarch64", image_type: "jre", os: "mac", vendor: "eclipse" });
});

test("the JRE asset is selected only with a valid SHA-256", () => {
    const picked = selectJreAsset([asset()], { platform: "linux", arch: "x64" });
    assert.equal(picked.checksum, "a".repeat(64));
    assert.equal(picked.size, 10);
    assert.throws(() => selectJreAsset([asset()], { platform: "windows", arch: "x64" }), /Nessun JRE/);
    assert.throws(() => selectJreAsset([asset({ checksum: "" })], { platform: "linux", arch: "x64" }), /Checksum/);
    assert.throws(() => selectJreAsset([asset({ checksum: "xyz" })], { platform: "linux", arch: "x64" }), /Checksum/);
    assert.throws(() => selectJreAsset({}, { platform: "linux", arch: "x64" }), /lista/);
});

test("the .sha256.txt file is parsed strictly", () => {
    assert.equal(parseChecksumFile(`${"B".repeat(64)}  OpenJDK21U-jre.tar.gz\n`), "b".repeat(64));
    assert.throws(() => parseChecksumFile("not a hash  file"), /SHA-256/);
    assert.throws(() => parseChecksumFile(""), /SHA-256/);
});

test("an archive passes only when every source and the size agree", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "associago-jre-"));
    const file = path.join(dir, "jre.tar.gz");
    fs.writeFileSync(file, "fake jre archive");
    const good = crypto.createHash("sha256").update("fake jre archive").digest("hex");
    const size = fs.statSync(file).size;

    assert.equal(await verifyArchive(file, { expected: [{ source: "api", sha256: good }, { source: "link", sha256: good.toUpperCase() }], size }), good);
    await assert.rejects(verifyArchive(file, { expected: [{ source: "api", sha256: good }, { source: "link", sha256: "0".repeat(64) }], size }), /diverso da link/);
    await assert.rejects(verifyArchive(file, { expected: [{ source: "api", sha256: good }], size: size + 1 }), /Dimensione/);
    await assert.rejects(verifyArchive(file, { expected: [], size }), /Nessun checksum/);
    fs.rmSync(dir, { recursive: true, force: true });
});

test("the downloader verifies before it extracts", () => {
    const text = fs.readFileSync(path.join(desktop, "scripts/download-jre.js"), "utf8");
    const verify = text.indexOf("verifyArchive(archivePath");
    const extract = text.indexOf("tar -xzf");
    assert.ok(verify > 0 && extract > verify, "verifyArchive must run before the archive is unpacked");
    assert.doesNotMatch(text, /binary\/latest/, "the unchecked binary endpoint must not be used");
});
