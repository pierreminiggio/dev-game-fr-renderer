import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTimeline } from '../src/episode-timeline.js';
import { audioEvents } from '../src/audio-events.js';

const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} is not close to ${b}`);
const episode = (hookSeconds) => ({
  id: 'demo', title: 'Demo', format: '169', durationSeconds: 120, hook: 'Hook.', ...(hookSeconds ? { hookSeconds } : {}),
  chapters: [
    { id: 'a', title: 'Alpha', start: 0, narration: 'A.', steps: [{ id: 'a1', code: 'ab c\nd', expect: { stdout: '1\n2' } }] },
    { id: 'b', title: 'Beta', start: 40, narration: 'B.', steps: [{ id: 'b1', code: 'x', expect: { error: 'NameError: x' } }] },
    { id: 'c', title: 'Gamma', start: 100, narration: 'C.' },
  ],
});
const events = (hookSeconds) => audioEvents(buildTimeline(episode(hookSeconds)));
const ofType = (list, type) => list.filter((e) => e.type === type);

test('events are sorted by time', () => {
  const times = events().map((e) => e.time);
  assert.deepEqual(times, [...times].sort((a, b) => a - b));
});

test('the intro has a take-off whoosh, a landing thump and a camera whoosh', () => {
  const list = events();
  close(ofType(list, 'whoosh')[0].time, 2.3);
  close(ofType(list, 'thump')[0].time, 3.5);
  close(ofType(list, 'whoosh')[1].time, 4.2);
});

test('a longer hook line delays the intro sounds', () => {
  const list = events(4); // delay = 4 + 0.4 - 2.5 = 1.9
  close(ofType(list, 'thump')[0].time, 3.5 + 1.9);
});

test('each typed character makes a key sound, spaces and new lines have their own', () => {
  const list = events();
  const step = buildTimeline(episode()).steps[0];
  const typed = list.filter((e) => ['key', 'space', 'enter'].includes(e.type) && e.time >= step.typeStart && e.time < step.runAt - 0.01);
  assert.deepEqual(typed.map((e) => e.type), ['key', 'key', 'space', 'key', 'enter', 'key']);
  close(typed[0].time, step.typeStart);
  close(typed[1].time, step.typeStart + 1 / 14);
});

test('running the code is an enter sound followed by one tick per output line', () => {
  const list = events();
  const step = buildTimeline(episode()).steps[0];
  assert.ok(list.some((e) => e.type === 'enter' && Math.abs(e.time - step.runAt) < 1e-6));
  const ticks = ofType(list, 'tick').filter((e) => e.time >= step.runAt && e.time < step.end);
  assert.deepEqual(ticks.map((e) => +(e.time - step.runAt).toFixed(2)), [0, 0.3]);
});

test('a successful run ends with a ding, an error makes the error sound and no ding', () => {
  const tl = buildTimeline(episode());
  const list = audioEvents(tl);
  const [ok, bad] = tl.steps;
  close(ofType(list, 'ding').find((e) => e.time < ok.end).time, ok.outputEnd);
  assert.equal(ofType(list, 'ding').filter((e) => e.time >= bad.typeStart).length, 0);
  close(ofType(list, 'error')[0].time, bad.runAt);
  assert.equal(ofType(list, 'tick').filter((e) => e.time >= bad.runAt && e.time < bad.end).length, 0);
});

test('a pop marks each chapter change after the first chapter', () => {
  const pops = ofType(events(), 'chapter').map((e) => e.time);
  assert.deepEqual(pops, [40, 100]);
});

test('a countdown beeps once per number, then a go sound when the answer starts', () => {
  const ep = episode();
  ep.chapters[1].steps[0].countdown = 3;
  const tl = buildTimeline(ep);
  const list = audioEvents(tl);
  const step = tl.steps[1];
  assert.deepEqual(ofType(list, 'beep').map((e) => +(e.time - step.countdownStart).toFixed(2)), [0, 1, 2]);
  close(ofType(list, 'go')[0].time, step.countdownEnd);
});
