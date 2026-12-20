import test from 'node:test';
import assert from 'node:assert/strict';
import { toSsml, episodeTerms, DEFAULT_TERMS } from '../src/speech.js';

const body = (ssml) => ssml.replace(/^<speak[^>]*><voice name="[^"]*">/, '').replace(/<\/voice><\/speak>$/, '');
const options = { voice: 'fr-FR-RemyMultilingualNeural', terms: DEFAULT_TERMS };
const en = (word) => `<lang xml:lang="en-US">${word}</lang>`;

test('the SSML is a French document with the chosen voice', () => {
  const ssml = toSsml('Bonjour.', options);
  assert.match(ssml, /^<speak version="1\.0" xmlns="http:\/\/www\.w3\.org\/2001\/10\/synthesis" xml:lang="fr-FR">/);
  assert.match(ssml, /<voice name="fr-FR-RemyMultilingualNeural">Bonjour\.<\/voice><\/speak>$/);
});

test('programming terms are spoken in English, the rest stays French', () => {
  assert.equal(body(toSsml('Une boucle for répète un bloc.', options)), `Une boucle ${en('for')} répète un bloc.`);
});

test('Python, error names and several terms in one sentence are all marked', () => {
  const out = body(toSsml('Python répond IndentationError sur le print.', options));
  assert.equal(out, `${en('Python')} répond ${en('IndentationError')} sur le ${en('print')}.`);
});

test('a term inside a longer word is left alone', () => {
  assert.equal(body(toSsml('Le format et la platform', options)), 'Le format et la platform');
});

test('a term at the start or end of the text, next to punctuation, is marked', () => {
  assert.equal(body(toSsml('for, range.', options)), `${en('for')}, ${en('range')}.`);
});

test('special XML characters are escaped', () => {
  assert.equal(body(toSsml('a < b & c > d', options)), 'a &lt; b &amp; c &gt; d');
});

test('an episode adds its own terms to the default list', () => {
  const terms = episodeTerms({ terms: ['framework'] });
  assert.ok(terms.includes('framework') && terms.includes('Python'));
  assert.deepEqual(episodeTerms({}), DEFAULT_TERMS);
  assert.equal(body(toSsml('un framework', { ...options, terms })), `un ${en('framework')}`);
});

test('the default list holds the words of the first episode', () => {
  for (const word of ['Python', 'for', 'while', 'print', 'range', 'IndentationError']) assert.ok(DEFAULT_TERMS.includes(word), word);
});
