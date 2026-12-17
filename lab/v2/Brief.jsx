import { financials, progress } from './evaluation.js';
import React from 'react';
import { date } from './model.js';
import { useLanguage } from './i18n.js';
import { scenario, reasons } from './decision.js';
import { matches } from './workflow.js';

export function Brief({ d, j, draft }) {
  const { tr, locale, fmt } = useLanguage();
  const f = scenario(draft),
    pool = d.talentMatches(j),
    available = matches(d.db, j);
  const calc = financials(draft, f);
  const benchmark = d.jobs
    .filter(
      (x) =>
        x.id !== j.id &&
        x.gate === 'Approved' &&
        x.title.toLowerCase() === j.title.toLowerCase() &&
        x.grade === j.grade,
    )
    .flatMap((x) => x.offerBands || [])
    .map((x) => x.high)
    .filter(Boolean)
    .sort((a, b) => a - b);
  const mid = Math.floor(benchmark.length / 2);
  const median = benchmark.length % 2 ? benchmark[mid] : (benchmark[mid - 1] + benchmark[mid]) / 2;
  const last = j.history?.findLast((e) => !e.assignment)?.time;
  const hours = last ? Math.floor((Date.now() - last) / 3600000) : null;
  const money = (v) =>
    v == null
      ? '—'
      : Number(v).toLocaleString(locale, {
          style: 'currency',
          currency: 'USD',
          maximumFractionDigits: 2,
        });
  const names = (ids = [], source) =>
    ids.map((id) => source.find((x) => x.id === id)?.name || tr('Unavailable')).join(', ') || '—';
  const people = (ids) => names(ids, d.people);
  const talent = (ids) => names(ids, d.candidates.length ? [...pool, ...d.candidates] : pool);
  const hmOpen = Math.max(0, j.qty - (j.hmInternal?.length || 0) - (j.hmTalent?.length || 0));
  const flags = j.gate === 'CEO' ? j.exceptions || [] : reasons(d.db, draft);
  const changed =
    (j.qty > j.selected?.length && available.some((p) => !j.checked?.includes(p.id))) ||
    j.selected?.some((id) => !available.some((p) => p.id === id)) ||
    j.talentIds?.slice(0, f.pool).some((id) => !pool.some((c) => c.id === id));
  const daysLeft = Math.round((Date.parse(j.due) - Date.parse(date())) / 86400000);
  const financial =
    d.access.field('rate') &&
    d.access.field('margin') &&
    d.access.field('budget') &&
    d.access.field('offer');
  const cols = (title, a, b) => (
    <div className="comparison" key={title}>
      <span>{tr(title)}</span>
      <span>{a}</span>
      <span>{b}</span>
    </div>
  );
  const metrics = (key, v) => (
    <div key={key}>
      <dt>{tr(key)}</dt>
      <dd>{v}</dd>
    </div>
  );
  return (
    <section className="brief">
      <small>{[j.grade, j.city, tr(j.priority), j.contract].filter(Boolean).join(' / ')}</small>
      {hours != null && ['CPO', 'CEO', 'TA Manager'].includes(j.gate) && (
        <small>
          {tr(hours >= (d.db.rules?.sla || 48) ? 'Review overdue' : 'Review time')} {hours} /{' '}
          {d.db.rules?.sla || 48} {tr('hours')}
        </small>
      )}
      {j.holdUntil > Date.now() && (
        <small>
          {tr('Reserved until')} {new Date(j.holdUntil).toLocaleString(locale)}
        </small>
      )}
      {j.contractRef && (
        <span>
          {tr('Contract reference')} {j.contractRef}
        </span>
      )}
      {j.endDate && (
        <span>
          {tr('Allocation end')} {fmt(j.endDate)}
        </span>
      )}
      {j.months && (
        <span>
          {tr('Billable months')} {j.months}
        </span>
      )}
      {j.bonus?.length > 0 && (
        <small>
          {tr('Nice to have')} {j.bonus.join(', ')}
        </small>
      )}
      {j.skills.map(
        (s, i) =>
          j['years' + i] && (
            <small key={s}>
              {s} / {tr('Years of experience')} {j['years' + i]}
            </small>
          ),
      )}
      {j.backup && (
        <p>
          <b>{tr('Fallback plan')}</b>
          <br />
          {j.backup}
        </p>
      )}
      {j.purpose && (
        <p>
          <b>{tr('Business justification')}</b>
          <br />
          {j.purpose}
        </p>
      )}
      <div className="compare">
        {cols('Source', 'HM', 'TA Manager')}
        {cols('Internal matches', people(j.hmInternal), people(j.selected))}
        {cols('Talent Pool', talent(j.hmTalent), talent(j.talentIds))}
        {cols(
          'External hires needed',
          j.external ? hmOpen : hmOpen ? tr('TA to decide') : 0,
          j.selected ? j.qty - j.selected.length - (j.talentIds?.length || 0) : '—',
        )}
        {(j.hmReason || j.benchReason) &&
          cols('Proposal rationale', j.hmReason || '—', j.benchReason || '—')}
      </div>
      {j.hmRate != null && (
        <span>
          {tr('Original HM rate')} <b>{money(j.hmRate)}</b>
        </span>
      )}
      {j.selected && j.qty > j.selected.length && (
        <span>
          {tr('Recruiter')} <b>{j.owner}</b>{' '}
        </span>
      )}
      {j.high && d.access.field('offer') > 0 && (
        <span>
          {tr('Proposed monthly salary')}{' '}
          <b>
            {money(j.low)} – {money(j.high)}
          </b>
        </span>
      )}
      {j.gate === 'Approved' && !!financial && (
        <>
          <h2>{tr('Decision summary')}</h2>
          <dl className="jobFacts">
            {metrics('Monthly cost', money(f.total))}
            {metrics('Gross profit', money(f.profit))}
            {metrics(
              'Gross margin',
              f.margin == null
                ? '—'
                : f.margin.toLocaleString(locale, { maximumFractionDigits: 2 }) + '%',
            )}
          </dl>
          <dl className="jobFacts">
            {Object.entries(progress(d.db, j, date())).map(([label, value]) =>
              metrics(label, value),
            )}
          </dl>
          {j.sourceChanges?.map((v) => (
            <p key={v.seat}>
              #{v.seat} {v.owner} / {money(v.low)} – {money(v.high)} / {tr('Monthly cost')}{' '}
              {money(v.cost || j.cost)}
              <br />
              {v.reason} {v.note}
            </p>
          ))}
        </>
      )}
      {['CPO', 'CEO'].includes(j.gate) && (
        <>
          {changed && (
            <p role="alert">
              {tr('Internal or Talent Pool availability changed. Return for review.')}
            </p>
          )}
          {available.length > 0 && (
            <details>
              <summary>
                {tr('Internal matches')} ({available.length})
              </summary>
              {available.map((p) => (
                <p key={p.id}>
                  {p.name} / {fmt(p.free)} / {p.skills.join(', ')}
                </p>
              ))}
            </details>
          )}
          {pool.length > 0 && (
            <small>
              Talent Pool / {tr('Confirm availability')}:{' '}
              {names(
                pool.map((x) => x.id),
                pool,
              )}
            </small>
          )}
          {!!financial && (
            <>
              <h2>{tr('Decision summary')}</h2>
              {Number.isFinite(daysLeft) && (
                <small>
                  {tr(daysLeft < 0 ? 'Days overdue' : 'Days until start')} {Math.abs(daysLeft)}
                </small>
              )}
              {j.gate === 'CEO' && (
                <span>
                  {tr('CPO recommendation')}{' '}
                  <b>
                    {j.funded} / {j.qty}
                  </b>
                </span>
              )}
              {f.outside > 0 &&
                j.high &&
                draft.budget &&
                Number(j.high) !== Number(draft.budget) && (
                  <small>
                    {tr('Change from TA maximum')} {money(draft.budget - j.high)}
                  </small>
                )}
              <p>
                <b>{tr(draft.status)}</b> / {f.count} {tr('of')} {j.qty}{' '}
                {tr('Seats needed').toLowerCase()}
              </p>
              <dl className="jobFacts">
                {metrics('Internal matches', f.internal)}
                {metrics('Talent Pool', f.pool)}
                {metrics('External hires needed', f.open)}
              </dl>
              {j.qty > f.count && (
                <p>
                  {tr('Remaining seats stay with CPO for review.')} <b>{j.qty - f.count}</b>
                </p>
              )}
              {f.pool > 0 && (
                <small>
                  {tr('Talent Pool')}: {talent(j.talentIds.slice(0, f.pool))}
                </small>
              )}
              {f.outside > 0 && (
                <p>
                  {tr('Approved range / offer limit')}{' '}
                  <b>
                    {money(+draft.approvedLow || null)} – {money(+draft.budget || null)}
                  </b>
                </p>
              )}
              <div className="economics">
                <strong>
                  {tr(f.verdict)}{' '}
                  {f.margin != null &&
                    ' / ' + f.margin.toLocaleString(locale, { maximumFractionDigits: 3 }) + '%'}
                </strong>
                <dl>
                  {metrics('Monthly rate (USD)', money(draft.monthly || null))}
                  {metrics('Monthly cost per person (USD)', money(draft.cost ? f.cost : null))}
                  {metrics('Monthly revenue', money(f.revenue))}
                  {metrics('Monthly cost', money(draft.cost ? f.total : null))}
                  {metrics('Gross profit', money(draft.cost ? f.profit : null))}
                  {metrics(
                    '12-month cost at full staffing',
                    money(draft.cost ? 12 * f.total : null),
                  )}
                </dl>
                <details className="metricHelp">
                  <summary>{tr('Cost components')}</summary>
                  <p>{tr('Monthly cost includes benefits and employer contributions.')}</p>
                </details>
                {f.margin != null && (
                  <small>
                    {tr('Cost ceiling for 35% margin')} {money(+draft.monthly * 0.65)}
                  </small>
                )}
              </div>
              {j.inputRate > 0 && (
                <small>
                  {tr('Original HM rate')} {j.inputRate} {j.currency} / {tr(j.unit)}{' '}
                  {j.fx && ' / ' + j.fx + ' VND/USD'}{' '}
                  {j.unit === 'Day' && ' / ' + j.daysPerMonth + ' ' + tr('Billable days per month')}
                </small>
              )}
              <dl className="jobFacts">
                {draft.internalCost > 0 &&
                  f.internal > 0 &&
                  metrics('Internal cost per person (USD)', money(draft.internalCost))}
                {f.outside > 0 &&
                  metrics('External cost per person (USD)', money(draft.cost || null))}
                {draft.envelope > 0 &&
                  metrics('Available monthly budget (USD)', money(draft.envelope))}
                {metrics('Budget remaining', money(calc.balance))}
                {metrics('Revenue at risk from delay', draft.delayDays ? money(calc.delay) : '—')}
                {metrics('Cost over term', money(calc.total))}
                {metrics('Gross profit over term', money(calc.result))}
                {metrics(
                  'Comparable approved maximum',
                  benchmark.length ? money(median) + ' (n=' + benchmark.length + ')' : '—',
                )}
                {metrics(
                  'Monthly salary pool',
                  f.outside && draft.budget
                    ? money(f.outside * draft.approvedLow) + ' – ' + money(f.outside * draft.budget)
                    : '—',
                )}
              </dl>
              {f.internal > 0 && f.outside > 0 && (
                <div className="compare">
                  {cols('Monthly cost', tr('Mixed staffing'), tr('All external'))}
                  {cols('Monthly cost', money(f.total), money(calc.alternative))}
                  {cols(
                    'Gross profit',
                    money(f.profit),
                    money(f.revenue && calc.alternative ? f.revenue - calc.alternative : null),
                  )}
                  {cols('Internal savings', money(calc.savings), '—')}
                </div>
              )}
              {draft.delayDays > 0 && (
                <small>
                  {tr('Delay in working days')} {draft.delayDays} / {tr('Billable days per month')}{' '}
                  {j.daysPerMonth || 22}
                </small>
              )}
              {f.margin === null && (
                <small>{tr('A rate and full cost are needed to evaluate profitability.')}</small>
              )}
              {f.margin != null && f.margin < 35 && (
                <p>
                  {tr('Monthly gap to 35% margin')} <b>{money(f.total - f.revenue * 0.65)}</b>
                </p>
              )}
              <strong>{tr(flags.length ? 'CEO approval required' : 'Within CPO authority')}</strong>
              {flags.length > 0 && (
                <ul>
                  {flags.map((k) => (
                    <li key={k}>{tr(k)}</li>
                  ))}
                </ul>
              )}
              {j.gate === 'CEO' && f.pool > 0 && (
                <strong>
                  {tr(
                    j.fallback
                      ? 'Allow external sourcing if Talent Pool falls through'
                      : 'Changes outside the approved terms require new approval.',
                  )}
                </strong>
              )}
              {j.cpoNote && (
                <p>
                  <b>{tr('CPO rationale')}</b>
                  <br />
                  {j.cpoNote}
                </p>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
