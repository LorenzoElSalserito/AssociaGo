'use strict';
// Electron windows on the real display can bring down a Wayland session. On Linux every e2e starts with
// moveToVirtualDisplay(): unless it is already under xvfb-run (CI, a wrapper), it runs itself again there.
const { spawnSync } = require('node:child_process');

/** What to run instead, or null when this process may open its windows. */
function virtualDisplayCommand({ platform, env, execPath, execArgv, argv }) {
  // xvfb-run gives its display an authority file of its own.
  if (platform !== 'linux' || /\/xvfb-run\.[^/]+\//.test(env.XAUTHORITY || '')) return null;
  const { WAYLAND_DISPLAY: _real, ...rest } = env;
  return { command: 'xvfb-run', args: ['-a', execPath, ...execArgv, ...argv], env: { ...rest, ELECTRON_OZONE_PLATFORM_HINT: 'x11' } };
}

function moveToVirtualDisplay() {
  const move = virtualDisplayCommand({ platform: process.platform, env: process.env, execPath: process.execPath, execArgv: process.execArgv, argv: process.argv.slice(1) });
  if (!move) return;
  const { status, error } = spawnSync(move.command, move.args, { stdio: 'inherit', env: move.env });
  if (error) console.error(error.code === 'ENOENT' ? 'xvfb-run is missing: the e2e suites never run on the real display. Install xvfb.' : error.message);
  process.exit(status ?? 1);
}

module.exports = { moveToVirtualDisplay, virtualDisplayCommand };
