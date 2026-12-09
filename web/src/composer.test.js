import test from 'node:test';
import assert from 'node:assert/strict';
import { typeKey, backspace, revertToLatin } from './composer.js';

function typeAll(chars, s = { text: '', comp: null }, caret = s.text.length) {
  for (const ch of chars) {
    const r = typeKey(s, ch, caret, caret);
    s = r; caret = r.caret;
  }
  return s;
}

test('converts the word as it is typed', () => {
  const s = typeAll('buuz');
  assert.equal(s.text, 'бууз');
  assert.deepEqual(s.comp, { start: 0, raw: 'buuz', len: 4 });
});

test('a later key changes earlier letters (c -> ц, ch -> ч)', () => {
  assert.equal(typeAll('c').text, 'ц');
  assert.equal(typeAll('ch').text, 'ч');
  assert.equal(typeAll('chamd').text, 'чамд');
});

test('composes in the middle of existing text', () => {
  const start = { text: 'aa  bb', comp: null };
  const s = typeAll('shar', start, 3);
  assert.equal(s.text, 'aa шар bb');
  assert.equal(s.caret, 6);
});

test('typing elsewhere starts a new word instead of continuing', () => {
  let s = typeAll('ger');
  const r = typeKey(s, 'a', 0, 0);
  assert.equal(r.text, 'агэр');
  assert.deepEqual(r.comp, { start: 0, raw: 'a', len: 1 });
});

test('replaces a selection', () => {
  const r = typeKey({ text: 'hello world', comp: null }, 'b', 0, 5);
  assert.equal(r.text, 'б world');
});

test('backspace edits the raw Latin, not the Cyrillic', () => {
  let s = typeAll('khoyor'); // хоёр
  s = backspace(s); // khoyo -> хоё
  assert.equal(s.text, 'хоё');
  s = typeAll('r', s, s.caret);
  assert.equal(s.text, 'хоёр');
});

test('backspace on the last letter ends the composition', () => {
  const s = backspace(typeAll('b'));
  assert.equal(s.text, '');
  assert.equal(s.comp, null);
});

test('Escape keeps the typed Latin', () => {
  const s = revertToLatin(typeAll('buuz', { text: 'x ', comp: null }));
  assert.equal(s.text, 'x buuz');
  assert.equal(s.comp, null);
  assert.equal(s.caret, 6);
});
