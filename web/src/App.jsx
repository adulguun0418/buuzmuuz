import { useEffect, useState } from 'react';
import CheatSheet from './CheatSheet.jsx';
import Converter from './Converter.jsx';
import Editor from './Editor.jsx';
import Logo from './Logo.jsx';
import { useStoredState } from './useStoredState.js';

export default function App() {
  const [tab, setTab] = useState('type');
  const [cyrillic, setCyrillic] = useStoredState('buuz.cyrillic', true);

  // Ctrl+Space toggles conversion, like switching an input method.
  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey && e.code === 'Space') {
        e.preventDefault();
        setCyrillic((c) => !c);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setCyrillic]);

  return (
    <div className="app">
      <header>
        <div className="brand">
          <Logo />
          <div>
            <h1>Бууз</h1>
            <p>Латинаар бичээд кириллээр гарга</p>
          </div>
        </div>
        <button
          className={`mode ${cyrillic ? 'on' : ''}`}
          onClick={() => setCyrillic(!cyrillic)}
          title="Ctrl+Space"
          aria-pressed={cyrillic}
        >
          <span className={cyrillic ? 'active' : ''}>МН</span>
          <span className={cyrillic ? '' : 'active'}>EN</span>
        </button>
      </header>

      <nav className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'type'} onClick={() => setTab('type')}>Бичих</button>
        <button role="tab" aria-selected={tab === 'convert'} onClick={() => setTab('convert')}>Хөрвүүлэх</button>
      </nav>

      <main>
        <div className="work">
          {tab === 'type' ? <Editor cyrillic={cyrillic} /> : <Converter />}
          {tab === 'type' && (
            <p className="footnote">
              Ctrl+Space switches МН/EN. The Хөрвүүлэх tab converts pasted text, and works with phone keyboards.
            </p>
          )}
        </div>
        <CheatSheet />
      </main>

      <footer>
        Transliteration engine reimplemented from Buuz IME v1.0.4 by Odbayar Nyamtseren (Apache 2.0).
      </footer>
    </div>
  );
}
