// Editorial decisions about episodes 3 and 4, from docs/episode-plan.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const load = (id) => JSON.parse(readFileSync(new URL(`../episodes/${id}.json`, import.meta.url), 'utf8'));
const stepsOf = (ep) => ep.chapters.flatMap((c) => c.steps ?? []);

for (const [id, next] of [['3-condition-if', /`input\(\)`|`input`/], ['4-input', /f-strings/]]) {
  test(`${id} is ready for the content manager, has a challenge with a countdown and announces the next episode`, () => {
    const episode = load(id);
    assert.equal(episode.ready, true);
    assert.equal(episode.chapters.find((c) => c.id === 'defi').steps[0].countdown, 3);
    assert.match(episode.chapters.at(-1).narration, /prochain épisode/);
    assert.match(episode.chapters.at(-1).narration, next);
  });
}

test('episode 3 shows the = instead of == trap for real, then fixes it', () => {
  const [trap, fix] = load('3-condition-if').chapters.find((c) => c.id === 'piege-egal').steps;
  assert.match(trap.expect.error, /^SyntaxError/);
  assert.match(fix.code, /==/);
});

test('episode 4 shows the text trap after a typed answer, and only uses input() with answers', () => {
  const episode = load('4-input');
  const [trap] = episode.chapters.find((c) => c.id === 'piege-texte').steps;
  assert.ok(trap.stdin);
  assert.match(trap.expect.error, /^TypeError/);
  for (const step of stepsOf(episode)) assert.equal(step.code.includes('input('), step.stdin !== undefined, step.id);
});
