// IME-style composition, like buuz.ime: Latin keys go into a raw buffer for the
// word being typed, and the whole buffer is converted again on every key, so
// "c" shows "ц" and then becomes "ч" when "h" follows. Any other key, a click
// or moving the caret commits the word.
//
// State: { text, comp } where comp = { start, raw, len } or null.
// `len` is the length of the converted word currently in `text` at `start`.
// Every function returns { text, comp, caret }.
import { continuesWord, convertWord, isComposingKey } from '../../re/buuz.js';

function render(text, start, oldLen, raw) {
  const out = convertWord(raw);
  return {
    text: text.slice(0, start) + out + text.slice(start + oldLen),
    comp: raw ? { start, raw, len: out.length } : null,
    caret: start + out.length,
  };
}

const compEnd = (comp) => comp.start + comp.len;

// The caret sits right after the word being composed, with nothing selected.
export const canContinue = (comp, selStart, selEnd) =>
  !!comp && selStart === selEnd && selStart === compEnd(comp);

const extends_ = (comp, ch, selStart, selEnd) =>
  canContinue(comp, selStart, selEnd) && continuesWord(comp.raw, ch);

// Whether typeKey takes this key: a letter or quote, or the hyphen in "t-s".
export const handlesKey = ({ comp }, ch, selStart, selEnd) =>
  isComposingKey(ch) || extends_(comp, ch, selStart, selEnd);

// Adds ch to the word being composed, or starts a new word with it
// (e.g. after "t-", a letter other than s keeps "т-" and starts a new word).
export function typeKey({ text, comp }, ch, selStart, selEnd) {
  if (extends_(comp, ch, selStart, selEnd)) {
    return render(text, comp.start, comp.len, comp.raw + ch);
  }
  const cleared = text.slice(0, selStart) + text.slice(selEnd);
  return render(cleared, selStart, 0, ch);
}

export function backspace({ text, comp }) {
  return render(text, comp.start, comp.len, comp.raw.slice(0, -1));
}

// Escape: drop the conversion and keep what was typed, as Latin.
export function revertToLatin({ text, comp }) {
  return {
    text: text.slice(0, comp.start) + comp.raw + text.slice(compEnd(comp)),
    comp: null,
    caret: comp.start + comp.raw.length,
  };
}
