// Where each narration starts, and the ffmpeg command that mixes narration + sound effects into the video.
import { HOOK_AT, NARRATION_LEAD } from './episode-timeline.js';

const round = (seconds) => Math.round(seconds * 1000) / 1000;

export function narrationPlacements(timeline) {
  return [
    { name: 'hook', at: HOOK_AT },
    ...timeline.chapters.map((c) => ({ name: c.id, at: round(c.start + (c.index === 0 ? timeline.intro.seconds : 0) + NARRATION_LEAD) })),
  ];
}

const STEREO = 'aformat=sample_rates=44100:channel_layouts=stereo';

/** Keeps the video stream untouched and adds one AAC track. The sound effects are lowered under the voice; the mix is normalised to about -16 LUFS. */
export function mixArgs({ video, sfx, voices, output }) {
  const delayed = voices.map((v, i) => {
    const ms = Math.round(v.at * 1000);
    return `[${i + 2}:a]${STEREO},adelay=${ms}|${ms}[v${i}]`;
  });
  const filter = [
    `[1:a]${STEREO},volume=0.5[s]`,
    ...delayed,
    `[s]${voices.map((_, i) => `[v${i}]`).join('')}amix=inputs=${voices.length + 1}:duration=first:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=44100[a]`,
  ].join(';');
  return [
    '-y', '-i', video, '-i', sfx, ...voices.flatMap((v) => ['-i', v.file]),
    '-filter_complex', filter, '-map', '0:v', '-map', '[a]',
    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', output,
  ];
}
