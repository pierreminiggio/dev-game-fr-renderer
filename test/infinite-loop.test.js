// A step that never ends on its own: the video shows it running, then stops it by force.
import test from 'node:test';
import assert from 'node:assert/strict';
import { validateEpisode, compareOutput } from '../src/episode.js';
import { buildTimeline, computeEpisodeFrame, INFINITE_SECONDS } from '../src/episode-timeline.js';
import { audioEvents } from '../src/audio-events.js';

const episode = (expect = { infinite: '0' }) => ({
  id: 'demo', title: 'Demo', format: '169', durationSeconds: 120, hook: 'Hook.',
  chapters: [
    { id: 'a', title: 'A', start: 0, narration: 'A.' },
    { id: 'b', title: 'B', start: 40, narration: 'B.', steps: [{ id: 'loop', code: 'while True:\n    print(0)', expect }] },
    { id: 'c', title: 'C', start: 100, narration: 'C.' },
  ],
});
const snippet = { id: 'loop', expect: { infinite: '0' } };
const running = (stdout, code = 'ETIMEDOUT') => ({ status: null, stdout, stderr: '', error: Object.assign(new Error(code), { code }) });

test('infinite is a valid expectation, alone and on one line', () => {
  assert.deepEqual(validateEpisode(episode()), []);
  assert.notDeepEqual(validateEpisode(episode({ infinite: '0', stdout: '0' })), []);
  assert.notDeepEqual(validateEpisode(episode({ infinite: '0\n1' })), []);
  assert.notDeepEqual(validateEpisode(episode({ infinite: '' })), []);
});

test('the code must still be printing the line when it is stopped', () => {
  assert.equal(compareOutput(snippet, running('0\n0\n0\n')), null);
  assert.equal(compareOutput(snippet, running('0\r\n0\r\n0', 'ENOBUFS')), null);
  assert.match(compareOutput(snippet, running('0\n1\n2\n')), /only print/);
  assert.match(compareOutput(snippet, running('')), /only print/);
  assert.match(compareOutput(snippet, { status: 0, stdout: '0\n0\n', stderr: '' }), /never end/);
});

test('the output keeps counting, then the program is stopped', () => {
  const tl = buildTimeline(episode());
  const [step] = tl.steps;
  const at = (t) => computeEpisodeFrame(tl, t).code;
  assert.deepEqual(at(step.runAt).output, ['0']);
  assert.match(at(step.runAt + 1).output.at(-1), /déjà \d+ fois/);
  assert.notEqual(at(step.runAt + 1).output.at(-1), at(step.runAt + 2).output.at(-1));
  assert.equal(at(step.runAt + 2).output.length, 5);
  assert.equal(at(step.runAt + 2).isError, false);
  const stopped = at(step.runAt + INFINITE_SECONDS);
  assert.match(stopped.output.at(-1), /Arrêt forcé/);
  assert.equal(stopped.isError, true);
});

test('the infinite loop ticks while running, then makes the error sound', () => {
  const tl = buildTimeline(episode());
  const [step] = tl.steps;
  const events = audioEvents(tl);
  assert.ok(events.filter((e) => e.type === 'tick').length > 10);
  assert.equal(events.filter((e) => e.type === 'ding').length, 0);
  assert.equal(events.find((e) => e.type === 'error').time, step.runAt + INFINITE_SECONDS);
});
