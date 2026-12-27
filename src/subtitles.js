// SRT subtitles built from the narration and the measured length of its audio.
import { buildTimeline } from './episode-timeline.js';
import { narrationPlacements } from './mix.js';
import { plainNarration } from './narration.js';

const MAX_CUE = 84; // two lines of 42 characters

/** Cuts at sentence ends first, then between words when a sentence is too long. */
export function splitCues(text) {
  const cues = [];
  for (const sentence of text.split(/(?<=[.!?…])\s+(?=\p{Lu})/u)) {
    let cue = '';
    for (const word of sentence.split(' ')) {
      if (cue && `${cue} ${word}`.length > MAX_CUE) {
        cues.push(cue);
        cue = word;
      } else cue = cue ? `${cue} ${word}` : word;
    }
    cues.push(cue);
  }
  return cues;
}

const stamp = (seconds) => new Date(Math.round(seconds * 1000)).toISOString().slice(11, 23).replace('.', ',');

/** @param episode the re-timed episode; durations { hook, chapters: { [id]: seconds } } */
export function subtitlesSrt(episode, durations) {
  const texts = { hook: episode.hook, ...Object.fromEntries(episode.chapters.map((c) => [`chapter:${c.id}`, c.narration])) };
  const cues = narrationPlacements(buildTimeline(episode)).flatMap(({ name, at }, index) => {
    const parts = splitCues(plainNarration(texts[index === 0 ? 'hook' : `chapter:${name}`]));
    const total = parts.join('').length;
    const length = index === 0 ? durations.hook : durations.chapters[name];
    let from = at;
    return parts.map((part) => {
      const cue = { from, to: from + (length * part.length) / total, text: part };
      from = cue.to;
      return cue;
    });
  });
  return cues.map((c, i) => `${i + 1}\n${stamp(c.from)} --> ${stamp(c.to)}\n${c.text}\n`).join('\n');
}
