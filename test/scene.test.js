import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { buildScene, FLOOR_OFFSET } from '../src/scene.js';
import { computeFrame, FOV } from '../src/timeline.js';

const THREE = createRequire(import.meta.url)('three');
const createCanvas = (width, height) => ({
  width, height,
  getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }),
});
const world = () => buildScene(THREE, { createCanvas, fov: FOV });
const count = (scene) => { let n = 0; scene.traverse(() => n++); return n; };
const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} is not close to ${b}`);

test('the room is furnished and the character is detailed', () => {
  const w = world();
  const characterParts = count(w.character);
  assert.ok(characterParts > 50, `character has only ${characterParts} parts`);
  assert.ok(count(w.scene) - characterParts > 150, 'the room has too few objects');
});

test('the camera uses the requested field of view', () => {
  assert.equal(world().camera.fov, FOV);
});

test('applyState places the character and keeps his feet on the floor', () => {
  const w = world();
  w.applyState(computeFrame(0));
  close(w.character.position.y, FLOOR_OFFSET);
  w.applyState(computeFrame(3.5));
  close(w.character.position.x, 2);
  close(w.character.position.y, -0.3 + FLOOR_OFFSET);
  close(w.character.rotation.y, Math.PI);
});

test('applyState aims the camera at the frame target', () => {
  const w = world();
  const f = computeFrame(5);
  w.applyState(f);
  close(w.camera.position.x, f.camera.position[0]);
  close(w.camera.position.z, f.camera.position[2]);
});
