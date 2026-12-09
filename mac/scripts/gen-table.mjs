// Generates mac/Sources/BuuzTable.swift from re/buuz-table.json (the single source of truth).
//   node mac/scripts/gen-table.mjs          write the file
//   node mac/scripts/gen-table.mjs --check  fail if the file is out of date
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const table = JSON.parse(readFileSync(here('../../re/buuz-table.json'), 'utf8'));
const target = here('../Sources/BuuzTable.swift');

const rows = table.map(([k, o, f]) => `    (${JSON.stringify(k)}, ${JSON.stringify(o)}, ${f}),`);
const swift = `// Generated from re/buuz-table.json by mac/scripts/gen-table.mjs. Do not edit.
// (Latin key, Cyrillic output, flags), in the order buuz.ime registers them.
let buuzTable: [(String, String, Int)] = [
${rows.join('\n')}
]
`;

if (process.argv.includes('--check')) {
  const current = readFileSync(target, 'utf8').replace(/\r\n/g, '\n');
  if (current !== swift) {
    console.error('BuuzTable.swift is out of date: run node mac/scripts/gen-table.mjs');
    process.exit(1);
  }
  console.log('BuuzTable.swift is up to date');
} else {
  writeFileSync(target, swift);
  console.log(`wrote ${table.length} rules`);
}
