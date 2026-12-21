import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { stageRestore, applyRestore, clearStaging, RESTORE_MARKER } from "../src/main/database-restore.mjs";

function setup() {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "associago-restore-"));
    const dataPath = path.join(root, "data");
    fs.mkdirSync(path.join(dataPath, "backups"), { recursive: true });
    const live = path.join(dataPath, "associago.db");
    fs.writeFileSync(live, "CURRENT");
    fs.writeFileSync(`${live}-wal`, "stale wal");
    const source = path.join(root, "chosen.db");
    fs.writeFileSync(source, "RESTORED");
    const calls = [];
    const backend = async (method, url, body) => {
        calls.push(`${method} ${url}`);
        if (url.endsWith("/check")) return { schemaVersion: "46", appSchemaVersion: "46", associations: 1, people: 3, checked: fs.readFileSync(body.path, "utf8") };
        const backup = path.join(dataPath, "backups", "pre-restore_1.db");
        fs.copyFileSync(live, backup);
        return { backup, database: live };
    };
    return { root, dataPath, live, source, calls, backend };
}

test("the backend checks the copy inside the data folder, nothing is replaced yet", async () => {
    const { dataPath, live, source, backend } = setup();
    const staged = await stageRestore({ dataPath, source, backend });
    assert.equal(path.dirname(staged.staging), dataPath);
    assert.equal(staged.check.checked, "RESTORED");
    assert.equal(staged.sourceName, "chosen.db");
    assert.equal(fs.readFileSync(live, "utf8"), "CURRENT");
});

test("a refused file leaves no staged copy behind", async () => {
    const { dataPath, source } = setup();
    const refuse = async () => { throw new Error("backup.restoreCorrupt"); };
    await assert.rejects(stageRestore({ dataPath, source, backend: refuse }), /restoreCorrupt/);
    assert.deepEqual(fs.readdirSync(dataPath).filter((name) => name.startsWith("restore-staging-")), []);
});

test("apply: backup first, swap with the backend stopped, marker for the audit, restart", async () => {
    const { dataPath, live, source, backend, calls } = setup();
    const order = [];
    const staged = await stageRestore({ dataPath, source, backend });
    const result = await applyRestore({
        ...staged, dataPath, backend,
        stop: async () => { order.push("stop"); assert.equal(fs.readFileSync(live, "utf8"), "CURRENT"); },
        start: async () => { order.push("start"); assert.equal(fs.readFileSync(live, "utf8"), "RESTORED"); }
    });
    assert.deepEqual(order, ["stop", "start"]);
    assert.deepEqual(calls, ["POST /v1/backup/restore/check", "POST /v1/backup/restore/prepare"]);
    assert.equal(result.rolledBack, false);
    assert.equal(fs.existsSync(`${live}-wal`), false);
    assert.equal(fs.readFileSync(result.backup, "utf8"), "CURRENT");
    const marker = JSON.parse(fs.readFileSync(path.join(dataPath, RESTORE_MARKER), "utf8"));
    assert.equal(marker.source, "chosen.db");
    assert.equal(marker.backup, "pre-restore_1.db");
});

test("if the backend does not start on the restored data, the previous data come back", async () => {
    const { dataPath, live, source, backend } = setup();
    const staged = await stageRestore({ dataPath, source, backend });
    let starts = 0;
    const result = await applyRestore({
        ...staged, dataPath, backend,
        stop: async () => {},
        start: async () => { starts += 1; if (starts === 1) throw new Error("migration failed"); }
    });
    assert.equal(result.rolledBack, true);
    assert.equal(starts, 2);
    assert.equal(fs.readFileSync(live, "utf8"), "CURRENT");
    assert.equal(fs.existsSync(path.join(dataPath, RESTORE_MARKER)), false);
});

test("only a staged file inside the data folder can be applied", async () => {
    const { dataPath, source, backend } = setup();
    await assert.rejects(applyRestore({ dataPath, staging: source, sourceName: "x", backend, stop: async () => {}, start: async () => {} }), /No checked file/);
    fs.writeFileSync(path.join(dataPath, "restore-staging-1.db"), "old");
    clearStaging(dataPath);
    assert.equal(fs.existsSync(path.join(dataPath, "restore-staging-1.db")), false);
});

test("a failed swap restarts the backend on the previous data and reports the error", async () => {
    const { dataPath, live, source, backend } = setup();
    const staged = await stageRestore({ dataPath, source, backend });
    fs.rmSync(staged.staging); // the staged copy vanished: the rename fails
    fs.writeFileSync(staged.staging, "x");
    fs.chmodSync(dataPath, 0o500); // read-only folder: rename and marker fail
    let started = 0;
    try {
        await assert.rejects(applyRestore({ ...staged, dataPath, backend, stop: async () => {}, start: async () => { started += 1; } }));
    } finally {
        fs.chmodSync(dataPath, 0o700);
    }
    assert.equal(started, 1);
    assert.equal(fs.readFileSync(live, "utf8"), "CURRENT");
});
