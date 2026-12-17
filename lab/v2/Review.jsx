import { defaults, thresholds, roster } from './recruiting.js';
import { Amendment } from './Amendment.jsx';
import { different } from './evaluation.js';
import { SourceReview } from './SourceReview.jsx';
import { Brief } from './Brief.jsx';
import { Picks, RequestForm } from './Intake.jsx';
import { startPool, sourceCapacity, proposal, scenario } from './decision.js';
import { delegates } from './access.js';
import React from 'react';
import { useLanguage } from './i18n.js';
import { Action, Field } from './Planning.jsx';
import { demandTypes, exceptions, marginOf, matches, policy, transition } from './workflow.js';
export function Rules({ d }) {
  const { tr } = useLanguage(),
    rules = policy(d.db);
  return (
    <section className="flow review approvalRules">
      <h2>{tr('Approval rules')}</h2>
      <p>{tr('TA checks internal availability and proposes salaries. CPO reviews funding.')}</p>
      <Action
        label="Save approval rules"
        run={(v, form) =>
          d.write(
            'Approval rules saved',
            (db) => {
              if (+v.taSubmit < +v.taAccept) throw Error('Submission must follow acceptance.');
              db.rules = {
                taAccept: +v.taAccept,
                taSubmit: +v.taSubmit,
                recruitment: Object.fromEntries(Object.keys(defaults).map((k) => [k, +v[k]])),
                unbudgeted: true,
                over: true,
                margin: v.margin === '' ? null : +v.margin,
                overhead: +v.overhead,
                sla: +v.sla,
                types: form.getAll('types'),
              };
            },
            () => {},
          )
        }
      >
        <div className="workpair">
          <Field
            name="overhead"
            label="Employer costs (%)"
            type="number"
            min={0}
            max={200}
            defaultValue={rules.overhead ?? 20}
          />
          <Field
            name="sla"
            label="Review and hold (hours)"
            type="number"
            min={1}
            max={720}
            defaultValue={rules.sla || 48}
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
        <small>{tr('Both deadlines run from receipt. Count only working hours in Vietnam, Monday to Friday from 08:00 to 12:00 and 13:00 to 17:00.')}</small>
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
        <strong>{tr('Send to CEO if any condition applies')}</strong>
        <p>
          {tr(
            'All external hires, unbudgeted requests and margins below 25% require CEO approval.',
          )}
        </p>
        <Field
          label="Minimum gross margin (%, optional)"
          type="number"
          name="margin"
          min={25}
          max={100}
          step="any"
          defaultValue={rules.margin == null ? '' : Math.max(25, rules.margin)}
          required={false}
        />
        <small>{tr('Margin rules apply only when both rate and cost are known.')}</small>
        <fieldset className="intake">
          <legend>{tr('Demand types requiring CEO approval')}</legend>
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
    envelope: j.envelope ?? '',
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
  const flags = exceptions(d.db, draft);
  const f = scenario(draft);
  const own = d.canReview(role);
  const [decision, decide] = React.useState(role === 'TA Manager' ? 'decline' : 'return');
  const decisionLabel =
    decision === 'decline'
      ? 'Decline request'
      : decision === 'returnHM'
        ? 'Return to HM'
        : role === 'CEO'
          ? 'Return to CPO'
          : 'Return to TA';

  const verdict =
    role === 'TA Manager' && own && +values.low > 0 && +values.high >= +values.low
      ? d.rateBand(j.id, values.high)
      : null;
  const recruiters = roster(d.db, j);
  const reviewers = own ? delegates(d.db, j).filter((u) => u.id !== d.access.identity) : [];
  const submit = (v) =>
    d.write(['Review saved', j.title], (db) =>
      transition(db, j.id, role, { ...v, actor: d.access.user?.name }),
    );
  return (
    <section className="flow review">
      <dl className="jobFacts">
        <div>
          <dt>{tr('Demand type')}</dt>
          <dd>{tr(j.demandType)}</dd>
        </div>
        <div>
          <dt>{tr('Requested by')}</dt>
          <dd>{tr(j.requesterName || j.requestedBy)}</dd>
        </div>
        <div>
          <dt>{tr('Current step')}</dt>
          <dd>{tr(j.gate)}</dd>
        </div>
      </dl>
      {j.submittedBy && (
        <p>
          {tr('Prepared by')} <b>{j.submittedName}</b>{' '}
          {j.gate === 'Hiring Manager' && !j.hmConfirmed && tr('Awaiting HM confirmation')}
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
                row.delegate = { id: u.id, name: u.name };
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
      {j.parent && <small>{tr('Remaining seats after partial approval')}</small>}
      {j.reason && <p className="notice">{j.reason}</p>}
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
        j.offerBands?.map((b) => (
          <small key={b.seat || 'base'}>
            {tr('Approved range / offer limit')} {b.seat ? '#' + b.seat : ''}{' '}
            <b>
              {b.low} – {b.high} USD
            </b>
          </small>
        ))}
      {own && role === 'TA Manager' && (
        <Action label="Send to CPO" run={(v) => submit({ ...v, selected, talentIds: ids })}>
          <h2>{tr('Review internal availability')}</h2>
          <small>
            {tr(
              'Selected people receive a full allocation from the requested date after approval.',
            )}
          </small>
          <Picks list={pool} ids={selected} set={set} max={j.qty - ids.length} />
          <strong>Talent Pool ({talent.length})</strong>
          <Picks list={talent} ids={ids} set={pick} max={external} />
          <strong>
            {tr('External hires needed')} {external - ids.length}
          </strong>
          {external > 0 && (
            <>
              <label>
                {tr('Recruiter')}
                <select required name="owner" defaultValue={j.selected ? j.owner : ''}>
                  <option value="">{tr('Choose a recruiter.')}</option>
                  {recruiters.map((x) => (
                    <option key={x} value={x}>
                      {x} (
                      {
                        d.jobs.filter(
                          (y) => y.owner === x && y.gate === 'Approved' && y.filled < y.qty,
                        ).length
                      }
                      )
                    </option>
                  ))}
                </select>
              </label>
              <small>{tr('Numbers show open positions per recruiter.')}</small>
              <div className="workpair">
                <Field
                  name="low"
                  label="Minimum monthly salary (USD)"
                  type="number"
                  min={1}
                  {...value('low')}
                />
                <Field
                  name="high"
                  label="Maximum monthly salary (USD)"
                  type="number"
                  min={1}
                  {...value('high')}
                />
              </div>
              {verdict && (
                <>
                  <strong role="status">{tr(verdict)}</strong>
                  <small>{tr('Estimate includes employer costs. CPO verifies the total.')}</small>
                </>
              )}
            </>
          )}
          <Field
            name="reason"
            label="Proposal rationale"
            defaultValue={j.benchReason || ''}
            required={
              different(j, selected, ids) ||
              (external > 0 && (pool.length > selected.length || verdict === 'Below target'))
            }
          />
          <label className="row">
            <input required type="checkbox" name="reviewed" />
            {tr('I reviewed internal availability')}
          </label>
        </Action>
      )}
      {own && role === 'CPO' && (
        <Action label={flags.length ? 'Send to CEO' : 'Approve position'} run={submit}>
          <h2>{tr('Funding')}</h2>
          <div className="workpair">
            <label>
              {tr('Budget status')}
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
              label="Funded seats"
              name="funded"
              min={Math.max(1, j.selected.length)}
              max={j.qty}
              {...value('funded')}
            />
          </div>
          {values.funded < j.qty && (
            <small>{tr('Remaining seats stay with CPO for review.')}</small>
          )}
          {f.outside > 0 && (
            <div className="workpair">
              <Field
                name="approvedLow"
                label="Approved minimum (USD)"
                type="number"
                min={1}
                {...value('approvedLow')}
              />
              <Field
                name="budget"
                label="Approved maximum (USD)"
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
                label="Monthly selling rate (USD, optional)"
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
                  : 'Monthly cost per person (USD)'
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
          <div className="workpair">
            <Field
              name="envelope"
              label="Available monthly budget (USD)"
              type="number"
              min={1}
              required={false}
              {...value('envelope')}
            />
            <Field
              name="delayDays"
              label="Delay in working days"
              type="number"
              min={0}
              max={365}
              required={false}
              {...value('delayDays')}
            />
          </div>
          <small>{tr('Include all costs. The approved maximum is the offer limit.')}</small>
          <label className="row">
            <input
              type="checkbox"
              name="escalate"
              checked={values.escalate}
              onChange={(e) => change({ ...values, escalate: e.target.checked })}
            />
            {tr('Requested by CPO')}
          </label>
          {f.pool > 0 && (
            <label className="row">
              <input name="fallback" type="checkbox" defaultChecked={!!j.fallback} />
              {tr('Allow external sourcing if Talent Pool falls through')}
            </label>
          )}
          <Field
            name="cpoNote"
            label="CPO rationale"
            defaultValue={j.cpoNote || ''}
            required={values.escalate || f.margin == null || f.margin < 35}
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
          <Field
            type="number"
            name="funded"
            label="Funded seats"
            min={Math.max(1, j.selected.length)}
            max={j.funded}
            {...value('funded')}
          />
          {values.funded < j.qty && (
            <small>{tr('Remaining seats stay with CPO for review.')}</small>
          )}
        </Action>
      )}
      {own && (
        <details>
          <summary>{tr(role === 'TA Manager' ? 'Decline request' : 'Return or decline')}</summary>
          <Action label={decisionLabel} run={submit} danger>
            <label>
              {tr('Decision')}
              <select name="decision" value={decision} onChange={(e) => decide(e.target.value)}>
                {role !== 'TA Manager' && (
                  <option value="return">
                    {tr(role === 'CEO' ? 'Return to CPO' : 'Return to TA')}
                  </option>
                )}
                {role === 'CPO' && j.requesterId && (
                  <option value="returnHM">{tr('Return to HM')}</option>
                )}
                <option value="decline">{tr('Decline')}</option>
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
      {j.history?.length > 0 && (
        <details>
          <summary>{tr('Approval history')}</summary>
          {j.history.map((entry) => (
            <p key={entry.time}>
              {entry.actor ? entry.actor + ' / ' : ''}
              {entry.amendment && tr('Request changes') + ' / '}
              {tr(entry.role)} → {tr(entry.gate)}{' '}
              <small>
                {new Date(entry.time).toLocaleString(locale, {
                  dateStyle: 'short',
                  timeStyle: 'short',
                })}
              </small>
              {tr(entry.reason)}
              {entry.changes?.map((x) => (
                <small key={x.key} style={{ display: 'block' }}>
                  {tr(x.key)}{' '}
                  {Array.isArray(x.from) ? x.from.join(', ') : tr(String(x.from ?? '—'))} →{' '}
                  {Array.isArray(x.to) ? x.to.join(', ') : tr(String(x.to ?? '—'))}
                </small>
              ))}
            </p>
          ))}
        </details>
      )}
    </section>
  );
}
