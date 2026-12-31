// What a vertical frame shows, and how big. Pure: sizes are in vmin (1 % of the width), from the `.short` rules of public/index.html.
import { plainNarration } from './narration.js';

export const CODE_WIDTH = 89; // room for the characters of a line inside a panel
export const STAGE_HEIGHT = 87; // from under the caption to the part of the screen YouTube covers
const CHAR = 0.602; // width of a monospace character, in em
const CODE_LINE = 1.45; // line heights
const OUTPUT_LINE = 1.3;
const EDITOR_CHROME = 11; // tab and paddings
const OUTPUT_CHROME = 8; // label and paddings
const GAP = 2.5;
const CODE_MAX = 6;
const CODE_COMFORT = 4; // the code gives up size, down to this, to keep its output under it
const OUTPUT_MAX = 5.4;
const OUTPUT_MIN = 3.6;
const BALANCE = 0.8; // the output is not much smaller than the code
const CUE_MAX = 70; // about two lines of caption

const down = (value) => Math.floor(value * 10 + 1e-9) / 10;
const codeLines = (text) => text.split('\n');
/** Code and base together: the size must not change while a program is edited. */
const measure = ({ code, base = '' }) => ({
  rows: Math.max(codeLines(code).length, codeLines(base).length),
  columns: Math.max(...[...codeLines(code), ...codeLines(base)].map((l) => l.length)) + 1, // the cursor
});
const outputRows = (lines, size) => lines.reduce((n, line) => n + Math.max(1, Math.ceil((line.length * CHAR * size) / CODE_WIDTH)), 0);
const outputHeight = (lines, size) => OUTPUT_CHROME + outputRows(lines, size) * size * OUTPUT_LINE;
const editorHeight = (rows, size) => EDITOR_CHROME + rows * size * CODE_LINE;

/** Height of the code with its output under it. */
export const stackHeight = ({ codeSize, outputSize }, { code, base, lines }) =>
  editorHeight(measure({ code, base }).rows, codeSize) + GAP + outputHeight(lines, outputSize);

function largestOutput(lines, room) {
  for (let size = OUTPUT_MAX; size >= OUTPUT_MIN - 1e-9; size = down(size - 0.1)) {
    if (outputHeight(lines, size) <= room) return size;
  }
  return null;
}

/**
 * @param step code, base (the program being edited, if any) and the lines the output panel ends up with
 * @returns outputOnly: once it runs, the output takes the place of the code, because both would be too small
 */
export function stepLayout({ code, base, lines }) {
  const { rows, columns } = measure({ code, base });
  const widest = down(Math.min(CODE_MAX, CODE_WIDTH / (columns * CHAR), (STAGE_HEIGHT - EDITOR_CHROME) / (rows * CODE_LINE)));
  let fitting = null; // the largest code with a readable output, if no size gives a balanced pair
  for (let codeSize = widest; codeSize >= Math.min(widest, CODE_COMFORT) - 1e-9; codeSize = down(codeSize - 0.1)) {
    const outputSize = largestOutput(lines, STAGE_HEIGHT - editorHeight(rows, codeSize) - GAP);
    if (outputSize === null) continue;
    const layout = { codeSize, outputSize, outputOnly: false };
    if (outputSize >= Math.min(OUTPUT_MAX, codeSize * BALANCE) - 1e-9) return layout;
    fitting ??= layout;
  }
  if (fitting) return fitting;
  return { codeSize: widest, outputSize: largestOutput(lines, STAGE_HEIGHT) ?? OUTPUT_MIN, outputOnly: true };
}

/**
 * The narration cut into captions: at sentence ends, then at punctuation, then between words. Inline code is never cut.
 * The captions, joined by spaces, are the narration.
 */
export function captionCues(narration) {
  const length = (words) => plainNarration(words.join(' ')).length;
  const groups = (words, ends) => words.reduce((all, word, i) => {
    if (i === 0 || ends(words[i - 1], word)) all.push([]);
    all.at(-1).push(word);
    return all;
  }, []);
  const pack = (parts) => parts.reduce((all, part) => {
    if (all.length && length([...all.at(-1), ...part]) <= CUE_MAX) all.at(-1).push(...part);
    else all.push([...part]);
    return all;
  }, []);
  const words = narration.match(/(`[^`]*`|[^\s`])+/g) ?? [];
  return groups(words, (before, word) => /[.!?…]$/.test(before) && /^[\p{Lu}`]/u.test(word)).flatMap((sentence) => {
    if (length(sentence) <= CUE_MAX) return [sentence.join(' ')];
    const clauses = groups(sentence, (before) => /[,:;]$/.test(before))
      .flatMap((clause) => (length(clause) <= CUE_MAX ? [clause] : pack(clause.map((word) => [word]))));
    return pack(clauses).map((cue) => cue.join(' '));
  });
}

/** The caption being spoken at time t: each one lasts its share of the speech. */
export function captionAt({ cues, speechStart, speechSeconds }, t) {
  const total = cues.reduce((n, cue) => n + plainNarration(cue).length, 0);
  let end = speechStart;
  for (const cue of cues) {
    end += (speechSeconds * plainNarration(cue).length) / total;
    if (t < end) return cue;
  }
  return cues.at(-1);
}
