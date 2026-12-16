import { freeSources } from './seats.js';
import React from 'react';
import { Action, Field } from './Planning.jsx';
import { changeSource, scenario } from './decision.js';
import { useLanguage } from './i18n.js';
export function SourceReview({ d, j, recruiters }) {
  const { tr } = useLanguage();
  const [cost, set] = React.useState('');
  const change = j.changeSource;
  if (!j.approvedSources || j.qty - j.filled < 1) return null;
  const submit = (role, v) =>
    d.write(['Review saved', j.title], (db) => changeSource(db, j.id, role, v));
  const names = (id) =>
    id === 'internal'
      ? tr('Internal matches')
      : d.candidates.find((c) => c.id === id)?.name || 'Talent Pool';
  if (change && d.canReview(change.gate)) {
    const total = +(change.cost || cost);
    const f = scenario({ ...j, sources: null, selected: [], qty: 1, funded: 1, cost: total });
    const projected = scenario({
      ...j,
      sourceChanges: [...(j.sourceChanges || []), { ...change, cost: total }],
    });
    return (
      <section className="flow">
        <h2>{tr('Switch to external sourcing')}</h2>
        <p>
          {names(change.from)} → {change.owner}
          <br />
          {change.reason}
        </p>
        <p>
          {change.low} – {change.high} USD / {tr(j.status)}
        </p>
        <p>
          {tr('Monthly rate (USD)')} {j.monthly || '—'}
          <br />
          {tr('Monthly cost per person (USD)')} {total || '—'}
          <br />
          {tr('Gross margin')} {f.margin == null ? '—' : f.margin.toFixed(2) + '%'}
        </p>
        {total > 0 && (
          <p>
            {tr('Monthly cost')} {scenario(j).total} → {projected.total} USD
            <br />
            {tr('Gross profit')} {projected.profit ?? '—'} USD
          </p>
        )}
        <Action
          label={change.gate === 'CPO' ? 'Send to CEO' : 'Approve position'}
          run={(v) => submit(change.gate, v)}
        >
          {change.gate === 'CPO' ? (
            <>
              <Field
                label="Monthly cost per person (USD)"
                name="cost"
                type="number"
                min={change.high}
                value={cost}
                onChange={(e) => set(e.target.value)}
              />
              <Field name="note" label="CPO rationale" />
            </>
          ) : (
            <p>{change.note}</p>
          )}
        </Action>
        <Action label="Decline" danger run={(v) => submit(change.gate, { ...v, reject: true })}>
          <Field name="note" label="Reason" />
        </Action>
      </section>
    );
  }
  if (!d.access.can('ta') || !d.allowed('approvals') || d.access.field('offer') !== 2) return null;
  if (change)
    return (
      <p>
        {tr('Current step')} {change.gate}
      </p>
    );
  const options = [
    ...(j.talentIds || []).filter((id) => freeSources(j, id).length),
    ...(j.approvedSources.released ? ['internal'] : []),
  ];
  if (!options.length) return null;
  return (
    <details>
      <summary>{tr('Switch to external sourcing')}</summary>
      <Action label="Confirm decision" run={(v) => submit('TA Manager', v)}>
        <label>
          {tr('Source')}
          <select name="from">
            {options.map((id) => (
              <option key={id} value={id}>
                {names(id)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {tr('Recruiter')}
          <select name="owner" defaultValue={j.owner}>
            {recruiters.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <Field
          name="low"
          label="Minimum monthly salary (USD)"
          type="number"
          min={1}
          defaultValue={j.approvedLow || ''}
        />
        <Field
          name="high"
          label="Maximum monthly salary (USD)"
          type="number"
          min={1}
          defaultValue={j.budget || ''}
        />
        <Field name="reason" label="Reason" />
        <small>{tr('Changes outside the approved terms require new approval.')}</small>
      </Action>
    </details>
  );
}
