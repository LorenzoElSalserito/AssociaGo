import test from 'node:test';
import assert from 'node:assert/strict';
import { WEBDAV_PRESETS } from '../src/renderer/src/utils/remoteStorage.js';

// The WebDAV presets are part of the suite contract: same ids and addresses as in LibrePM.
test('WebDAV presets follow the suite contract', () => {
  assert.deepEqual(WEBDAV_PRESETS.map((p) => p.id), [
    'nextcloud', 'owncloud', 'pcloud', 'pcloud-us', 'koofr', 'kdrive', 'yandex', 'magentacloud', 'storagebox', 'nas', 'custom'
  ]);
  for (const preset of WEBDAV_PRESETS.filter((p) => p.id !== 'custom')) {
    assert.match(preset.url, /^https:\/\/.+\/$/, preset.id);
    assert.ok(preset.label, preset.id);
  }
  assert.equal(WEBDAV_PRESETS.find((p) => p.id === 'custom').url, '');
});
