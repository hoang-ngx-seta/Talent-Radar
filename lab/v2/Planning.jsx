import { MD_PER_MM, workdays } from './requests/matching.js';
import { CheckWindow } from './Resources.jsx';
import { plus } from './capacity.js';
import React from 'react';
import { useLanguage } from './i18n.js';
import {
  book,
  date,
  finishOnboarding,
  forecast,
  gap,
  matchedSkills,
  offerDecision,
  onboardingTasks,
  release,
  withdrawHire,
} from './model.js';
import { mutate, createAllocations, monthRanges, updateAllocation } from './operations.js';
import { finance } from './workflow.js';
import { PayLevel } from './CandidateReview.jsx';

export function Action({
  label,
  run,
  children,
  danger = false,
  formRef,
  disabled = false,
  className,
  footer,
}) {
  const { tr } = useLanguage();
  const [busy, set] = React.useState(false),
    [error, fail] = React.useState('');
  return (
    <form
      className={className}
      ref={formRef}
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy || disabled) return;
        const values = new FormData(e.currentTarget);
        set(true);
        fail('');
        try {
          await run(Object.fromEntries(values), values);
        } catch (e) {
          fail(e.message);
        } finally {
          set(false);
        }
      }}
    >
      {children}
      {footer ? (
        footer(error && tr(error), busy || disabled)
      ) : (
        <>
          {error && <p role="alert">{tr(error)}</p>}
          <button type="submit" className={danger ? '' : 'primary'} disabled={busy || disabled}>
            {tr(busy ? 'Saving…' : label)}
          </button>
        </>
      )}
    </form>
  );
}
export function Field({ label, name, type = 'text', ...props }) {
  const { tr } = useLanguage();
  return (
    <label>
      {tr(label)}
      <input type={type} name={name} required {...props} />
    </label>
  );
}
export function Capacity({ d }) {
  const { tr, fmt, lang, locale } = useLanguage();
  const effort = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const initial = d.job || (!d.live && d.jobs.find((j) => j.id === d.route.allocationJob));
  const month = d.route.raMonth;
  const first = /^\d{4}-(0[1-9]|1[012])$/.test(month) ? month + '-01' : '';
  const begin = [date(), first, initial?.due || ''].sort().at(-1);
  const last =
    first &&
    new Date(Date.parse(first + 'T00:00Z') + 32 * 86400000).toISOString().slice(0, 7) + '-01';
  const [pid, pick] = React.useState(d.worker?.id || d.people[0]?.id);
  const [jid, choose] = React.useState(initial?.id || '');
  const p = d.people.find((x) => x.id === pid),
    j = d.jobs.find((x) => x.id === jid);
  const [start, setStart] = React.useState(begin),
    [end, setEnd] = React.useState(initial?.endDate || (last && plus(last, -1)) || plus(begin, 90)),
    [pct, setPct] = React.useState(
      +d.route.effort || Math.min(100, initial ? Math.round(gap(initial) * 100) : 100),
    );
  const [rates, setRates] = React.useState({});
  const [sending, lock] = React.useState(false);
  const periods = d.live ? monthRanges(start, end) : [];
  const monthly = periods.length > 1;
  const separateRates = monthly && d.server.atomicAllocations === true;
  if (!p) return <p>{tr('No results for these filters.')}</p>;
  return (
    <Action
      label="Save allocation"
      run={async (v) => {
        if (!workdays(start, end) || start < date()) throw Error('Check dates, effort and project.');
        if (d.live) {
          const rows = periods.map(row => ({
            ...row, planned_pct: separateRates ? (rates[row.date_from.slice(0,7)] ?? pct) : pct,
          }));
          lock(true);
          try {
            await createAllocations(pid, {project_id: v.project, role: v.role, bucket:v.bucket},
              rows, d.server.atomicAllocations);
          } finally {
            lock(false);
          }
          d.saved('allocation');
        } else
          d.write(
            ['Allocation saved', p.name],
            (n) =>
              book(n, pid, {
                project: v.project,
                job: jid,
                pct,
                start,
                end,
                role: v.role,
                work: v.work,
                skills: v.usedSkills?.trim()
                  ? v.usedSkills.split(',').map((s) => s.trim())
                  : undefined,
              }),
            () => d.nav('allocation'),
          );
      }}
    >
      <fieldset style={{display:'contents'}} inert={sending}>
      <label>
        {tr('Employee')}
        <select value={pid} onChange={(e) => pick(e.target.value)}>
          {d.people.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name} ({x.title})
            </option>
          ))}
        </select>
      </label>
      {d.live ? (
        <>
          <label>
            {tr('Project')}
            <select required name="project" defaultValue={d.job?.projectId || ''}>
              <option value="">{tr('Select project')}</option>
              {d.server.managed.map((x) => (
                <option key={x.project_id} value={x.project_id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          <Field name="role" label="Position" defaultValue={d.job?.title || p.title} />
          <label>
            {tr('Category')}
            <select name="bucket">
              <option value="billable">{tr('Billable')}</option>
              <option value="internal">{tr('Internal')}</option>
            </select>
          </label>
          <small>{tr('PM allocations do not close hiring openings.')}</small>
        </>
      ) : (
        <>
          <label>
            {tr('Business demand')}
            <select
              value={jid}
              onChange={(e) => {
                choose(e.target.value);
                const next = d.jobs.find((x) => x.id === e.target.value);
                if (next?.due) {
                  const begin = next.due > date() ? next.due : date();
                  setStart(begin);
                  setEnd(next.endDate || plus(begin, 90));
                  setPct(Math.min(100, Math.round(gap(next) * 100)));
                }
              }}
            >
              <option value="">{tr('Other project')}</option>
              {d.active
                .filter((x) => x.gate === 'Approved' && gap(x))
                .map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.title} ({x.client}), {matchedSkills(p, x).length}/{x.skills.length}
                  </option>
                ))}
            </select>
          </label>
          {j ? (
            <small>
              {tr('Due date')} {fmt(j.due)} ({gap(j)} FTE)
            </small>
          ) : (
            <Field name="project" label="Project" />
          )}
        </>
      )}
      <div className="workpair">
        <Field
          name="from"
          type="date"
          label="Start date"
          value={start}
          min={date()}
          onChange={(e) => setStart(e.target.value)}
        />
        <Field
          name="end"
          type="date"
          label="End date"
          value={end}
          min={start}
          max={(!d.live && j?.endDate) || undefined}
          onChange={(e) => setEnd(e.target.value)}
        />
      </div>
      {!separateRates && (
      <Field
        label={monthly ? (lang === 'vi' ? 'Tỷ lệ cho cả kỳ (%)' : 'Effort for all months (%)') : 'Effort (%)'}
        name="pct"
        type="number"
        value={pct || ''}
        min={1}
        max={100}
        onChange={(e) => setPct(Number(e.target.value))}
      />
      )}
      </fieldset>
      {monthly && (
        <div className="jobSheet">
          <table>
            <thead><tr><th>{lang==='vi'?'Tháng':'Month'}</th><th>RA (%)</th><th>MD</th><th>MM</th></tr></thead>
            <tbody>{periods.map(({date_from:from, date_to:to}) => {
              const key = from.slice(0,7);
              const value = separateRates ? rates[key] ?? pct : pct;
              const md = value * workdays(from,to) / 100;
              return <tr key={key}>
                <th scope="row">{key}</th>
                <td>{!separateRates ? value + '%' :
                  <input aria-label={'RA ' + key} type="number" min="1" max="100" required
                    readOnly={sending} value={value || ''}
                    onChange={e=>setRates({...rates,[key]:Number(e.target.value)})} />}</td>
                <td>{effort.format(md)}</td><td>{effort.format(md / MD_PER_MM)}</td>
              </tr>;
            })}</tbody>
          </table>
        </div>
      )}
      {!d.live && (
        <>
          <Field
            label="Position"
            name="role"
            defaultValue={j?.title || p.title}
            key={jid + pid}
            required={false}
          />
          <Field
            label="Skills"
            name="usedSkills"
            key={pid + jid + 'skills'}
            defaultValue={j?.skills.join(', ') || ''}
            required={false}
          />
          <Field label="Responsibilities" name="work" required={false} />
        </>
      )}
      {!d.live && <CheckWindow {...{ d, p, j, start, end }} effort={pct} change={setPct} />}
    </Action>
  );
}
export function Assignments({ d, p }) {
  const { tr, fmt, lang, fullDate } = useLanguage();
  const t = (vi, en) => (lang === 'vi' ? vi : en);
  const [target, setTarget] = React.useState(null),
    [reason, setReason] = React.useState('');
  const selected = p.assignments?.find((a) => a.id === target);
  const job = selected?.job && d.jobs.find((j) => j.id === selected.job);

  return (
    <section>
      <div className="title">
        <h2>{tr('Allocation')}</h2>
        {d.canAllocate && (
          <button type="button" onClick={() => d.open('assign', p.id)}>
            {tr('New allocation')}
          </button>
        )}
      </div>
      {(p.assignments || []).map((a) => (
        <div key={a.id} className="option">
          <span>
            {a.project} ({a.pct}%)
            <small>
              {fmt(a.start)} – {a.end === '9999-12-31' ? '…' : fmt(a.end)}
            </small>
          </span>
          {!d.live && a.job && d.access.can('budget') && a.start <= date() && a.end >= date() && (
            <label className="row">
              <input
                type="checkbox"
                checked={!!a.billable}
                onChange={(e) => {
                  const value = e.target.checked;
                  d.write(
                    'Confirmed billable',
                    (db) => {
                      db.people
                        .find((x) => x.id === p.id)
                        .assignments.find((x) => x.id === a.id).billable = value;
                    },
                    () => {},
                  );
                }}
              />
              {tr('Confirmed billable')}
            </label>
          )}
          {d.canAllocate && d.live && a.canManage && (
            <details>
              <summary>{tr('Edit allocation')}</summary>
              <Action
                label="Save allocation"
                run={async (v) => {
                  await updateAllocation(p.id, a, v.start, v.end, +v.effort);
                  d.saved('allocation');
                }}
              >
                <Field
                  name="start"
                  label="Start date"
                  type="date"
                  defaultValue={a.start === '1900-01-01' ? '' : a.start}
                />
                <Field
                  name="end"
                  label="End date"
                  type="date"
                  defaultValue={a.end === '9999-12-31' ? '' : a.end}
                />
                <Field
                  type="number"
                  label="Effort (%)"
                  name="effort"
                  min="1"
                  max="100"
                  defaultValue={a.pct}
                />
              </Action>
            </details>
          )}
          {d.canAllocate && !d.live && a.end >= date() && (
            <button
              type="button"
              onClick={() => {
                setTarget(a.id);
                setReason('');
              }}
            >
              {tr('Release')}
            </button>
          )}
        </div>
      ))}
      {selected && !d.live && d.canAllocate && (
        <div className="raCheck">
          <strong>
            {selected.start > date()
              ? t('Hủy phân bổ sắp tới', 'Cancel planned allocation')
              : t('Kết thúc phân bổ hôm nay', 'End allocation today')}
          </strong>
          <p>
            {selected.project} / {selected.pct}% / {fullDate(selected.start)} –{' '}
            {selected.end === '9999-12-31' ? '…' : fullDate(selected.end)}
          </p>
          {job && (
            <p>
              {job.title} / {t('Còn thiếu sau khi trả người', 'Remaining demand after release')}{' '}
              {Number((gap(job) + selected.pct / 100).toFixed(2))} FTE
            </p>
          )}
          <label>
            {t('Lý do', 'Reason')}
            <input
              name="releaseReason"
              maxLength={300}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <div>
            <button type="button" onClick={() => setTarget(null)}>
              {tr('Cancel')}
            </button>
            <button
              type="button"
              disabled={!reason.trim()}
              onClick={() =>
                d.write(
                  ['Allocation released', p.name],
                  (n) => release(n, p.id, target, reason, d.role),
                  () => setTarget(null),
                )
              }
            >
              {t('Xác nhận', 'Confirm release')}
            </button>
          </div>
        </div>
      )}
      {!d.live && !!p.allocationHistory?.length && (
        <details className="raRelease">
          <summary>
            {t('Lịch sử trả người', 'Release history')} ({p.allocationHistory.length})
          </summary>
          {p.allocationHistory.map((a) => (
            <p key={a.id}>
              {fullDate(a.released)} / {a.actor} / {a.project} ({a.pct}%)<small>{a.reason}</small>
            </p>
          ))}
        </details>
      )}
    </section>
  );
}
export function Forecast({ d }) {
  const { tr, locale, lang } = useLanguage();
  const [days, set] = React.useState(42);
  const [chance, prob] = React.useState(50),
    [monthly, rate] = React.useState('');
  const commercial = d.live ? finance(d.role) : d.access.field('rate') > 0;
  const source = d.jobs.filter((j) => j.due && j.due <= date(days));
  const result = forecast(
    d.live
      ? source.map((j) => ({ ...j, gate: j.gate === 'HRM' ? 'CPO' : j.gate, monthly, chance }))
      : source,
  );
  const number = (n) => n.toLocaleString(locale, { maximumFractionDigits: 2 });
  const approved = result.rows.filter((j) => j.gate === 'Approved').reduce((n, j) => n + gap(j), 0);
  const pending = result.rows.filter((j) => j.gate !== 'Approved').reduce((n, j) => n + gap(j), 0);
  const weighted = number(result.expected - approved);
  const until = new Date(`${date(days)}T12:00`).toLocaleDateString(locale);
  const money = (v) =>
    v.toLocaleString(locale, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  return (
    <section className="panel tablepanel">
      <div className="title">
        <h2>{tr('Demand forecast')}</h2>
        <select
          aria-label={tr('Forecast horizon')}
          value={days}
          onChange={(e) => set(+e.target.value)}
        >
          {[14, 42, 90, 180].map((n) => (
            <option key={n} value={n}>
              {n} {tr('days')}
            </option>
          ))}
        </select>
      </div>
      {d.live && commercial && (
        <div className="tools scenarioFields">
          <span>{tr('Scenario only. No changes saved.')}</span>
          <Field
            label="Probability (%)"
            type="number"
            min={0}
            max={100}
            value={chance}
            onChange={(e) => prob(Math.min(100, Math.max(0, +e.target.value)))}
          />
          <Field
            label="Monthly rate (USD)"
            type="number"
            min={0}
            value={monthly}
            onChange={(e) => rate(Math.max(0, +e.target.value) || '')}
          />
        </div>
      )}
      <div className="reportIntro">
        <strong>
          {tr('Expected effort')} {number(result.expected)} FTE{' '}
          {commercial && (
            <span className="metaValue">
              {tr('Monthly revenue')}{' '}
              {result.revenue == null ? tr('Missing selling rates') : money(result.revenue)}
            </span>
          )}
        </strong>
        <div className="forecastScope">
          {lang === 'vi' ? 'Trước điều chuyển' : 'Before transfers'} / {until}
        </div>
        <dl className="jobFacts">
          <div>
            <dt>{tr('Approved')}</dt>
            <dd>{number(approved)}</dd>
          </div>
          <div>
            <dt>{tr('Seats pending approval')}</dt>
            <dd>{number(pending)}</dd>
          </div>
          <div>
            <dt>{lang === 'vi' ? 'Theo xác suất' : 'Weighted pending'}</dt>
            <dd>{weighted} FTE</dd>
          </div>
        </dl>
        <details className="metricHelp">
          <summary>{tr('Forecast calculation')}</summary>
          <p>
            {lang === 'vi'
              ? '1 FTE tương đương một người làm toàn thời gian. Nhu cầu dự kiến bằng số chỗ đã duyệt còn trống cộng số chỗ chờ duyệt nhân với xác suất được duyệt.'
              : 'One FTE is one full-time employee. Expected demand adds approved vacancies to pending seats weighted by approval probability.'}
          </p>
          {commercial && (
            <p>
              {lang === 'vi'
                ? 'Doanh thu tính theo đơn giá tháng của từng vị trí.'
                : 'Revenue uses the monthly rate for each position.'}
            </p>
          )}
        </details>
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {[
                'Position',
                'Unfilled',
                'Probability',
                'Expected effort',
                ...(commercial ? ['Monthly rate (USD)', 'Monthly revenue'] : []),
              ].map((h) => (
                <th key={h}>{tr(h)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {!result.rows.length && (
              <tr>
                <td colSpan={6}>{tr('No demand in this period.')}</td>
              </tr>
            )}
            {result.rows.map((j) => (
              <tr key={j.id}>
                <td>
                  <button type="button" className="rowbutton" onClick={() => d.open('job', j.id)}>
                    {j.title}
                  </button>
                </td>
                <td>
                  {gap(j)}
                  <small>{tr(j.gate)}</small>
                </td>
                <td>{j.gate === 'Approved' ? 100 : j.chance}%</td>
                <td>{number(j.expected)} FTE</td>
                {commercial && (
                  <>
                    <td>{j.monthly > 0 ? money(Number(j.monthly)) : '—'}</td>
                    <td>{j.revenue == null ? '—' : money(j.revenue)}</td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
export function Levels({ d, p }) {
  const { tr, fullDate } = useLanguage();
  return (
    <section>
      <h2>{tr('Proficiency')}</h2>
      {p.skills.map((s) => {
        const level = p.levels?.[s];
        if (d.live && d.permit('people.worker.update') && p.skillIds[s])
          return (
            <Action
              key={s}
              label="Save level"
              run={async (v) => {
                await mutate(
                  `/people/v1/workers/${p.id}/skills/${p.skillIds[s]}`,
                  { level: Number(v.level) },
                  'PATCH',
                );
                d.saved();
              }}
            >
              <Field
                label={s}
                name="level"
                type="number"
                min="1"
                max="5"
                defaultValue={level || ''}
              />
            </Action>
          );
        return (
          <div className="option" key={s}>
            <span>{s}</span>
            <strong>{level ? `${level}/5` : tr('Unrated')}</strong>
          </div>
        );
      })}
      {!d.live && d.allowed('skills') && (d.member || d.access.can('verify')) && (
        <Action
          label="Save assessment"
          run={(v) =>
            d.write(
              `Skills updated for ${p.name}`,
              (n) => {
                const x = n.people.find((x) => x.id === p.id);
                const record = {
                  id: crypto.randomUUID(),
                  levels: Object.fromEntries(x.skills.map((s, i) => [s, Number(v[i]) || null])),
                  evidence: v.evidence,
                  assessed: date(),
                };
                if (v.extra?.trim()) {
                  const skill = v.extra.trim();
                  if (x.skills.some((k) => k.toLowerCase() === skill.toLowerCase()))
                    throw Error('Skill already listed.');
                  record.levels = Object.fromEntries([
                    ...Object.entries(record.levels),
                    [skill, Number(v.extraLevel)],
                  ]);
                }
                if (d.member) x.proposal = record;
                else {
                  Object.assign(x, {
                    skills: Object.keys(record.levels),
                    levels: record.levels,
                    evidence: record.evidence,
                    assessed: record.assessed,
                    verified: d.role,
                  });
                  x.assessments ??= [];
                  x.assessments.unshift({
                    ...record,
                    role: d.role,
                    op: 'Verify skills',
                    at: date(),
                  });
                }
              },
              () => {},
            )
          }
        >
          {p.skills.map((s, i) => (
            <label key={s}>
              {s}
              <select name={i} defaultValue={p.levels?.[s] || ''}>
                <option value="">{tr('Unrated')}</option>
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
          ))}
          <div className="workpair">
            <Field name="extra" label="Additional skill" required={false} maxLength={70} />
            <label>
              {tr('Additional skill level')}
              <select name="extraLevel">
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
          </div>
          <Field label="Evidence" name="evidence" defaultValue={p.evidence || ''} />
        </Action>
      )}
      {p.evidence && (
        <small>
          <time>{fullDate(p.assessed)}</time>
          <br />
          {p.evidence}
        </small>
      )}
    </section>
  );
}
export function Offer({ d, c }) {
  const { tr, fmt, lang } = useLanguage(),
    t = (vi, en) => (lang === 'vi' ? vi : en),
    o = c.offer,
    canApprove =
      d.access.can('approveOffer') && d.allowed('approvals') && o?.authorId !== d.access.identity;
  const decide = (state, v = {}) =>
    d.write(
      state,
      (n) => {
        const approval = ['Approved', 'Returned'].includes(state);
        const actor = approval
          ? d.access.has('ceo')
            ? 'CEO'
            : 'CPO'
          : d.rec
            ? 'Recruiter'
            : 'TA Manager';
        offerDecision(n, c.id, state, v, actor);
        if (state === 'Draft')
          n.candidates.find((x) => x.id === c.id).offer.authorId = d.access.identity;
      },
      () => {
        if ((state === 'Accepted' && !o.checks) || ['Passed', 'Waived'].includes(state))
          d.allowed('onboarding') ? d.nav('onboarding') : d.close();
      },
    );
  return (
    <section className="flow">
      <h2>
        {tr('Offer')} {o && `(v${o.version || 1})`}
      </h2>
      {d
        .position(c)
        .offerBands?.filter((b) => !b.seat || b.seat === c.seat)
        .map((b) => (
          <p key={b.seat || 'base'} className="notice">
            {t('Lương offer được duyệt', 'Approved salary')}: {b.low} – {b.high} USD
          </p>
        ))}
      {o && (
        <>
          <strong>
            {tr(o.state)} <span className="metaValue">{o.salary} USD</span>
          </strong>
          <p>
            {tr('Start date')} {fmt(o.start)}
            <br />
            {tr('Valid until')} {fmt(o.expires)}
          </p>
          <p>{[o.contract, o.location, o.schedule, o.benefits].filter(Boolean).join(', ')}</p>
          {o.reason && <p>{o.reason}</p>}
          {o.approver && (
            <small>
              {tr('Approved by')} {tr(o.approver)}
            </small>
          )}
        </>
      )}
      {d.manage &&
        d.access.field('offer') === 2 &&
        (!o || ['Counter', 'Expired', 'Returned', 'Declined'].includes(o.state)) && (
          <Action
            key={o?.version}
            label="Submit offer for approval"
            run={(v) => decide('Draft', v)}
          >
            <Field
              name="salary"
              label="Monthly salary (USD)"
              type="number"
              min="1"
              defaultValue={o?.salary}
            />
            <Field
              name="expires"
              label="Valid until"
              type="date"
              min={date()}
              defaultValue={date(3)}
            />
            <Field
              name="start"
              label="Start date"
              type="date"
              min={date()}
              defaultValue={date(7)}
            />
            {Object.entries({
              contract: 'Contract type',
              location: 'Work location',
              schedule: 'Work schedule',
              benefits: 'Benefits',
            }).map(([k, label]) => (
              <Field
                key={k}
                label={label}
                name={k}
                required={false}
                defaultValue={
                  o?.[k] ??
                  d.position(c).plans?.vi?.[k] ??
                  d.position(c)[k] ??
                  (k === 'location' ? d.position(c).city : '')
                }
              />
            ))}
            <label className="row">
              <input type="checkbox" name="checks" defaultChecked={o?.checks} />
              {tr('Require reference check')}
            </label>
          </Action>
        )}
      {o && c.payCheck?.offer && (
        <p className="payLevelRow">
          <span>{t('Mức lương offer', 'Offer pay level')}</span>
          <PayLevel level={c.payCheck.offer.level} />
        </p>
      )}
      {o?.state === 'Draft' && (o.overLimit || o.route) && (
        <p className="notice">
          {o.margin == null
            ? o.route === 'cpo'
              ? t('Cần CPO duyệt.', 'CPO approval required.')
              : tr('CEO approval required')
            : o.route === 'cpo'
            ? t(
                `Vượt Lương offer được duyệt, biên ${o.margin}% từ 30% trở lên: CPO duyệt.`,
                `Above the approved salary, margin ${o.margin}% is at least 30%: CPO approves.`,
              )
            : o.route === 'ceo'
              ? t(
                  `Biên ${o.margin}% thấp hơn 30%, cần CEO duyệt.`,
                  `Margin ${o.margin}% is below 30%, CEO approval required.`,
                )
              : tr('CEO approval required')}
        </p>
      )}
      {o?.state === 'Draft' &&
        (canApprove && ((!o.overLimit && o.route !== 'ceo') || d.access.has('ceo')) ? (
          <>
            <button type="button" className="primary" onClick={() => decide('Approved')}>
              {tr('Approve offer')}
            </button>
            <Action label="Return for revision" run={(v) => decide('Returned', v)}>
              <Field label="Reason" name="reason" />
            </Action>
          </>
        ) : (
          <p>{tr('Awaiting CPO or CEO approval')}</p>
        ))}
      {d.manage && o?.state === 'Approved' && (
        <>
          <small>{tr('Sample record only. No email is sent.')}</small>
          <button type="button" onClick={() => decide('Sent')}>
            {tr('Record sent offer')}
          </button>
        </>
      )}
      {d.manage && o?.state === 'Sent' && (
        <>
          <div className="row">
            <button className="primary" type="button" onClick={() => decide('Accepted')}>
              {tr('Record acceptance')}
            </button>
            <button type="button" onClick={() => decide('Declined')}>
              {tr('Record decline')}
            </button>
          </div>
          <Action label="Record counteroffer" run={(v) => decide('Counter', v)}>
            <Field label="Proposed changes" name="reason" />
          </Action>
        </>
      )}
      {c.stage === 'Offer' && o?.state === 'Accepted' && o.checks && !o.check && (
        <>
          {tr('Checks pending')}
          {d.manage && !d.rec && (
            <Action label="Save decision" run={(v) => decide(v.check, v)}>
              <label>
                {tr('Result')}
                <select name="check">
                  {['Passed', 'Failed', 'Waived'].map((k) => (
                    <option key={k} value={k}>
                      {tr(k)}
                    </option>
                  ))}
                </select>
              </label>
              <Field label="Evidence" name="reason" />
            </Action>
          )}
        </>
      )}
      {o?.state === 'Declined' && d.manage && (
        <Action
          label="Close application"
          run={(v) =>
            d.write('OfferDeclined', (db) => {
              const item = db.candidates.find((x) => x.id === c.id);
              item.stage = 'OfferDeclined';
              item.since = date();
              item.rejectedAt = 'Offer';
              item.rejection = v.reason;
              item.events.unshift('Declined');
            })
          }
        >
          <Field label="Reason" name="reason" />
        </Action>
      )}
      {[...(c.versions || []), o].filter(Boolean).map((v, i) => (
        <details key={v.version || i}>
          <summary>
            v{v.version || 1} ({tr(v.state)}) <span className="metaValue">{v.salary} USD</span>
          </summary>
          <p>
            {v.reason && (
              <>
                {v.reason}
                <br />
              </>
            )}
            {[v.author, v.approver].filter(Boolean).map(tr).join(' → ')}
          </p>
          {v.letter && (
            <a
              download={`offer-v${v.version}.txt`}
              href={`data:text/plain;charset=utf-8,${encodeURIComponent(v.letter)}`}
            >
              {tr('Offer letter')}
            </a>
          )}
        </details>
      ))}
    </section>
  );
}
export function Onboarding({ d }) {
  const { tr, fmt } = useLanguage();
  const hires = d.candidates.filter(
    (c) => c.stage === 'Hired' && d.search(c.name, d.position(c).title, c.skills),
  );
  return (
    <section className="panel tablepanel">
      <div className="tools">
        {d.query('Name, position or skill')}
        {d.reset}
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {['Candidate', 'Position', 'Start date', 'Status', 'Action'].map((s) => (
                <th key={s}>{tr(s)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {hires.map((c) => {
              const worker = d.people.find(
                (p) =>
                  p.id === c.workerId || p.id === `hire-${c.id}` || p.employeeNo === `HIRE-${c.id}`,
              );
              return (
                <tr key={c.id}>
                  <td>
                    <strong>{c.name}</strong>
                  </td>
                  <td>{d.position(c).title}</td>
                  <td>{fmt(c.onboarding?.start || worker?.start)}</td>
                  <td>
                    {tr(worker ? 'Completed' : d.live ? 'Verify worker record' : 'Pending')}
                    {!worker && c.onboarding && (
                      <small>
                        {Object.keys(onboardingTasks).filter((k) => c.onboarding[k]).length}/
                        {Object.keys(onboardingTasks).length}
                      </small>
                    )}
                  </td>
                  <td>
                    <button
                      type="button"
                      onClick={() =>
                        worker ? d.open('worker', worker.id) : d.open('onboard', c.id)
                      }
                    >
                      {tr(worker ? 'View profile' : 'Review onboarding')}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {!hires.length && <p className="empty">{tr('No hires in this view.')}</p>}
    </section>
  );
}
export function Checklist({ d, c }) {
  const { tr, fullDate } = useLanguage();
  const o = c.onboarding;
  const keys = Object.keys(onboardingTasks);
  const [tasks, setTasks] = React.useState(() =>
    Object.fromEntries(keys.map((k) => [k, !!o?.[k]])),
  );
  const [start, setStart] = React.useState(o?.start || date());
  const can = d.live
    ? d.permit('people.worker.create') && d.server.rosterReady
    : o?.status === 'Pending' && d.access.can('onboard');
  return (
    <>
      <h2>{c.name}</h2>
      <p>
        {d.position(c).title} <time>{fullDate(o?.start)}</time>
      </p>
      {!can ? (
        <>
          <p>{tr('View only')}</p>
          {!d.live && o && (
            <ul className="onboardRead">
              {keys.map((k) => (
                <li key={k}>
                  <span>{tr(onboardingTasks[k])}</span>
                  <b>{tr(o[k] ? 'Completed' : 'Pending')}</b>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <Action
          label={d.live ? 'Create employee record' : 'Complete onboarding'}
          run={async (v) => {
            if (d.live) {
              if (
                d.people.some(
                  (p) =>
                    p.employeeNo === `HIRE-${c.id}` ||
                    p.email?.toLowerCase() === v.email.trim().toLowerCase(),
                )
              )
                throw Error('Employee already exists.');
              await mutate('/people/v1/workers', {
                full_name: c.name,
                job_title: d.position(c).title,
                start_date: v.start,
                work_email: v.email,
                employee_no: `HIRE-${c.id}`,
                employment_type: 'full_time',
              });
              d.saved('onboarding');
            } else
              d.write(['Onboarding completed', c.name], (n) => {
                const record = n.candidates.find((x) => x.id === c.id);
                if (d.position(c).endDate && start > d.position(c).endDate)
                  throw Error('Start date exceeds assignment end.');
                record.onboarding.start = start;
                finishOnboarding(n, c.id, tasks);
              });
          }}
        >
          {d.live && (
            <>
              <small>
                {tr('Check the directory before creating a new employee.')}
                <br />
                HIRE-{c.id}
              </small>
              <Field label="Work email" name="email" type="email" />
              <Field
                name="start"
                label="Start date"
                type="date"
                max={date()}
                defaultValue={date()}
              />
            </>
          )}
          {!d.live && (
            <Field
              label="Start date"
              name="planned"
              max={d.position(c).endDate || undefined}
              type="date"
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
          )}
          {keys.map((k) => (
            <label key={k} className="row">
              <input
                required
                type="checkbox"
                name={k}
                checked={tasks[k]}
                onChange={(e) => setTasks({ ...tasks, [k]: e.target.checked })}
              />
              {tr(onboardingTasks[k])}
            </label>
          ))}
          {!d.live && (
            <button
              type="button"
              disabled={!start}
              onClick={() =>
                d.write(['Progress saved', c.name], (n) => {
                  if (d.position(c).endDate && start > d.position(c).endDate)
                    throw Error('Start date exceeds assignment end.');
                  Object.assign(n.candidates.find((x) => x.id === c.id).onboarding, {
                    ...tasks,
                    start,
                  });
                })
              }
            >
              {tr('Save progress')}
            </button>
          )}
          {!d.live && start > date() && (
            <p>{tr('Complete all tasks on or after the start date.')}</p>
          )}
        </Action>
      )}
      {!d.live && can && (
        <details>
          <summary>{tr('Withdraw before start')}</summary>
          <Action
            label="Release reserved seat"
            danger
            run={(v) => d.write(['Withdrawn', c.name], (n) => withdrawHire(n, c.id, v.reason))}
          >
            <Field label="Reason" name="reason" />
          </Action>
        </details>
      )}
    </>
  );
}
