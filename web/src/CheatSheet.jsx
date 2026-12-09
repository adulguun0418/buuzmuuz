import { TABLE } from '../../re/buuz.js';

const ORDER = ['А', 'Б', 'В', 'Г', 'Д', 'Е', 'Ё', 'Ж', 'З', 'И', 'ИЙ', 'К', 'Л', 'М', 'Н', 'О', 'Ө', 'П', 'Р',
  'С', 'Т', 'У', 'Ү', 'Ф', 'Х', 'Ц', 'Ч', 'Ш', 'Щ', 'Ъ', 'ъ', 'Ы', 'Ь', 'ь', 'Э', 'Ю', 'Я'];

// Latin-key rules only; the "+I → +Й" variants (AI, OI, UI…) are implied, except II → ИЙ.
const rows = new Map(ORDER.map((c) => [c, []]));
for (const [key, out, flags] of TABLE) {
  if (!/^[A-Z'"]+$/.test(key)) continue;
  if (key !== 'II' && key.length > 1 && key.endsWith('I') && out.endsWith('Й')) continue;
  const harmony = flags === 3 ? 'back' : flags === 5 ? 'front' : null;
  rows.get(out)?.push({ key: /[a-z]/i.test(key) && !/^(""|'')$/.test(key) ? key.toLowerCase() : key, harmony });
}

export default function CheatSheet() {
  return (
    <aside className="cheatsheet">
      <h2>Хөрвүүлэх хүснэгт</h2>
      <div className="table">
        {[...rows].map(([cyr, keys]) => (
          <div className="row" key={cyr}>
            <span className="cyr">{cyr}</span>
            <span className="keys">
              {keys.map(({ key, harmony }) => (
                <kbd key={key} className={harmony ?? ''} title={harmony ? `only in ${harmony}-vowel words` : undefined}>
                  {key}
                </kbd>
              ))}
            </span>
          </div>
        ))}
      </div>
      <div className="notes">
        <h3>Эгшгийн зохицол</h3>
        <p>
          <kbd className="back">o</kbd> <kbd className="back">u</kbd> give <b>о у</b> by default, and{' '}
          <kbd className="front">o</kbd> <kbd className="front">u</kbd> give <b>ө ү</b> once the word has
          had <b>э е ө ү</b>. Buuzmuuz only looks backwards, so start a front-vowel word with{' '}
          <kbd>q</kbd> / <kbd>w</kbd>: <code>qndqr</code> → өндөр, <code>hwreh</code> → хүрэх.
        </p>
        <p>
          <kbd>e</kbd> is <b>э</b>; use <kbd>ye</kbd> for <b>е</b>. Add <kbd>i</kbd> after a vowel for{' '}
          <b>й</b>: <code>sain</code> → сайн.
        </p>
        <p>
          <kbd>ts</kbd> is <b>ц</b>, like <kbd>c</kbd>. For <b>т</b> then <b>с</b>, type{' '}
          <kbd>t-s</kbd>: <code>Bat-saikhan</code> → Батсайхан.
        </p>
      </div>
    </aside>
  );
}
