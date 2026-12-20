import test from 'node:test';
import assert from 'node:assert/strict';
import { paintEditor, SCREEN_SIZE } from '../src/screen.js';

const recorder = () => {
  const calls = [];
  const ctx = new Proxy({}, { get: (_, name) => (...args) => calls.push([name, ...args]), set: () => true });
  return { ctx, calls };
};

test('the monitor texture is 512x288 (the aspect ratio of the screen)', () => {
  assert.deepEqual(SCREEN_SIZE, { width: 512, height: 288 });
});

test('the editor shows the file name, the for loop and the output', () => {
  const { ctx, calls } = recorder();
  paintEditor(ctx);
  const texts = calls.filter((c) => c[0] === 'fillText').map((c) => c[1]);
  for (const expected of ['boucle.py', 'for', 'range', 'print', '0  1  2']) {
    assert.ok(texts.includes(expected), `missing "${expected}"`);
  }
});
