import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { retimeEpisode } from '../src/retime.js';
import { validateEpisode } from '../src/episode.js';
import { buildTimeline, scheduleErrors } from '../src/episode-timeline.js';

const episode = () => ({
  id: 'demo', title: 'Demo', format: '169', durationSeconds: 999, hook: 'Hook.',
  chapters: [
    { id: 'a', title: 'Alpha', start: 0, narration: 'A.', steps: [{ id: 'a1', code: 'print(1)', expect: { stdout: '1' } }] },
    { id: 'b', title: 'Beta', start: 500, narration: 'B.' },
    { id: 'c', title: 'Gamma', start: 900, narration: 'C.' },
  ],
});
const starts = (ep) => ep.chapters.map((c) => c.start);
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not close to ${b}`);

test('a long narration makes its chapter last as long as the speech plus a pause', () => {
  const ep = retimeEpisode(episode(), { hook: 2, chapters: { a: 5, b: 30, c: 5 } });
  close(starts(ep)[2] - starts(ep)[1], 31.2); // 0.4 lead + 30 s speech + 0.8 pause = 31.2
});

test('a short narration is lengthened to 10 s, the YouTube minimum for a chapter', () => {
  const ep = retimeEpisode(episode(), { hook: 2, chapters: { a: 1, b: 1, c: 1 } });
  close(starts(ep)[2] - starts(ep)[1], 10);
});

test('the first chapter includes the intro and its code steps', () => {
  const ep = retimeEpisode(episode(), { hook: 2, chapters: { a: 1, b: 1, c: 1 } });
  const need = 7.5 + (0.6 + 8 / 14 + 0.6 + 0.3 + 2.5); // intro + one step
  assert.ok(starts(ep)[1] >= need && starts(ep)[1] < need + 0.1 + 1e-9);
});

test('a long hook line makes the intro, and so the first chapter, longer', () => {
  const short = retimeEpisode(episode(), { hook: 2, chapters: {} });
  const long = retimeEpisode(episode(), { hook: 4.5, chapters: {} });
  assert.ok(starts(long)[1] - starts(short)[1] > 1.9);
  assert.equal(long.hookSeconds, 4.5);
});

test('the total duration is recomputed and the result is a valid, schedulable episode', () => {
  const ep = retimeEpisode(episode(), { hook: 3, chapters: { a: 8, b: 12, c: 6 } });
  assert.deepEqual(validateEpisode(ep), []);
  assert.deepEqual(scheduleErrors(buildTimeline(ep)), []);
  assert.ok(ep.durationSeconds < 999);
});

test('the real episode can be retimed with realistic narration lengths', () => {
  const real = JSON.parse(readFileSync(new URL('../episodes/1-boucle-for.json', import.meta.url), 'utf8'));
  const chapters = Object.fromEntries(real.chapters.map((c) => [c.id, 12]));
  const ep = retimeEpisode(real, { hook: 4, chapters });
  assert.deepEqual(validateEpisode(ep), []);
  assert.deepEqual(scheduleErrors(buildTimeline(ep)), []);
});

test('the original episode is not modified', () => {
  const original = episode();
  retimeEpisode(original, { hook: 2, chapters: { a: 9 } });
  assert.equal(original.durationSeconds, 999);
  assert.equal(original.chapters[1].start, 500);
});

test('a chapter with a countdown lasts for the narration, the countdown and the answer', () => {
  const ep = episode();
  ep.chapters[1].steps = [{ id: 'b1', code: 'print(1)', countdown: 3, expect: { stdout: '1' } }];
  const out = retimeEpisode(ep, { hook: 2, chapters: { a: 1, b: 20, c: 1 } });
  const length = out.chapters[2].start - out.chapters[1].start;
  // 0.4 lead + 20 s speech + 0.8 pause + 3 s countdown + 0.4 + typing + run + output + hold
  assert.ok(length > 0.4 + 20 + 0.8 + 3 + 0.4 + 8 / 14 + 0.6 + 0.3 + 2.5 - 1e-9);
  assert.equal(out.chapters[1].narrationSeconds, 20);
});
