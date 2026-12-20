import test from 'node:test';
import assert from 'node:assert/strict';
import { computeFrame, DURATION, FOV } from '../src/timeline.js';
import { isInFrustum } from '../src/framing.js';

const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} is not close to ${b}`);

test('the video lasts 7.5 seconds', () => {
  assert.equal(DURATION, 7.5);
});

test('it opens with the character facing the camera and the hook line', () => {
  const f = computeFrame(0);
  assert.equal(f.character.rotY, 0);
  assert.equal(f.caption, 'Tu veux apprendre Python ?');
});

test('the character jumps higher than one metre mid-air', () => {
  assert.ok(computeFrame(3).character.y > 1);
});

test('he lands seated on the stool, facing the screen', () => {
  const f = computeFrame(3.5);
  close(f.character.x, 2);
  close(f.character.z, -1.95);
  close(f.character.y, -0.3);
  close(f.character.rotY, Math.PI);
  close(f.pose.legL, -1.45);
});

test('the captions change at 2.5 s and 4.4 s', () => {
  assert.equal(computeFrame(2.4).caption, 'Tu veux apprendre Python ?');
  assert.equal(computeFrame(2.5).caption, 'Hop !');
  assert.equal(computeFrame(4.4).caption, 'Les boucles for : c’est parti.');
});

test('the camera ends close to the screen', () => {
  const f = computeFrame(DURATION);
  close(f.camera.position[2], -2.7);
  close(f.camera.lookAt[2], -3.5);
});

test('times outside the video are clamped', () => {
  assert.deepEqual(computeFrame(-1), computeFrame(0));
  assert.deepEqual(computeFrame(99), computeFrame(DURATION));
});

test('the mouth moves only while he says the hook line', () => {
  assert.ok(computeFrame(0.1).face.mouthOpen > 0.1);
  assert.ok(computeFrame(3).face.mouthOpen < 0.05);
});

test('he blinks briefly every 3.3 seconds', () => {
  assert.equal(computeFrame(3.3).face.lid, 1);
  assert.ok(computeFrame(1).face.lid < 0.05);
});

test('progress goes from 0 to 1', () => {
  assert.equal(computeFrame(0).progress, 0);
  assert.equal(computeFrame(DURATION).progress, 1);
});

for (const [name, aspect] of [['9:16', 9 / 16], ['16:9', 16 / 9]]) {
  test(`the character stays in frame from the selfie to the landing (${name})`, () => {
    for (let t = 0; t <= 3.6; t += 0.05) {
      const f = computeFrame(t);
      const { x, y, z } = f.character;
      for (const dy of [1.1, 1.7]) { // chest and head
        assert.equal(
          isInFrustum(f.camera, [x, y + dy, z], { fov: FOV, aspect }),
          true,
          `t=${t.toFixed(2)} dy=${dy} is out of frame`,
        );
      }
    }
  });
}
