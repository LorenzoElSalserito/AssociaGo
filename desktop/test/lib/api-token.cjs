'use strict';
// ADR-014: the backend answers only to callers holding the per-launch token
// published in <data>/config/connection.json. The e2e suites call the API
// directly as well as through the app, so global fetch adds the header for
// requests to the local backend. The token is re-read on every call because
// it changes at each backend start.
const fs = require('fs');
const path = require('path');

const HEADER = 'X-AssociaGo-Token';

function readApiToken(dataPath) {
  try {
    return JSON.parse(fs.readFileSync(path.join(dataPath, 'config/connection.json'), 'utf8')).apiToken || null;
  } catch {
    return null;
  }
}

function isLocalBackend(url) {
  try {
    const { hostname } = new URL(url);
    return hostname === '127.0.0.1' || hostname === 'localhost';
  } catch {
    return false;
  }
}

// Named accounts: past the token, the API wants a signed-in session. The suites sign in once per
// association with signIn(); requests then carry the session of the association they name in
// X-Association-Id (or of the last one signed in). A session lost to a backend restart is opened again.
const SESSION_HEADER = 'X-Session-Token';
const sessions = new Map();
let lastAssociation = null;

async function openSession(apiBaseUrl, associationId) {
  const entry = sessions.get(String(associationId));
  const response = await globalThis.fetch(`${apiBaseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', [SESSION_HEADER]: 'none' },
    body: JSON.stringify({ associationId, username: entry.username, password: entry.password }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || !body.sessionToken) {
    throw new Error(`Sign-in of ${entry.username} to association ${associationId} failed: ${response.status} ${body.message || ''}`);
  }
  entry.token = body.sessionToken;
  return body;
}

async function signIn(apiBaseUrl, associationId, username, password) {
  sessions.set(String(associationId), { username, password, token: null });
  lastAssociation = String(associationId);
  return openSession(apiBaseUrl, associationId);
}

function sessionFor(headers) {
  const association = headers.get('X-Association-Id') || lastAssociation;
  return association ? [association, sessions.get(String(association))] : [null, null];
}

function installApiTokenFetch(dataPath) {
  const plainFetch = globalThis.fetch;
  globalThis.fetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input?.url;
    const token = isLocalBackend(url) ? readApiToken(dataPath) : null;
    if (!token) return plainFetch(input, init);
    const headers = new Headers(init.headers || (typeof input === 'object' ? input.headers : undefined));
    if (!headers.has(HEADER)) headers.set(HEADER, token);
    const [association, session] = headers.has(SESSION_HEADER) ? [null, null] : sessionFor(headers);
    if (session?.token) headers.set(SESSION_HEADER, session.token);
    const response = await plainFetch(input, { ...init, headers });
    if (response.status === 401 && session?.token && !(init.body instanceof globalThis.ReadableStream)) {
      const { code } = await response.clone().json().catch(() => ({}));
      if (code === 'SESSION_REQUIRED') {
        // Sessions live in the backend's memory: after a restart (restore, crash test) sign in again, once.
        await openSession(new URL(url).origin + '/api', association);
        headers.set(SESSION_HEADER, session.token);
        headers.set(HEADER, readApiToken(dataPath));
        return plainFetch(input, { ...init, headers });
      }
    }
    return response;
  };
  return plainFetch;
}

module.exports = { HEADER, SESSION_HEADER, readApiToken, installApiTokenFetch, signIn };
