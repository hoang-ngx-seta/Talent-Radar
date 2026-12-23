import {policyFor as financePolicy} from './poPolicy.js';
import { limits } from './approvalFinance.js';
import { internalRanking } from './internalMatch.js';
import { MatchList } from './JobSummary.jsx';
import { usd } from './money.js';
import { defaults, thresholds, roster } from './recruiting.js';
import { Amendment } from './Amendment.jsx';
import { different } from './evaluation.js';
import { SourceReview } from './SourceReview.jsx';
import { Brief } from './Brief.jsx';
import { Picks, RequestForm } from './Intake.jsx';
import { startPool, sourceCapacity, proposal, scenario, requestApproval } from './decision.js';
import { delegates } from './access.js';
import React from 'react';
import { useLanguage } from './i18n.js';
import { PayLevel } from './CandidateReview.jsx';
import { Action, Field } from './Planning.jsx';
import {
  demandTypes,
  exceptions,
  marginOf,
  matches,
  outcome,
  policy,
  transition,
} from './workflow.js';
// Public holidays are typed as dd/mm/yyyy, one per line or separated by commas.
const holidayList = (text) =>
  [
    ...new Set(
      String(text || '')
        .split(/[\n,;]+/)
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ]
    .map((s) => {
      const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
      const iso = m && `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
      if (!iso || new Date(iso + 'T00:00Z').toISOString().slice(0, 10) !== iso)
        throw Error('Enter each holiday as dd/mm/yyyy.');
      return iso;
    })
    .sort();
export function Rules({ d }) {
  const { tr, lang } = useLanguage(),
    rules = policy(d.db);
  const floor = rules.margin ?? '';
  return (
    <section className="flow review approvalRules">
      <h2>{tr('Approval rules')}</h2>
      <Action
        label="Save approval rules"
        run={(v, form) => {
          // Checked before saving, so the form can say what to fix.
          if (+v.taSubmit < +v.taAccept) throw Error('Submission must follow acceptance.');
          if (v.margin !== '' && (+v.margin < 0 || +v.margin>=100)) throw Error('Check the budget.');
          if (['urgent','backfill','strategic','signed','pending'].some(k =>
            !Number.isInteger(+v['days'+k]) || +v['days'+k] < 1)) throw Error('Check approval expiry.');
          if (v.margin === '' || +v.minimumGM > +v.margin || +v.minimumDM > +v.targetDM)
            throw Error('Check financial policy.');
          const holidays = holidayList(v.holidays);
          return d.write(
            'Approval rules saved',
            (db) => {
              db.rules = {
                ...db.rules,
                expiryDays:Object.fromEntries(['urgent','backfill','strategic','signed','pending'].map(k=>[k,+v['days'+k]])),
                taAccept: +v.taAccept,
                taSubmit: +v.taSubmit,
                recruitment: Object.fromEntries(Object.keys(defaults).map((k) => [k, +v[k]])),
                unbudgeted: true,
                over: true,
                margin: +v.margin,
                targetDM: +v.targetDM, minimumGM: +v.minimumGM, minimumDM: +v.minimumDM,
                overhead: +v.overhead,
                payrollLimit: +v.payrollLimit || null,
                holdDays: +v.holdDays,
                version: (db.rules?.version || 0) + 1,
                types: form.getAll('types'),
                fx: v.fx === '' ? null : +v.fx,
                days: +v.days,
                holidays,
              };
            },
            () => {},
          );
        }}
      >
        <div className="workpair">
          <details><summary>{lang==='vi'?'Hiệu lực phê duyệt (ngày)':'Approval validity (days)'}</summary>
            {['urgent','backfill','strategic','signed','pending'].map(key=>
              <Field key={key} name={'days'+key} min="1" type="number" label={lang==='vi'?{urgent:'Tuyển gấp',backfill:'Thay thế',strategic:'Chiến lược',signed:'Đã ký',pending:'Chưa ký'}[key]:key} defaultValue={d.db.rules?.expiryDays?.[key] ?? ""}/>)}
          </details>
          <Field
            name="overhead"
            label="Employer costs (%)"
            type="number"
            min={0}
            max={200}
            defaultValue={rules.overhead ?? ''}
          />
          <Field
            name="holdDays"
            label="Hold (working days)"
            type="number"
            min={1}
            max={720}
            defaultValue={rules.holdDays || 3}
          />
        </div>
        <div className="workpair">
          <Field
            label="TA acceptance (working hours)"
            name="taAccept"
            type="number"
            min={1}
            max={720}
            defaultValue={rules.taAccept || 24}
          />
          <Field
            label="TA submission (working hours)"
            name="taSubmit"
            type="number"
            min={1}
            max={720}
            defaultValue={rules.taSubmit || 48}
          />
        </div>
        <details className="metricHelp">
          <summary>{tr('Working hours')}</summary>
          <p>
            {tr(
              'Both deadlines run from receipt. Count only working hours in Vietnam, Monday to Friday from 08:00 to 12:00 and 13:00 to 17:00.',
            )}
          </p>
        </details>
        <fieldset className="intake">
          <legend>{tr('Recruitment alerts')}</legend>
          <div className="workpair">
            {Object.entries(thresholds).map(([key, label]) => (
              <Field
                key={key}
                label={label}
                name={key}
                type="number"
                min={1}
                max={8760}
                defaultValue={rules.recruitment?.[key] ?? defaults[key]}
              />
            ))}
          </div>
        </fieldset>
        <fieldset className="intake systemValues">
          <legend>{tr('System values')}</legend>
          <Field
            name="payrollLimit"
            label={
              lang === 'vi'
                ? 'Hạn mức lương tuyển ngoài mỗi tháng (USD)'
                : 'Monthly external payroll limit (USD)'
            }
            type="number"
            min="1"
            required={false}
            defaultValue={rules.payrollLimit ?? ''}
          />
          <div className="workpair">
            <Field
              name="fx"
              label="VND per USD"
              type="number"
              min={1}
              step="any"
              required={false}
              defaultValue={rules.fx ?? ''}
            />
            <Field
              name="days"
              label="Billable days per month"
              type="number"
              min={1}
              max={31}
              defaultValue={rules.days || 22}
            />
          </div>
          <label>
            <span>{tr('Public holidays (dd/mm/yyyy)')}</span>
            <textarea
              name="holidays"
              rows={3}
              defaultValue={(rules.holidays || [])
                .map((x) => x.split('-').reverse().join('/'))
                .join('\n')}
            />
          </label>
        </fieldset>
        <strong>
          {lang === 'vi' ? 'Mọi yêu cầu qua CPO và CEO' : 'Every request goes through CPO and CEO'}
        </strong>
        <p>
          {lang === 'vi'
            ? `Gắn cờ khi ngoài ngân sách hoặc biên lợi nhuận dưới ${floor}%.`
            : `Flag unbudgeted requests and margins below ${floor}%.`}
        </p>
        <Field
          label={lang === 'vi' ? 'GM mục tiêu (%)' : 'Target GM (%)'}
          type="number"
          name="margin"
          max={100}
          step="any"
          defaultValue={floor}
        />
        {['minimumGM','targetDM','minimumDM'].map((key,i) =>
          <Field key={key} type="number" name={key} min={0} max={99.99} step="any"
            label={(lang==='vi' ? ['GM tối thiểu (%)','DM mục tiêu (%)','DM tối thiểu (%)'] :
              ['Minimum GM (%)','Target DM (%)','Minimum DM (%)'])[i]}
            defaultValue={rules[key] ?? ''} />)}
        <fieldset className="intake">
          <legend>{lang === 'vi' ? 'Loại nhu cầu cần lưu ý' : 'Demand types to flag'}</legend>
          <div className="row">
            {demandTypes.map((type) => (
              <label className="row" key={type}>
                <input
                  name="types"
                  value={type}
                  type="checkbox"
                  defaultChecked={rules.types.includes(type)}
                />
                {tr(type)}
              </label>
            ))}
          </div>
        </fieldset>
      </Action>
    </section>
  );
}
export function ApprovalSummary({ db, j, draft, access, flags }) {
  const { lang, locale, tr } = useLanguage();
  const vi = lang === 'vi';
  const proposal = j.recommendation;
  const notes = [...new Set([proposal?.reason, j.cpoNote].filter(Boolean))];
  const financial = access?.field?.('margin') > 0 && access.field('budget') > 0
    ? requestApproval(db, draft) : null;
  const pct = n => n == null ? '—' : n.toLocaleString(locale, { maximumFractionDigits: 2 }) + '%';
  const count = proposal?.count ?? j.funded ?? j.qty;
  const monthly = financial && scenario(draft);
  if (flags) {
    const reasons = flags.map(flag => {
      if (flag === 'Requested by CPO')
        return vi ? 'Người đề xuất yêu cầu duyệt' : 'Requested by the proposer';
      if (flag !== 'Below margin target') return tr(flag);
      if (!financial) return vi ? 'Biên lợi nhuận dưới mục tiêu' : 'Margin below target';
      const target = pct(limits(db, draft, monthly).targetGM);
      return vi ? `Biên lợi nhuận gộp dưới mức yêu cầu ${target}` : `Gross margin below the ${target} target`;
    });
    return (
      <div className="approvalSummary">
        <strong>{vi ? 'Đề xuất phê duyệt' : 'Approval proposal'}</strong>
        {proposal?.opposed && <p className="approvalWarning">{vi ? 'Không đồng ý với phương án' : 'The proposer objects'}</p>}
        <dl className="approvalFigures">
          <div><dt>{vi ? 'Số vị trí' : 'Positions'}</dt><dd>{count}</dd></div>
          {financial && <>
            <div><dt>{vi ? 'Chi phí hàng tháng' : 'Monthly cost'}</dt><dd>{usd(monthly.total)}</dd></div>
            <div><dt>{vi ? 'Biên lợi nhuận gộp' : 'Gross margin'}</dt><dd>{pct(financial.gm)}</dd></div>
            <div><dt>{vi ? 'Biên lợi nhuận trực tiếp' : 'Direct margin'}</dt><dd>{pct(financial.dm)}</dd></div>
          </>}
        </dl>
        <div className="approvalBasis">
          {reasons.length > 0 && <p className="approvalWarning">{reasons.join(' · ')}</p>}
          {!flags.includes('Unbudgeted') && <p>{tr(j.status || '—')}</p>}
        </div>
        {notes.length > 0 && <details className="approvalNotes">
          <summary>{vi ? 'Giải trình của người đề xuất' : 'Proposer’s explanation'}</summary>
          {notes.map(note => <p key={note}>{note}</p>)}
        </details>}
      </div>
    );
  }
  return (
    <div className="approvalSummary">
      <strong>{vi ? 'Đề xuất của CPO' : 'CPO recommendation'}</strong>
      <p>{proposal?.opposed && (vi ? 'Không đồng ý · ' : 'Opposed · ')}
        {count} {vi ? 'vị trí' : 'positions'}
      </p>
      {notes[0] && <p>{notes[0]}</p>}
      {financial && <dl className="jobFacts">
        <div><dt>{vi ? 'Chi phí tháng' : 'Monthly cost'}</dt><dd>{usd(monthly.total)}</dd></div>
        <div><dt>GM</dt><dd>{pct(financial.gm)}</dd></div>
        <div><dt>DM</dt><dd>{pct(financial.dm)}</dd></div>
      </dl>}
    </div>
  );
}

export function Review({ d, j }) {
  const { tr, fmt, locale } = useLanguage(),
    role = j.gate;
  const pool = matches(d.db, j),
    talent = d.talentMatches(j);
  const revised = role === 'TA Manager' && j.history?.at(-1)?.role === 'Hiring Manager';
  const [selected, set] = React.useState(() =>
    ((revised ? j.hmInternal : j.selected) || j.hmInternal || [])
      .filter((id) => pool.some((p) => p.id === id))
      .slice(0, j.qty),
  );
  const [ids, pick] = React.useState(() =>
    ((revised ? j.hmTalent : j.talentIds) || j.hmTalent || [])
      .filter((id) => talent.some((p) => p.id === id))
      .slice(0, j.qty - selected.length),
  );
  const [values, change] = React.useState({
    monthly: j.monthly ?? '',
    cost: j.cost ?? '',
    internalCost: j.internalCost ?? '',
    delayDays: j.delayDays ?? '',
    budget: j.budget ?? j.high ?? '',
    approvedLow: j.approvedLow ?? j.low ?? '',
    status: j.status || 'Budgeted',
    funded: j.funded || j.qty,
    escalate: false,
    low: j.low || '',
    high: j.high || '',
  });
  const value = (name) => ({
    value: values[name],
    onChange: (e) => change({ ...values, [name]: e.target.value }),
  });
  const external = j.qty - selected.length;
  const draft = role === 'CPO' ? proposal(j, values) : { ...j, funded: +values.funded };
  const route = role === 'CPO' ? requestApproval(d.db, draft, values.oppose).route : null;
  const flags = exceptions(d.db, draft);
  const f = scenario(draft);
  const own = d.canReview(role);
  const unpriced =
    role === 'CPO' && (!(draft.monthly > 0) || (f.outside > 0 && !(draft.budget > 0)));
  const [decision, decide] = React.useState(role === 'TA Manager' ? 'returnHM' : 'return');
  const decisionLabel =
    decision === 'decline'
      ? 'Decline request'
      : decision === 'returnHM'
        ? 'Return to HM'
        : role === 'CEO'
          ? 'Return to CPO'
          : 'Return to TA';

  const verdict = role === 'TA Manager' && own ? j.payCheck?.range?.level || null : null;
  const recruiters = roster(d.db, j);
  const reviewers = own ? delegates(d.db, j).filter((u) => u.id !== d.access.identity) : [];
  const submit = (v) =>
    d.write(
      (db) => [
        outcome(
          j,
          db.jobs.find((x) => x.id === j.id),
        ),
        j.title,
      ],
      (db) =>
        transition(db, j.id, role, {
          ...v,
          actor: d.access.user?.name,
          identity: d.access.identity,
        }),
    );
  return (
    <section className="flow review">
      {j.submittedBy && (
        <p>
          {tr('Prepared by')} <b>{j.submittedName}</b>{' '}
          {j.gate === 'Hiring Manager' &&
            !j.hmConfirmed &&
            !j.reason &&
            tr('Awaiting HM confirmation')}
        </p>
      )}
      {j.delegate && (
        <small>
          {tr('Assigned reviewer')} {j.delegate.name}
        </small>
      )}
      {!!reviewers.length && (
        <details>
          <summary>{tr('Assign review')}</summary>
          <Action
            label="Assign review"
            run={(v) =>
              d.write('Assign review', (db) => {
                const row = db.jobs.find((x) => x.id === j.id),
                  u = delegates(db, row).find((x) => x.id === v.reviewer);
                if (!u) throw Error('Access denied.');
                row.delegate = {
                  id: u.id,
                  name: u.name,
                  by: d.access.identity,
                  job: j.id,
                  until: Date.now() + Number(v.days) * 86400000,
                };
                row.history = [
                  ...(row.history || []),
                  {
                    role,
                    gate: role,
                    actor: d.access.user?.name,
                    time: Date.now(),
                    reason: u.name + ' / ' + v.reason,
                    assignment: true,
                  },
                ];
              })
            }
          >
            <label>
              {tr('Assigned reviewer')}
              <select required name="reviewer">
                {reviewers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {locale === 'vi-VN' ? 'Thời hạn ủy quyền (ngày)' : 'Delegation period (days)'}
              <select name="days" defaultValue="7">
                {[1, 3, 7, 14, 30].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <Field name="reason" label="Reason" />
          </Action>
        </details>
      )}
      {j.parent && <small>{tr('Remaining positions after partial approval')}</small>}
      {j.reason && (
        <dl className="jobFacts returnNote">
          <div>
            <dt>
              {j.gate === 'Hiring Manager' && j.history?.length
                ? tr('Why TAM returned it')
                : tr('Reason')}
            </dt>
            <dd>{j.reason}</dd>
          </div>
        </dl>
      )}
      {role === 'Hiring Manager' && j.requesterId === d.access.identity && d.create ? (
        <RequestForm original={j} d={d} />
      ) : (
        <Brief d={d} j={j} draft={draft} />
      )}
      {role === 'Approved' && j.scout && !d.manage && (
        <p>
          {tr('Sourcing notes')} / {j.scout}
        </p>
      )}
      {role === 'Approved' && <Amendment j={j} d={d} />}
      {role === 'Approved' && !j.amendment && <SourceReview d={d} j={j} recruiters={recruiters} />}

      {role === 'Approved' &&
        j.followUp?.map((c) => (
          <div key={c.id} className="row">
            <strong>{c.name}</strong>
            <span>{c.skills.join(', ')}</span>
            <button
              type="button"
              onClick={() => {
                let id;
                d.write(
                  'Applied from talent pool',
                  (db) => {
                    id = startPool(db, j.id, c.id);
                  },
                  () => d.nav('candidates', { modal: 'candidate', id }),
                );
              }}
            >
              {tr('Create application')}
            </button>
          </div>
        ))}
      {role === 'Approved' && d.canAdd && j.filled < j.qty && sourceCapacity(j) && (
        <button type="button" onClick={() => d.nav('candidates', { modal: 'add', id: j.id })}>
          {tr('Start recruitment')}
        </button>
      )}
      {role === 'Approved' &&
        Object.values(Object.groupBy(j.offerBands || [], b=>[b.low,b.high].join('/'))).map(([b,...others]) => (
          <p key={b.seat || 'base'} className="notice">
            {tr('Approved salary')}
            {others.length ? ' × '+(others.length+1) : ''}:{' '}
            <b>
              {usd(b.low)} – {usd(b.high)}
            </b>
          </p>
        ))}
      {own && role === 'TA Manager' && (
        <Action label="Send to CPO" run={(v) => submit({ ...v, selected, talentIds: ids })}>
          <h2>{tr('Review internal availability')}</h2>
          <small>
            {tr(
              'Selected people receive a full allocation from the requested date after approval.',
            )}
          </small>
          <MatchList ranking={internalRanking(d.db, j)} />
          <Picks list={pool} ids={selected} set={set} max={j.qty - ids.length} />
          <strong>Talent Pool ({talent.length})</strong>
          <Picks list={talent} ids={ids} set={pick} max={external} />
          <strong>
            {tr('External hires needed')} {external - ids.length}
          </strong>
          <label>
            {tr('Recruiter')}
            <select required name="owner" defaultValue={j.selected ? j.owner : ''}>
              <option value="">{tr('Choose a recruiter.')}</option>
              {recruiters.map((x) => (
                <option key={x} value={x}>
                  {x} (
                  {
                    d.jobs.filter((y) => y.owner === x && y.gate === 'Approved' && y.filled < y.qty)
                      .length
                  }{' '}
                  {tr('open positions')})
                </option>
              ))}
            </select>
          </label>
          <div className="workpair">
            <Field
              name="low"
              label="Proposed salary – min (USD)"
              type="number"
              min={1}
              {...value('low')}
            />
            <Field
              name="high"
              label="Proposed salary – max (USD)"
              type="number"
              min={1}
              {...value('high')}
            />
          </div>
          {external > 0 && verdict && (
            <p className="payLevelRow" role="status">
              <span>{tr('Saved maximum pay')}</span>
              <PayLevel level={verdict} />
            </p>
          )}
          <Field
            name="reason"
            label="Proposal rationale"
            defaultValue={j.benchReason || ''}
            required={
              different(j, selected, ids) ||
              (external > 0 && (pool.length > selected.length || verdict === 'Over'))
            }
          />
          <label className="row">
            <input required type="checkbox" name="reviewed" />
            {tr('I reviewed internal availability')}
          </label>
        </Action>
      )}
      {own && role === 'CPO' && (
        <Action label={route === 'ceo' ? 'Send to CEO' : 'Approve request'} run={submit} disabled={unpriced || route === 'blocked'}>
          <h2>{tr('Funding')}</h2>
          <div className="workpair">
            <label>
              {tr('Budget source')}
              <select name="status" {...value('status')}>
                {['Budgeted', 'Unbudgeted'].map((k) => (
                  <option value={k} key={k}>
                    {tr(k)}
                  </option>
                ))}
              </select>
            </label>
            <Field
              type="number"
              label="Approved headcount"
              name="funded"
              min={Math.max(1, j.selected.length)}
              max={j.qty}
              {...value('funded')}
            />
          </div>
          {values.funded < j.qty && (
            <small>{tr('Remaining positions stay with CPO for review.')}</small>
          )}
          {f.outside > 0 && (
            <div className="workpair">
              <Field
                name="approvedLow"
                label="Approved salary – min (USD)"
                type="number"
                min={1}
                {...value('approvedLow')}
              />
              <Field
                name="budget"
                label="Approved salary – max (USD)"
                type="number"
                min={+values.approvedLow || 1}
                {...value('budget')}
              />
            </div>
          )}
          <div className="workpair">
            {d.access.field('rate') > 0 && (
              <Field
                name="monthly"
                label="Client rate (USD/month, optional)"
                type="number"
                step="any"
                min={0.01}
                required={false}
                disabled={d.access.field('rate') !== 2}
                {...value('monthly')}
              />
            )}
            <Field
              name="cost"
              type="number"
              min={f.outside ? Math.max(+values.budget, 1) : 1}
              label={
                f.internal && f.outside && values.internalCost
                  ? 'External cost per person (USD)'
                  : 'Monthly cost per head (USD)'
              }
              step="any"
              {...value('cost')}
            />
          </div>
          {f.outside > 0 && f.internal > 0 && (
            <Field
              name="internalCost"
              label="Internal cost per person (USD)"
              type="number"
              step="any"
              min={1}
              required={false}
              {...value('internalCost')}
            />
          )}
          <Field
            name="delayDays"
            label="Delay in working days"
            type="number"
            min={0}
            max={365}
            required={false}
            {...value('delayDays')}
          />
          <small>{tr('Include all costs. The approved maximum is the offer limit.')}</small>
          {unpriced && (
            <p role="alert">{tr('Enter the client rate and salary before approving.')}</p>
          )}
          {!unpriced && (
            <label className="row">
              <input
                type="checkbox"
                name="oppose"
                checked={!!values.oppose}
                onChange={(e) => change({ ...values, oppose: e.target.checked })}
              />
              {locale === 'vi-VN' ? 'Không đồng ý và trình CEO' : 'Oppose and submit to CEO'}
            </label>
          )}
          {f.pool > 0 && (
            <label className="row">
              <input name="fallback" type="checkbox" defaultChecked={!!j.fallback} />
              {tr('Allow external sourcing if Talent Pool falls through')}
            </label>
          )}
          <Field
            name="cpoNote"
            label="CPO reason"
            defaultValue={j.cpoNote || ''}
            required={
              values.oppose || f.margin == null || f.margin < financePolicy(d.db,j).targetGM
            }
          />
          <strong role="status">
            {tr(values.cost ? f.verdict : 'Not assessed')}{' '}
            {values.cost &&
              f.margin != null &&
              d.access.field('margin') > 0 &&
              f.margin.toFixed(2) + '%'}
          </strong>
          {flags.length > 0 && <small>{flags.map(tr).join(', ')}</small>}
        </Action>
      )}
      {own && role === 'CEO' && (
        <Action label="Approve position" run={submit}>
          <ApprovalSummary db={d.db} j={j} draft={draft} access={d.access} />
          <Field
            type="number"
            name="funded"
            label="Approved headcount"
            min={Math.max(1, j.selected.length)}
            max={j.qty}
            {...value('funded')}
          />
          {values.funded < j.qty && (
            <small>{tr('Remaining positions stay with CPO for review.')}</small>
          )}
        </Action>
      )}
      {own && (
        <details>
          <summary>{tr(role === 'TA Manager' ? 'Return to HM' : 'Return or decline')}</summary>
          <Action label={decisionLabel} run={submit} danger>
            <label>
              {tr('Decision')}
              <select name="decision" value={decision} onChange={(e) => decide(e.target.value)}>
                {role !== 'TA Manager' && (
                  <option value="return">
                    {tr(role === 'CEO' ? 'Return to CPO' : 'Return to TA')}
                  </option>
                )}
                {j.requesterId && <option value="returnHM">{tr('Return to HM')}</option>}
                {role === 'CEO' && <option value="decline">{tr('Decline')}</option>}
              </select>
            </label>
            <small>
              {tr(
                decision === 'decline'
                  ? 'Declining ends this request.'
                  : 'The recipient can edit and resubmit this request.',
              )}
            </small>
            <Field name="reason" label="Reason" />
          </Action>
        </details>
      )}
    </section>
  );
}
