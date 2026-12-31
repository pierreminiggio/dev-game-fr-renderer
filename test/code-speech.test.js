import test from 'node:test';
import assert from 'node:assert/strict';
import { speakCode } from '../src/code-speech.js';

// English parts are shown between < >, French parts as they are.
const say = (code) => speakCode(code).map((s) => (s.lang === 'en' ? `<${s.text}>` : s.text)).join('');

test('range with one argument: "range de 3"', () => {
  assert.equal(say('range(3)'), '<range> de 3');
});

test('range with two arguments: "range de 1 à 6", never a "virgule"', () => {
  assert.equal(say('range(1, 6)'), '<range> de 1 à 6');
});

test('range with a step', () => {
  assert.equal(say('range(0, 10, 2)'), '<range> de 0 à 10 par pas de 2');
});

test('a native function is spoken in English, every comma between parameters is said "virgule"', () => {
  assert.equal(say('print("Bonjour", prenom)'), '<print> de Bonjour virgule prenom');
  assert.equal(say('print("Bonjour", prenom, 3)'), '<print> de Bonjour virgule prenom virgule 3');
});

test('a single parameter has no "virgule"', () => {
  assert.equal(say('len(x)'), '<len> de x');
});

test('a function without parameters is just its name', () => {
  assert.equal(say('input()'), '<input>');
});

test('a custom function with a French name stays French, underscores become spaces', () => {
  assert.equal(say('afficher_bonjour("Léa", 3)'), 'afficher bonjour de Léa virgule 3');
});

test('nested native calls are each spoken in English', () => {
  assert.equal(say('print(len(x))'), '<print> de <len> de x');
});

test('keywords and built-ins alone are English, error names are split in two English words', () => {
  assert.equal(say('for'), '<for>');
  assert.equal(say('IndentationError'), '<Indentation Error>');
});

test('a variable name is French', () => {
  assert.equal(say('i'), 'i');
  assert.equal(say('prenom'), 'prenom');
});

test('a snippet that is not a single call is spoken word by word', () => {
  assert.equal(say('for i in range(3):'), '<for> i <in> <range> 3');
});

test('comparison operators are said, never dropped', () => {
  assert.equal(say('age >= 18'), 'age supérieur ou égal à 18');
  assert.equal(say('age <= 18'), 'age inférieur ou égal à 18');
  assert.equal(say('montant < 100'), 'montant inférieur à 100');
  assert.equal(say('n > 0'), 'n supérieur à 0');
  assert.equal(say('x != 3'), 'x différent de 3');
});

test('= and == sound different, so that the trap can be explained', () => {
  assert.equal(say('age = 12'), 'age égal 12');
  assert.equal(say('x == 3'), 'x double égal 3');
  assert.equal(say('='), 'égal');
  assert.equal(say('=='), 'double égal');
});

test('arithmetic operators are said, also inside a call', () => {
  assert.equal(say('n % 2 == 0'), 'n modulo 2 double égal 0');
  assert.equal(say('a + b - c * d / e'), 'a plus b moins c fois d divisé par e');
  assert.equal(say('print(7 * i)'), '<print> de 7 fois i');
});

test('a method is said "point", its Python name in English', () => {
  assert.equal(say('prenom.upper()'), 'prenom point <upper>');
  assert.equal(say('notes.append(12)'), 'notes point <append> 12');
  assert.equal(say('upper'), '<upper>');
  assert.equal(say('3.5'), '3.5');
});

test('an f-string says its f, its text, then what is between the braces', () => {
  assert.equal(say('f"Salut {prenom}"'), 'f Salut accolades prenom');
  assert.equal(say('f"7 x {i} = {7 * i}"'), 'f 7 x accolades i = accolades 7 fois i');
  assert.equal(say('print(f"Salut {prenom}")'), '<print> de f Salut accolades prenom');
  assert.equal(say('{}'), 'accolades');
});

test('square brackets are said, so that a position is not mistaken for a number', () => {
  assert.equal(say('notes[0]'), 'notes crochet 0');
  assert.equal(say('notes = [12, 17]'), 'notes égal crochet 12 virgule 17');
  assert.equal(say('[]'), 'crochets');
});

test('IndexError is split in two English words', () => {
  assert.equal(say('IndexError'), '<Index Error>');
});

test('methods and module names of the later episodes stay English', () => {
  assert.equal(say('notes.sort()'), 'notes point <sort>');
  assert.equal(say('phrase.split()'), 'phrase point <split>');
  assert.equal(say('import math'), '<import> <math>');
  assert.equal(say('try'), '<try>');
  assert.equal(say('FileNotFoundError'), '<File Not Found Error>');
});

test('the colon of a slice is said', () => {
  assert.equal(say('mot[0:3]'), 'mot crochet 0 deux points 3');
  assert.equal(say('mot[:3]'), 'mot crochet deux points 3');
});

test('min, max and round are English built-ins', () => {
  assert.equal(say('max(notes)'), '<max> de notes');
  assert.equal(say('min'), '<min>');
  assert.equal(say('round'), '<round>');
});

test('a special method like __init__ is said as its English name, without the underscores', () => {
  assert.deepEqual(speakCode('__init__'), [{ text: 'init', lang: 'en' }]);
  assert.deepEqual(speakCode('__str__'), [{ text: 'str', lang: 'en' }]);
});
