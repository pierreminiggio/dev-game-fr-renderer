import test from 'node:test';
import assert from 'node:assert/strict';
import { tokenizePython } from '../src/python-highlight.js';

const pairs = (code) => tokenizePython(code).map((t) => [t.type, t.text]);

test('an empty string has no tokens', () => {
  assert.deepEqual(tokenizePython(''), []);
});

test('keywords, builtins, numbers and punctuation get their own types', () => {
  assert.deepEqual(pairs('for i in range(3):'), [
    ['keyword', 'for'], ['plain', ' i '], ['keyword', 'in'], ['plain', ' '],
    ['builtin', 'range'], ['plain', '('], ['number', '3'], ['plain', '):'],
  ]);
});

test('strings are highlighted as a whole, accents included', () => {
  assert.deepEqual(pairs('print("Bonjour Léa", x)'), [
    ['builtin', 'print'], ['plain', '('], ['string', '"Bonjour Léa"'], ['plain', ', x)'],
  ]);
});

test('a string being typed (not closed yet) is still a string', () => {
  assert.deepEqual(pairs('print("Bon'), [['builtin', 'print'], ['plain', '('], ['string', '"Bon']]);
});

test('comments run to the end of the line', () => {
  assert.deepEqual(pairs('x = 1 # un\ny'), [['plain', 'x = '], ['number', '1'], ['plain', ' '], ['comment', '# un'], ['plain', '\ny']]);
});

test('names that merely contain a keyword are not keywords', () => {
  assert.deepEqual(pairs('format = info'), [['plain', 'format = info']]);
});

test('joining the tokens gives back the code, for every prefix of a real snippet', () => {
  const code = 'for prenom in ["Léa", "Tom"]:\n    print("Bonjour", prenom) # salut\ntotal = 0.5';
  for (let n = 0; n <= code.length; n++) {
    const prefix = code.slice(0, n);
    assert.equal(tokenizePython(prefix).map((t) => t.text).join(''), prefix);
  }
});

test('the f of an f-string is coloured with its string, a word ending in f is not', () => {
  assert.deepEqual(tokenizePython('f"a"'), [{ type: 'string', text: 'f"a"' }]);
  assert.deepEqual(tokenizePython('if"a"').map((t) => t.type), ['keyword', 'string']);
});

test('a string over several lines is one string, even while it is being typed', () => {
  for (const code of ['page = f"""<p a="1">\nfin</p>"""', 'page = """<p a="1">\nfi']) {
    const strings = tokenizePython(code).filter((t) => t.type === 'string');
    assert.equal(strings.length, 1, code);
    assert.ok(strings[0].text.includes('\n'));
  }
});
