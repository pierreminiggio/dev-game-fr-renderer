import test from 'node:test';
import assert from 'node:assert/strict';
import { toSsml, episodeTerms, DEFAULT_TERMS, ACCENT, PAUSE_BEFORE_MS, PAUSE_AFTER_MS } from '../src/speech.js';

// Content tests read the text without the French tags; the tags have their own test.
const body = (ssml) => ssml.replace(/^<speak[^>]*><voice name="[^"]*">/, '').replace(/<\/voice><\/speak>$/, '').replace(/<lang xml:lang="fr-FR">(.*?)<\/lang>/g, '$1');
const options = { voice: 'fr-FR-RemyMultilingualNeural', terms: DEFAULT_TERMS };
const en = (word) => `<break time="${PAUSE_BEFORE_MS}ms"/><lang xml:lang="en-US">${word}</lang><break time="${PAUSE_AFTER_MS}ms"/>`;

test('the SSML is a French document with the chosen voice', () => {
  const ssml = toSsml('Bonjour.', options);
  assert.match(ssml, /^<speak version="1\.0" xmlns="http:\/\/www\.w3\.org\/2001\/10\/synthesis" xml:lang="fr-FR">/);
  assert.match(ssml, /<voice name="fr-FR-RemyMultilingualNeural"><lang xml:lang="fr-FR">Bonjour\.<\/lang><\/voice><\/speak>$/);
});

test('English words use the American accent', () => {
  assert.equal(ACCENT, 'en-US');
  assert.match(toSsml('une boucle for', options), /<lang xml:lang="en-US">for<\/lang>/);
});

test('English words are surrounded by a short pause: enough not to be swallowed, not enough to break the sentence', () => {
  assert.ok(PAUSE_BEFORE_MS >= 50 && PAUSE_BEFORE_MS <= 60, `before: ${PAUSE_BEFORE_MS} ms`);
  assert.ok(PAUSE_AFTER_MS >= 50 && PAUSE_AFTER_MS <= 60, `after: ${PAUSE_AFTER_MS} ms`);
  assert.equal(body(toSsml('Une boucle for répète un bloc.', options)), `Une boucle ${en('for')} répète un bloc.`);
});

test('Python is pronounced in French, error names in English as separate words', () => {
  const out = body(toSsml('Python répond IndentationError sur le print.', options));
  assert.equal(out, `Python répond ${en('Indentation Error')} sur le ${en('print')}.`);
  assert.ok(!DEFAULT_TERMS.includes('Python'));
});

test('a term inside a longer word is left alone', () => {
  assert.equal(body(toSsml('Le format et la platform', options)), 'Le format et la platform');
});

test('a term at the start or end of the text, next to punctuation, is marked', () => {
  assert.equal(body(toSsml('for, while.', options)), `${en('for')}, ${en('while')}.`);
});

test('special XML characters are escaped', () => {
  assert.equal(body(toSsml('a < b & c > d', options)), 'a &lt; b &amp; c &gt; d');
});

test('an episode adds its own terms to the default list', () => {
  const terms = episodeTerms({ terms: ['framework'] });
  assert.ok(terms.includes('framework') && terms.includes('for'));
  assert.deepEqual(episodeTerms({}), DEFAULT_TERMS);
  assert.equal(body(toSsml('un framework', { ...options, terms })), `un ${en('framework')}`);
});

test('the default list holds the programming words of the first episode', () => {
  for (const word of ['for', 'while', 'print', 'IndentationError']) assert.ok(DEFAULT_TERMS.includes(word), word);
});

test('a French word spelled like a keyword stays French outside backticks', () => {
  const sentence = 'On la range dans une variable, et on en importe une autre : range, import.';
  assert.equal(body(toSsml(sentence, options)), sentence);
});

test('the same words are English when they are written as code', () => {
  assert.equal(body(toSsml('`range` et `import`', options)), `${en('range')} et ${en('import')}`);
});

test('inline code is spoken with the code rules: range de 1 à 6, native names in English', () => {
  assert.equal(body(toSsml('Avec `range(1, 6)`, on commence', options)), `Avec ${en('range')} de 1 à 6, on commence`);
});

test('every comma between the parameters of a function is said "virgule"', () => {
  assert.equal(body(toSsml('Tape `print("Bonjour", prenom)`.', options)), `Tape ${en('print')} de Bonjour virgule prenom.`);
});

test('a custom French function stays in French, with no English markup', () => {
  assert.equal(body(toSsml('Appelle `dire_bonjour("Léa")`.', options)), 'Appelle dire bonjour de Léa.');
});

test('text coming from code is escaped too', () => {
  assert.equal(body(toSsml('`print("a<b")`', options)), `${en('print')} de a&lt;b`);
});

test('IndexError is an English term in prose too', () => {
  assert.equal(body(toSsml('Une IndexError.', options)), `Une ${en('Index Error')}.`);
});

test('try, except and the later exceptions are English terms in prose', () => {
  for (const word of ['try', 'except', 'KeyError', 'ZeroDivisionError', 'FileNotFoundError']) assert.ok(DEFAULT_TERMS.includes(word), word);
});

// The multilingual voice reads "ranger" as the noun (a park ranger). "rangé" sounds exactly like the verb.
const verb = (written, said) => `<sub alias="${said}">${written}</sub>`;

test('the verb "ranger" is said as the French infinitive, and still written "ranger"', () => {
  assert.equal(body(toSsml('On peut le ranger dans une variable.', options)), `On peut le ${verb('ranger', 'rangé')} dans une variable.`);
  assert.equal(body(toSsml('Ranger, puis ranger.', options)), `${verb('Ranger', 'Rangé')}, puis ${verb('ranger', 'rangé')}.`);
});

test('only the word "ranger" itself is respelled', () => {
  assert.equal(body(toSsml('Un rangement pour déranger.', options)), 'Un rangement pour déranger.');
});

test('a French function named ranger in backticks sounds like the verb too', () => {
  assert.match(toSsml('Appelle `ranger()`.', options), /<sub alias="rangé">ranger<\/sub>/);
});

test('a respelled verb and an English term live in the same sentence', () => {
  assert.equal(body(toSsml('Pour ranger un int.', options)), `Pour ${verb('ranger', 'rangé')} un ${en('int')}.`);
});

// The multilingual voice guesses the language of untagged text: "Bravo !" came out with the English voice.
const fr = (text) => `<lang xml:lang="fr-FR">${text}</lang>`;

test('every French stretch is tagged as French, so that the voice never guesses', () => {
  assert.match(toSsml('Bravo ! Une boucle for répète.', options), new RegExp(`${fr('Bravo ! Une boucle ')}.*${fr(' répète\\.')}`));
});

test('punctuation alone is not tagged', () => {
  assert.doesNotMatch(toSsml('for, while.', options), /fr-FR">[,. ]+</);
});

test('new code words are said in English', () => {
  for (const code of ['enumerate', 'zip', 'class', 'lambda', 'yield', 'raise', 'assert', 'randint', 'choice', 'shuffle', 'dump', 'load', 'reader', 'search', 'findall', 'Counter', 'commit', 'execute']) {
    assert.match(toSsml(`Voici \`${code}\`.`, options), new RegExp(`<lang xml:lang="en-US">${code}</lang>`), code);
  }
});
