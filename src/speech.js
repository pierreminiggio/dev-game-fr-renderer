// Turns narration text into SSML where programming terms are pronounced in English inside a French sentence.
export const DEFAULT_TERMS = [
  'Python', 'for', 'while', 'if', 'elif', 'else', 'print', 'range', 'input', 'list', 'string', 'int', 'float',
  'return', 'def', 'import', 'True', 'False', 'None', 'IndentationError', 'NameError', 'SyntaxError', 'TypeError',
];

export const episodeTerms = (episode) => [...new Set([...DEFAULT_TERMS, ...(episode.terms ?? [])])];

const escapeXml = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** French SSML for a multilingual voice; each term is wrapped in an English `<lang>` element. */
export function toSsml(text, { voice, terms }) {
  const escaped = escapeXml(text);
  const words = [...terms].sort((a, b) => b.length - a.length).map(escapeRegExp);
  const marked = words.length
    ? escaped.replace(new RegExp(`(?<![\\p{L}\\p{N}_])(${words.join('|')})(?![\\p{L}\\p{N}_])`, 'gu'), '<lang xml:lang="en-US">$1</lang>')
    : escaped;
  return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="fr-FR"><voice name="${voice}">${marked}</voice></speak>`;
}
