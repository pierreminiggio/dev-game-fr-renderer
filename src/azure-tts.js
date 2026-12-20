// Azure AI Speech text-to-speech over REST. `fetch` is injected so it can be tested without the network.
export function azureRequest({ region, key, ssml }) {
  if (!/^[a-z0-9-]+$/.test(region)) throw new Error('Invalid Azure region');
  return {
    url: `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`,
    options: {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': key,
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': 'riff-24khz-16bit-mono-pcm',
        'User-Agent': 'dev-game-fr-renderer',
      },
      body: ssml,
    },
  };
}

/** @returns {Promise<Buffer>} a 24 kHz 16-bit mono WAV file */
export async function synthesizeAzure({ region, key, ssml, fetch = globalThis.fetch }) {
  const { url, options } = azureRequest({ region, key, ssml });
  const response = await fetch(url, options);
  if (!response.ok) {
    const detail = (await response.text()).replaceAll(key, '***').slice(0, 200);
    throw new Error(`Azure speech request failed: ${response.status} ${response.statusText} ${detail}`.trim());
  }
  return Buffer.from(await response.arrayBuffer());
}
