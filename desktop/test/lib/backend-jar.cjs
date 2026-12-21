// Resolves the backend JAR the E2E suites must run against.
//
// build/libs keeps one JAR per past build. Taking the first *.jar found would
// silently test a stale backend, so the JAR must match the version declared in
// build.gradle; anything else is a setup error with an actionable message.
const fs = require('node:fs');
const path = require('node:path');

function projectVersion(root) {
  const gradle = fs.readFileSync(path.join(root, 'build.gradle'), 'utf8');
  const match = gradle.match(/^version\s*=\s*(['"])([^'"]+)\1\s*$/m);
  if (!match) throw new Error("build.gradle: top-level `version = '...'` assignment not found");
  return match[2];
}

function resolveBackendJar(root) {
  const version = projectVersion(root);
  const libs = path.join(root, 'build/libs');
  const jars = fs.existsSync(libs) ? fs.readdirSync(libs).filter((name) => name.endsWith(`-${version}.jar`)) : [];
  if (jars.length !== 1) {
    throw new Error(
      `Expected exactly one backend JAR for version ${version} in build/libs, found ${jars.length}. ` +
        'Run ./gradlew bootJar before the E2E suite.'
    );
  }
  return path.join(libs, jars[0]);
}

module.exports = { projectVersion, resolveBackendJar };
