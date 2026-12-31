// An episode as a pure function of time: the 3D intro, then the code scene (typing, running, output, countdown).
import { answerLines } from './episode.js';
import { DURATION as INTRO_SECONDS, BASE_HOOK_SECONDS, introDelay } from './timeline.js';
import { editStrokes, textAt, TYPING_CPS } from './code-edit.js';
import { stepLayout, captionCues, captionAt } from './shorts-layout.js';

export { INTRO_SECONDS, TYPING_CPS };
export const LINE_DELAY = 0.3; // delay between output lines
export const ANSWER_PAUSE = 0.8; // a prompt waits this long before its answer is typed
export const HOOK_AT = 0.3; // the hook line starts at this instant
export const NARRATION_LEAD = 0.4; // a chapter's narration starts this long after the chapter starts
const SPEECH_CPS = 14; // characters spoken per second, used until the real audio is measured
export const INFINITE_SECONDS = 4; // an endless program runs this long on screen, then is stopped
const INFINITE_RATE = 20; // lines counted per second while it runs
const INFINITE_VISIBLE = 4; // lines shown before the counter takes over
const STOPPED = '■ Arrêt forcé (KeyboardInterrupt)';
const LEAD_IN = 0.6; // pause before typing starts
const EDIT_LEAD = 1.2; // longer before an edit: the old program is read once more
const RUN_DELAY = 0.6; // pause between the last typed character and the run
const HOLD = 2.5; // how long the result stays before the next step
const FADE = 0.4; // fade from the 3D intro to the code scene
const PAUSE_AFTER_SPEECH = 0.8; // silence between the narration and the countdown
const COUNTDOWN_LEAD = 0.4; // pause between "go" and the first typed character

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const outputLines = (expect) => {
  if (expect.infinite !== undefined) return [expect.infinite];
  const printed = expect.stdout === undefined ? [] : expect.stdout.split('\n');
  return expect.error === undefined ? printed : [...printed, expect.error];
};

// Heights in vmin, from the stylesheet of public/index.html: what is left of a 16:9 screen for code and output lines.
const CODE_LINE = 5.1;
const OUTPUT_LINE = 3.75;
const STACK_ROOM = 49.5;
const NORMAL_LINES = 10; // a longer program is shown in a smaller font (`.dense` in the stylesheet)

/** Code above output only works while both fit; otherwise they go side by side. */
const needsSideBySide = (code, outputLines) => code.split('\n').length * CODE_LINE + outputLines * OUTPUT_LINE > STACK_ROOM;

/** When each output line appears, and when the answer of each input() prompt is typed. */
function scheduleOutput(lines, stdin, runAt) {
  const rows = answerLines(lines, stdin);
  const answers = [];
  let cursor = runAt;
  const lineTimes = lines.map((line, index) => {
    const appearsAt = cursor;
    const text = stdin[rows.indexOf(index)];
    if (text !== undefined) {
      const start = appearsAt + ANSWER_PAUSE;
      cursor = start + text.length / TYPING_CPS;
      answers.push({ line: index, text, start, end: cursor });
    }
    cursor += LINE_DELAY;
    return appearsAt;
  });
  return { lineTimes, answers, outputEnd: cursor };
}

/** The output panel at time t: a prompt being answered ends with a cursor. */
function visibleOutput(step, t) {
  return step.lines.filter((_, i) => step.lineTimes[i] <= t).map((line, i) => {
    const answer = step.answers.find((a) => a.line === i);
    if (!answer || t >= answer.end) return line;
    const typed = clamp(Math.floor((t - answer.start) * TYPING_CPS), 0, answer.text.length);
    return `${line.slice(0, line.length - answer.text.length)}${answer.text.slice(0, typed)}█`;
  });
}

function endlessOutput(line, elapsed) {
  const count = Math.floor(elapsed * INFINITE_RATE) + 1;
  const shown = Array(Math.min(count, INFINITE_VISIBLE)).fill(line);
  if (count > INFINITE_VISIBLE) shown.push(`… déjà ${count} fois`);
  return shown;
}

export const estimateSpeechSeconds = (text) => text.length / SPEECH_CPS;
/** The measured narration length (set by retimeEpisode), or an estimate from the spoken text. */
export const chapterSpeechSeconds = (chapter) => chapter.narrationSeconds ?? estimateSpeechSeconds(chapter.spoken ?? chapter.narration);

/**
 * The program each `edit` step starts from: the code of the step before it, even from an earlier chapter.
 * @returns {Map<object, string>} by step
 */
export function editBases(chapters) {
  const steps = chapters.flatMap((chapter) => chapter.steps ?? []);
  return new Map(steps.flatMap((step, i) => (step.edit && i > 0 ? [[step, steps[i - 1].code]] : [])));
}

/**
 * Schedules the code steps of a chapter one after the other.
 * A step with a countdown waits until the narration has ended (`speechEnd`), counts down, and only then types the answer.
 * @param from where the steps may start; speechEnd: when the chapter's narration ends; bases: see editBases
 */
export function layoutSteps(steps, { from, speechEnd, bases = new Map() }) {
  let cursor = from;
  return steps.map((step) => {
    const lines = outputLines(step.expect);
    const countdown = step.countdown ?? 0;
    const countdownStart = countdown ? Math.max(cursor, speechEnd + PAUSE_AFTER_SPEECH) : null;
    const countdownEnd = countdown ? countdownStart + countdown : null;
    const windowStart = countdown ? countdownStart : cursor;
    const base = bases.get(step);
    const typeStart = countdown ? countdownEnd + COUNTDOWN_LEAD : cursor + (base === undefined ? LEAD_IN : EDIT_LEAD);
    const { strokes, duration } = editStrokes(base ?? '', step.code);
    const typeEnd = typeStart + duration;
    const runAt = typeEnd + RUN_DELAY;
    const stopAt = step.expect.infinite !== undefined ? runAt + INFINITE_SECONDS : null;
    const schedule = scheduleOutput(lines, step.stdin ?? [], runAt);
    const outputEnd = stopAt ?? schedule.outputEnd;
    const errorFrom = step.expect.error !== undefined ? lines.length - 1 : 0;
    const end = outputEnd + HOLD;
    cursor = end;
    return {
      id: step.id, code: step.code, filename: step.filename ?? 'main.py', isError: step.expect.error !== undefined, lines,
      countdown, countdownStart, countdownEnd, windowStart, typeStart, typeEnd, base, strokes, runAt, stopAt, outputEnd, end,
      errorFrom, lineTimes: schedule.lineTimes, answers: schedule.answers,
    };
  });
}

export function buildTimeline(episode) {
  const hookSeconds = episode.hookSeconds ?? BASE_HOOK_SECONDS;
  const delay = introDelay(hookSeconds);
  const introSeconds = INTRO_SECONDS + delay;
  const chapters = episode.chapters.map((c, index) => ({
    index, id: c.id, title: c.title, narration: c.narration, start: c.start,
    end: episode.chapters[index + 1]?.start ?? episode.durationSeconds,
    // A short shows the narration one caption at a time, so it needs to know when it is spoken.
    ...(episode.short && {
      cues: captionCues(c.narration),
      speechStart: c.start + (index === 0 ? introSeconds : 0) + NARRATION_LEAD,
      speechSeconds: chapterSpeechSeconds(c),
    }),
  }));
  const bases = editBases(episode.chapters);
  const steps = episode.chapters.flatMap((chapter, chapterIndex) => {
    const from = chapter.start + (chapterIndex === 0 ? introSeconds : 0);
    const speechEnd = from + NARRATION_LEAD + chapterSpeechSeconds(chapter);
    return layoutSteps(chapter.steps ?? [], { from, speechEnd, bases }).map((step) => {
      // While a program is edited, the editor is as tall as the longer of the two.
      const tallest = [step.code, step.base ?? ''].sort((a, b) => b.split('\n').length - a.split('\n').length)[0];
      const dense = tallest.split('\n').length > NORMAL_LINES;
      const layout = episode.short ? stepLayout({ code: step.code, base: step.base, lines: finalOutput(step) }) : null;
      return { ...step, chapterIndex, dense, layout, split: episode.format === '169' && (dense || needsSideBySide(tallest, step.lines.length)) };
    });
  });
  return { short: episode.short === true, duration: episode.durationSeconds, intro: { seconds: introSeconds, delay, hook: episode.hook, hookSeconds, topic: episode.intro?.caption }, chapters, steps };
}

/** What the output panel holds once the step is over. */
const finalOutput = (step) => (step.stopAt === null
  ? step.lines
  : [...endlessOutput(step.lines[0], step.stopAt - step.runAt), STOPPED]);

/** Problems when the steps of a chapter need more time than the chapter lasts. */
export function scheduleErrors(timeline) {
  const errors = [];
  for (const chapter of timeline.chapters) {
    const mine = timeline.steps.filter((s) => s.chapterIndex === chapter.index);
    if (mine.length && mine.at(-1).end > chapter.end) {
      errors.push(`Chapter "${chapter.id}" needs ${(mine.at(-1).end - chapter.start).toFixed(1)} s for its code steps but lasts ${(chapter.end - chapter.start).toFixed(1)} s`);
    }
  }
  return errors;
}

/** The editor and the output panel while `step` is the current one. */
function stepScreen(step, t) {
  const base = step.base ?? '';
  const { text, cursor } = textAt(base, step, t - step.typeStart);
  let output = visibleOutput(step, t);
  let isError = step.isError && output.length > step.errorFrom;
  if (step.stopAt !== null && t >= step.runAt) {
    isError = t >= step.stopAt;
    output = endlessOutput(step.lines[0], Math.min(t, step.stopAt) - step.runAt);
    if (isError) output.push(STOPPED);
  }
  return { filename: step.filename, typed: text, cursorAt: cursor, output, isError, errorFrom: step.errorFrom, split: step.split, dense: step.dense, layout: step.layout };
}

export function computeEpisodeFrame(timeline, time) {
  const t = clamp(time, 0, timeline.duration);
  const chapter = timeline.chapters.filter((c) => c.start <= t).at(-1);
  const at = timeline.steps.findLastIndex((s) => s.chapterIndex <= chapter.index && (s.chapterIndex < chapter.index || s.windowStart <= t));
  const current = timeline.steps[at]?.chapterIndex === chapter.index ? timeline.steps[at] : undefined;
  const next = timeline.steps[at + 1];
  // Before an edit starts, the program it changes is still there, with what it printed.
  const waiting = current && t < current.typeStart && current.base !== undefined ? current : undefined;
  const coming = !current && next?.chapterIndex === chapter.index && next.base !== undefined ? next : undefined;
  const editing = waiting ?? coming;

  let code = { filename: 'main.py', typed: '', cursorAt: 0, output: [], isError: false, errorFrom: 0, split: false, dense: false, layout: null };
  let countdown = null;
  if (editing) {
    const previous = timeline.steps[timeline.steps.indexOf(editing) - 1];
    code = stepScreen(previous, previous.end);
  } else if (current) code = stepScreen(current, t);
  if (current?.countdown && t >= current.countdownStart && t < current.countdownEnd) {
    countdown = {
      number: Math.ceil(current.countdownEnd - t - 1e-9), total: current.countdown,
      ...(timeline.short && { question: chapter.narration }), // the captions have moved on: the question is shown again
    };
  }
  const typing = current ? t < current.runAt : false;
  // A short: the code alone while it is typed, its output under it (or in its place) once it runs.
  let short = null;
  if (timeline.short) {
    const { codeSize, outputSize, outputOnly } = code.layout ?? stepLayout({ code: '', lines: [] });
    const textOnly = !timeline.steps.some((s) => s.chapterIndex === chapter.index); // nothing to type: a recap
    const showOutput = !textOnly && code.output.length > 0;
    const showCode = !textOnly && !(showOutput && outputOnly);
    short = { codeSize, outputSize, showOutput, showCode, textOnly, caption: textOnly ? chapter.narration : captionAt(chapter, t) };
  }
  return {
    short,
    t,
    mode: t < timeline.intro.seconds ? 'intro' : 'code',
    introTime: Math.min(t, timeline.intro.seconds),
    introOptions: {
      delay: timeline.intro.delay, hook: timeline.intro.hook, hookSeconds: timeline.intro.hookSeconds,
      ...(timeline.intro.topic && { topic: timeline.intro.topic }),
    },
    overlayOpacity: clamp((t - timeline.intro.seconds) / FADE, 0, 1),
    chapter: { index: chapter.index, id: chapter.id, title: chapter.title, count: timeline.chapters.length },
    narration: chapter.narration,
    code: { ...code, cursor: typing || Math.floor(t * 2) % 2 === 0 },
    countdown,
    chapters: timeline.chapters.map((c) => ({ title: c.title, from: c.start / timeline.duration, to: c.end / timeline.duration })),
    progress: t / timeline.duration,
  };
}
