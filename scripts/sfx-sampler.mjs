// Writes out/sfx-sampler.wav: one of each sound effect, to listen to the palette.
import { mkdirSync, writeFileSync } from 'node:fs';
import { renderSfx, samplerEvents } from '../src/sfx.js';
import { encodeWav } from '../src/wav.js';

const events = samplerEvents();
const duration = events.at(-1).time + 1.5;
mkdirSync('out', { recursive: true });
writeFileSync('out/sfx-sampler.wav', encodeWav(renderSfx(events, { duration, sampleRate: 44100 }), 44100));
console.log(`Wrote out/sfx-sampler.wav (${duration.toFixed(1)} s)`);
