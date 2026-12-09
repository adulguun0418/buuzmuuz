import { useEffect, useState } from 'react';

// index.html sets data-theme before the first paint (saved choice, else the system's), so
// this only reads it. Until the user picks one, the page follows the system setting.
const KEY = 'buuz.theme';
const root = document.documentElement;
const BG = { dark: '#0a0f0d', light: '#e7eeea' };

function saved() {
  try { return localStorage.getItem(KEY); } catch { return null; }
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState(() => (root.dataset.theme === 'light' ? 'light' : 'dark'));

  useEffect(() => {
    root.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BG[theme]);
  }, [theme]);

  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: light)');
    const onChange = (e) => { if (!saved()) setTheme(e.matches ? 'light' : 'dark'); };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(KEY, next); } catch { /* storage blocked */ }
    setTheme(next);
  };

  const label = theme === 'dark' ? 'Цайвар горим' : 'Бараан горим';
  return (
    <button className="theme-toggle" onClick={toggle} title={label} aria-label={label}>
      {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
    </svg>
  );
}
