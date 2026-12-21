// Narration text may contain inline code between backticks: it is shown in colour and spoken by its own rules.
/** @returns {{type:'text'|'code', text:string}[]} */
export function splitNarration(text) {
  const parts = [];
  let last = 0;
  for (const match of text.matchAll(/`([^`]+)`/g)) {
    if (match.index > last) parts.push({ type: 'text', text: text.slice(last, match.index) });
    parts.push({ type: 'code', text: match[1] });
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push({ type: 'text', text: text.slice(last) });
  return parts;
}

export const plainNarration = (text) => text.replaceAll('`', '');
