# Buuzmuuz

Type Mongolian Cyrillic with a Latin keyboard. This is a reimplementation of the
[Buuz IME](https://code.google.com/archive/p/buuz/) (v1.0.4, by Odbayar Nyamtseren, Apache 2.0),
reconstructed from its `buuz.ime` binary, as a web app and as input methods for Windows and macOS
that work in every app. The web app is at https://buuzmuuz.vercel.app.

- [`re/`](re/): the conversion engine (`buuz.js`), the 79 rules extracted from the binary plus
  two additions, `ts` → `ц` and `t-s` → `тс` (`buuz-table.json`), and the Python scripts used
  to analyse it.
- [`web/`](web/): the React + Vite web app.
- [`windows/`](windows/): Windows input method (TSF, C++) and its Inno Setup installer.
- [`mac/`](mac/): macOS input method (InputMethodKit, Swift).

The Windows and macOS engines are checked against `re/buuz.js` on 5,000+ inputs, and GitHub Actions
builds both, installs them on a fresh machine and (on Windows) types into real text boxes.
Installers are attached to the [releases](../../releases).

## Run

```sh
cd web
npm install
npm run dev     # http://localhost:5173
npm test        # unit tests for the typing logic
npm run build   # static site in web/dist/
```

Command line: `node re/buuz.js "Sain baina uu"` prints `Сайн байна уу`.

Windows: `windows/build.ps1` (needs Visual Studio 2022 with C++, CMake, Node.js, Inno Setup 6).
macOS: `bash mac/build.sh` (needs the Xcode Command Line Tools).

## How the conversion works

Keys are matched longest first (`sxc`, then `sh`/`kh`/`ye`…, then single letters), without regard
to case, and the output keeps the case of each typed letter. `o` and `u` depend on the word's vowels:
a word starts as a back-vowel word (о, у) and switches to a front-vowel word (ө, ү) after э, е, ө or ү.
Buuz only looks backwards, so a word that starts with ө or ү needs `q` or `w`
(`qndqr` → өндөр). `e` gives э; `ye` gives е.

`ts` gives ц, like `c`. That is an addition to the original Buuz, so `t-s` keeps т and с apart
(`Bat-saikhan` → Батсайхан): the hyphen joins the word only between `t` and `s`.

The original binary is not included. Its installer is `Buuz_v1.0.4.exe`.
