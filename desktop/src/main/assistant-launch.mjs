/**
 * How an AI assistant starts the AssociaGo MCP server on this computer (ADR-020 §5). AssociaGo never starts it. The
 * server files are copied to a stable folder of the app's data (an AppImage is mounted somewhere else at every start),
 * and the command is the installed app in Node mode: the AppImage file itself, or the program of the other packages.
 */
import { realpathSync } from "node:fs";
import path from "node:path";

export const ASSISTANT_FILES = ["server.cjs", "tools.cjs", "catalog.cjs"];

/** Paths keep the style of the folder they start from, whatever the system. */
const joinIn = (folder) => (path.posix.isAbsolute(folder) ? path.posix : path).join;

function copyServer({ userData, source, fs }) {
    const join = joinIn(userData);
    const folder = join(userData, "assistant");
    fs.mkdirSync(folder, { recursive: true });
    for (const file of ASSISTANT_FILES) fs.copyFileSync(join(source, file), join(folder, file));
    return join(folder, ASSISTANT_FILES[0]);
}

/**
 * The AppImage this very program runs from. A program started by another AppImage, such as AssociaGo opened from
 * LibrePM, inherits its variables: they count only when the program is inside the folder they name.
 */
export function ownAppImage({ env, execPath }) {
    if (!env.APPDIR) return undefined;
    let folder = env.APPDIR;
    try {
        // The temporary folder may be a link; the program's own path never holds one.
        folder = realpathSync(folder);
    } catch {
        // The folder of another program, already closed.
    }
    return execPath.startsWith(`${folder}/`) ? env.APPIMAGE : undefined;
}

export function assistantLaunch({ userData, dataPath, execPath, appImage, source, fs }) {
    const server = copyServer({ userData, source, fs });
    return {
        command: appImage || execPath,
        // Where the system denies user namespaces (Ubuntu 24.04 and later) the starter inside an AppImage puts
        // --no-sandbox before everything else, which Node mode refuses. It leaves the arguments alone when it finds the
        // option already there: after the server file it only reaches the server, which ignores it.
        args: appImage ? [server, "--no-sandbox"] : [server],
        // The data folder, not an address: the server reads there the port of AssociaGo's current start.
        env: { ELECTRON_RUN_AS_NODE: "1", ASSOCIAGO_DATA_PATH: dataPath },
    };
}

/** Brings the copy of an earlier version up to date, for assistants already set up; without one nothing is written. */
export function refreshAssistantServer({ userData, source, fs }) {
    if (fs.existsSync(joinIn(userData)(userData, "assistant", ASSISTANT_FILES[0]))) copyServer({ userData, source, fs });
}
