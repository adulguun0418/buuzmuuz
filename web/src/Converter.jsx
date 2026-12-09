import { convert } from '../../re/buuz.js';
import CopyButton from './CopyButton.jsx';
import { useStoredState } from './useStoredState.js';

export default function Converter() {
  const [input, setInput] = useStoredState('buuz.converter', '');
  const output = convert(input);
  return (
    <section className="panel converter">
      <label className="pane">
        <span className="pane-label">Латин</span>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste or type Latin text, e.g. Ulaanbaatar hot"
          spellCheck={false}
        />
      </label>
      <label className="pane">
        <span className="pane-label">
          Кирилл <span className="spacer" /> <CopyButton text={output} />
        </span>
        <textarea value={output} readOnly placeholder="Улаанбаатар хот" />
      </label>
    </section>
  );
}
