import React from 'react';
import { useLanguage } from '../i18n.js';
import './decision-parts.css';

export { usd } from '../money.js';
import { usd } from '../money.js';

// What was proposed, by whom, next to what is being approved.
export function Compare({ label, columns, rows }) {
  return (
    <table className="decTable" aria-label={label}>
      <thead>
        <tr>
          {columns.map((c) => (
            <th key={c} scope="col">
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.filter(Boolean).map(([title, ...cells]) => (
          <tr key={title}>
            <th scope="row">{title}</th>
            {cells.map((c, i) => {
              // A row with fewer cells than columns is a note that spans the rest.
              const span = i === cells.length - 1 ? columns.length - cells.length : 1;
              return (
                <td
                  key={i}
                  colSpan={span > 1 ? span : undefined}
                  data-label={span > 1 ? undefined : columns[i + 1]}
                >
                  {c}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export const By = ({ who, children }) => (
  <span className="decBy">
    <span className="tag">{who}</span> {children}
  </span>
);

// A margin just under the floor must not round up to it, so it gets a second decimal.
export const percent = (value, floor, locale) => {
  if (value == null) return '—';
  const near = floor != null && value + 1e-9 < floor && +value.toFixed(1) >= floor;
  return (
    (near ? Math.floor(value * 100) / 100 : value).toLocaleString(locale, {
      minimumFractionDigits: near ? 2 : 0,
      maximumFractionDigits: near ? 2 : 1,
    }) + '%'
  );
};
export const Margin = ({ value, floor, locale }) =>
  value == null ? (
    '—'
  ) : (
    <b className={value + 1e-9 < floor ? 'bad' : 'good'}>{percent(value, floor, locale)}</b>
  );

// One button bar for every item a CPO or CEO decides: decline on the left, the decision on the right.
// `reason` is 'required' when the decision itself needs a reason; declining always asks for one.
export function DecisionBar({ approveLabel, approveDisabled = false, approve, rejectLabel, reject, reason, reasonLabel }) {
  const { tr, lang } = useLanguage();
  const t = (vi, en) => (lang === 'vi' ? vi : en);
  const [mode, set] = React.useState(''),
    [note, write] = React.useState(''),
    [error, fail] = React.useState(''),
    [busy, wait] = React.useState(false);
  const reset = (next) => {
    set(next);
    write('');
    fail('');
  };
  const submit = async (e) => {
    e.preventDefault();
    if (busy || (approveDisabled && mode !== 'reject')) return;
    const text = note.trim();
    if ((mode === 'reject' || reason === 'required') && !text)
      return fail(t('Nhập lý do trước khi xác nhận.', 'Enter a reason first.'));
    wait(true);
    fail('');
    try {
      await (mode === 'reject' ? reject : approve)(text);
      reset('');
    } catch (err) {
      fail(tr(err.message));
    } finally {
      wait(false);
    }
  };
  return (
    <form className="decBar" onSubmit={submit} noValidate>
      {error && <div role="alert">{error}</div>}
      {mode === 'reject' ? (
        <>
          <strong>{rejectLabel}</strong>
          <input
            autoFocus
            aria-label={tr('Reason')}
            placeholder={t('Nhập lý do', 'Enter reason')}
            value={note}
            onChange={(e) => write(e.target.value)}
          />
          <button type="button" onClick={() => reset('')}>
            {t('Hủy', 'Cancel')}
          </button>
          <button type="submit" className="primary" disabled={busy}>
            {t('Xác nhận', 'Confirm')}
          </button>
        </>
      ) : (
        <>
          {reject && (
            <button type="button" className="reject" onClick={() => reset('reject')}>
              {rejectLabel}
            </button>
          )}
          {reason && (
            <input
              aria-label={reasonLabel}
              placeholder={reasonLabel}
              value={note}
              onChange={(e) => write(e.target.value)}
            />
          )}
          <button type="submit" className="primary" disabled={busy || approveDisabled}>
            {approveLabel}
          </button>
        </>
      )}
    </form>
  );
}
