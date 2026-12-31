// What a vertical frame shows, and how big: the rules behind the Shorts layout.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stepLayout, captionCues, captionAt, CODE_WIDTH, STAGE_HEIGHT, stackHeight } from '../src/shorts-layout.js';
import { buildTimeline, computeEpisodeFrame } from '../src/episode-timeline.js';
import { shortsEpisode } from '../src/shorts.js';
import { plainNarration } from '../src/narration.js';

const lines = (n, text = 'x') => Array(n).fill(text);
const long = JSON.parse(readFileSync(new URL('../episodes/1-boucle-for.json', import.meta.url), 'utf8'));

test('code is as large as its longest line allows, with a ceiling', () => {
  const short = stepLayout({ code: 'print(1)', lines: ['1'] });
  const wide = stepLayout({ code: 'x'.repeat(38), lines: ['1'] });
  assert.equal(short.codeSize, 6);
  assert.ok(wide.codeSize < 4);
  assert.ok((38 + 1) * 0.602 * wide.codeSize <= CODE_WIDTH);
});

test('code and output stay together when both can be read', () => {
  const layout = stepLayout({ code: lines(2, 'for i in range(1, 11):').join('\n'), lines: lines(10, '7 x 1 = 7') });
  assert.equal(layout.outputOnly, false);
  assert.ok(layout.outputSize >= 3.6);
  assert.ok(stackHeight(layout, { code: 'a\nb', lines: lines(10, '7 x 1 = 7') }) <= STAGE_HEIGHT);
});

test('too tall to stack: the output takes the place of the code once it runs', () => {
  const layout = stepLayout({ code: lines(14).join('\n'), lines: lines(8) });
  assert.equal(layout.outputOnly, true);
  assert.ok(layout.outputSize >= 3.6);
});

test('an edited program is sized for the longer of the old and the new one', () => {
  assert.equal(stepLayout({ code: 'a', base: 'x'.repeat(38), lines: [] }).codeSize, stepLayout({ code: 'x'.repeat(38), lines: [] }).codeSize);
});

test('captions are short, keep every word, and never cut a piece of code', () => {
  for (const chapter of long.chapters) {
    const cues = captionCues(chapter.narration);
    assert.equal(cues.join(' '), chapter.narration);
    for (const cue of cues) {
      assert.ok(plainNarration(cue).length <= 70, cue);
      assert.equal(cue.split('`').length % 2, 1, cue);
    }
  }
});

test('the caption follows the voice, and the last one stays', () => {
  const chapter = { speechStart: 10, speechSeconds: 4, cues: ['abcd.', 'efgh.'] };
  assert.equal(captionAt(chapter, 0), 'abcd.');
  assert.equal(captionAt(chapter, 11.9), 'abcd.');
  assert.equal(captionAt(chapter, 12.1), 'efgh.');
  assert.equal(captionAt(chapter, 99), 'efgh.');
});

const timeline = buildTimeline(shortsEpisode(long, {}));
const frameAt = (t) => computeEpisodeFrame(timeline, t);

test('the code is typed alone, the output appears with the run', () => {
  const step = timeline.steps.find((s) => s.id === 'boucle-simple');
  assert.equal(frameAt(step.typeStart + 0.1).short.showOutput, false);
  assert.deepEqual([frameAt(step.runAt + 0.05).short.showOutput, frameAt(step.runAt + 0.05).short.showCode], [true, true]);
});

test('before an edit, the program being changed is still shown with its output', () => {
  const step = timeline.steps.find((s) => s.id === 'for-bonjour');
  const frame = frameAt(step.typeStart - 0.1);
  assert.deepEqual([frame.short.showOutput, frame.short.showCode], [true, true]);
});

test('every step of episode 1 keeps code and output together', () => {
  for (const s of timeline.steps) assert.equal(s.layout.outputOnly, false, s.id);
});

test('a long episode has none of the Shorts layout', () => {
  assert.equal(computeEpisodeFrame(buildTimeline(long), 40).short, null);
});

const page = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');

test('the bottom of a Short is left to YouTube (title, channel, description)', () => {
  const bottom = Number(page.match(/#code-scene\.short \{[^}]*padding: [\d.]+vmin [\d.]+vmin ([\d.]+)vmin/)[1]);
  assert.ok(bottom >= 0.22 * (1920 / 1080) * 100);
  assert.match(page, /body\.short #cap \{[^}]*bottom: 2\d%/);
});

test('the whole question of a challenge stays on screen with its countdown', () => {
  const step = timeline.steps.find((s) => s.id === 'defi-table-7');
  const narration = long.chapters.find((c) => c.id === 'defi').narration;
  assert.equal(frameAt(step.countdownStart + 0.5).countdown.question, narration);
});

test('a chapter without code, such as the recap, shows its whole text instead of an empty editor', () => {
  const frame = frameAt(timeline.duration - 1);
  assert.deepEqual([frame.short.showCode, frame.short.showOutput], [false, false]);
  assert.equal(frame.short.caption, long.chapters.at(-1).narration);
  assert.equal(frame.short.textOnly, true);
  assert.match(page, /#code-scene\.short\.text-only #narration \{[^}]*height: auto/);
});

test('the code gives up some size rather than leave a much smaller output under it', () => {
  for (const s of timeline.steps) assert.ok(s.layout.outputSize >= Math.min(5.4, s.layout.codeSize * 0.8) - 1e-9, `${s.id} ${JSON.stringify(s.layout)}`);
});
