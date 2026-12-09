import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { backspace, canContinue, handlesKey, revertToLatin, typeKey } from './composer.js';
import CopyButton from './CopyButton.jsx';
import { useStoredState } from './useStoredState.js';

const NAV_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown']);

export default function Editor({ cyrillic }) {
  const [text, setText] = useStoredState('buuz.editor', '');
  const [comp, setComp] = useState(null);
  const taRef = useRef(null);
  const backRef = useRef(null);
  const caretRef = useRef(null);
  const live = useRef({});
  live.current = { text, comp, cyrillic };

  const apply = (r) => {
    caretRef.current = r.caret;
    setText(r.text);
    setComp(r.comp);
  };
  const commit = () => setComp(null);

  // Put the caret back after React re-renders the textarea value.
  useLayoutEffect(() => {
    if (caretRef.current !== null && taRef.current) {
      taRef.current.setSelectionRange(caretRef.current, caretRef.current);
      caretRef.current = null;
    }
  });

  // React's onBeforeInput has no inputType, so listen to the native event.
  useEffect(() => {
    const ta = taRef.current;
    const onBeforeInput = (e) => {
      const { text, comp, cyrillic } = live.current;
      if (!cyrillic) return;
      const s = ta.selectionStart, t = ta.selectionEnd;
      if (e.inputType === 'insertText' && e.data && handlesKey({ comp }, e.data, s, t)) {
        e.preventDefault();
        apply(typeKey({ text, comp }, e.data, s, t));
      } else if (e.inputType === 'deleteContentBackward' && canContinue(comp, s, t)) {
        e.preventDefault();
        apply(backspace({ text, comp }));
      }
      // Anything else (space, punctuation, paste…) commits via onChange.
    };
    ta.addEventListener('beforeinput', onBeforeInput);
    return () => ta.removeEventListener('beforeinput', onBeforeInput);
  }, []);

  useEffect(() => { if (!cyrillic) commit(); }, [cyrillic]);

  const onKeyDown = (e) => {
    if (!comp) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      apply(revertToLatin({ text, comp }));
    } else if (NAV_KEYS.has(e.key)) {
      commit();
    }
  };

  const syncScroll = () => {
    if (backRef.current) backRef.current.scrollTop = taRef.current.scrollTop;
  };

  return (
    <section className="panel">
      <div className="editor">
        <div className="editor-backdrop" ref={backRef} aria-hidden="true">
          {comp ? (
            <>
              {text.slice(0, comp.start)}
              <mark>{text.slice(comp.start, comp.start + comp.len)}</mark>
              {text.slice(comp.start + comp.len)}
            </>
          ) : text}
          {'\n '}
        </div>
        <textarea
          ref={taRef}
          className="editor-input"
          value={text}
          onChange={(e) => { setText(e.target.value); commit(); }}
          onKeyDown={onKeyDown}
          onMouseDown={commit}
          onBlur={commit}
          onScroll={syncScroll}
          placeholder={cyrillic ? 'Латинаар бичээрэй… e.g. "Sain baina uu"' : 'Latin mode: typing is not converted'}
          spellCheck={false}
          autoFocus
          aria-label="Text editor"
        />
      </div>
      <div className="toolbar">
        <span className="hint">
          {comp ? (
            <>
              <code>{comp.raw}</code> → <strong>{text.slice(comp.start, comp.start + comp.len)}</strong>
              <span className="muted"> · Esc keeps Latin</span>
            </>
          ) : (
            <span className="muted">{[...text].length} тэмдэгт</span>
          )}
        </span>
        <span className="spacer" />
        <button className="btn ghost" onClick={() => { setText(''); commit(); taRef.current.focus(); }} disabled={!text}>
          Арилгах
        </button>
        <CopyButton text={text} />
      </div>
    </section>
  );
}
