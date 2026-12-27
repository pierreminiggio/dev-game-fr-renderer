import test from 'node:test';
import assert from 'node:assert/strict';
import { subtitlesSrt, splitCues } from '../src/subtitles.js';

test('long narration is cut into readable cues without losing words', () => {
  const text = 'Voici une première phrase. Puis une deuxième phrase beaucoup plus longue, qui doit être coupée en plusieurs morceaux pour rester lisible à l’écran.';
  const cues = splitCues(text);
  assert.ok(cues.length >= 3);
  assert.ok(cues.every((c) => c.length <= 84));
  assert.equal(cues.join(' '), text);
});

test('cues follow the narration audio, as SRT, without backticks', () => {
  const episode = {
    hook: 'Salut !', hookSeconds: 2, durationSeconds: 60,
    chapters: [{ id: 'a', title: 'A', start: 0, narration: 'La boucle `for`.', narrationSeconds: 3 }],
  };
  assert.equal(subtitlesSrt(episode, { hook: 2, chapters: { a: 3 } }),
    '1\n00:00:00,300 --> 00:00:02,300\nSalut !\n\n2\n00:00:07,900 --> 00:00:10,900\nLa boucle for.\n');
});
