// What the person copies for each assistant (ADR-020 §5): the same start, written the way each one reads it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { ASSISTANTS, assistantConfig } from '../src/renderer/src/utils/assistantConfig.js';

const launch = { command: "/home/u/L'app 2/AssociaGo.AppImage", args: ['/home/u/.config/AssociaGo/assistant/server.cjs', '--no-sandbox'], env: { ELECTRON_RUN_AS_NODE: '1', ASSOCIAGO_TOKEN: 'ago_x' } };

test('the command for Claude Code reaches the shell with every word whole', { skip: process.platform === 'win32' }, () => {
  const words = execFileSync('sh', ['-c', `claude() { printf '%s\\n' "$@"; }; ${assistantConfig('claude-code', launch)}`], { encoding: 'utf8' }).trim().split('\n');
  assert.deepEqual(words, ['mcp', 'add', '--scope', 'user', 'associago', '-e', 'ELECTRON_RUN_AS_NODE=1', '-e', 'ASSOCIAGO_TOKEN=ago_x', '--', launch.command, ...launch.args]);
});

test('on Windows the command is quoted for its shells', () => {
  const command = assistantConfig('claude-code', { ...launch, command: 'C:\\Program Files\\AssociaGo\\AssociaGo.exe', args: ['C:\\Users\\u$1\\server.cjs'] });
  assert.ok(command.endsWith(`-- "C:\\Program Files\\AssociaGo\\AssociaGo.exe" 'C:\\Users\\u$1\\server.cjs'`), command);
});

test('Codex reads a TOML table, the others the usual JSON', () => {
  assert.equal(assistantConfig('codex', launch), [
    '[mcp_servers.associago]', `command = "${launch.command}"`, `args = ["${launch.args[0]}", "--no-sandbox"]`,
    'env = { ELECTRON_RUN_AS_NODE = "1", ASSOCIAGO_TOKEN = "ago_x" }'
  ].join('\n'));
  for (const assistant of ASSISTANTS.filter(name => !['claude-code', 'codex'].includes(name))) {
    assert.deepEqual(JSON.parse(assistantConfig(assistant, launch)), { mcpServers: { associago: launch } }, assistant);
  }
});
