// The episode id is typed by hand in the GitHub "Run workflow" form.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { episodeId } from '../src/episode-id.js';

test('stray spaces, a ".json" ending, a path, capitals and look-alike dashes are forgiven', () => {
  for (const typed of ['10-dictionnaires', ' 10-dictionnaires ', '10-dictionnaires.json', 'episodes/10-dictionnaires.json',
    '10-Dictionnaires', '10\u2011dictionnaires', '10\u2013dictionnaires', '10-dictionnaires\u200b']) {
    assert.equal(episodeId(typed), '10-dictionnaires', JSON.stringify(typed));
  }
});

test('an id that cannot be repaired is reported with what was received', () => {
  assert.throws(() => episodeId('10 dictionnaires'), /"10 dictionnaires"/);
  assert.throws(() => episodeId('../secret'), /Invalid episode id/);
});

const run = (value) => spawnSync(process.execPath, ['scripts/episode-id.mjs', value], { encoding: 'utf8' });

test('the script prints the clean id, nothing when empty, and lists the episodes when unknown', () => {
  assert.equal(run('10-dictionnaires.json ').stdout, '10-dictionnaires\n');
  assert.equal(run('').stdout, '\n');
  const unknown = run('10-dictionaries');
  assert.equal(unknown.status, 1);
  assert.match(unknown.stderr, /10-dictionnaires/);
});

test('every workflow that asks for an episode cleans the id first and only uses the clean one', () => {
  for (const name of ['render', 'voice', 'thumbnail', 'metadata', 'inspect']) {
    const yml = readFileSync(new URL(`../.github/workflows/${name}.yml`, import.meta.url), 'utf8');
    assert.match(yml, /scripts\/episode-id\.mjs/, name);
    assert.equal(yml.split('${{ inputs.episode }}').length - 1, 1, `${name}: only the cleaning step reads the raw input`);
  }
});
