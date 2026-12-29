// Everything YouTube needs can be produced for every episode, with the chapter times the narration will give.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { titleText, descriptionText } from '../src/metadata.js';
import { thumbnailSpec } from '../src/thumbnail.js';
import { subtitlesSrt } from '../src/subtitles.js';
import { retimeEpisode } from '../src/retime.js';
import { validateEpisode } from '../src/episode.js';
import { estimateSpeechSeconds } from '../src/episode-timeline.js';

const dir = new URL('../episodes/', import.meta.url);
for (const file of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
  test(`${file} has a title, description, subtitles and thumbnail`, () => {
    const episode = JSON.parse(readFileSync(new URL(file, dir), 'utf8'));
    const durations = {
      hook: estimateSpeechSeconds(episode.hook),
      chapters: Object.fromEntries(episode.chapters.map((c) => [c.id, estimateSpeechSeconds(c.narration)])),
    };
    const retimed = retimeEpisode(episode, durations);
    assert.deepEqual(validateEpisode(retimed), []);
    assert.ok(titleText(retimed));
    assert.match(descriptionText(retimed), /0:00 /);
    assert.match(subtitlesSrt(retimed, durations), /-->/);
    assert.equal(thumbnailSpec(retimed).number, Number(episode.id.split('-')[0]));
  });
}
