// electron-builder afterAllArtifactBuild hook.
//
// Four jobs:
//   1. run scripts/deb-finalize.js under fakeroot on every produced .deb
//   2. turn every finalized .deb into an .rpm with the owner's command,
//      `fakeroot alien --to-rpm --scripts <file>.deb`, next to the .deb
//      (local builds only: CI builds Windows and macOS, the rpm is made here)
//   3. write the release attachments next to the packages: npm and backend
//      SBOMs and SHA256SUMS-<version>.txt (scripts/release-assets.js)
//   4. clear scripts/.release-pending.json, marking the bumped version as
//      actually released so the next build bumps again
//
// The marker is only cleared once the artifacts exist, so a build that fails
// earlier keeps its pending version and gets reused instead of skipping a
// number on the next attempt.

const fs = require('fs')
const path = require('path')
const { spawnSync } = require('child_process')
const meta = require('./lib/release-meta')
const { writeReleaseAssets } = require('./release-assets')

function log(message) {
  console.log(`[after-build] ${message}`)
}

function hasCommand(cmd) {
  return spawnSync('sh', ['-c', `command -v ${cmd}`], { stdio: 'ignore' }).status === 0
}

function clearPendingMarker() {
  if (!fs.existsSync(meta.paths.pendingRelease)) return
  fs.unlinkSync(meta.paths.pendingRelease)
  log(`release ${meta.currentVersion()} completed, pending marker cleared`)
}

// The owner's conversion, exactly: `fakeroot alien --to-rpm --scripts <file>.deb`,
// run in the folder of the .deb so the .rpm lands beside it.
function convertToRpm(deb) {
  // CI makes the rpm only where it is asked to (the Linux job of build.yml, which installs alien).
  if (process.env.CI && process.env.ASSOCIAGO_CI_RPM !== '1') {
    log(`CI build: rpm not made here (${path.basename(deb)})`)
    return
  }
  if (!hasCommand('alien')) {
    throw new Error(
      'alien is required to make the .rpm (apt install alien rpm). ' +
        `Run by hand: fakeroot alien --to-rpm --scripts ${deb}`
    )
  }
  const dir = path.dirname(deb)
  const started = Date.now() - 1000
  log(`fakeroot alien --to-rpm --scripts ${path.basename(deb)}`)
  const result = spawnSync('fakeroot', ['alien', '--to-rpm', '--scripts', path.basename(deb)], {
    cwd: dir,
    stdio: 'inherit'
  })
  if (result.error) throw result.error
  if (result.status !== 0) {
    throw new Error(`alien failed for ${deb} (exit ${result.status})`)
  }
  // alien overwrites an older .rpm of the same version, so look at the time, not the name.
  const made = fs
    .readdirSync(dir)
    .filter((name) => name.endsWith('.rpm') && fs.statSync(path.join(dir, name)).mtimeMs >= started)
  if (made.length === 0) throw new Error(`alien produced no .rpm for ${deb}`)
  made.forEach((name) => log(`rpm ready: ${path.join(dir, name)}`))
}

exports.convertToRpm = convertToRpm

exports.default = async function (context) {
  const debs = (context.artifactPaths || []).filter((artifact) => artifact.endsWith('.deb'))

  if (debs.length > 0) {
    if (!hasCommand('fakeroot')) {
      // Without fakeroot the repacked archive would install files owned by the
      // building user, so refuse rather than ship a broken package.
      throw new Error(
        'fakeroot is required to finalize .deb packages (apt install fakeroot). ' +
          `Artifacts left unfinalized: ${debs.join(', ')}`
      )
    }

    const script = path.join(__dirname, 'deb-finalize.js')
    for (const deb of debs) {
      log(`finalizing ${deb}`)
      const result = spawnSync('fakeroot', [process.execPath, script, deb], { stdio: 'inherit' })
      if (result.error) throw result.error
      if (result.status !== 0) {
        throw new Error(`deb-finalize failed for ${deb} (exit ${result.status})`)
      }
      convertToRpm(deb)
    }
  } else {
    log('no .deb artifacts in this build')
  }

  const version = meta.currentVersion()
  const outDir = context.outDir || path.join(meta.paths.desktopDir, 'dist-electron')
  const sums = writeReleaseAssets({
    desktopDir: meta.paths.desktopDir,
    dir: outDir,
    version,
    backendBom: path.join(meta.paths.repoRoot, 'build', 'reports', 'application.cdx.json')
  })
  log(`SBOM and SHA256SUMS-${version}.txt written (${sums.length} file(s))`)

  clearPendingMarker()
}
