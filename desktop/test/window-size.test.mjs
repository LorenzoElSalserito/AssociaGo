import test from 'node:test';
import assert from 'node:assert/strict';
import { initialWindowSize, BASE_WINDOW } from '../src/main/window-size.mjs';

test('the main window opens at 720p and never larger than the work area', () => {
    assert.deepEqual(BASE_WINDOW, { width: 1280, height: 720 });
    assert.deepEqual(initialWindowSize({ width: 1920, height: 1040 }), { width: 1280, height: 720 });
    // A 720p screen with a 40 px taskbar: the window fits the work area.
    assert.deepEqual(initialWindowSize({ width: 1280, height: 680 }), { width: 1280, height: 680 });
    assert.deepEqual(initialWindowSize({ width: 1024, height: 600.5 }), { width: 1024, height: 600 });
    // No usable display information: the baseline.
    assert.deepEqual(initialWindowSize(undefined), { width: 1280, height: 720 });
    assert.deepEqual(initialWindowSize({ width: 0, height: NaN }), { width: 1280, height: 720 });
});
