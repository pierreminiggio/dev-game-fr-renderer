import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTimeline } from '../src/episode-timeline.js';
import { audioEvents, TYPING_GAIN } from '../src/audio-events.js';

test('typing is quiet enough to leave room for the voice', () => {
  const tl = buildTimeline({
    hook: 'H.', durationSeconds: 40,
    chapters: [{ id: 'a', title: 'A', start: 0, narration: 'A.', steps: [{ id: 's', code: 'a b\nc', expect: { stdout: '1' } }] }],
  });
  const [step] = tl.steps;
  const typed = audioEvents(tl).filter((e) => e.time >= step.typeStart && e.time < step.runAt - 0.01);
  assert.equal(typed.length, 5);
  assert.ok(TYPING_GAIN <= 0.35);
  assert.ok(typed.every((e) => e.gain === TYPING_GAIN));
});
