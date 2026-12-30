// Editorial decisions about episodes 8 to 20, from docs/episode-plan.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const load = (id) => JSON.parse(readFileSync(new URL(`../episodes/${id}.json`, import.meta.url), 'utf8'));
/** [id, what the recap announces] */
const EPISODES = [
  ['8-fonctions', /return/], ['9-return', /dictionnaires/], ['10-dictionnaires', /try/], ['11-try-except', /quiz/],
  ['12-projet-quiz', /listes/], ['13-listes-methodes', /tuples/], ['14-tuples', /texte/], ['15-texte-decouper', /ensembles/],
  ['16-ensembles', /compréhensions/], ['17-comprehensions', /modules/], ['18-modules', /fichiers/],
  ['19-fichiers', /projet/], ['20-projet-taches', /à très vite/],
];

for (const [id, next] of EPISODES) {
  test(`${id} is ready for the content manager, shows a trap, has a challenge and ends on what comes next`, () => {
    const episode = load(id);
    assert.equal(episode.id, id);
    assert.equal(episode.ready, true);
    assert.ok(episode.chapters.some((c) => c.title.startsWith('Le piège') && c.steps?.length));
    assert.equal(episode.chapters.find((c) => c.id === 'defi').steps[0].countdown, 3);
    assert.match(episode.chapters.at(-1).narration, next);
  });
}
