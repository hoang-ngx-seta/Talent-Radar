import React from 'react';
import { useLanguage } from './i18n.js';

// An in-app question in the app's own language, in place of the browser's confirm box.
let show = null;
// With `reason`, the box asks for one and resolves to the text typed (or false when cancelled).
export const ask = (text, yes, reason = false) =>
  new Promise((done) => (show ? show({ text, yes, reason, done }) : done(reason ? '-' : true)));

export function ConfirmHost() {
  const { lang } = useLanguage();
  const [q, set] = React.useState(null),
    [note, write] = React.useState('');
  React.useEffect(() => {
    show = set;
    return () => {
      show = null;
    };
  }, []);
  // A modal dialog, so the question sits above any popup that is already open.
  const box = React.useRef(null);
  React.useEffect(() => {
    const el = box.current;
    if (el && !el.open) el.showModal?.();
  }, [q]);
  if (!q) return null;
  const close = (answer) => {
    if (answer && q.reason && !note.trim()) return;
    q.done(answer && q.reason ? note.trim() : answer);
    set(null);
    write('');
  };
  return (
    <dialog
      ref={box}
      className="askBack"
      onCancel={(e) => {
        e.preventDefault();
        close(false);
      }}
    >
      <div className="askBox" role="alertdialog" aria-modal="true" aria-label={q.text}>
        <p>{q.text}</p>
        {q.reason && (
          <input
            autoFocus
            aria-label={lang === 'vi' ? 'Lý do' : 'Reason'}
            placeholder={lang === 'vi' ? 'Nhập lý do' : 'Enter reason'}
            value={note}
            onChange={(e) => write(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && close(true)}
          />
        )}
        <div>
          <button type="button" onClick={() => close(false)}>
            {lang === 'vi' ? 'Hủy' : 'Cancel'}
          </button>
          <button
            type="button"
            className="primary"
            autoFocus={!q.reason}
            disabled={q.reason && !note.trim()}
            onClick={() => close(true)}
          >
            {q.yes || (lang === 'vi' ? 'Đồng ý' : 'Confirm')}
          </button>
        </div>
      </div>
    </dialog>
  );
}
