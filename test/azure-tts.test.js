import test from 'node:test';
import assert from 'node:assert/strict';
import { azureRequest, synthesizeAzure } from '../src/azure-tts.js';

const ssml = '<speak>x</speak>';

test('the request goes to the regional endpoint with the key, SSML content type and a 24 kHz WAV output', () => {
  const { url, options } = azureRequest({ region: 'francecentral', key: 'SECRET', ssml });
  assert.equal(url, 'https://francecentral.tts.speech.microsoft.com/cognitiveservices/v1');
  assert.equal(options.method, 'POST');
  assert.equal(options.headers['Ocp-Apim-Subscription-Key'], 'SECRET');
  assert.equal(options.headers['Content-Type'], 'application/ssml+xml');
  assert.equal(options.headers['X-Microsoft-OutputFormat'], 'riff-24khz-16bit-mono-pcm');
  assert.equal(options.body, ssml);
});

test('a region that is not a plain region name is refused', () => {
  assert.throws(() => azureRequest({ region: 'evil.com/x#', key: 'k', ssml }), /region/i);
});

test('synthesizeAzure returns the audio bytes', async () => {
  const fetch = async () => ({ ok: true, arrayBuffer: async () => Uint8Array.of(1, 2, 3).buffer });
  assert.deepEqual([...(await synthesizeAzure({ region: 'westeurope', key: 'k', ssml, fetch }))], [1, 2, 3]);
});

test('an error reports the status and never leaks the key', async () => {
  const fetch = async () => ({ ok: false, status: 401, statusText: 'Unauthorized', text: async () => 'Access denied SECRET' });
  await assert.rejects(
    synthesizeAzure({ region: 'westeurope', key: 'SECRET', ssml, fetch }),
    (error) => /401/.test(error.message) && !error.message.includes('SECRET'),
  );
});
