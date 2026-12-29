// Editorial decisions about episodes 5 and 6, from docs/episode-plan.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const load = (id) => JSON.parse(readFileSync(new URL(`../episodes/${id}.json`, import.meta.url), 'utf8'));
const chapter = (ep, id) => ep.chapters.find((c) => c.id === id);

for (const [id, next] of [['5-texte-fstrings', /devine le nombre/], ['6-projet-devine-le-nombre', /listes/]]) {
  test(`${id} is ready for the content manager, has a challenge with a countdown and announces the next episode`, () => {
    const episode = load(id);
    assert.equal(episode.ready, true);
    assert.equal(chapter(episode, 'defi').steps[0].countdown, 3);
    assert.match(episode.chapters.at(-1).narration, /prochain épisode/);
    assert.match(episode.chapters.at(-1).narration, next);
  });
}

test('episode 5 shows what happens without the f, then fixes it', () => {
  const [trap, fix] = chapter(load('5-texte-fstrings'), 'piege-sans-f').steps;
  assert.equal(trap.expect.stdout, 'Salut {prenom}');
  assert.match(fix.code, /f"/);
});

test('episode 6 shows the forgotten question as a real endless loop, and keeps the secret fixed', () => {
  const episode = load('6-projet-devine-le-nombre');
  assert.ok(chapter(episode, 'piege-boucle').steps[0].expect.infinite);
  for (const c of episode.chapters) for (const s of c.steps ?? []) assert.doesNotMatch(s.code, /random/);
});
