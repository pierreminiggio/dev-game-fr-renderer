import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTimeline, computeEpisodeFrame, scheduleErrors, INTRO_SECONDS } from '../src/episode-timeline.js';

const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} is not close to ${b}`);

const episode = () => ({
  id: 'demo', title: 'Demo', format: '169', durationSeconds: 120, hook: 'Hook.',
  chapters: [
    { id: 'a', title: 'Alpha', start: 0, narration: 'Texte A.', steps: [{ id: 'a1', code: 'print(1)', expect: { stdout: '1\n2' } }] },
    { id: 'b', title: 'Beta', start: 40, narration: 'Texte B.', steps: [{ id: 'b1', code: 'x', expect: { error: 'NameError: x' } }] },
    { id: 'c', title: 'Gamma', start: 100, narration: 'Texte C.' },
  ],
});
const timeline = () => buildTimeline(episode());

test('the 3D intro takes the first 7.5 seconds', () => {
  assert.equal(INTRO_SECONDS, 7.5);
});

test('buildTimeline schedules each step: lead-in, typing, run, output lines, hold', () => {
  const [a1] = timeline().steps;
  close(a1.typeStart, 7.5 + 0.6);
  close(a1.typeEnd, a1.typeStart + 8 / 14);
  close(a1.runAt, a1.typeEnd + 0.6);
  close(a1.outputEnd, a1.runAt + 2 * 0.3);
  close(a1.end, a1.outputEnd + 2.5);
});

test('steps of chapters other than the first start at their chapter', () => {
  const b1 = timeline().steps[1];
  close(b1.typeStart, 40 + 0.6);
  assert.deepEqual(b1.lines, ['NameError: x']);
});

test('chapters end where the next one starts, the last at the duration', () => {
  assert.deepEqual(timeline().chapters.map((c) => [c.start, c.end]), [[0, 40], [40, 100], [100, 120]]);
});

test('scheduleErrors is empty when every chapter has enough time', () => {
  assert.deepEqual(scheduleErrors(timeline()), []);
});

test('scheduleErrors reports a chapter whose steps do not fit', () => {
  const ep = episode();
  ep.chapters[0].start = 0;
  ep.chapters[1].start = 12; // chapter "a" now lasts 12 s but needs about 12.4 s after the intro
  const errors = scheduleErrors(buildTimeline(ep));
  assert.equal(errors.length, 1);
  assert.match(errors[0], /"a"/);
});

test('during the intro the 3D scene is shown, then the code scene fades in', () => {
  const tl = timeline();
  const intro = computeEpisodeFrame(tl, 1);
  assert.equal(intro.mode, 'intro');
  assert.equal(intro.introTime, 1);
  assert.equal(intro.overlayOpacity, 0);
  close(computeEpisodeFrame(tl, 7.7).overlayOpacity, 0.5);
  assert.equal(computeEpisodeFrame(tl, 8).overlayOpacity, 1);
  assert.equal(computeEpisodeFrame(tl, 8).mode, 'code');
});

test('the code is typed character by character', () => {
  const tl = timeline();
  const { typeStart } = tl.steps[0];
  assert.equal(computeEpisodeFrame(tl, typeStart - 0.1).code.typed, '');
  assert.equal(computeEpisodeFrame(tl, typeStart + 4.5 / 14).code.typed, 'prin');
  assert.equal(computeEpisodeFrame(tl, tl.steps[0].typeEnd + 0.1).code.typed, 'print(1)');
});

test('the output appears line by line after the run', () => {
  const tl = timeline();
  const { runAt } = tl.steps[0];
  assert.deepEqual(computeEpisodeFrame(tl, runAt - 0.1).code.output, []);
  assert.deepEqual(computeEpisodeFrame(tl, runAt + 0.01).code.output, ['1']);
  assert.deepEqual(computeEpisodeFrame(tl, runAt + 0.31).code.output, ['1', '2']);
});

test('an expected error is shown as an error line', () => {
  const tl = timeline();
  const frame = computeEpisodeFrame(tl, tl.steps[1].runAt + 0.1);
  assert.deepEqual(frame.code.output, ['NameError: x']);
  assert.equal(frame.code.isError, true);
  assert.equal(computeEpisodeFrame(tl, tl.steps[0].runAt + 0.1).code.isError, false);
});

test('after a step ends its final state stays on screen until the next chapter', () => {
  const frame = computeEpisodeFrame(timeline(), 30);
  assert.equal(frame.code.typed, 'print(1)');
  assert.deepEqual(frame.code.output, ['1', '2']);
});

test('a chapter without code shows an empty editor', () => {
  const frame = computeEpisodeFrame(timeline(), 110);
  assert.equal(frame.code.typed, '');
  assert.deepEqual(frame.code.output, []);
});

test('the frame names the chapter, its narration and the chapter bar', () => {
  const frame = computeEpisodeFrame(timeline(), 45);
  assert.deepEqual(frame.chapter, { index: 1, id: 'b', title: 'Beta', count: 3 });
  assert.equal(frame.narration, 'Texte B.');
  assert.equal(frame.chapters.length, 3);
  close(frame.chapters[1].from, 40 / 120);
  close(frame.chapters[1].to, 100 / 120);
  close(frame.progress, 45 / 120);
});

test('times outside the episode are clamped', () => {
  const tl = timeline();
  assert.deepEqual(computeEpisodeFrame(tl, -5), computeEpisodeFrame(tl, 0));
  assert.deepEqual(computeEpisodeFrame(tl, 999), computeEpisodeFrame(tl, 120));
});

test('a longer hook line extends the intro and moves every step later', () => {
  const ep = { ...episode(), hookSeconds: 4 };
  const tl = buildTimeline(ep);
  close(tl.intro.seconds, 7.5 + 1.9);
  close(tl.steps[0].typeStart, 7.5 + 1.9 + 0.6);
  const frame = computeEpisodeFrame(tl, 8);
  assert.equal(frame.mode, 'intro');
  assert.deepEqual(frame.introOptions, { delay: 1.9, hook: 'Hook.', hookSeconds: 4 });
});

test('without hookSeconds the intro keeps its base length', () => {
  assert.equal(timeline().intro.seconds, 7.5);
});

const challenge = (narrationSeconds) => ({
  id: 'demo', title: 'Demo', format: '169', durationSeconds: 200, hook: 'Hook.',
  chapters: [
    { id: 'a', title: 'Alpha', start: 0, narration: 'A.' },
    { id: 'b', title: 'Beta', start: 40, narration: 'x'.repeat(28), ...(narrationSeconds ? { narrationSeconds } : {}),
      steps: [{ id: 'b1', code: 'print(7)', countdown: 3, expect: { stdout: '7' } }] },
    { id: 'c', title: 'Gamma', start: 150, narration: 'C.' },
  ],
});

test('a countdown step waits for the narration to end, then counts 3 seconds, then types', () => {
  const [step] = buildTimeline(challenge(5)).steps;
  close(step.countdownStart, 40 + 0.4 + 5 + 0.8); // chapter + lead + speech + pause
  close(step.countdownEnd, step.countdownStart + 3);
  close(step.typeStart, step.countdownEnd + 0.4);
});

test('without a measured narration the speech length is estimated from the text (14 characters a second)', () => {
  const [step] = buildTimeline(challenge()).steps;
  close(step.countdownStart, 40 + 0.4 + 2 + 0.8);
});

test('the answer is never written before the narration has ended', () => {
  const tl = buildTimeline(challenge(5));
  const speechEnd = 40 + 0.4 + 5;
  for (let t = 40; t < speechEnd; t += 0.1) {
    const code = computeEpisodeFrame(tl, t).code;
    assert.equal(code.typed, '', `code typed at ${t.toFixed(1)} s`);
    assert.deepEqual(code.output, []);
  }
});

test('the frame shows the countdown numbers 3, 2, 1 and then nothing', () => {
  const tl = buildTimeline(challenge(5));
  const [step] = tl.steps;
  const at = (dt) => computeEpisodeFrame(tl, step.countdownStart + dt).countdown;
  assert.deepEqual(at(0.1), { number: 3, total: 3 });
  assert.deepEqual(at(1.1), { number: 2, total: 3 });
  assert.deepEqual(at(2.1), { number: 1, total: 3 });
  assert.equal(at(3.1), null);
  assert.equal(computeEpisodeFrame(tl, step.countdownStart - 0.1).countdown, null);
  assert.equal(computeEpisodeFrame(tl, step.countdownStart + 1).code.typed, '');
});

test('a step without countdown is unchanged', () => {
  const [a1] = timeline().steps;
  assert.equal(a1.countdownStart, null);
  assert.equal(computeEpisodeFrame(timeline(), a1.typeStart + 0.1).countdown, null);
});
