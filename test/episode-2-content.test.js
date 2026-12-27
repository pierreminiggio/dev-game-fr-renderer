// Editorial decisions about episode 2, kept as tests so that a later edit cannot silently undo them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const load = () => JSON.parse(readFileSync(new URL('../episodes/2-boucle-while.json', import.meta.url), 'utf8'));

test('episode 2 is not ready before it has been reviewed', () => {
  assert.equal(load().ready, false);
});

test('the chapters follow the agreed structure', () => {
  assert.deepEqual(load().chapters.map((c) => c.id), ['probleme', 'solution', 'premiere-boucle', 'compte-a-rebours', 'boucle-infinie', 'for-ou-while', 'defi', 'recap']);
});

test('the infinite loop is shown for real, then fixed', () => {
  const [trap, fix] = load().chapters.find((c) => c.id === 'boucle-infinie').steps;
  assert.equal(trap.expect.infinite, '0');
  assert.equal(fix.expect.stdout, '0\n1\n2');
});

test('the recap announces if as the next episode', () => {
  assert.match(load().chapters.at(-1).narration, /prochain épisode.*`if`/);
});
