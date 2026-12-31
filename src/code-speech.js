// How inline code is read aloud in a French narration (Python code).
//  - built-in names and keywords are English; names invented by the author (French) stay French
//  - range(a, b) is "range de a à b"; any other call is "name de arg virgule arg" (every comma between parameters is said)
import { KEYWORDS, BUILTINS } from './python-highlight.js';

const EXCEPTIONS = new Set(['IndentationError', 'IndexError', 'NameError', 'SyntaxError', 'TypeError', 'ValueError',
  'FileNotFoundError', 'KeyError', 'ZeroDivisionError', 'AssertionError']);
// English names that are neither keywords nor built-ins: methods, modules and what they contain.
const METHODS = new Set([
  'upper', 'lower', 'strip', 'append', 'items', 'values', 'sort', 'remove', 'insert', 'pop', 'split', 'join',
  'replace', 'add', 'get', 'read', 'write', 'splitlines', 'math', 'sqrt', 'ceil', 'floor', 'pi',
  'random', 'seed', 'randint', 'choice', 'shuffle', 'sample', 'json', 'dump', 'load', 'dumps', 'loads', 'string',
  'digits', 'key', 'csv', 'reader', 'writer', 'writerow', 'writerows', 'DictReader', 'datetime', 'date', 'timedelta',
  'days', 'year', 'ascii_letters', 'ascii_lowercase', 'writerows', 'count', 'find', 'startswith', 'endswith', 'title', 'self', 're', 'search', 'findall', 'sub', 'group',
  'pathlib', 'Path', 'glob', 'suffix', 'mkdir', 'rename', 'exists', 'name', 'collections', 'Counter', 'most',
  'common', 'iterdir', 'is_file', 'as_posix', 'resolve', 'isdigit', 'isupper', 'write_text', 'read_text', 'Exception', 'parent', 'touch', 'stem', 'most_common', 'fullmatch', 'sleep', 'token_hex', 'secrets', 'sqlite3', 'connect', 'execute', 'fetchall', 'commit', 'html', 'keys', 'time', 'strftime',
]);
const isNative = (word) => /^__\w+__$/.test(word) || KEYWORDS.has(word) || BUILTINS.has(word) || EXCEPTIONS.has(word) || METHODS.has(word);
/** IndentationError -> "Indentation Error", afficher_bonjour -> "afficher bonjour" */
export const words = (name) => name.replace(/^__(\w+)__$/, '$1').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ');
const en = (text) => ({ text, lang: 'en' });
const fr = (text) => ({ text, lang: 'fr' });

/** Joins neighbouring segments of the same language and drops empty ones. */
export function mergeSegments(segments) {
  const out = [];
  for (const segment of segments) {
    if (segment.text === '') continue;
    const last = out.at(-1);
    if (last && last.lang === segment.lang) last.text += segment.text;
    else out.push({ ...segment });
  }
  return out;
}

function splitArgs(source) {
  const args = [];
  let depth = 0;
  let quote = null;
  let current = '';
  for (const char of source) {
    if (quote) {
      current += char;
      if (char === quote) quote = null;
    } else if (char === '"' || char === "'") {
      quote = char;
      current += char;
    } else if (char === ',' && depth === 0) {
      args.push(current.trim());
      current = '';
    } else {
      if ('([{'.includes(char)) depth++;
      if (')]}'.includes(char)) depth--;
      current += char;
    }
  }
  if (current.trim() !== '') args.push(current.trim());
  return args;
}

function callSegments(name, args) {
  const head = isNative(name) ? en(words(name)) : fr(words(name));
  if (args.length === 0) return [head];
  const spoken = args.map((arg) => speakCode(arg));
  if (name === 'range' && args.length <= 3) {
    const [a, b, c] = spoken;
    if (!b) return [head, fr(' de '), ...a];
    if (!c) return [head, fr(' de '), ...a, fr(' à '), ...b];
    return [head, fr(' de '), ...a, fr(' à '), ...b, fr(' par pas de '), ...c];
  }
  return [head, fr(' de '), ...spoken.flatMap((arg, i) => (i === 0 ? arg : [fr(' virgule '), ...arg]))];
}

// `=` and `==` must sound different. Longer operators come first in TOKEN.
const OPERATORS = {
  '==': 'double égal', '!=': 'différent de', '<=': 'inférieur ou égal à', '>=': 'supérieur ou égal à',
  '**': 'puissance', '//': 'division entière par', '<': 'inférieur à', '>': 'supérieur à', '=': 'égal',
  '+': 'plus', '-': 'moins', '*': 'fois', '/': 'divisé par', '%': 'modulo',
};
const TOKEN = /f"[^"]*"|f'[^']*'|\{\}|\[\]|\[|(?<=[\[\d]):|:(?=\d)|\.(?=[\p{L}_])|[\p{L}_][\p{L}\p{N}_]*|\d+(?:\.\d+)?|"[^"]*"|'[^']*'|,|==|!=|<=|>=|\*\*|\/\/|[<>=+\-*\/%]/gu;

// f"Salut {prenom}" is "f Salut accolades prenom": what is between braces is code, the rest is text.
const fStringSegments = (body) => [
  fr('f '),
  ...body.split(/\{([^{}]*)\}/).flatMap((piece, i) => (i % 2 ? [fr('accolades '), ...speakCode(piece)] : [fr(piece)])),
];

function tokenSegments(source) {
  const parts = [];
  for (const [token] of source.matchAll(TOKEN)) {
    if (token === ',') parts.push(fr('virgule'));
    else if (Object.hasOwn(OPERATORS, token)) parts.push(fr(OPERATORS[token]));
    else if (token === '.') parts.push(fr('point'));
    else if (token === ':') parts.push(fr('deux points'));
    else if (token === '{}') parts.push(fr('accolades'));
    else if (token === '[]') parts.push(fr('crochets'));
    else if (token === '[') parts.push(fr('crochet'));
    else if (/^f["']/.test(token)) parts.push(...fStringSegments(token.slice(2, -1)));
    else if (/^["']/.test(token)) parts.push(fr(token.slice(1, -1)));
    else if (/^\d/.test(token)) parts.push(fr(token));
    else parts.push(isNative(token) ? en(words(token)) : fr(words(token)));
    parts.push(fr(' '));
  }
  const merged = mergeSegments(parts);
  const last = merged.at(-1);
  if (last) last.text = last.text.trimEnd();
  return mergeSegments(merged);
}

/** @returns {{text:string, lang:'fr'|'en'}[]} */
export function speakCode(code) {
  const source = code.trim();
  const call = /^([\p{L}_][\p{L}\p{N}_]*)\((.*)\)$/su.exec(source);
  return mergeSegments(call ? callSegments(call[1], splitArgs(call[2])) : tokenSegments(source));
}
