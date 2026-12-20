import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { validateEpisode } from '../src/episode.js';
import { buildTimeline, scheduleErrors } from '../src/episode-timeline.js';

const dir = fileURLToPath(new URL('../episodes/', import.meta.url));
const files = readdirSync(dir).filter((f) => f.endsWith('.json'));

test('there is at least one episode', () => {
  assert.ok(files.length > 0);
});

for (const file of files) {
  test(`episode ${file} is valid`, () => {
    const episode = JSON.parse(readFileSync(dir + file, 'utf8'));
    assert.deepEqual(validateEpisode(episode), []);
    assert.equal(file, `${episode.id}.json`, 'the file name must match the episode id');
  });

  test(`every chapter of ${file} has enough time for its code steps`, () => {
    const episode = JSON.parse(readFileSync(dir + file, 'utf8'));
    assert.deepEqual(scheduleErrors(buildTimeline(episode)), []);
  });
}
