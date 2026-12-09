// Clean-room reimplementation of the Buuz IME (v1.0.4) transliteration engine,
// reconstructed from buuz.ime (x64). Table: buuz-table.json, extracted from the
// builder function at 0x180004ddc. Algorithm: converter at 0x180005f58.
//
// Flag bits (4th arg of the "add rule" call, 0x180005640):
//   1  = output case follows input case, letter by letter
//   2  = allowed when the word is "masculine" (back vowels a/o/u)
//   4  = allowed when the word is "feminine"  (front vowels e/ө/ү)
//   8  = switches the word to masculine from here on
//   16 = switches the word to feminine from here on
import TABLE from './buuz-table.json' with { type: 'json' };

export { TABLE };

const MASC = 2, FEM = 4;
const rules = new Map(); // UPPERCASE key -> [{out, flags}] in insertion order
for (const [key, out, flags] of TABLE) {
  if (!rules.has(key)) rules.set(key, []);
  rules.get(key).push({ out, flags });
}
const lengths = [...new Set(TABLE.map(([k]) => k.length))].sort((a, b) => b - a);

const isLetter = (c) => c.toLowerCase() !== c.toUpperCase();
const isUpper = (c) => isLetter(c) && c === c.toUpperCase();

function applyCase(src, out, flags) {
  if (!(flags & 1)) return out; // ъ Ъ ь Ь are spelled out explicitly
  const res = [...out.toLowerCase()];
  let j = 0;
  for (const c of src) {
    if (!isLetter(c)) continue; // quotes don't take a Cyrillic slot
    if (j < res.length && isUpper(c)) res[j] = res[j].toUpperCase();
    j++;
  }
  return res.join('');
}

// Converts one composition (one word, as the IME sees it).
export function convertWord(word) {
  let state = MASC; // default harmony, set at 0x180005f9d
  let out = '';
  let i = 0;
  while (i < word.length) {
    let hit = null;
    for (const len of lengths) {
      if (i + len > word.length) continue;
      const src = word.slice(i, i + len);
      const r = (rules.get(src.toUpperCase()) || []).find((r) => (r.flags & state) === state);
      if (r) { hit = { src, r }; break; }
    }
    if (!hit) { out += word[i++]; continue; } // pass through unchanged
    if (hit.r.flags & 16) state = FEM;
    else if (hit.r.flags & 8) state = MASC;
    out += applyCase(hit.src, hit.r.out, hit.r.flags);
    i += hit.src.length;
  }
  return out;
}

// Keys that go into the word being composed; anything else finishes it.
export const isComposingKey = (c) => /^[A-Za-z'"]$/.test(c);

// Whether key c continues the word typed so far. Addition to buuz.ime: since
// "ts" is ц, a hyphen joins the word only between t and s, so "t-s" gives тс.
// After "t-", any key but s finishes the word (as "т-").
export function continuesWord(raw, c) {
  if (raw.endsWith('-')) return c === 's' || c === 'S';
  if (c === '-') return /[tT]$/.test(raw);
  return isComposingKey(c);
}

// The IME commits the composition on any key that isn't a letter or ' / ",
// except the hyphen in "t-s".
export const convert = (text) => text.replace(/(?:[A-Za-z'"]|(?<=[tT])-(?=[sS]))+/g, convertWord);

// CLI: node buuz.js [text]   (import.meta.main is false/undefined when imported or bundled)
if (import.meta.main) {
  const input = process.argv.slice(2).join(' ');
  if (input) { console.log(convert(input)); process.exit(0); }
  const cases = [
    'Buuz', 'Mongol', 'Ulaanbaatar', 'shuluun', 'khoyor', 'ger', 'ceceg', 'emeg',
    'nqhqr', 'Qndqr', 'ondor', 'hureh', 'hwreh', 'Sain baina uu', 'yesqn', 'Shine jil',
    'chamd', 'sxcetka', 'malgai', 'ehner', 'tqmqr', 'urt', 'wrt', 'eregtei', 'oi', 'Ai',
    'AIMAG', 'ob"yekt', "kino", "bol'", 'SHAR',
  ];
  for (const c of cases) console.log(c.padEnd(16), convert(c));
}
