// Turns narration text into SSML for a multilingual French voice:
//  - programming words (and the inline code between backticks) are pronounced in American English,
//    with a short pause around them so that they are not swallowed
//  - everything else is tagged as French: left alone, the voice sometimes switches to English ("Bravo")
//  - the language name "Python" is deliberately not in the list: it is pronounced in French
//  - French words that the voice would read as English are respelled for the voice only (RESPELLINGS)
import { splitNarration } from './narration.js';
import { speakCode, mergeSegments, words } from './code-speech.js';

export const ACCENT = 'en-US';
export const FRENCH = 'fr-FR';
export const PAUSE_BEFORE_MS = 60;
export const PAUSE_AFTER_MS = 60;

// `range` and `import` are not listed: they are also French words ("on la range dans une variable"),
// so they are read as code only when written between backticks.
export const DEFAULT_TERMS = [
  'for', 'while', 'if', 'elif', 'else', 'print', 'input', 'list', 'string', 'int', 'float',
  'return', 'def', 'True', 'False', 'None', 'IndentationError', 'IndexError', 'NameError', 'SyntaxError', 'TypeError',
  'try', 'except', 'KeyError', 'FileNotFoundError', 'ZeroDivisionError',
];

export const episodeTerms = (episode) => [...new Set([...DEFAULT_TERMS, ...(episode.terms ?? [])])];

// French words the multilingual voice mistakes for English ones, with a French spelling that sounds the same.
// Only the voice gets the respelling: subtitles and on-screen text keep the real word.
const RESPELLINGS = { ranger: 'rangé' };
const respellPattern = new RegExp(`(?<![\\p{L}\\p{N}_])(${Object.keys(RESPELLINGS).join('|')})(?![\\p{L}\\p{N}_])`, 'giu');

const escapeXml = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function proseSegments(text, terms) {
  if (!terms.length) return [{ text, lang: 'fr' }];
  const names = [...terms].sort((a, b) => b.length - a.length).map(escapeRegExp);
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}_])(${names.join('|')})(?![\\p{L}\\p{N}_])`, 'gu');
  const segments = [];
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    segments.push({ text: text.slice(last, match.index), lang: 'fr' }, { text: words(match[0]), lang: 'en' });
    last = match.index + match[0].length;
  }
  segments.push({ text: text.slice(last), lang: 'fr' });
  return segments;
}

/** @returns {{text:string, lang:'fr'|'en'}[]} */
export function speechSegments(text, { terms }) {
  return mergeSegments(
    splitNarration(text).flatMap((part) => (part.type === 'code' ? speakCode(part.text) : proseSegments(part.text, terms))),
  );
}

// Untagged text leaves the language to the voice, which takes some French words for English ones.
const frenchSegment = (text) => (/\p{L}/u.test(text) ? `<lang xml:lang="${FRENCH}">${french(text)}</lang>` : french(text));

const english = (text) =>
  `<break time="${PAUSE_BEFORE_MS}ms"/><lang xml:lang="${ACCENT}">${escapeXml(text)}</lang><break time="${PAUSE_AFTER_MS}ms"/>`;

function french(text) {
  return escapeXml(text).replace(respellPattern, (word) => {
    const said = RESPELLINGS[word.toLowerCase()];
    const capital = word[0] !== word[0].toLowerCase();
    return `<sub alias="${capital ? said[0].toUpperCase() + said.slice(1) : said}">${word}</sub>`;
  });
}

export function toSsml(text, { voice, terms }) {
  const body = speechSegments(text, { terms }).map((s) => (s.lang === 'en' ? english(s.text) : frenchSegment(s.text))).join('');
  return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="fr-FR"><voice name="${voice}">${body}</voice></speak>`;
}
