// A step that asks the viewer something: the answers are typed in the output panel, and Python really receives them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { validateEpisode, compareOutput, pythonRun } from '../src/episode.js';
import { buildTimeline, computeEpisodeFrame, TYPING_CPS, LINE_DELAY, ANSWER_PAUSE } from '../src/episode-timeline.js';
import { audioEvents } from '../src/audio-events.js';

const close = (a, b) => assert.ok(Math.abs(a - b) <= 1e-6, `${a} is not close to ${b}`);
const ASK = 'age = input("Age ? ")\nprint("Ok", age)';
const step = (over = {}) => ({ id: 'ask', code: ASK, stdin: ['20'], expect: { stdout: 'Age ? 20\nOk 20' }, ...over });
const episode = (s = step()) => ({
  id: 'demo', title: 'Demo', format: '169', durationSeconds: 120, hook: 'Hook.',
  chapters: [
    { id: 'a', title: 'A', start: 0, narration: 'A.' },
    { id: 'b', title: 'B', start: 40, narration: 'B.', steps: [s] },
    { id: 'c', title: 'C', start: 100, narration: 'C.' },
  ],
});
const crash = step({ code: 'age = input("Age ? ")\nprint(age + 10)', expect: { stdout: 'Age ? 20', error: 'TypeError' } });
const run = (s) => {
  const { args, input } = pythonRun(s);
  return spawnSync(process.env.PYTHON ?? 'python3', args, { input, encoding: 'utf8' });
};

test('typed answers are valid, and may be followed by the error they cause', () => {
  assert.deepEqual(validateEpisode(episode()), []);
  assert.deepEqual(validateEpisode(episode(crash)), []);
});

test('invalid answers are reported', () => {
  for (const stdin of [[], '20', [''], ['1\n2'], [20], ['99']]) {
    assert.notDeepEqual(validateEpisode(episode(step({ stdin }))), [], JSON.stringify(stdin));
  }
  assert.notDeepEqual(validateEpisode(episode(step({ expect: { infinite: '0' } }))), []);
});

test('without typed answers, stdout and error stay exclusive', () => {
  assert.notDeepEqual(validateEpisode(episode(step({ stdin: undefined, expect: { stdout: 'a', error: 'b' } }))), []);
});

test('Python receives the answers and the transcript reads like a terminal', () => {
  assert.equal(compareOutput(step(), run(step())), null);
  assert.equal(compareOutput(crash, run(crash)), null);
  assert.match(compareOutput(step({ expect: { stdout: 'Age ? 20\nOk 21' } }), run(step())), /expected output/);
});

test('the transcript printed before an expected error is checked too', () => {
  const wrong = { ...crash, expect: { stdout: 'Other ? 20', error: 'TypeError' } };
  assert.match(compareOutput(wrong, run(wrong)), /expected output/);
});

test('the prompt appears, then the answer is typed, then the program goes on', () => {
  const tl = buildTimeline(episode());
  const [s] = tl.steps;
  const at = (t) => computeEpisodeFrame(tl, t).code.output;
  const typing = s.runAt + ANSWER_PAUSE;
  assert.deepEqual(at(s.runAt), ['Age ? █']);
  assert.deepEqual(at(typing + 1.5 / TYPING_CPS), ['Age ? 2█']);
  assert.deepEqual(at(typing + 2 / TYPING_CPS + 0.01), ['Age ? 20']);
  assert.deepEqual(at(typing + 2 / TYPING_CPS + LINE_DELAY + 0.01), ['Age ? 20', 'Ok 20']);
  close(s.outputEnd, typing + 2 / TYPING_CPS + 2 * LINE_DELAY);
});

test('only the error line is red, after the dialogue', () => {
  const tl = buildTimeline(episode(crash));
  const [s] = tl.steps;
  assert.equal(computeEpisodeFrame(tl, s.runAt).code.isError, false);
  const { code } = computeEpisodeFrame(tl, s.outputEnd);
  assert.deepEqual(code.output, ['Age ? 20', 'TypeError']);
  assert.equal(code.isError, true);
  assert.equal(code.errorFrom, 1);
});

test('the typed answer is heard, and the error sounds when its line appears', () => {
  const tl = buildTimeline(episode(crash));
  const [s] = tl.steps;
  const events = audioEvents(tl);
  const after = events.filter((e) => e.time > s.runAt + 0.01 && e.time < s.end);
  assert.deepEqual(after.map((e) => e.type), ['key', 'key', 'enter', 'error']);
  close(after.at(-1).time, s.lineTimes[1]);
});
