// Re-times an episode so that every chapter lasts long enough for its narration (measured on the real audio).
import { INTRO_SECONDS, NARRATION_LEAD, chapterSpeechSeconds, layoutSteps, editBases } from './episode-timeline.js';
import { introDelay } from './timeline.js';

const CHAPTER_PAD = 0.8; // pause after the narration of a chapter
const MIN_CHAPTER = 10; // YouTube: a chapter lasts at least 10 seconds
const up = (seconds) => Math.ceil(seconds * 10 - 1e-9) / 10;

/**
 * @param episode the episode as written (its chapter starts are only a fallback)
 * @param durations { hook: seconds, chapters: { [chapterId]: seconds } } measured on the narration audio
 * @returns a new episode: chapter starts, durationSeconds and hookSeconds follow the audio
 */
export function retimeEpisode(episode, durations) {
  const intro = INTRO_SECONDS + introDelay(durations.hook);
  const bases = editBases(episode.chapters);
  let start = 0;
  const chapters = episode.chapters.map((chapter, index) => {
    const offset = index === 0 ? intro : 0;
    const speech = durations.chapters[chapter.id];
    // Steps with a countdown wait for the narration to end, so the layout needs the real narration length.
    const speechEnd = offset + NARRATION_LEAD + (speech ?? chapterSpeechSeconds(chapter));
    const stepsEnd = layoutSteps(chapter.steps ?? [], { from: offset, speechEnd, bases }).at(-1)?.end ?? 0;
    const needed = Math.max(MIN_CHAPTER, stepsEnd, speech === undefined ? 0 : speechEnd + CHAPTER_PAD);
    const retimed = { ...chapter, start: Math.round(start * 10) / 10, ...(speech === undefined ? {} : { narrationSeconds: speech }) };
    start += up(needed);
    return retimed;
  });
  return { ...episode, chapters, hookSeconds: durations.hook, durationSeconds: Math.round(start * 10) / 10 };
}
