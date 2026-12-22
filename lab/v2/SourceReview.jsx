import { freeSources, terms } from './seats.js';
import React from 'react';
import { Action, Field } from './Planning.jsx';
import { changeSource, scenario, sourceCost, sourceDecision } from './decision.js';
import { targetGM } from './approvalFinance.js';
import { Compare, DecisionBar, Margin, usd } from './requests/DecisionParts.jsx';
import { useLanguage } from './i18n.js';
export function SourceReview({ d, j, recruiters, inline = false }) {
  const { tr, lang, locale } = useLanguage();
  const t = (vi, en) => (lang === 'vi' ? vi : en);
  const change = j.changeSource;
  if (!j.approvedSources || j.qty - j.filled < 1) return null;
  const submit = (role, v) =>
    d.write(
      (db) => {
        const pending = db.jobs.find((x) => x.id === j.id)?.changeSource;
        return [
          v.reject && role==='CEO'
            ? 'Change declined'
            : !pending
              ? 'Change approved'
              : pending.gate === 'CEO'
                ? 'Change sent to the CEO'
                : 'Sent to CPO',
          j.title,
        ];
      },
      (db) => changeSource(db, j.id, role, v),
    );
  const names = (id) =>
    id === 'internal'
      ? tr('Internal matches')
      : d.candidates.find((c) => c.id === id)?.name || 'Talent Pool';
  if (change && d.canReview(change.gate)) {
    const cost = change.cost || sourceCost(d.db, change);
    const rate = Number(j.monthly) || null;
    const margin = rate ? (100 * (rate - cost)) / rate : null;
    const now = scenario(j);
    const floor = targetGM(d.db);
    const ceo = sourceDecision(d.db,j,change,cost)!=='cpo';
    const direct = change.gate === 'CEO' || !ceo;
    return (
      <section className="flow decPane">
        {!inline && <h2>{tr('Switch to external sourcing')}</h2>}
        <Compare
          label={tr('Switch to external sourcing')}
          columns={[t('Khoản', 'Term'), t('Đã duyệt', 'Approved'), t('Đề nghị', 'Requested')]}
          rows={[
            [tr('Source'), names(change.from), t('Tuyển mới', 'New hire')],
            [
              t('Lương offer / tháng', 'Offer salary / month'),
              j.budget ? usd(j.approvedLow) + ' – ' + usd(j.budget) : '—',
              <b>
                {usd(change.low)} – {usd(change.high)}
              </b>,
            ],
            [
              t('Chi phí / tháng', 'Cost / month'),
              usd(terms(j, change.seat).cost),
              usd(cost),
            ],
            [t('Giá bán cho khách / tháng', 'Client rate / month'), usd(rate), usd(rate)],
            [
              t('Biên lợi nhuận', 'Margin'),
              <Margin value={now.margin} floor={floor} locale={locale} />,
              <Margin value={margin} floor={floor} locale={locale} />,
            ],
            j.status !== 'Budgeted' && [tr('Budget source'), tr(j.status || 'Unbudgeted')],
            change.owner && [tr('Recruiter'), change.owner],
            change.reason && [t('Lý do của TAM', 'TAM reason'), change.reason],
            change.note && [tr('CPO reason'), change.note],
          ]}
        />
        <DecisionBar
          approveLabel={tr(direct ? 'Approve source change' : 'Send to CEO')}
          approve={(note) => submit(change.gate, { note })}
          reason={direct ? null : 'required'}
          reasonLabel={tr('CPO reason')}
          rejectLabel={change.gate==='CEO'?tr('Decline'):t('Không đồng ý và trình CEO','Oppose and submit to CEO')}
          reject={(note) => submit(change.gate, { note, reject: true })}
        />
      </section>
    );
  }
  if (!d.access.can('ta') || !d.allowed('approvals') || d.access.field('offer') !== 2) return null;
  if (change)
    return (
      <p>
        {tr(change.gate === 'CEO' ? 'Awaiting CEO approval' : 'Awaiting CPO approval')}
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
          label="Proposed salary – min (USD)"
          type="number"
          min={1}
          defaultValue={j.approvedLow || ''}
        />
        <Field
          name="high"
          label="Proposed salary – max (USD)"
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
