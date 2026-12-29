// The 3D intro announces the topic of its own episode: caption and code on the monitor come from the episode file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { validateEpisode, collectSnippets } from '../src/episode.js';
import { buildTimeline, computeEpisodeFrame } from '../src/episode-timeline.js';
import { paintEditor } from '../src/screen.js';
import { buildScene } from '../src/scene.js';
import { FOV } from '../src/timeline.js';

const intro = { caption: 'La condition if : c’est parti.', filename: 'condition.py', code: 'age = 20\nif age >= 18:\n    print("Majeur")', stdout: 'Majeur' };
const episode = (over) => ({
  id: 'demo', title: 'Demo', format: '169', durationSeconds: 120, hook: 'Hook.', intro: over,
  chapters: [
    { id: 'a', title: 'A', start: 0, narration: 'A.' },
    { id: 'b', title: 'B', start: 40, narration: 'B.' },
    { id: 'c', title: 'C', start: 100, narration: 'C.' },
  ],
});
const recorder = () => {
  const texts = [];
  const ctx = new Proxy({}, { get: (_, name) => (...args) => { if (name === 'fillText') texts.push(args[0]); }, set: () => true });
  return { ctx, texts };
};

test('the second intro caption is the one of the episode', () => {
  const tl = buildTimeline(episode(intro));
  assert.equal(computeEpisodeFrame(tl, 1).introOptions.topic, intro.caption);
  assert.equal(computeEpisodeFrame(tl, 1).introOptions.hook, 'Hook.');
});

test('the monitor shows the code and output of the episode', () => {
  const { ctx, texts } = recorder();
  paintEditor(ctx, { ...intro, stdout: '1\n2' });
  for (const expected of ['condition.py', 'if', 'print', '"Majeur"', '1  2']) assert.ok(texts.includes(expected), `missing "${expected}"`);
  assert.ok(!texts.includes('range'));
});

test('the scene paints the monitor with the given code', () => {
  const { ctx, texts } = recorder();
  const THREE = createRequire(import.meta.url)('three');
  buildScene(THREE, { createCanvas: (width, height) => ({ width, height, getContext: () => ctx }), fov: FOV, screen: intro });
  assert.ok(texts.includes('condition.py'));
});

test('an intro that does not fit the monitor is rejected', () => {
  assert.deepEqual(validateEpisode(episode(intro)), []);
  for (const bad of [
    { caption: '' }, { filename: '' }, { code: 'a\nb\nc\nd\ne' }, { code: 'x'.repeat(29) }, { stdout: 'x'.repeat(31) }, { stdout: undefined },
  ]) {
    assert.notDeepEqual(validateEpisode(episode({ ...intro, ...bad })), [], JSON.stringify(bad));
  }
});

test('the intro code is run by verify like any other snippet', () => {
  const [first] = collectSnippets(episode(intro));
  assert.deepEqual(first, { chapterId: 'intro', id: 'intro', code: intro.code, expect: { stdout: 'Majeur' } });
});

const dir = new URL('../episodes/', import.meta.url);
for (const file of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
  test(`${file} announces its own topic`, () => {
    const { thumbnail, intro: own } = JSON.parse(readFileSync(new URL(file, dir), 'utf8'));
    assert.ok(own, 'every episode needs an intro entry');
    assert.match(own.caption, new RegExp(`\\b${thumbnail.keyword}\\b`));
    assert.match(own.code, new RegExp(`\\b${thumbnail.keyword}\\b`));
  });
}
