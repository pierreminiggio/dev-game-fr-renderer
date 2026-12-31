// A short is the vertical version of a long episode: episodes-shorts/<id>.json only holds what differs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { parseEpisodeId, shortsEpisode, loadEpisode, SHORTS_MAX_SECONDS } from '../src/shorts.js';
import { validateEpisode } from '../src/episode.js';
import { buildTimeline, scheduleErrors, estimateSpeechSeconds } from '../src/episode-timeline.js';
import { retimeEpisode } from '../src/retime.js';
import { descriptionText } from '../src/metadata.js';
import { episodeId } from '../src/episode-id.js';

const root = new URL('../', import.meta.url);
const read = (file) => JSON.parse(readFileSync(new URL(file, root), 'utf8'));
const load = (id) => loadEpisode(id, async (file) => read(file));
const jsonFiles = (dir) => readdirSync(new URL(dir, root)).filter((f) => f.endsWith('.json')).sort();

test('"shorts-<name>" names the short of episodes/<name>.json', () => {
  assert.deepEqual(parseEpisodeId('shorts-1-boucle-for'), { base: '1-boucle-for', short: true });
  assert.deepEqual(parseEpisodeId('1-boucle-for'), { base: '1-boucle-for', short: false });
});

test('a short is the long episode, vertical, with its own id and ready flag', () => {
  const long = { id: '1-a', ready: true, format: '169', hook: 'Long.', title: 'T' };
  const short = shortsEpisode(long, {});
  assert.deepEqual([short.id, short.format, short.short, short.ready, short.hook], ['shorts-1-a', '916', true, false, 'Long.']);
  assert.equal(shortsEpisode(long, { ready: true }).ready, true);
});

test('what the short file says replaces what the long episode says, except its identity', () => {
  const short = shortsEpisode({ id: '1-a', format: '169', hook: 'Long.' }, { hook: 'Court.', id: 'x', format: '169' });
  assert.deepEqual([short.hook, short.id, short.format], ['Court.', 'shorts-1-a', '916']);
});

test('a long episode is loaded as it is', async () => {
  assert.deepEqual(await load('1-boucle-for'), read('episodes/1-boucle-for.json'));
});

test('every long episode has a shorts file of the same name', () => {
  assert.deepEqual(jsonFiles('episodes-shorts/'), jsonFiles('episodes/'));
});

for (const file of jsonFiles('episodes-shorts/')) {
  test(`the short of ${file} is valid and fits the length of a YouTube Short`, async () => {
    const episode = await load(`shorts-${file.slice(0, -5)}`);
    const durations = {
      hook: estimateSpeechSeconds(episode.hook),
      chapters: Object.fromEntries(episode.chapters.map((c) => [c.id, estimateSpeechSeconds(c.spoken ?? c.narration)])),
    };
    const retimed = retimeEpisode(episode, durations);
    assert.deepEqual(validateEpisode(retimed), []);
    assert.deepEqual(scheduleErrors(buildTimeline(episode)), []);
    assert.ok(retimed.durationSeconds <= SHORTS_MAX_SECONDS, `${retimed.durationSeconds} s`);
  });
}

test('a Short has no chapter list in its description (YouTube shows none)', async () => {
  const text = descriptionText(await load('shorts-1-boucle-for'));
  assert.doesNotMatch(text, /Chapitres|0:00/);
  assert.match(text, /#Python/);
});

test('the workflow form accepts the short, also typed as its path', () => {
  assert.equal(episodeId('episodes-shorts/1-boucle-for.json'), 'shorts-1-boucle-for');
  const run = (typed) => spawnSync(process.execPath, ['scripts/episode-id.mjs', typed], { encoding: 'utf8' });
  assert.equal(run('shorts-1-boucle-for').stdout, 'shorts-1-boucle-for\n');
  assert.equal(run('shorts-1-nothing').status, 1);
});

test('every script and page that reads an episode goes through the shorts loader', () => {
  for (const file of ['src/main.js', 'src/thumbnail-page.js', 'scripts/render.mjs', 'scripts/voice.mjs']) {
    assert.match(readFileSync(new URL(file, root), 'utf8'), /loadEpisode\(/, file);
  }
});
