import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { spawn } from "node:child_process";
import { backendJvmArgs, stopBackendProcess, DEFAULT_BACKEND_HEAP } from "../src/main/backend-process.mjs";

// B-35: TRD-ARC-052 (ordered stop), TRD-ARC-053 (no orphan), TRD-ARC-054 (-Xmx).

function fakeChild({ exitOn = [] } = {}) {
    const child = new EventEmitter();
    child.exitCode = null;
    child.signalCode = null;
    child.signals = [];
    child.exit = (code, signal = null) => {
        if (child.exitCode !== null || child.signalCode !== null) return;
        child.exitCode = code;
        child.signalCode = signal;
        setImmediate(() => child.emit("exit", code, signal));
    };
    child.kill = (signal) => {
        child.signals.push(signal);
        if (exitOn.includes(signal)) child.exit(null, signal);
        return true;
    };
    return child;
}

test("JVM arguments cap the heap, pass the parent PID and keep the desktop profile", () => {
    const args = backendJvmArgs({ dataPath: "/data", jarPath: "/app/backend.jar", parentPid: 4242 });
    assert.equal(args[0], `-Xmx${DEFAULT_BACKEND_HEAP}`);
    assert.ok(args.includes("-XX:+UseSerialGC"));
    assert.ok(args.includes("-Dassociago.parent-pid=4242"));
    assert.ok(args.includes("-Dassociago.data.path=/data"));
    assert.ok(args.includes("-Dspring.profiles.active=desktop"));
    assert.ok(args.includes("-Dserver.address=127.0.0.1"));
    assert.deepEqual(args.slice(-2), ["-jar", "/app/backend.jar"]);
    // JVM options must precede -jar, or Java hands them to the application.
    assert.ok(args.indexOf("-jar") > args.findIndex((a) => a.startsWith("-Xmx")));
});

test("a valid heap override is used, an invalid one falls back to the default", () => {
    assert.equal(backendJvmArgs({ dataPath: "d", jarPath: "j", parentPid: 1, heap: "1g" })[0], "-Xmx1g");
    assert.equal(backendJvmArgs({ dataPath: "d", jarPath: "j", parentPid: 1, heap: " 768m " })[0], "-Xmx768m");
    for (const bad of ["", "512", "0m", "-1g", "512m -Dx=y", "lots"]) {
        assert.equal(backendJvmArgs({ dataPath: "d", jarPath: "j", parentPid: 1, heap: bad })[0], `-Xmx${DEFAULT_BACKEND_HEAP}`, bad);
    }
});

test("a process already gone needs no stop", async () => {
    const child = fakeChild();
    child.exitCode = 0;
    assert.equal(await stopBackendProcess(child, {}), "exited");
    assert.equal(await stopBackendProcess(null, {}), "exited");
});

test("an accepted shutdown request ends the process without any signal", async () => {
    const child = fakeChild();
    const step = await stopBackendProcess(child, {
        requestShutdown: async () => { setTimeout(() => child.exit(0), 20); return true; },
        termAfterMs: 1000,
        timeoutMs: 2000
    });
    assert.equal(step, "requested");
    assert.deepEqual(child.signals, []);
});

test("a refused or failed request falls back to SIGTERM at once", async () => {
    for (const requestShutdown of [async () => false, async () => { throw new Error("ECONNREFUSED"); }]) {
        const child = fakeChild({ exitOn: ["SIGTERM"] });
        const step = await stopBackendProcess(child, { requestShutdown, termAfterMs: 5000, timeoutMs: 10000 });
        assert.equal(step, "terminated");
        assert.deepEqual(child.signals, ["SIGTERM"]);
    }
});

test("a backend that ignores the request gets SIGTERM, then SIGKILL", async () => {
    const child = fakeChild({ exitOn: ["SIGKILL"] });
    const logs = [];
    const step = await stopBackendProcess(child, {
        requestShutdown: async () => true,
        termAfterMs: 30,
        timeoutMs: 80,
        log: (m) => logs.push(m)
    });
    assert.equal(step, "killed");
    assert.deepEqual(child.signals, ["SIGTERM", "SIGKILL"]);
    assert.equal(logs.length, 2);
});

test("a real child process is stopped and leaves nothing running", { skip: process.platform === "win32" }, async () => {
    // The child says "ready" only once it ignores SIGTERM, so a slow start under load cannot change the outcome.
    const child = spawn(process.execPath, ["-e", "process.on('SIGTERM',()=>{});process.stdout.write('ready');setInterval(()=>{},1000)"], { stdio: ["ignore", "pipe", "ignore"] });
    await new Promise((resolve) => child.stdout.once("data", resolve));
    const step = await stopBackendProcess(child, { requestShutdown: async () => false, termAfterMs: 50, timeoutMs: 300 });
    assert.equal(step, "killed");
    assert.throws(() => process.kill(child.pid, 0));
});
