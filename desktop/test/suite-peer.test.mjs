// Ported from LibrePM's test/suite-peer.test.mjs: the same checks, looking for LibrePM instead of AssociaGo.
import { test } from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { createRequire } from "node:module";
import { locatePeer, launchPeer, parseExec, readRegistry, WINDOWS_GUID } from "../src/main/suite-peer.mjs";

const require = createRequire(import.meta.url);
const { UUID } = require("builder-util-runtime");

/** A computer with only the given files and folders. */
function computer(files = {}) {
    return {
        exists: (file) => file in files,
        readFile: (file) => { if (typeof files[file] !== "string") throw new Error("ENOENT"); return files[file]; },
        readdir: (dir) => {
            const names = Object.keys(files).filter((file) => file.startsWith(`${dir}/`)).map((file) => file.slice(dir.length + 1));
            if (names.length === 0) throw new Error("ENOENT");
            return names;
        },
    };
}

test("the Windows registry key is the one electron-builder derives from LibrePM's appId", () => {
    const namespace = UUID.parse("50e065bc-3134-11e6-9bab-38c9862bdaf3");
    assert.equal(WINDOWS_GUID, UUID.v5("com.lorenzodm.librepm", namespace));
});

test("a librepm link left behind by an uninstaller does not count: only a program on disk does", () => {
    for (const platform of ["win32", "darwin", "linux"]) {
        const found = locatePeer({ platform, home: "/home/a", env: {}, fs: computer(), protocolHandler: () => "LibrePM" });
        assert.equal(found, null, platform);
    }
});

test("Windows: the folder chosen at install time, then the Start menu shortcut, then the default folder", () => {
    const env = { ProgramData: "C:\\ProgramData", ProgramFiles: "C:\\Program Files", LOCALAPPDATA: "C:\\Users\\a\\AppData\\Local" };
    const registry = (key, value) => (key === `HKLM\\Software\\${WINDOWS_GUID}` && value === "InstallLocation" ? "D:\\Apps\\LibrePM" : null);
    const chosen = locatePeer({ platform: "win32", env, registry, fs: computer({ "D:\\Apps\\LibrePM\\LibrePM.exe": "" }) });
    assert.deepEqual(chosen, { how: "run", command: "D:\\Apps\\LibrePM\\LibrePM.exe", args: [] });

    const shortcut = "C:\\ProgramData\\Microsoft\\Windows\\Start Menu\\Programs\\LibrePM\\LibrePM.lnk";
    assert.deepEqual(locatePeer({ platform: "win32", env, fs: computer({ [shortcut]: "" }) }), { how: "open", target: shortcut });

    const program = "C:\\Program Files\\LibrePM\\LibrePM.exe";
    assert.deepEqual(locatePeer({ platform: "win32", env, fs: computer({ [program]: "" }) }), { how: "run", command: program, args: [] });
    assert.equal(locatePeer({ platform: "win32", env, fs: computer() }), null);
});

test("macOS: LibrePM.app in the system or the personal Applications folder", () => {
    assert.deepEqual(locatePeer({ platform: "darwin", home: "/Users/a", fs: computer({ "/Applications/LibrePM.app": "" }) }),
        { how: "open", target: "/Applications/LibrePM.app" });
    assert.deepEqual(locatePeer({ platform: "darwin", home: "/Users/a", fs: computer({ "/Users/a/Applications/LibrePM.app": "" }) }),
        { how: "open", target: "/Users/a/Applications/LibrePM.app" });
    assert.equal(locatePeer({ platform: "darwin", home: "/Users/a", fs: computer() }), null);
});

test("Linux: the package's desktop entry, an integrated AppImage, then /opt", () => {
    const deb = "[Desktop Entry]\nName=LibrePM\nExec=/opt/LibrePM/librepm %U\nType=Application\n";
    assert.deepEqual(
        locatePeer({ platform: "linux", home: "/home/a", env: {}, fs: computer({ "/usr/share/applications/librepm.desktop": deb, "/opt/LibrePM/librepm": "" }) }),
        { how: "run", command: "/opt/LibrePM/librepm", args: [] });

    const appImage = "[Desktop Entry]\nName=LibrePM\nExec=\"/home/a/Applications/LibrePM 0.2.8.AppImage\" --no-sandbox %U\n";
    assert.deepEqual(
        locatePeer({ platform: "linux", home: "/home/a", env: {}, fs: computer({ "/home/a/.local/share/applications/appimagekit_1-LibrePM.desktop": appImage, "/home/a/Applications/LibrePM 0.2.8.AppImage": "" }) }),
        { how: "run", command: "/home/a/Applications/LibrePM 0.2.8.AppImage", args: ["--no-sandbox"] });

    const hidden = "[Desktop Entry]\nName=LibrePM\nHidden=true\nExec=/opt/LibrePM/librepm %U\n";
    const other = "[Desktop Entry]\nName=Librepm helper\nExec=/usr/bin/helper\n";
    const files = {
        "/usr/share/applications/librepm.desktop": hidden,
        "/usr/share/applications/librepm-helper.desktop": other,
    };
    assert.equal(locatePeer({ platform: "linux", home: "/home/a", env: {}, fs: computer(files) }), null);
    // An entry left behind by an AppImage that was moved or deleted does not count.
    assert.equal(locatePeer({ platform: "linux", home: "/home/a", env: {}, fs: computer({ "/home/a/.local/share/applications/appimagekit_1-LibrePM.desktop": appImage }) }), null);
    assert.deepEqual(locatePeer({ platform: "linux", home: "/home/a", env: {}, fs: computer({ "/opt/LibrePM/librepm": "" }) }),
        { how: "run", command: "/opt/LibrePM/librepm", args: [] });
});

test("Linux: a desktop entry counts only when the program it starts is on disk", () => {
    const entry = (exec) => ({ "/usr/share/applications/librepm.desktop": `[Desktop Entry]\nName=LibrePM\nExec=${exec}\n` });
    const env = { PATH: "/usr/local/bin:/usr/bin" };
    // An AppImage's own entry copied by hand starts AppRun, which exists only inside the mounted image.
    assert.equal(locatePeer({ platform: "linux", env, fs: computer(entry("AppRun %U")) }), null);
    assert.deepEqual(locatePeer({ platform: "linux", env, fs: computer({ ...entry("librepm %U"), "/usr/bin/librepm": "" }) }),
        { how: "run", command: "librepm", args: [] });
    assert.equal(locatePeer({ platform: "linux", env, fs: computer({ ...entry("librepm %U") }) }), null);
    const throughEnv = "env ELECTRON_OZONE_PLATFORM_HINT=auto /home/a/LibrePM.AppImage %U";
    assert.equal(locatePeer({ platform: "linux", env, fs: computer({ ...entry(throughEnv), "/usr/bin/env": "" }) }), null);
    assert.deepEqual(locatePeer({ platform: "linux", env, fs: computer({ ...entry(throughEnv), "/usr/bin/env": "", "/home/a/LibrePM.AppImage": "" }) }),
        { how: "run", command: "env", args: ["ELECTRON_OZONE_PLATFORM_HINT=auto", "/home/a/LibrePM.AppImage"] });
});

test("desktop-entry Exec lines lose their field codes and keep quoted paths whole", () => {
    assert.deepEqual(parseExec("/opt/LibrePM/librepm %U"), { how: "run", command: "/opt/LibrePM/librepm", args: [] });
    assert.deepEqual(parseExec("\"/a b/App\" --flag %f"), { how: "run", command: "/a b/App", args: ["--flag"] });
    assert.equal(parseExec("   "), null);
});

test("the registry reader runs the system's reg.exe, never one found in the current folder, in the 64-bit view", () => {
    let call;
    const spawnSync = (command, args) => {
        call = [command, ...args];
        return { status: 0, stdout: "\r\nHKEY_LOCAL_MACHINE\\Software\\x\r\n    InstallLocation    REG_SZ    D:\\Apps\\LibrePM\r\n\r\n" };
    };
    assert.equal(readRegistry(spawnSync, "HKLM\\Software\\x", "InstallLocation", "C:\\Windows"), "D:\\Apps\\LibrePM");
    assert.deepEqual(call, ["C:\\Windows\\System32\\reg.exe", "query", "HKLM\\Software\\x", "/v", "InstallLocation", "/reg:64"]);
    assert.equal(readRegistry(() => ({ status: 1, stdout: "" }), "HKLM\\Software\\x", "InstallLocation"), null);
});

test("opening uses the shell for shortcuts and bundles, or starts the program without a shell", async () => {
    const opened = [];
    const shell = { openPath: async (file) => (opened.push(file), "") };
    assert.equal(await launchPeer({ how: "open", target: "/Applications/LibrePM.app" }, { shell }), true);
    assert.deepEqual(opened, ["/Applications/LibrePM.app"]);
    assert.equal(await launchPeer(null, { shell }), false);

    let options;
    const spawn = (command, args, given) => {
        options = given;
        const child = new EventEmitter();
        child.unref = () => {};
        queueMicrotask(() => child.emit(command.includes("missing") ? "error" : "spawn"));
        return child;
    };
    assert.equal(await launchPeer({ how: "run", command: "/opt/LibrePM/librepm", args: [] }, { shell, spawn }), true);
    assert.equal(options.shell, false);
    assert.equal(options.detached, true);
    assert.equal(await launchPeer({ how: "run", command: "/missing/app", args: [] }, { shell, spawn }), false);
});
