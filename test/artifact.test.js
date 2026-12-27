import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { publishFiles } from '../src/artifact.js';

const has = (...files) => (file) => files.includes(file);

test('the video and the description are copied, flat, into out/publish', () => {
  const files = publishFiles({ episode: '1-boucle-for', exists: has('out/video.mp4', 'out/voice/1-boucle-for/description.txt') });

  assert.deepEqual(files, [
    { from: 'out/video.mp4', to: 'out/publish/video.mp4' },
    { from: 'out/voice/1-boucle-for/description.txt', to: 'out/publish/description.txt' },
  ]);
});

test('without a narration there is no description, only the video', () => {
  assert.deepEqual(publishFiles({ episode: '1-boucle-for', exists: has('out/video.mp4') }), [{ from: 'out/video.mp4', to: 'out/publish/video.mp4' }]);
});

test('the intro alone (no episode) is only the video', () => {
  assert.deepEqual(publishFiles({ episode: '', exists: has('out/video.mp4') }), [{ from: 'out/video.mp4', to: 'out/publish/video.mp4' }]);
});

test('a render without a video is an error, not an empty artifact', () => {
  assert.throws(() => publishFiles({ episode: '1-boucle-for', exists: has() }), /out\/video\.mp4/);
});

test('the episode id cannot escape the voice folder', () => {
  assert.throws(() => publishFiles({ episode: '../secret', exists: has('out/video.mp4') }), /episode/i);
});

// The content manager downloads the artifact with a package that cannot handle sub-folders: it renames each extracted file into
// a flat "artifact-<id>-<name>" path and fails when the artifact has folders (the description was lost this way).
test('the render workflow uploads a flat artifact: files at the root, no sub-folder', () => {
  const workflow = readFileSync(new URL('../.github/workflows/render.yml', import.meta.url), 'utf8');
  const upload = workflow.slice(workflow.indexOf('actions/upload-artifact'));
  const paths = [...upload.matchAll(/^\s+(out\/\S+)\s*$/gm)].map((m) => m[1]);
  const single = upload.match(/path:\s*(\S+)\s*$/m)?.[1];

  assert.ok(single === 'out/publish/*' || paths.every((p) => /^out\/publish\/[^/]+$/.test(p)), `unexpected artifact paths: ${single ?? paths}`);
  assert.match(workflow, /scripts\/collect-artifact\.mjs/);
  assert.match(upload, /if-no-files-found:\s*error/);
});
