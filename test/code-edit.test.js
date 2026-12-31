// A step with `"edit": true` keeps the previous program on screen, then deletes and retypes only what changes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { editStrokes, textAt } from '../src/code-edit.js';
import { buildTimeline, computeEpisodeFrame, scheduleErrors, TYPING_CPS } from '../src/episode-timeline.js';
import { audioEvents } from '../src/audio-events.js';
import { validateEpisode } from '../src/episode.js';
import { retimeEpisode } from '../src/retime.js';

const PAIRS = [
  ['', 'print(1)'],
  ['print(1)', 'print(1)'],
  ['print("Bonjour")\nprint("Bonjour")\nprint("Bonjour")', 'for i in range(3):\n    print("Bonjour")'],
  ['for i in range(3):\nprint(i)', 'for i in range(3):\n    print(i)'],
  ['age = int(input("Âge ? "))\nprint(age)', 'try:\n    age = int(input("Âge ? "))\n    print(age)\nexcept ValueError:\n    print("Non")'],
  ['a\nb\nc', 'a'], ['a', 'a\nb\nc'], ['a\nb\nc', 'c'], ['x = 1', 'totally = "different"\nprogram()'], ['abc\n', 'abc'],
];
const last = (from, to) => textAt(from, editStrokes(from, to), Infinity);

test('whatever the two programs, the edit ends on the new one, cursor inside the text', () => {
  for (const [a, b] of PAIRS) {
    for (const [from, to] of [[a, b], [b, a]]) {
      assert.equal(last(from, to).text, to, JSON.stringify([from, to]));
      for (const s of editStrokes(from, to).strokes) assert.ok(s.cursor >= 0 && s.cursor <= s.text.length);
    }
  }
});

test('from an empty editor, the program is simply typed, one character at a time', () => {
  const plan = editStrokes('', 'print(1)');
  assert.ok(Math.abs(plan.duration - 8 / TYPING_CPS) < 1e-9);
  assert.deepEqual(textAt('', plan, 4.5 / TYPING_CPS), { text: 'prin', cursor: 4 });
});

test('only what changes is retyped: the cursor goes there, deletes, types', () => {
  const plan = editStrokes('for i in range(3):\n    print(i)', 'for i in range(1, 6):\n    print(i)');
  assert.ok(plan.strokes.filter((s) => s.kind !== 'move').length <= 6);
  assert.ok(plan.strokes.every((s) => s.text.endsWith('\n    print(i)')));
});

test('indenting a line only types the four spaces', () => {
  const plan = editStrokes('for i in range(3):\nprint(i)', 'for i in range(3):\n    print(i)');
  assert.deepEqual(plan.strokes.filter((s) => s.kind !== 'move').map((s) => s.kind), ['type', 'type', 'type', 'type']);
});

test('the same program run again is not retyped', () => {
  assert.deepEqual(editStrokes('print(1)', 'print(1)').strokes, []);
});

const episode = () => ({
  id: 'demo', title: 'Demo', format: '169', durationSeconds: 90, hook: 'Hook.',
  chapters: [
    { id: 'a', title: 'A', start: 0, narration: 'A.', steps: [{ id: 'a1', code: 'print("a")\nprint("a")', expect: { stdout: 'a\na' } }] },
    { id: 'b', title: 'B', start: 30, narration: 'B.', steps: [{ id: 'b1', edit: true, code: 'for i in range(2):\n    print("a")', expect: { stdout: 'a\na' } }] },
    { id: 'c', title: 'C', start: 60, narration: 'C.', steps: [{ id: 'c1', code: 'x = 1\nprint(x)', expect: { stdout: '1' } }] },
  ],
});

test('an edit step shows the previous program and its output until the typing starts', () => {
  const tl = buildTimeline(episode());
  const step = tl.steps[1];
  for (const t of [30, step.typeStart - 0.05]) {
    const { code } = computeEpisodeFrame(tl, t);
    assert.equal(code.typed, 'print("a")\nprint("a")', `at ${t}`);
    assert.deepEqual(code.output, ['a', 'a']);
  }
  assert.ok(step.typeStart - 30 >= 1, 'time to see the old code');
  assert.deepEqual(computeEpisodeFrame(tl, step.typeStart + 0.01).code.output, []);
  assert.equal(computeEpisodeFrame(tl, step.runAt).code.typed, 'for i in range(2):\n    print("a")');
  assert.deepEqual(scheduleErrors(tl), []);
});

test('a step without edit still starts from an empty editor', () => {
  const tl = buildTimeline(episode());
  assert.equal(computeEpisodeFrame(tl, 60.1).code.typed, '');
});

test('the old program stays during the narration of a challenge that edits it', () => {
  const ep = episode();
  ep.chapters[1].steps[0].countdown = 3;
  const tl = buildTimeline(ep);
  assert.equal(computeEpisodeFrame(tl, 30.2).code.typed, 'print("a")\nprint("a")');
});

test('keys are heard for each deletion and each typed character', () => {
  const tl = buildTimeline(episode());
  const step = tl.steps[1];
  const keys = audioEvents(tl).filter((e) => ['key', 'space', 'enter'].includes(e.type) && e.time >= step.typeStart && e.time < step.runAt - 0.01);
  assert.equal(keys.length, step.strokes.filter((s) => s.kind !== 'move').length);
});

test('retiming on the real audio uses the edit timing and leaves the episode data alone', () => {
  const ep = episode();
  const out = retimeEpisode(ep, { hook: 2, chapters: { a: 1, b: 1, c: 1 } });
  assert.deepEqual(out.chapters.map((c) => c.steps), ep.chapters.map((c) => c.steps));
  assert.deepEqual(scheduleErrors(buildTimeline(out)), []);
});

test('edit must be a boolean, needs a previous step, and keeps the same file', () => {
  const errors = (change) => { const ep = episode(); change(ep); return validateEpisode(ep).join('\n'); };
  assert.doesNotMatch(errors(() => {}), /edit/);
  assert.match(errors((ep) => { ep.chapters[1].steps[0].edit = 'yes'; }), /edit must be true or false/);
  assert.match(errors((ep) => { ep.chapters[0].steps[0].edit = true; }), /no previous program to edit/);
  assert.match(errors((ep) => { ep.chapters[1].steps[0].filename = 'other.py'; }), /another file/);
});

const dir = new URL('../episodes/', import.meta.url);
const load = (file) => JSON.parse(readFileSync(new URL(file, dir), 'utf8'));
const stepsOf = (file) => load(file).chapters.flatMap((c) => c.steps ?? []);

test('solving the problem just shown edits it, a new example starts from scratch', () => {
  const edit = (file, id) => Boolean(stepsOf(file).find((s) => s.id === id).edit);
  assert.equal(edit('1-boucle-for.json', 'for-bonjour'), true);
  assert.equal(edit('1-boucle-for.json', 'indentation-correction'), true);
  assert.equal(edit('1-boucle-for.json', 'somme-1-5'), false);
  assert.equal(edit('9-return.json', 'renvoie'), true);
  assert.equal(edit('9-return.json', 'silencieux'), false);
  for (let n = 1; n <= 20; n++) {
    const file = readdirSync(dir).find((f) => f.startsWith(`${n}-`));
    assert.ok(stepsOf(file).some((s) => s.edit), `${file} never edits`);
  }
});

test('an edit never makes the editor much taller than the programs it goes between', () => {
  for (const file of readdirSync(dir)) {
    for (const s of buildTimeline(load(file)).steps) {
      for (const k of s.strokes) assert.ok(k.text.split('\n').length <= 17, `${file} ${s.id}`);
    }
  }
});

test('extra lines are erased from their end, without ever gluing two lines together', () => {
  const copies = Array(5).fill('print("Bonjour")').join('\n');
  for (const to of ['for i in range(5):\n    print("Bonjour")', 'print("Bonjour")', 'x = 1\nprint("Bonjour")']) {
    for (const s of editStrokes(copies, to).strokes) {
      for (const line of s.text.split('\n')) assert.ok(line.split('print').length <= 2, `${JSON.stringify(to)}: ${line}`);
    }
  }
});
