// A tiny Python tokenizer for syntax colouring. It must work on half-typed code (unclosed strings).
export const KEYWORDS = new Set(['and', 'as', 'def', 'elif', 'else', 'for', 'if', 'import', 'in', 'not', 'or', 'return', 'while', 'True', 'False', 'None', 'try', 'except', 'break', 'from', 'with', 'class', 'lambda', 'raise', 'assert', 'yield', 'pass', 'finally', 'continue']);
export const BUILTINS = new Set(['print', 'range', 'len', 'input', 'int', 'str', 'float', 'list', 'sum', 'set', 'tuple', 'dict', 'open', 'sorted', 'min', 'max', 'round', 'enumerate', 'zip', 'super', 'isinstance', 'abs', 'next', 'repr', 'any', 'all']);

const PATTERNS = [
  ['comment', /#[^\n]*/y],
  ['string', /[fF]?(?:"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$))/y],
  ['string', /[fF]?"(?:[^"\\\n]|\\.)*"?|[fF]?'(?:[^'\\\n]|\\.)*'?/y],
  ['number', /\d+(?:\.\d+)?/y],
  ['word', /[\p{L}_][\p{L}\p{N}_]*/yu],
  ['plain', /\s+|[^\s\p{L}\p{N}_#"']+/yu],
];

/** @returns {{type:'keyword'|'builtin'|'string'|'number'|'comment'|'plain', text:string}[]} */
export function tokenizePython(code) {
  const tokens = [];
  const push = (type, text) => {
    const last = tokens.at(-1);
    if (last && last.type === type && type === 'plain') last.text += text;
    else tokens.push({ type, text });
  };
  let pos = 0;
  while (pos < code.length) {
    let matched = false;
    for (const [type, pattern] of PATTERNS) {
      pattern.lastIndex = pos;
      const m = pattern.exec(code);
      if (!m) continue;
      const kind = type === 'word' ? (KEYWORDS.has(m[0]) ? 'keyword' : BUILTINS.has(m[0]) ? 'builtin' : 'plain') : type;
      push(kind, m[0]);
      pos += m[0].length;
      matched = true;
      break;
    }
    if (!matched) { // e.g. a lone combining accent: keep it as plain text rather than looping forever
      const char = String.fromCodePoint(code.codePointAt(pos));
      push('plain', char);
      pos += char.length;
    }
  }
  return tokens;
}
