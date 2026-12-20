import test from 'node:test';
import assert from 'node:assert/strict';
import { isInFrustum } from '../src/framing.js';

const cam = { position: [0, 0, 0], lookAt: [0, 0, -1] };
const lens = (aspect) => ({ fov: 50, aspect });

test('a point straight ahead is visible', () => {
  assert.equal(isInFrustum(cam, [0, 0, -3], lens(9 / 16)), true);
});

test('a point behind the camera is not visible', () => {
  assert.equal(isInFrustum(cam, [0, 0, 3], lens(9 / 16)), false);
});

test('a point far to the side is not visible', () => {
  assert.equal(isInFrustum(cam, [5, 0, -3], lens(16 / 9)), false);
});

test('a point too high is not visible', () => {
  assert.equal(isInFrustum(cam, [0, 5, -3], lens(16 / 9)), false);
});

test('a narrow vertical frame sees less sideways than a wide one', () => {
  const p = [1.4, 0, -3]; // about 25 degrees to the side
  assert.equal(isInFrustum(cam, p, lens(16 / 9)), true);
  assert.equal(isInFrustum(cam, p, lens(9 / 16)), false);
});
