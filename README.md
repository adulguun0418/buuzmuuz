# Buuz

Type Mongolian Cyrillic with a Latin keyboard. This is a reimplementation of the
[Buuz IME](https://code.google.com/archive/p/buuz/) (v1.0.4, by Odbayar Nyamtseren, Apache 2.0),
reconstructed from its `buuz.ime` binary, plus a React web app that uses it.

- [`re/`](re/): the conversion engine (`buuz.js`), the 79 rules extracted from the binary
  (`buuz-table.json`), and the Python scripts used to analyse it.
- [`web/`](web/): the React + Vite web app.

## Run

```sh
cd web
npm install
npm run dev     # http://localhost:5173
npm test        # unit tests for the typing logic
npm run build   # static site in web/dist/
```

Command line: `node re/buuz.js "Sain baina uu"` prints `Сайн байна уу`.

## How the conversion works

Keys are matched longest first (`sxc`, then `sh`/`kh`/`ye`…, then single letters), without regard
to case, and the output keeps the case of each typed letter. `o` and `u` depend on the word's vowels:
a word starts as a back-vowel word (о, у) and switches to a front-vowel word (ө, ү) after э, е, ө or ү.
Buuz only looks backwards, so a word that starts with ө or ү needs `q` or `w`
(`qndqr` → өндөр). `e` gives э; `ye` gives е.

The original binary is not included. Its installer is `Buuz_v1.0.4.exe`.
