import test from 'node:test';
import assert from 'node:assert/strict';
import { frameCount, frameTimes, dimensionsFor, ffmpegArgs, ffmpegFailure, parseArgs, resolveFormat } from '../src/render-plan.js';

test('frameCount is duration times fps', () => {
  assert.equal(frameCount(7.5, 30), 225);
  assert.equal(frameCount(1, 24), 24);
});

test('frameTimes starts at 0 and steps by 1/fps', () => {
  assert.deepEqual(frameTimes(0.1, 30), [0, 1 / 30, 2 / 30]);
});

test('dimensionsFor gives 1080x1920 for vertical and 1920x1080 for horizontal', () => {
  assert.deepEqual(dimensionsFor('916'), { width: 1080, height: 1920 });
  assert.deepEqual(dimensionsFor('169'), { width: 1920, height: 1080 });
});

test('dimensionsFor applies the scale and rounds to even numbers', () => {
  assert.deepEqual(dimensionsFor('169', 0.5), { width: 960, height: 540 });
  assert.deepEqual(dimensionsFor('916', 0.333), { width: 360, height: 640 });
});

test('dimensionsFor rejects unknown formats', () => {
  assert.throws(() => dimensionsFor('43'), /format/i);
});

test('ffmpegArgs encodes the numbered PNG frames to an H.264 mp4', () => {
  const a = ffmpegArgs({ fps: 30, framesDir: 'out/frames', output: 'out/video.mp4' });
  assert.ok(a.join(' ').includes('-framerate 30'));
  assert.ok(a.includes('out/frames/frame_%05d.png'));
  assert.ok(a.includes('libx264'));
  assert.ok(a.includes('yuv420p'));
  assert.equal(a.at(-1), 'out/video.mp4');
});

test('parseArgs has sensible defaults', () => {
  assert.deepEqual(parseArgs([]), { format: null, fps: 30, scale: 1, times: null, out: 'out', episode: null, voiceDir: null, audio: true });
});

test('parseArgs reads options and the inspect times', () => {
  const o = parseArgs(['--format', '169', '--fps', '24', '--scale', '0.5', '--times', '0,3.5', '--out', 'tmp']);
  assert.deepEqual(o, { format: '169', fps: 24, scale: 0.5, times: [0, 3.5], out: 'tmp', episode: null, voiceDir: null, audio: true });
});

test('parseArgs rejects an invalid fps and unknown options', () => {
  assert.throws(() => parseArgs(['--fps', '0']), /fps/i);
  assert.throws(() => parseArgs(['--nope', '1']), /unknown/i);
});

test('ffmpegFailure explains that ffmpeg is not installed instead of just failing', () => {
  const error = Object.assign(new Error('spawnSync ffmpeg ENOENT'), { code: 'ENOENT' });
  assert.match(ffmpegFailure({ status: null, error }), /not installed|not found/i);
});

test('ffmpegFailure reports the exit code of a failed encode', () => {
  assert.match(ffmpegFailure({ status: 2 }), /exit(ed)? (with )?code 2/i);
});

test('ffmpegFailure reports a killed process', () => {
  assert.match(ffmpegFailure({ status: null, signal: 'SIGKILL' }), /SIGKILL/);
});

test('ffmpegFailure returns null when the encode succeeded', () => {
  assert.equal(ffmpegFailure({ status: 0 }), null);
});

test('parseArgs reads the episode id and refuses ids that are not safe file names', () => {
  assert.equal(parseArgs(['--episode', 'boucle-for']).episode, 'boucle-for');
  assert.throws(() => parseArgs(['--episode', '../secret']), /episode/i);
  assert.throws(() => parseArgs(['--episode', 'A B']), /episode/i);
});

test('resolveFormat: an explicit format wins, then the episode format, then vertical', () => {
  assert.equal(resolveFormat({ format: '916' }, { format: '169' }), '916');
  assert.equal(resolveFormat({ format: null }, { format: '169' }), '169');
  assert.equal(resolveFormat({ format: null }, null), '916');
});

test('parseArgs reads the voice folder and can switch the audio off', () => {
  const o = parseArgs(['--voice-dir', 'out/voice/demo', '--audio', 'off']);
  assert.equal(o.voiceDir, 'out/voice/demo');
  assert.equal(o.audio, false);
  assert.equal(parseArgs(['--audio', 'on']).audio, true);
  assert.throws(() => parseArgs(['--audio', 'maybe']), /audio/i);
});
