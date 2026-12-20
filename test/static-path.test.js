import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { resolveStaticPath, contentType } from '../src/static-path.js';

const root = path.resolve('/srv/repo');

test('serves files inside the repository', () => {
  assert.equal(resolveStaticPath(root, '/src/main.js'), path.join(root, 'src/main.js'));
});

test('the root URL serves the render page, ignoring the query string', () => {
  assert.equal(resolveStaticPath(root, '/'), path.join(root, 'public/index.html'));
  assert.equal(resolveStaticPath(root, '/?size=1x1'), path.join(root, 'public/index.html'));
});

test('refuses paths that escape the repository', () => {
  assert.equal(resolveStaticPath(root, '/../etc/passwd'), null);
  assert.equal(resolveStaticPath(root, '/%2e%2e/etc/passwd'), null);
  assert.equal(resolveStaticPath(root, '/src/../../etc/passwd'), null);
});

test('refuses malformed URLs', () => {
  assert.equal(resolveStaticPath(root, '/%E0%A4%A'), null);
});

test('contentType knows the types the render page needs', () => {
  assert.equal(contentType('a.js'), 'text/javascript');
  assert.equal(contentType('a.html'), 'text/html; charset=utf-8');
  assert.equal(contentType('a.bin'), 'application/octet-stream');
});
