// The playlist never ends, and programs say "Sauvegardé".
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const dir = new URL('../episodes/', import.meta.url);
const episodes = readdirSync(dir).filter((f) => f.endsWith('.json'))
  .map((f) => ({ file: f, text: readFileSync(new URL(f, dir), 'utf8') }));

test('no episode presents itself, or the next one, as the last', () => {
  const ending = /dernier épisode|pour finir|pour terminer|fin de (la )?(saison|série)|projet final/i;
  for (const { file, text } of episodes) assert.doesNotMatch(text, ending, file);
});

test('every recap announces a next episode', () => {
  for (const { file, text } of episodes) assert.match(JSON.parse(text).chapters.at(-1).narration, /prochain épisode/, file);
});

test('programs say "Sauvegardé", never "Sauvé"', () => {
  for (const { file, text } of episodes) assert.doesNotMatch(text, /Sauvé(?![\p{L}])/u, file);
});

test('every episode made so far is ready', () => {
  assert.equal(episodes.length, 20);
  for (const { file, text } of episodes) assert.equal(JSON.parse(text).ready, true, file);
});

test('every recap names the topic of the next episode', () => {
  for (const { file, text } of episodes) {
    const outro = JSON.parse(text).chapters.at(-1).narration.split('prochain épisode')[1];
    assert.match(outro, /^\s*[:,]\s*\p{L}|^\s*[:,]\s*`/u, file);
    assert.doesNotMatch(outro, /on continue|à très vite/i, file);
  }
});
