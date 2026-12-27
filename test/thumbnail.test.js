import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { thumbnailSpec } from '../src/thumbnail.js';

const dir = new URL('../episodes/', import.meta.url);
for (const file of readdirSync(dir)) {
  test(`${file} has a thumbnail`, () => {
    assert.doesNotThrow(() => thumbnailSpec(JSON.parse(readFileSync(new URL(file, dir), 'utf8'))));
  });
}

test('the keyword shrinks when it is long, to leave room for the character', () => {
  const size = (keyword) => thumbnailSpec({ thumbnail: { number: 1, label: 'L', keyword, output: 'o', tagline: 't', pose: 'wave' } }).keywordSize;
  assert.equal(size('for'), 300);
  assert.equal(size('while'), 210);
});

test('a missing field or an unknown pose is an error', () => {
  assert.throws(() => thumbnailSpec({}), /thumbnail/);
  assert.throws(() => thumbnailSpec({ thumbnail: { number: 1, label: 'L', keyword: 'k', output: 'o', tagline: 't', pose: 'fly' } }), /pose/);
});
