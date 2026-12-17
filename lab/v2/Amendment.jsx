import React from 'react';
import { useLanguage } from './i18n.js';
import { Action, Field } from './Planning.jsx';
import { reviewEdit } from './amendments.js';
import { scenario } from './decision.js';
export function Amendment({ j, d }) {
  const { tr, locale } = useLanguage(),
    a = j.amendment;
  const [monthly, set] = React.useState(j.monthly ?? '');
  if (!a && !d.canReview('CPO')) return null;
  if (!a && (j.changeSource || d.access.field('rate') !== 2)) return null;
  const role = a?.gate || 'CPO';
  const submit = (v) =>
    d.write('Request changes', (db) => {
      const job = db.jobs.find((x) => x.id === j.id);
      if (!a) job.amendment = { changes: {}, gate: 'CPO', role: 'CPO', time: Date.now() };
      reviewEdit(job, role, { ...v, actor: d.access.user?.name }, db);
    });
  const f = scenario({ ...j, ...a?.changes, ...(role === 'CPO' ? { monthly } : {}) });
  return (
    <details open={!!a}>
      <summary>
        {tr(a ? 'Request changes' : 'Revise selling rate')} {a?.gate}
      </summary>
      {a && (
        <div className="compare">
          {Object.entries(a.changes || {}).map(([k, v]) => (
            <div className="comparison" key={k}>
              <span>{tr(k)}</span>
              <span>{String(j[k] ?? '—')}</span>
              <span>{String(v ?? '—')}</span>
            </div>
          ))}
        </div>
      )}
      {d.canReview(role) && (
        <>
          {a?.note && <p>{a.note}</p>}
          <Action label={role === 'CPO' ? 'Send to CEO' : 'Approve changes'} run={submit}>
            {role === 'CPO' && d.access.field('rate') === 2 && (
              <Field
                name="monthly"
                label="Client rate (USD/month, optional)"
                type="number"
                min={0.01}
                step="any"
                required={false}
                value={monthly}
                onChange={(e) => set(e.target.value)}
              />
            )}
            <p>
              {tr('Gross profit')} {f.profit?.toLocaleString(locale) ?? '—'} USD /{' '}
              {tr('Gross margin')} {f.margin?.toLocaleString(locale) ?? '—'}%
            </p>
            <Field name="reason" label="Reason" />
          </Action>
          {a && (
            <Action label="Decline" danger run={(v) => submit({ ...v, reject: true })}>
              <Field name="reason" label="Reason" />
            </Action>
          )}
        </>
      )}
    </details>
  );
}
