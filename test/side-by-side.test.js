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
    for (const s of tl.steps) assert.ok(s.code.split('\n').length <= 16 && s.lines.length <= 14, `${file} ${s.id}`);
  }
});

// A box sized by its content shrinks and grows with each blink of the cursor.
const page = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');

test('side by side, the editor has a fixed width, not the width of its text', () => {
  assert.match(page, /#code-scene\.split #editor \{[^}]*flex: 0 0 \d+%/);
});

test('a cursor that blinks off is hidden, but keeps its place', () => {
  assert.match(page, /\.cursor\.off \{[^}]*visibility: hidden/);
  assert.match(main, /frame\.code\.cursor \? 'cursor' : 'cursor off'/);
});

test('the longest line of a side-by-side program fits in that width', () => {
  const dir = new URL('../episodes/', import.meta.url);
  for (const file of readdirSync(dir)) {
    for (const s of buildTimeline(JSON.parse(readFileSync(new URL(file, dir), 'utf8'))).steps.filter((x) => x.split)) {
      for (const line of `${s.code}\n${s.base ?? ''}`.split('\n')) assert.ok(line.length <= (s.dense ? 56 : 40), `${file} ${s.id}: ${line}`);
    }
  }
});

// A project ends on a program one can really use: more than 10 lines, in a smaller font.
test('a program of more than 10 lines is shown smaller and side by side', () => {
  const frame = (codeLines) => computeEpisodeFrame(timeline(codeLines, 2), 90).code;
  assert.equal(frame(10).dense, false);
  assert.deepEqual([frame(14).dense, frame(14).split], [true, true]);
  assert.match(page, /#code-scene\.dense #code \{[^}]*font-size: 2\.\dvmin/);
  assert.match(main, /classList\.toggle\('dense', frame\.code\.dense\)/);
});

test('a long output line, such as an error message, wraps instead of being cut', () => {
  assert.match(page, /#out \{[^}]*white-space: pre-wrap/);
});
