// Episode data: validation, the code snippets to check, and the YouTube chapter list. Pure, no I/O.
import { splitNarration } from './narration.js';
import { SCREEN_LIMITS, screenOutput } from './screen.js';

const FORMATS = ['916', '169'];
const MIN_CHAPTER_SECONDS = 10;
const EPSILON = 1e-6; // chapter times are decimals: tolerate floating-point noise

const isText = (v) => typeof v === 'string' && v.trim() !== '';
const stepsOf = (chapter) => chapter.steps ?? [];
const listsNumbersWithCommas = (text) => /\d\s*,\s*\d/.test(text.replace(/`[^`]*`/g, '')); // code between backticks may contain commas

export function validateEpisode(ep) {
  const errors = [];
  if (!isText(ep.id) || !/^[a-z0-9-]+$/.test(ep.id)) errors.push('id is required (lowercase letters, digits and dashes)');
  if (!isText(ep.title)) errors.push('title is required');
  if (!isText(ep.hook)) errors.push('hook is required');
  if (ep.ready !== undefined && typeof ep.ready !== 'boolean') errors.push('ready must be true or false');
  if (!FORMATS.includes(ep.format)) errors.push('format must be 916 or 169');
  if (ep.terms !== undefined && !(Array.isArray(ep.terms) && ep.terms.every(isText))) errors.push('terms must be a list of words');
  if (ep.intro !== undefined) errors.push(...introErrors(ep.intro));
  const duration = ep.durationSeconds;
  if (!(duration > 0 && duration < 3600)) errors.push('durationSeconds must be between 0 and 3600');

  const chapters = Array.isArray(ep.chapters) ? ep.chapters : [];
  if (chapters.length < 3) errors.push('An episode needs at least 3 chapters (YouTube chapters)');
  if (chapters.length > 0 && chapters[0].start !== 0) errors.push('The first chapter must start at 0 (YouTube requires 0:00)');

  chapters.forEach((chapter, i) => {
    const name = chapter.id ?? `#${i + 1}`;
    // What is said about a piece of code must be said while that code is on screen.
    const shown = stepsOf(chapter).map((step) => String(step.code ?? '').replace(/\s+/g, ''));
    for (const part of splitNarration(String(chapter.narration ?? ''))) {
      if (part.type === 'code' && part.text.includes('(') && !shown.some((code) => code.includes(part.text.replace(/\s+/g, '')))) {
        errors.push(`Chapter "${name}" talks about \`${part.text}\` but none of its code steps shows it`);
      }
    }
    if (!isText(chapter.id)) errors.push(`Chapter #${i + 1} needs an id`);
    if (!isText(chapter.title)) errors.push(`Chapter "${name}" needs a title`);
    if (!isText(chapter.narration)) errors.push(`Chapter "${name}" needs a narration`);
    if ([chapter.narration, chapter.spoken].some((t) => typeof t === 'string' && listsNumbersWithCommas(t))) {
      errors.push(`Chapter "${name}" lists numbers with commas: say "puis" between outputs (0, puis 1, puis 2)`);
    }
    if (i === 0) return;
    const previous = chapters[i - 1].start;
    if (chapter.start <= previous) errors.push(`Chapters must be in increasing order ("${name}")`);
    else if (chapter.start - previous < MIN_CHAPTER_SECONDS - EPSILON) {
      errors.push(`Chapter "${chapters[i - 1].id}" must last at least 10 seconds (next starts ${chapter.start - previous} s later)`);
    }
  });
  const last = chapters.at(-1);
  if (last && duration - last.start < MIN_CHAPTER_SECONDS - EPSILON) {
    errors.push(`Chapter "${last.id}" must start at least 10 seconds before the video duration`);
  }

  const seen = new Set();
  let file; // of the previous step
  for (const chapter of chapters) {
    for (const step of stepsOf(chapter)) {
      if (seen.has(step.id)) errors.push(`Duplicate step id "${step.id}"`);
      seen.add(step.id);
      if (!isText(step.code)) errors.push(`Step "${step.id}" needs code`);
      if (step.countdown !== undefined && !(Number.isInteger(step.countdown) && step.countdown >= 1 && step.countdown <= 10)) {
        errors.push(`Step "${step.id}" countdown must be a whole number of seconds from 1 to 10`);
      }
      const expect = step.expect ?? {};
      const given = ['stdout', 'error', 'infinite'].filter((k) => expect[k] !== undefined);
      // With typed answers, `stdout` may describe the dialogue that happens before the expected `error`.
      const dialogue = step.stdin !== undefined && given.join() === 'stdout,error';
      if (!(given.length === 1 || dialogue) || !given.every((k) => typeof expect[k] === 'string')) {
        errors.push(`Step "${step.id}" needs exactly one of stdout or error (or infinite) in expect`);
      }
      errors.push(...stdinErrors(step));
      const filename = step.filename ?? 'main.py';
      if (step.edit !== undefined && typeof step.edit !== 'boolean') errors.push(`Step "${step.id}" edit must be true or false`);
      else if (step.edit && file === undefined) errors.push(`Step "${step.id}" has no previous program to edit`);
      else if (step.edit && file !== filename) errors.push(`Step "${step.id}" cannot edit a program from another file`);
      file = filename;
      if (expect.infinite !== undefined && !(isText(expect.infinite) && !expect.infinite.includes('\n'))) {
        errors.push(`Step "${step.id}" infinite must be the single line that is printed forever`);
      }
    }
  }
  return errors;
}

/**
 * Where each typed answer shows in the expected output: the next line that ends with it.
 * @returns {number[]} one line index per answer, -1 when no line shows it
 */
export function answerLines(lines, answers) {
  let from = 0;
  return answers.map((answer) => {
    const index = lines.findIndex((line, i) => i >= from && line.endsWith(answer));
    if (index >= 0) from = index + 1;
    return index;
  });
}

function stdinErrors({ id, stdin, expect = {} }) {
  if (stdin === undefined) return [];
  if (!(Array.isArray(stdin) && stdin.length > 0 && stdin.every((a) => isText(a) && !a.includes('\n')))) {
    return [`Step "${id}" stdin must be a list of typed answers, one line each`];
  }
  if (typeof expect.stdout !== 'string' || answerLines(expect.stdout.split('\n'), stdin).includes(-1)) {
    return [`Step "${id}" stdout must show each typed answer at the end of its prompt line`];
  }
  return [];
}

function introErrors({ caption, filename, code, stdout }) {
  if (![caption, filename, code, stdout].every(isText)) return ['intro needs a caption, a filename, code and its stdout'];
  const lines = code.split('\n');
  const { codeLines, codeColumns, outputColumns } = SCREEN_LIMITS;
  const fits = lines.length <= codeLines && lines.every((l) => l.length <= codeColumns) && screenOutput(stdout).length <= outputColumns;
  return fits ? [] : [`intro code must fit the monitor: ${codeLines} lines of ${codeColumns} characters, output ${outputColumns}`];
}

const introSnippets = ({ intro }) =>
  intro ? [{ chapterId: 'intro', id: 'intro', code: intro.code, expect: { stdout: intro.stdout }, ...(intro.stdin && { stdin: intro.stdin }) }] : [];

/** Every code snippet of the episode, in video order. */
export const collectSnippets = (ep) => [...introSnippets(ep), ...ep.chapters.flatMap((chapter) =>
    stepsOf(chapter).map((step) => ({ chapterId: chapter.id, id: step.id, code: step.code, expect: step.expect, ...(step.stdin && { stdin: step.stdin }) })),
  )];

// A piped input() does not echo what is typed: this does, so that the output reads like a terminal.
const ECHOING_RUNNER = `
import builtins, sys
ask = builtins.input
def echoing_input(prompt=''):
    answer = ask(prompt)
    print(answer)
    return answer
builtins.input = echoing_input
exec(compile(sys.argv[1], 'main.py', 'exec'), {'__name__': '__main__', '__builtins__': builtins})
`;

/** How to run a snippet: -u (unbuffered) keeps the lines printed before an endless program is killed. */
export const pythonRun = ({ code, stdin = [] }) => ({
  args: ['-I', '-u', '-c', ECHOING_RUNNER, code],
  input: stdin.map((answer) => `${answer}\n`).join(''),
});

const normalize = (s) => s.replace(/\r\n/g, '\n').trimEnd();

/**
 * Compares what Python did with what the episode promises.
 * @param result the shape returned by child_process.spawnSync
 * @returns {string|null} a human-readable problem, or null when the snippet behaves as expected
 */
export function compareOutput(snippet, result) {
  const id = snippet.id;
  if (snippet.expect.infinite !== undefined) return compareEndless(snippet, result);
  if (result.error) return `Step "${id}": could not run Python (${result.error.message})`;
  const stderr = (result.stderr ?? '').trim();
  const { stdout, error } = snippet.expect;
  if (error !== undefined) {
    if (result.status === 0) return `Step "${id}": expected an error containing "${error}" but the code ran without error`;
    if (!stderr.includes(error)) return `Step "${id}": expected "${error}" but got: ${stderr.split('\n').at(-1)}`;
    if (stdout === undefined) return null;
  } else if (result.status !== 0) return `Step "${id}" crashed (exit ${result.status}): ${stderr}`;
  const got = normalize(result.stdout ?? '');
  if (got !== normalize(stdout)) return `Step "${id}": expected output\n${normalize(stdout)}\nbut got\n${got}`;
  return null;
}

// Python is killed by the timeout (or by the output limit): that is the expected outcome.
function compareEndless({ id, expect }, result) {
  if (!['ETIMEDOUT', 'ENOBUFS'].includes(result.error?.code)) return `Step "${id}": the code should never end, but it did`;
  const complete = (result.stdout ?? '').replace(/\r\n/g, '\n').split('\n').slice(0, -1); // the last piece may be cut
  if (complete.length >= 2 && complete.every((line) => line === expect.infinite)) return null;
  return `Step "${id}": expected it to only print "${expect.infinite}" forever`;
}

const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** The chapter list to paste in the YouTube description. */
export const chapterMarkers = (ep) => ep.chapters.map((c) => `${clock(c.start)} ${c.title}`).join('\n');
