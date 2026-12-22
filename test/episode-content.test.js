// Editorial decisions about episode 1, kept as tests so that a later edit cannot silently undo them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const episode = JSON.parse(readFileSync(new URL('../episodes/1-boucle-for.json', import.meta.url), 'utf8'));
const chapter = (id) => episode.chapters.find((c) => c.id === id);
const stepIds = episode.chapters.flatMap((c) => (c.steps ?? []).map((s) => s.id));
const FIVE_HELLOS = Array(5).fill('Bonjour').join('\n');

test('the episode is numbered', () => {
  assert.equal(episode.id, '1-boucle-for');
});

test('the episode is flagged ready for the content manager', () => {
  assert.equal(episode.ready, true);
});

test('the hook talks about copying the same line 5 times, like the first slide', () => {
  assert.match(episode.hook, /5 fois/);
  const first = episode.chapters[0].steps[0];
  assert.equal(first.id, 'probleme-copie');
  assert.equal(first.code.split('\n').length, 5);
  assert.equal(first.expect.stdout, FIVE_HELLOS);
});

test('the slide after the copied lines does the same with a for loop, with the same output', () => {
  const loop = episode.chapters[1].steps[0];
  assert.equal(loop.id, 'for-bonjour');
  assert.match(loop.code, /for .* in range\(5\):/);
  assert.equal(loop.expect.stdout, FIVE_HELLOS);
});

test('the range(3) slide comes after the Bonjour slides, never as a first slide', () => {
  assert.ok(!stepIds.includes('accroche-resultat'));
  assert.ok(stepIds.indexOf('probleme-copie') < stepIds.indexOf('for-bonjour'));
  assert.ok(stepIds.indexOf('for-bonjour') < stepIds.indexOf('boucle-simple'));
});

test('range(3) is explained while its own slide is on screen, before the range(1, 6) slide', () => {
  assert.match(chapter('premiere-boucle').narration, /`range\(3\)`/);
  assert.doesNotMatch(chapter('range').narration, /range\(3\)/);
  assert.ok(stepIds.indexOf('boucle-simple') < stepIds.indexOf('range-1-6'));
});

test('the rest of the episode keeps its chapters, in order', () => {
  const ids = episode.chapters.map((c) => c.id);
  assert.deepEqual(ids.slice(2), ['premiere-boucle', 'range', 'liste', 'indentation', 'somme', 'defi', 'recap']);
});
