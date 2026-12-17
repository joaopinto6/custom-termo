import assert from 'node:assert/strict';
import { test } from 'node:test';
import { check, clean } from './netlify/lib/words.mjs';

const colours = (guess, word) => check(guess, word).map((r) => r[0]).join('');

test('a letter is only matched as many times as the word has it', () => {
  assert.equal(colours('PIPI', 'PIÃO'), 'ccaa');
  assert.equal(colours('AAXXX', 'BANAL'), 'pcaaa');
  assert.equal(colours('ARARA', 'ARARA'), 'ccccc');
  assert.equal(colours('LLAMA', 'SALSA'), 'papac');
});

test('accents and cedillas do not count', () => {
  assert.equal(colours('CORACAO', 'CORAÇÃO'), 'ccccccc');
});

test('only words the keyboard can write are accepted', () => {
  assert.equal(clean(' pião '), 'PIÃO');
  for (const bad of ['duas palavras', 'a', 'abc1', 'слово', 'a'.repeat(13), null, {}]) assert.equal(clean(bad), null);
});
