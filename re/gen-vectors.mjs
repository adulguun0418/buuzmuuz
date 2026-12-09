// Prints [input, expected] pairs from the reference engine (re/buuz.js), for
// checking that the Swift port converts exactly the same way.
import { convert } from './buuz.js';

const words = [
  'Buuz', 'Mongol', 'Ulaanbaatar', 'shuluun', 'khoyor', 'ger', 'ceceg', 'emeg', 'nqhqr', 'Qndqr',
  'ondor', 'hureh', 'hwreh', 'Sain baina uu', 'yesqn', 'Shine jil', 'chamd', 'sxcetka', 'malgai',
  'ehner', 'tqmqr', 'urt', 'wrt', 'eregtei', 'oi', 'Ai', 'AIMAG', 'ob"yekt', 'kino', "bol'", 'SHAR',
  'Ulaanbaatar hot, Mongol uls. Shine jiliin mend hurgeye!', "O'O\"U'U\"", "''\"\"", 'iii II Iii',
  'tsetseg', 'Tsagaan', 'TSAGAAN', 'tsh', 'tts', 'its',
  'Bat-saikhan', 'BAT-SUKH', 'bat-ulzii', 'cagaan-tsagaan', 't-s-t-s', 'tt-s', 't--s', '-ts-', 'T-', 'ger-tei',
];

// Deterministic pseudo-random strings, weighted towards the keys that interact.
let seed = 20121227;
const rand = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 2 ** 32);
const alphabet = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'\"shkcyioueqwOUIYSH  .,-1t-sT-S";
for (let n = 0; n < 5000; n++) {
  let s = '';
  const len = 1 + Math.floor(rand() * 12);
  for (let i = 0; i < len; i++) s += alphabet[Math.floor(rand() * alphabet.length)];
  words.push(s);
}

const pairs = words.map((w) => [w, convert(w)]);
if (process.argv.includes('--tsv')) {
  process.stdout.write(pairs.map((p) => p.join('\t')).join('\n') + '\n');
} else {
  console.log(JSON.stringify(pairs));
}
