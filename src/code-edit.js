// How the editor goes from one program to the next: the cursor moves to each change, deletes, then types.
// Pure: an edit is a list of keystrokes, each with the text and the cursor position it leaves behind.
export const TYPING_CPS = 14; // characters typed per second
export const DELETE_CPS = 28; // characters deleted per second
export const MOVE_SECONDS = 0.5; // the cursor is seen arriving before it changes anything

const PAIR_THRESHOLD = 0.5; // two lines this similar are the same line, edited
const SHORT_GAP = 3; // unchanged characters between two changes that are not worth moving the cursor for

/** Weighted longest common subsequence: @returns matched index pairs, in order. */
function align(a, b, score) {
  const best = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  const scores = a.map((x) => b.map((y) => score(x, y)));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      best[i][j] = Math.max(best[i + 1][j], best[i][j + 1], scores[i][j] > 0 ? scores[i][j] + best[i + 1][j + 1] : 0);
    }
  }
  const pairs = [];
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (scores[i][j] > 0 && best[i][j] === scores[i][j] + best[i + 1][j + 1]) pairs.push([i++, j++]);
    else if (best[i][j] === best[i][j + 1]) j++; // on a tie the earlier old item is kept
    else i++;
  }
  return pairs;
}

function similarity(a, b) {
  const [x, y] = [a.trim(), b.trim()];
  if (x === y) return x === '' ? 0.6 : 1 + x.length / 1000; // indentation aside, the very same line
  const common = align([...x], [...y], (c, d) => (c === d ? 1 : 0)).length;
  const ratio = (2 * common) / (x.length + y.length);
  return ratio >= PAIR_THRESHOLD ? ratio : 0;
}

const tokens = (text) => text.match(/[\p{L}\p{N}_]+|\s+|./gsu) ?? [];

/** Changes inside one line, as {start, end, insert} in the coordinates of the old line. */
function lineChanges(from, to) {
  const [a, b] = [tokens(from), tokens(to)];
  const offsets = (list) => list.reduce((sum, token) => [...sum, sum.at(-1) + token.length], [0]);
  const [oa, ob] = [offsets(a), offsets(b)];
  const same = align(a, b, (x, y) => (x === y ? x.length : 0));
  const changes = [];
  let [i, j] = [0, 0];
  for (const [mi, mj] of [...same, [a.length, b.length]]) {
    if (mi > i || mj > j) {
      const change = { start: oa[i], end: oa[mi], from: ob[j], to: ob[mj] };
      const previous = changes.at(-1);
      if (previous && change.start - previous.end < SHORT_GAP) Object.assign(previous, { end: change.end, to: change.to });
      else changes.push(change);
    }
    [i, j] = [mi + 1, mj + 1];
  }
  return changes.map((c) => ({ start: c.start, end: c.end, insert: to.slice(c.from, c.to) }));
}

/** All the changes from one program to the next, top to bottom, in the coordinates of the old one. */
function changes(from, to) {
  // Every line, the last included, ends with "\n": whole lines can then be inserted and removed alike.
  const [a, b] = [from.split('\n'), to.split('\n')];
  const offsets = a.reduce((sum, line) => [...sum, sum.at(-1) + line.length + 1], [0]);
  const found = [];
  const add = (start, end, insert) => {
    const previous = found.at(-1);
    if (previous && previous.end === start) Object.assign(previous, { end, insert: previous.insert + insert });
    else found.push({ start, end, insert });
  };
  let [i, j] = [0, 0];
  for (const [mi, mj] of [...align(a, b, similarity), [a.length, b.length]]) {
    const inserted = b.slice(j, mj).map((line) => `${line}\n`).join('');
    if (mi > i || inserted) add(offsets[i], offsets[mi], inserted);
    if (mi < a.length) for (const c of lineChanges(a[mi], b[mj])) add(offsets[mi] + c.start, offsets[mi] + c.end, c.insert);
    [i, j] = [mi + 1, mj + 1];
  }
  // The final "\n" is not on screen: a change that reaches it takes the "\n" before it instead.
  const tail = found.at(-1);
  if (tail && tail.end === from.length + 1) {
    const insert = tail.insert.replace(/\n$/, '');
    if (tail.start > 0) Object.assign(tail, { start: tail.start - 1, end: tail.end - 1, insert: tail.insert ? `\n${insert}` : '' });
    else Object.assign(tail, { end: from.length, insert });
  }
  return found;
}

/** Removes what both sides of a change share, so that nothing is deleted only to be typed again. */
function trim(from, { start, end, insert }) {
  let head = 0;
  while (head < end - start && head < insert.length && from[start + head] === insert[head]) head++;
  let tail = 0;
  while (tail < end - start - head && tail < insert.length - head && from[end - 1 - tail] === insert[insert.length - 1 - tail]) tail++;
  const change = { start: start + head, end: end - tail, insert: insert.slice(head, insert.length - tail) };
  return change.insert === '' ? wholeLines(from, change) : change;
}

/**
 * The same deletion can often be written at several places ("a\n" or "\na" in a repeated program): the one that starts
 * at the end of a line is backspaced without leaving two half lines side by side.
 */
function wholeLines(from, { start, end, insert }) {
  let [s, e] = [start, end];
  while (s > 0 && from[s - 1] === from[e - 1]) { s--; e--; }
  for (; ; s++, e++) {
    if (from[s] === '\n') return { start: s, end: e, insert };
    if (e >= from.length || from[s] !== from[e]) return { start, end, insert };
  }
}

/**
 * @returns {{duration:number, strokes:{at:number, done:number, kind:'move'|'delete'|'type', char:string, text:string, cursor:number}[]}}
 *   `at` is when the key is heard, `done` when its effect is seen, in seconds from the start of the edit.
 */
export function editStrokes(from, to) {
  const strokes = [];
  let text = from;
  let time = 0;
  let cursor = from.length;
  let shift = 0;
  const stroke = (kind, char, seconds) => {
    strokes.push({ at: time, done: time + seconds, kind, char, text, cursor });
    time += seconds;
  };
  for (const change of from === '' ? [{ start: 0, end: 0, insert: to }] : changes(from, to).map((c) => trim(from, c))) {
    const start = change.start + shift;
    let end = change.end + shift;
    if (start === end && change.insert === '') continue;
    if (cursor !== end) {
      cursor = end;
      stroke('move', '', MOVE_SECONDS);
    }
    while (end > start) {
      const char = text[end - 1];
      text = text.slice(0, end - 1) + text.slice(end);
      cursor = --end;
      stroke('delete', char, 1 / DELETE_CPS);
    }
    for (const char of change.insert) {
      text = text.slice(0, cursor) + char + text.slice(cursor);
      cursor += char.length;
      stroke('type', char, 1 / TYPING_CPS);
    }
    shift += change.insert.length - (change.end - change.start);
  }
  return { duration: time, strokes };
}

/** The editor `elapsed` seconds into the edit. */
export function textAt(from, { strokes }, elapsed) {
  let state = { text: from, cursor: from.length };
  for (const s of strokes) {
    // A move shows at once (the cursor jumps, then waits); a key shows when it has been pressed.
    if ((s.kind === 'move' ? s.at : s.done) > elapsed + 1e-9) break;
    state = { text: s.text, cursor: s.cursor };
  }
  return state;
}
