// An episode as a pure function of time: the 3D intro, then the code scene (typing, running, output).
import { DURATION as INTRO_SECONDS, BASE_HOOK_SECONDS, introDelay } from './timeline.js';

export { INTRO_SECONDS };
export const TYPING_CPS = 14; // characters typed per second
export const LINE_DELAY = 0.3; // delay between output lines
export const HOOK_AT = 0.3; // the hook line starts at this instant
export const NARRATION_LEAD = 0.4; // a chapter's narration starts this long after the chapter starts
const LEAD_IN = 0.6; // pause before typing starts
const RUN_DELAY = 0.6; // pause between the last typed character and the run
const HOLD = 2.5; // how long the result stays before the next step
const FADE = 0.4; // fade from the 3D intro to the code scene

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const outputLines = (expect) => (expect.error !== undefined ? [expect.error] : expect.stdout.split('\n'));

/** Seconds a code step occupies: lead-in, typing, run, output lines, hold. */
export const stepLength = (step) =>
  LEAD_IN + step.code.length / TYPING_CPS + RUN_DELAY + outputLines(step.expect).length * LINE_DELAY + HOLD;
export const stepsDuration = (steps) => steps.reduce((total, step) => total + stepLength(step), 0);

export function buildTimeline(episode) {
  const hookSeconds = episode.hookSeconds ?? BASE_HOOK_SECONDS;
  const delay = introDelay(hookSeconds);
  const introSeconds = INTRO_SECONDS + delay;
  const chapters = episode.chapters.map((c, index) => ({
    index, id: c.id, title: c.title, narration: c.narration, start: c.start,
    end: episode.chapters[index + 1]?.start ?? episode.durationSeconds,
  }));
  const steps = [];
  episode.chapters.forEach((chapter, chapterIndex) => {
    let cursor = chapter.start + (chapterIndex === 0 ? introSeconds : 0);
    for (const step of chapter.steps ?? []) {
      const lines = outputLines(step.expect);
      const typeStart = cursor + LEAD_IN;
      const typeEnd = typeStart + step.code.length / TYPING_CPS;
      const runAt = typeEnd + RUN_DELAY;
      const outputEnd = runAt + lines.length * LINE_DELAY;
      const end = outputEnd + HOLD;
      steps.push({ id: step.id, chapterIndex, code: step.code, filename: step.filename ?? 'main.py', isError: step.expect.error !== undefined, lines, typeStart, typeEnd, runAt, outputEnd, end });
      cursor = end;
    }
  });
  return { duration: episode.durationSeconds, intro: { seconds: introSeconds, delay, hook: episode.hook, hookSeconds }, chapters, steps };
}

/** Problems when the steps of a chapter need more time than the chapter lasts. */
export function scheduleErrors(timeline) {
  const errors = [];
  for (const chapter of timeline.chapters) {
    const mine = timeline.steps.filter((s) => s.chapterIndex === chapter.index);
    const needed = mine.length ? mine.at(-1).end - chapter.start : 0;
    if (mine.length && mine.at(-1).end > chapter.end) {
      errors.push(`Chapter "${chapter.id}" needs ${needed.toFixed(1)} s for its code steps but lasts ${(chapter.end - chapter.start).toFixed(1)} s`);
    }
  }
  return errors;
}

export function computeEpisodeFrame(timeline, time) {
  const t = clamp(time, 0, timeline.duration);
  const chapter = timeline.chapters.filter((c) => c.start <= t).at(-1);
  const step = timeline.steps.filter((s) => s.chapterIndex === chapter.index && s.typeStart - LEAD_IN <= t).at(-1);

  let code = { filename: 'main.py', typed: '', output: [], isError: false };
  if (step) {
    const typedCount = clamp(Math.floor((t - step.typeStart) * TYPING_CPS), 0, step.code.length);
    const shown = t >= step.runAt ? Math.min(step.lines.length, Math.floor((t - step.runAt) / LINE_DELAY) + 1) : 0;
    code = { filename: step.filename, typed: step.code.slice(0, typedCount), output: step.lines.slice(0, shown), isError: step.isError && shown > 0 };
  }
  const typing = step ? t < step.runAt : false;
  return {
    t,
    mode: t < timeline.intro.seconds ? 'intro' : 'code',
    introTime: Math.min(t, timeline.intro.seconds),
    introOptions: { delay: timeline.intro.delay, hook: timeline.intro.hook, hookSeconds: timeline.intro.hookSeconds },
    overlayOpacity: clamp((t - timeline.intro.seconds) / FADE, 0, 1),
    chapter: { index: chapter.index, id: chapter.id, title: chapter.title, count: timeline.chapters.length },
    narration: chapter.narration,
    code: { ...code, cursor: typing || Math.floor(t * 2) % 2 === 0 },
    chapters: timeline.chapters.map((c) => ({ title: c.title, from: c.start / timeline.duration, to: c.end / timeline.duration })),
    progress: t / timeline.duration,
  };
}
