// Generates windows/src/BuuzTable.h from re/buuz-table.json (the single source of truth).
//   node windows/scripts/gen-table.mjs          write the file
//   node windows/scripts/gen-table.mjs --check  fail if the file is out of date
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const table = JSON.parse(readFileSync(here('../../re/buuz-table.json'), 'utf8'));
const target = here('../src/BuuzTable.h');

const rows = table.map(([k, o, f]) => `    {L${JSON.stringify(k)}, L${JSON.stringify(o)}, ${f}},`);
const header = `// Generated from re/buuz-table.json by windows/scripts/gen-table.mjs. Do not edit.
// (Latin key, Cyrillic output, flags), in the order buuz.ime registers them.
#pragma once

struct BuuzRule {
    const wchar_t* key;
    const wchar_t* out;
    int flags;
};

inline constexpr BuuzRule kBuuzTable[] = {
${rows.join('\n')}
};
`;

if (process.argv.includes('--check')) {
  const current = readFileSync(target, 'utf8').replace(/\r\n/g, '\n');
  if (current !== header) {
    console.error('BuuzTable.h is out of date: run node windows/scripts/gen-table.mjs');
    process.exit(1);
  }
  console.log('BuuzTable.h is up to date');
} else {
  writeFileSync(target, header);
  console.log(`wrote ${table.length} rules`);
}
