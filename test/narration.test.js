import test from 'node:test';
import assert from 'node:assert/strict';
import { splitNarration, plainNarration } from '../src/narration.js';

test('text without code is a single text part', () => {
  assert.deepEqual(splitNarration('Bonjour.'), [{ type: 'text', text: 'Bonjour.' }]);
});

test('backticks mark inline code, in order', () => {
  assert.deepEqual(splitNarration('Avec `range(1, 6)`, puis `for` ici'), [
    { type: 'text', text: 'Avec ' }, { type: 'code', text: 'range(1, 6)' },
    { type: 'text', text: ', puis ' }, { type: 'code', text: 'for' }, { type: 'text', text: ' ici' },
  ]);
});

test('a backtick that is never closed stays text', () => {
  assert.deepEqual(splitNarration('a `b'), [{ type: 'text', text: 'a `b' }]);
});

test('plainNarration removes the backticks and keeps the code', () => {
  assert.equal(plainNarration('Avec `range(3)` et `for`.'), 'Avec range(3) et for.');
});
