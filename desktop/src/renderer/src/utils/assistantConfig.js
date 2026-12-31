/** The assistants with a ready configuration, by the file or command each one reads. */
export const ASSISTANTS = ['claude-code', 'claude-desktop', 'codex', 'gemini', 'other'];

/** One word of a terminal command. */
function shellWord(word, windows) {
    if (/^[\w@%+=:,./-]+$/.test(word)) return word;
    if (!windows) return `'${word.replaceAll("'", "'\\''")}'`;
    // A Windows path never holds a double quote. A backslash before the closing one would escape it, and PowerShell
    // reads $ and the backtick inside double quotes.
    const path = word.replace(/\\+$/, '$&$&');
    return /[$`]/.test(path) ? `'${path.replaceAll("'", "''")}'` : `"${path}"`;
}

/** What to paste so that the assistant starts AssociaGo's MCP server with `command`, `args` and `env`. */
export function assistantConfig(assistant, { command, args, env }) {
    if (assistant === 'claude-code') {
        const windows = /^([a-z]:)?\\/i.test(command);
        const variables = Object.entries(env).flatMap(([name, value]) => ['-e', `${name}=${value}`]);
        return ['claude', 'mcp', 'add', '--scope', 'user', 'associago', ...variables, '--', command, ...args]
            .map((word) => shellWord(word, windows)).join(' ');
    }
    if (assistant === 'codex') {
        // A TOML basic string is written like a JSON one.
        const variables = Object.entries(env).map(([name, value]) => `${name} = ${JSON.stringify(value)}`);
        return [
            '[mcp_servers.associago]',
            `command = ${JSON.stringify(command)}`,
            `args = [${args.map((arg) => JSON.stringify(arg)).join(', ')}]`,
            `env = { ${variables.join(', ')} }`,
        ].join('\n');
    }
    return JSON.stringify({ mcpServers: { associago: { command, args, env } } }, null, 2);
}
