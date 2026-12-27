import test from 'node:test';
import assert from 'node:assert/strict';
import { validateEpisode, collectSnippets, compareOutput, chapterMarkers } from '../src/episode.js';

const valid = () => ({
  id: 'demo',
  title: 'Demo',
  format: '169',
  durationSeconds: 120,
  hook: 'Une phrase.',
  chapters: [
    { id: 'a', title: 'Accroche', start: 0, narration: 'Texte.' },
    { id: 'b', title: 'Boucle', start: 20, narration: 'Texte.', steps: [{ id: 'b1', code: 'print(1)', expect: { stdout: '1' } }] },
    { id: 'c', title: 'Fin', start: 90, narration: 'Texte.' },
  ],
});

test('a well-formed episode has no validation errors', () => {
  assert.deepEqual(validateEpisode(valid()), []);
});

test('required text fields are checked', () => {
  const ep = valid();
  ep.title = '';
  delete ep.hook;
  const errors = validateEpisode(ep).join('\n');
  assert.match(errors, /title/);
  assert.match(errors, /hook/);
});

test('format must be 916 or 169', () => {
  const ep = valid();
  ep.format = '43';
  assert.match(validateEpisode(ep).join('\n'), /format/);
});

test('YouTube chapters: at least three, the first at 0:00', () => {
  const few = valid();
  few.chapters = few.chapters.slice(0, 2);
  assert.match(validateEpisode(few).join('\n'), /at least 3 chapters/i);
  const late = valid();
  late.chapters[0].start = 2;
  assert.match(validateEpisode(late).join('\n'), /first chapter .* 0/i);
});

test('YouTube chapters: each lasts at least 10 seconds and fits in the video', () => {
  const close = valid();
  close.chapters[1].start = 5;
  assert.match(validateEpisode(close).join('\n'), /at least 10 seconds/i);
  const over = valid();
  over.chapters[2].start = 120;
  assert.match(validateEpisode(over).join('\n'), /duration/i);
});

test('chapters must be in increasing order', () => {
  const ep = valid();
  ep.chapters[2].start = 10;
  assert.match(validateEpisode(ep).join('\n'), /order|at least 10 seconds/i);
});

test('step ids are unique across the episode', () => {
  const ep = valid();
  ep.chapters[2].steps = [{ id: 'b1', code: 'print(2)', expect: { stdout: '2' } }];
  assert.match(validateEpisode(ep).join('\n'), /duplicate step id "b1"/i);
});

test('a step needs code and exactly one expectation', () => {
  const noCode = valid();
  noCode.chapters[1].steps[0].code = '';
  assert.match(validateEpisode(noCode).join('\n'), /code/);
  const both = valid();
  both.chapters[1].steps[0].expect = { stdout: '1', error: 'X' };
  assert.match(validateEpisode(both).join('\n'), /exactly one of stdout or error/i);
  const none = valid();
  none.chapters[1].steps[0].expect = {};
  assert.match(validateEpisode(none).join('\n'), /exactly one of stdout or error/i);
});

test('collectSnippets lists every step in video order with its chapter', () => {
  assert.deepEqual(collectSnippets(valid()), [
    { chapterId: 'b', id: 'b1', code: 'print(1)', expect: { stdout: '1' } },
  ]);
});

test('compareOutput accepts matching stdout, ignoring trailing newlines and CRLF', () => {
  const snippet = { id: 's', expect: { stdout: '0\n1\n2' } };
  assert.equal(compareOutput(snippet, { status: 0, stdout: '0\r\n1\r\n2\r\n', stderr: '' }), null);
});

test('compareOutput reports a different output with both texts', () => {
  const message = compareOutput({ id: 's', expect: { stdout: '15' } }, { status: 0, stdout: '14\n', stderr: '' });
  assert.match(message, /"s"/);
  assert.match(message, /15/);
  assert.match(message, /14/);
});

test('compareOutput reports a crash when the code was expected to run', () => {
  const message = compareOutput({ id: 's', expect: { stdout: '1' } }, { status: 1, stdout: '', stderr: 'NameError: x' });
  assert.match(message, /NameError/);
});

test('compareOutput accepts the expected error and rejects a missing one', () => {
  const snippet = { id: 'e', expect: { error: "IndentationError: expected an indented block" } };
  const stderr = "  File \"<stdin>\", line 2\nIndentationError: expected an indented block after 'for' statement on line 1\n";
  assert.equal(compareOutput(snippet, { status: 1, stdout: '', stderr }), null);
  assert.match(compareOutput(snippet, { status: 0, stdout: '', stderr: '' }), /expected an error/i);
  assert.match(compareOutput(snippet, { status: 1, stdout: '', stderr: 'NameError: x' }), /IndentationError/);
});

test('compareOutput reports when Python itself could not run', () => {
  const error = new Error('spawnSync python3 ENOENT');
  assert.match(compareOutput({ id: 's', expect: { stdout: '1' } }, { status: null, error }), /could not run python/i);
});

test('chapterMarkers builds the YouTube description block', () => {
  const ep = valid();
  ep.chapters[2].start = 65;
  assert.equal(chapterMarkers(ep), '0:00 Accroche\n0:20 Boucle\n1:05 Fin');
});

test('floating-point noise does not break the 10-second chapter rule', () => {
  const ep = valid();
  ep.durationSeconds = 130.1;
  ep.chapters[0].start = 0;
  ep.chapters[1].start = 60.1;
  ep.chapters[2].start = 70.1; // 70.1 - 60.1 is 9.999999999999993 in floating point
  assert.deepEqual(validateEpisode(ep), []);
});

test('a countdown is a whole number of seconds from 1 to 10', () => {
  const ok = valid();
  ok.chapters[1].steps[0].countdown = 3;
  assert.deepEqual(validateEpisode(ok), []);
  for (const bad of [0, 11, 2.5, '3']) {
    const ep = valid();
    ep.chapters[1].steps[0].countdown = bad;
    assert.match(validateEpisode(ep).join('\n'), /countdown/, `countdown ${bad} should be refused`);
  }
});

test('terms, when given, is a list of words', () => {
  const ok = valid();
  ok.terms = ['Python', 'for'];
  assert.deepEqual(validateEpisode(ok), []);
  const bad = valid();
  bad.terms = ['for', ''];
  assert.match(validateEpisode(bad).join('\n'), /terms/);
});

test('numbers are never listed with commas in the narration: "puis" is used instead', () => {
  const bad = valid();
  bad.chapters[1].narration = 'range(3) donne 0, 1, 2';
  assert.match(validateEpisode(bad).join('\n'), /puis/);
  const spokenBad = valid();
  spokenBad.chapters[1].spoken = 'donne 0,1';
  assert.match(validateEpisode(spokenBad).join('\n'), /puis/);
  const ok = valid();
  ok.chapters[1].narration = 'range(3) donne 0, puis 1, puis 2, et `range(1, 6)` donne 1 à 5';
  ok.chapters[1].steps[0].code = 'for i in range(1, 6): print(i)';
  assert.deepEqual(validateEpisode(ok), []);
});

test('a chapter only quotes code that its own slides show', () => {
  const bad = valid();
  bad.chapters[1].narration = 'Ici, `range(3)` donne 0, puis 1, puis 2.'; // the slide of this chapter shows print(1)
  assert.match(validateEpisode(bad).join('\n'), /range\(3\).*none of its code steps/);
});

test('quoted code is found in a slide whatever the spacing, and plain words need no slide', () => {
  const ok = valid();
  ok.chapters[1].narration = 'Avec `range(1,6)` et `for`, on compte.';
  ok.chapters[1].steps[0].code = 'for i in range(1, 6):\n    print(i)';
  assert.deepEqual(validateEpisode(ok), []);
});

test('a chapter without slides cannot quote a call', () => {
  const bad = valid();
  bad.chapters[2].narration = 'Retiens `range(3)`.';
  assert.match(validateEpisode(bad).join('\n'), /"c".*range\(3\)/);
});

test('ready, when given, must be true or false', () => {
  for (const ok of [true, false]) {
    const ep = valid();
    ep.ready = ok;
    assert.deepEqual(validateEpisode(ep), []);
  }
  for (const bad of ['true', 1, null]) {
    const ep = valid();
    ep.ready = bad;
    assert.match(validateEpisode(ep).join('\n'), /ready/, `ready ${JSON.stringify(bad)} should be refused`);
  }
});

test('a chapter starting just before a minute never reads 0:60', () => {
  assert.equal(chapterMarkers({ chapters: [{ title: 'A', start: 59.7 }] }), '0:59 A');
});
