import { useState } from 'react';

export default function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch { /* clipboard blocked */ }
  };
  return (
    <button className="btn" onClick={copy} disabled={!text}>
      {copied ? 'Хуулсан ✓' : 'Хуулах'}
    </button>
  );
}
