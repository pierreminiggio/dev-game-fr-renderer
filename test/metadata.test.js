import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { descriptionText, titleText, DEFAULT_CTA, seoErrors } from '../src/metadata.js';

const episode = () => ({
  title: 'Boucle demo', chapters: [{ title: 'Alpha', start: 0 }, { title: 'Beta', start: 40.6 }],
  seo: { summary: 'Apprends la boucle en Python.', points: ['écrire une boucle'], hashtags: ['Python', 'TutorielPython'] },
});

test('the description starts with the default call to action', () => {
  assert.equal(DEFAULT_CTA, 'Abonnez-vous pour plus de tutoriels !');
  assert.equal(descriptionText(episode()).split('\n')[0], DEFAULT_CTA);
  assert.equal(descriptionText(episode(), { cta: '   ' }).split('\n')[0], DEFAULT_CTA);
});

test('another call to action can be given, on one line', () => {
  assert.equal(descriptionText(episode(), { cta: 'Rejoins\nla chaîne !' }).split('\n')[0], 'Rejoins la chaîne !');
});

test('then the summary, what you learn, the chapters and the hashtags', () => {
  assert.equal(descriptionText(episode()), [
    DEFAULT_CTA, '', 'Apprends la boucle en Python.', '', 'Dans ce tutoriel, tu vas apprendre à :', '✅ écrire une boucle',
    '', '⏱️ Chapitres', '0:00 Alpha', '0:40 Beta', '', '#Python #TutorielPython',
  ].join('\n'));
});

test('the voice is not mentioned', () => {
  assert.doesNotMatch(descriptionText(episode()), /voix|azure|piper/i);
});

test('YouTube refuses angle brackets and more than 5000 characters', () => {
  assert.throws(() => descriptionText(episode(), { cta: '<abonne-toi>' }), /< or >/);
  assert.throws(() => descriptionText(episode(), { cta: 'a'.repeat(5000) }), /5000/);
});

test('the title is the episode title, at most 100 characters', () => {
  assert.equal(titleText(episode()), 'Boucle demo');
  assert.throws(() => titleText({ title: 'a'.repeat(101) }), /100/);
});

const dir = new URL('../episodes/', import.meta.url);
for (const file of readdirSync(dir)) {
  test(`${file} has what a searchable description needs`, () => {
    const ep = JSON.parse(readFileSync(new URL(file, dir), 'utf8'));
    assert.deepEqual(seoErrors(ep), []);
    assert.doesNotThrow(() => descriptionText(ep));
    assert.doesNotThrow(() => titleText(ep));
  });
}
