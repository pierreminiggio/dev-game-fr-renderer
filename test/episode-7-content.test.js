// Editorial decisions about episode 7, from docs/episode-plan.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const episode = () => JSON.parse(readFileSync(new URL('../episodes/7-listes.json', import.meta.url), 'utf8'));
const chapter = (id) => episode().chapters.find((c) => c.id === id);

test('episode 7 is ready for the content manager, has a challenge with a countdown and announces functions', () => {
  assert.equal(episode().ready, true);
  assert.equal(chapter('defi').steps[0].countdown, 3);
  assert.match(episode().chapters.at(-1).narration, /prochain épisode.*fonctions/);
});

test('episode 7 shows the IndexError trap for real, then fixes it', () => {
  const [trap, fix] = chapter('piege-position').steps;
  assert.match(trap.expect.error, /^IndexError/);
  assert.ok(fix.expect.stdout);
});

test('the challenge finds the highest mark without max()', () => {
  assert.doesNotMatch(chapter('defi').steps[0].code, /max\(/);
});
