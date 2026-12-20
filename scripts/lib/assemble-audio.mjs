// Builds the sound effects track, then mixes it (and the narration, if any) into the silent video.
import path from 'node:path';
import { writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { buildTimeline } from '../../src/episode-timeline.js';
import { audioEvents } from '../../src/audio-events.js';
import { renderSfx } from '../../src/sfx.js';
import { encodeWav } from '../../src/wav.js';
import { narrationPlacements, mixArgs } from '../../src/mix.js';
import { ffmpegFailure } from '../../src/render-plan.js';

const SAMPLE_RATE = 44100;

/** @param episode the (already re-timed) episode; voiceDir optional folder with hook.wav and <chapter-id>.wav */
export async function assembleAudio({ episode, voiceDir, silentVideo, outDir, output }) {
  const timeline = buildTimeline(episode);
  const sfxPath = path.join(outDir, 'sfx.wav');
  await writeFile(sfxPath, encodeWav(renderSfx(audioEvents(timeline), { duration: timeline.duration, sampleRate: SAMPLE_RATE }), SAMPLE_RATE));
  const voices = voiceDir
    ? narrationPlacements(timeline).map((p) => ({ file: path.join(voiceDir, `${p.name}.wav`), at: p.at }))
    : [];
  const result = spawnSync('ffmpeg', mixArgs({ video: silentVideo, sfx: sfxPath, voices, output }), { stdio: 'inherit' });
  const problem = ffmpegFailure(result);
  if (problem) throw new Error(`Audio mix failed: ${problem}`);
  return { voices: voices.length, duration: timeline.duration };
}
