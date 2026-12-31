"use strict";

/**
 * AssociaGo MCP server over stdio, for an AI assistant on this computer. It is started by the assistant, not by
 * AssociaGo, with the app's own executable in Node mode:
 *   ELECTRON_RUN_AS_NODE=1 <AssociaGo executable> <this file>
 * and the environment ASSOCIAGO_DATA_PATH (AssociaGo's data folder, where the app writes the port of each start) and
 * ASSOCIAGO_TOKEN (a personal token). One JSON-RPC message per line on stdin and stdout; diagnostics go to stderr only.
 */

const fs = require("node:fs");
const { StringDecoder } = require("node:string_decoder");
const { createMcpServer, apiAddress, processAlive } = require("./tools.cjs");

/** How long the answers still due have once stdin closes. */
const CLOSING_MS = 5_000;

const server = createMcpServer({
    baseUrl: () => apiAddress(process.env, fs.readFileSync, processAlive),
    token: process.env.ASSOCIAGO_TOKEN || "",
    fetch: globalThis.fetch,
});

const send = (answer) => process.stdout.write(JSON.stringify(answer) + "\n");
/** The requests not answered yet, and those among them the assistant cancelled. */
const waiting = new Set();
const cancelled = new Set();
/** The id of the request being served: one at a time. */
let running;
let queue = Promise.resolve();

async function serve(message) {
    const id = message?.id;
    if (!cancelled.has(id)) {
        running = id;
        const answer = await server.handle(message);
        if (answer && !cancelled.has(id)) send(answer);
    }
    running = undefined;
    waiting.delete(id);
    cancelled.delete(id);
}

function read(line) {
    if (!line.trim()) return;
    let task;
    try {
        const message = JSON.parse(line);
        // Read at once, not in turn: the request it names may still be waiting.
        if (message?.method === "notifications/cancelled") {
            const id = message.params?.requestId;
            if (!waiting.has(id)) return;
            cancelled.add(id);
            if (running === id) server.stop();
            return;
        }
        if (message?.id !== undefined) waiting.add(message.id);
        task = () => serve(message);
    } catch {
        task = () => send(server.unreadable());
    }
    queue = queue.then(task).catch((error) => process.stderr.write(`[AssociaGo MCP] ${error?.message || error}\n`));
}

// A message ends with "\n" alone. `readline` also ends it at U+2028 and U+2029, which a JSON text may contain.
const decoder = new StringDecoder("utf8");
let rest = "";
process.stdin.on("data", (chunk) => {
    const lines = (rest + decoder.write(chunk)).split("\n");
    rest = lines.pop();
    lines.forEach(read);
});
process.stdin.on("end", () => {
    read(rest);
    setTimeout(() => process.exit(0), CLOSING_MS);
    queue.then(() => process.exit(0));
});
