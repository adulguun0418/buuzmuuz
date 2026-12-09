// IME-style composition, like buuz.ime: Latin keys go into a raw buffer for the
// word being typed, and the whole buffer is converted again on every key, so
// "c" shows "ц" and then becomes "ч" when "h" follows. Any other key, a click
// or moving the caret commits the word.
//
// State: { text, comp } where comp = { start, raw, len } or null.
// `len` is the length of the converted word currently in `text` at `start`.
// Every function returns { text, comp, caret }.
import { convertWord } from '../../re/buuz.js';

export const COMPOSING_KEY = /^[A-Za-z'"]$/;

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

export function typeKey({ text, comp }, ch, selStart, selEnd) {
  if (canContinue(comp, selStart, selEnd)) {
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
