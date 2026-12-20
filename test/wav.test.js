import test from 'node:test';
import assert from 'node:assert/strict';
import { encodeWav, wavInfo } from '../src/wav.js';

test('encodeWav writes a 16-bit mono PCM WAV that wavInfo can read back', () => {
  const wav = encodeWav(new Float32Array(22050), 22050);
  assert.deepEqual(wavInfo(wav), { sampleRate: 22050, channels: 1, bitsPerSample: 16, durationSeconds: 1 });
});

test('samples are clipped to the 16-bit range', () => {
  const wav = encodeWav(Float32Array.of(2, -2, 0.5), 8000);
  assert.equal(wav.readInt16LE(44), 32767);
  assert.equal(wav.readInt16LE(46), -32768);
  assert.ok(Math.abs(wav.readInt16LE(48) - 16384) <= 1);
});

test('wavInfo skips extra chunks before the data chunk', () => {
  const plain = encodeWav(new Float32Array(1000), 8000);
  const list = Buffer.concat([Buffer.from('LIST'), Buffer.from([4, 0, 0, 0]), Buffer.from('abcd')]);
  const withList = Buffer.concat([plain.subarray(0, 36), list, plain.subarray(36)]);
  assert.equal(wavInfo(withList).durationSeconds, 0.125);
});

test('wavInfo rejects data that is not a WAV file', () => {
  assert.throws(() => wavInfo(Buffer.from('not a wav file at all, really')), /wav/i);
});
