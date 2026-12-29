// A long program and its output do not fit one above the other on a 16:9 screen: they are then shown side by side.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { buildTimeline, computeEpisodeFrame } from '../src/episode-timeline.js';

const lines = (n) => Array(n).fill('x').join('\n');
const timeline = (codeLines, outputLines, format = '169') => buildTimeline({
  id: 'demo', title: 'Demo', format, durationSeconds: 100, hook: 'Hook.',
  chapters: [{ id: 'a', title: 'A', start: 0, narration: 'A.', steps: [{ id: 's', code: lines(codeLines), expect: { stdout: lines(outputLines) } }] }],
});
const split = (...args) => computeEpisodeFrame(timeline(...args), 90).code.split;

test('short programs stay stacked, tall ones go side by side', () => {
  assert.equal(split(7, 3), false);
  assert.equal(split(2, 10), false);
  assert.equal(split(7, 4), true);
  assert.equal(split(9, 6), true);
});

test('a vertical video has room to stack', () => {
  assert.equal(split(9, 6, '916'), false);
});

test('the layout of a step does not change while it is typed', () => {
  const tl = timeline(9, 6);
  assert.equal(computeEpisodeFrame(tl, tl.steps[0].typeStart).code.split, true);
});

test('no step of any episode is too tall even side by side', () => {
  const dir = new URL('../episodes/', import.meta.url);
  for (const file of readdirSync(dir)) {
    const tl = buildTimeline(JSON.parse(readFileSync(new URL(file, dir), 'utf8')));
    for (const s of tl.steps) assert.ok(s.code.split('\n').length <= 10 && s.lines.length <= 14, `${file} ${s.id}`);
  }
});
