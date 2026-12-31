import {recall} from './recall.js';
import {choices, settings} from './Intake.jsx';
import { regions } from './locations.js';
import { usd } from './money.js';
import { MD_PER_MM, workdays } from './requests/matching.js';
import { CheckWindow } from './Resources.jsx';
import { plus } from './capacity.js';
import {rubric,verifySkills} from './evidence.js';
import { canDraftOffer } from './hiringSteps.js';
import React from 'react';
import { useLanguage } from './i18n.js';
import { FilterDropdown, ListEmpty, useFilterTypes } from './filters.jsx';
import {
  book,
  date,
  forecast,
  gap,
  matchedSkills,
  offerDecision, reopenOffer, hireConfirmed,
  onboardingTasks,
  release,
} from './model.js';
import { mutate, createAllocations, monthRanges, updateAllocation } from './operations.js';
import { finance, gateLabel } from './workflow.js';
import { PayLevel } from './CandidateReview.jsx';
import { Facts, Metrics, RangeAxis, Records } from './ProfileUI.jsx';
import {applyJoining,joiningRights,jobCounts,projectJob} from './joining.js';
import { offerReview, offerStatus, pendingContract, hasContractEvidence, offerNeedsCEO, rateChangePending } from './candidateFlow.js';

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
  const { tr, lang } = useLanguage();
  const [busy, set] = React.useState(false),
    [error, fail] = React.useState('');
  return (
    <form
      className={className}
      ref={formRef}
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy || disabled) return;
        // Our own check, so the message is in the app's language and names the field.
        const bad = e.currentTarget.querySelector('input:invalid, select:invalid, textarea:invalid');
        if (bad) {
          const name = (bad.getAttribute('aria-label') || bad.labels?.[0]?.firstChild?.textContent || '')
            .replace(/\s*\*?\s*$/, '');
          const s = bad.validity,
            vi = lang === 'vi';
          bad.setAttribute('aria-invalid', 'true');
          bad.addEventListener('input', () => bad.removeAttribute('aria-invalid'), { once: true });
          let el = bad.closest('details');
          while (el) {
            el.open = true;
            el = el.parentElement.closest('details');
          }
          bad.focus();
          return fail(
            s.valueMissing
              ? vi
                ? `Chưa nhập ${name}.`
                : `${name} is missing.`
              : s.rangeOverflow
                ? vi
                  ? `${name} không được lớn hơn ${bad.max}.`
                  : `${name} cannot be more than ${bad.max}.`
                : s.rangeUnderflow
                  ? vi
                    ? `${name} không được nhỏ hơn ${bad.min}.`
                    : `${name} cannot be less than ${bad.min}.`
                  : vi
                    ? `Kiểm tra lại ${name}.`
                    : `Check ${name}.`,
          );
        }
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
export function Field({ label, name, type = 'text', places, catalogue, ...props }) {
  const listId=React.useId();
  const { tr, lang } = useLanguage();
  places ??= label === 'Work location' ? Object.keys(regions) : [];
  return (
    <label>
      <span>
        {tr(label)}
        {props.required !== false && !props.disabled && !props.readOnly && (
          <span className="req" aria-hidden="true" />
        )}
      </span>
      {label === 'Work location' ? (
        <select name={name} required {...props}>
          <option value="">—</option>
          {[...new Set([...places, props.defaultValue].filter(Boolean))].map(place=>
            <option key={place} value={place}>{catalogue && settings(catalogue,label,place)[lang] || place}</option>)}
        </select>
      ) : <>
        <input type={type} name={name} required list={places.length?listId:undefined} {...props} />
        {places.length>0 && <datalist id={listId}>{places.map(v=><option key={v} value={v} label={catalogue && settings(catalogue,label,v)[lang] || v}/>)}</datalist>}
      </>}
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
      initial?.requiredPct || +d.route.effort || Math.min(100, initial ? Math.round(gap(initial) * 100) : 100),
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
                  setPct(next.requiredPct || Math.min(100, Math.round(gap(next) * 100)));
                }
              }}
            >
              <option value="">{tr('Other project')}</option>
              {d.active
                .filter((x) => x.gate === 'Approved' && gap(x))
                .map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.title} ({x.client}), {lang === 'vi' ? 'khớp ' : 'matches '}
                    {matchedSkills(p, x).length}/{x.skills.length} {lang === 'vi' ? 'kỹ năng' : 'skills'}
                  </option>
                ))}
            </select>
          </label>
          {j ? (
            <small>
              {lang === 'vi'
                ? `Cần trước ${fmt(j.due)}, còn thiếu ${gap(j)} người`
                : `Needed by ${fmt(j.due)}, ${gap(j)} still open`}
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
        label={monthly ? (lang === 'vi' ? 'Tỷ lệ phân bổ cả kỳ (%)' : 'Effort for all months (%)') : 'Effort (%)'}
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
            <thead><tr><th>{lang==='vi'?'Tháng':'Month'}</th><th>{lang==='vi'?'Tỷ lệ phân bổ (%)':'Allocation (%)'}</th><th>{lang==='vi'?'Ngày công':'Days'}</th><th>{lang==='vi'?'Tháng công':'Person-months'}</th></tr></thead>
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
              {job.title} / {t('Còn thiếu sau khi kết thúc phân bổ', 'Remaining demand after release')}{' '}
              {Number((gap(job) + selected.pct / 100).toFixed(2))} {tr('people')}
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
            {t('Lịch sử kết thúc phân bổ', 'Release history')} ({p.allocationHistory.length})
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
  const { tr, locale, lang, fullDate } = useLanguage();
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
  const until = fullDate(date(days));
  const money = usd;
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
          {tr('Expected effort')} {number(result.expected)} {tr('people')}{' '}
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
            <dt>{tr('Pending headcount')}</dt>
            <dd>{number(pending)}</dd>
          </div>
          <div>
            <dt>{lang === 'vi' ? 'Theo xác suất' : 'Weighted pending'}</dt>
            <dd>
              {weighted} {tr('people')}
            </dd>
          </div>
        </dl>
        <details className="metricHelp">
          <summary>{tr('Forecast calculation')}</summary>
          <p>
            {lang === 'vi'
              ? 'Một người là một người làm toàn thời gian. Nhu cầu dự kiến bằng số vị trí đã duyệt còn trống cộng số vị trí chờ duyệt nhân với khả năng được duyệt.'
              : 'One person is one full-time employee. Expected demand adds approved vacancies to pending positions weighted by approval probability.'}
          </p>
          {commercial && (
            <p>
              {lang === 'vi'
                ? 'Doanh thu tính theo giá bán tháng của từng vị trí.'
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
                  <small>{tr(gateLabel(j))}</small>
                </td>
                <td>{j.gate === 'Approved' ? 100 : j.chance}%</td>
                <td>{number(j.expected)}</td>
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
      {!d.live && d.allowed('skills') && (d.member || d.access.canAssess(p)) && (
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
                  verifySkills(x,record,d.access,date());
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
          <details><summary>{tr('Skill levels')} · Java</summary>
            {rubric.map(([name,description,example],i)=><p key={name}>{i+1} · {name} · {description} · {example}</p>)}
          </details>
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
function OfferSummary({ d, c }) {
  const { tr, lang, fullDate } = useLanguage();
  const t = (vi,en) => lang === 'vi' ? vi : en;
  const o = c.offer, j = d.position(c);
  const can = k => d.access.field(k) > 0;
  const plan = j.plans?.[lang] || j.plans?.vi || {};
  const band = can('budget') && j.offerBands?.find(b=>!b.seat || b.seat===c.seat);
  const low = Number(band?.low);
  const high = Number(band?.high ?? (can('budget') && !j.sources ? j.budget : null));
  const ranged = low>0 && high>low;
  const diff = high - o.salary;
  const response = ['Accepted','Declined','Counter'].includes(o.state) ? tr(o.state)
    : o.state==='Sent' ? t('Chờ phản hồi','Awaiting response') :
      o.sent ? tr(o.state) : t('Chưa gửi','Not sent');
  const terms = [
    ['contract','Contract type'], ['location','Work location'], ['schedule','Work schedule'], ['benefits','Benefits'],
  ].map(([key,label])=>{
    const fallback = plan[key] || j[key] || (key==='location' && j.city);
    return [tr(label),o[key] || fallback || t('Chưa ghi nhận','Not specified'),
      o[key] ? 'Offer' : fallback ? tr('Position') : '—'];
  });
  return <div className="offerSummary">
    <Metrics lead rows={[
      [t('Lương tháng (USD)','Monthly pay (USD)'),usd(o.salary)],
      [tr('Status'),tr(offerStatus(j,o))],
      [o.state==='Returned' ? t('Người trả lại','Returned by') : tr('Approved by'),tr(o.approver) || '—'],
    ]}/>
    {ranged && <RangeAxis money value={o.salary} low={low} high={high} format={usd}/>}
    <Metrics rows={[
      [t('Phản hồi ứng viên','Candidate response'),response],
      [tr('Valid until'),fullDate(o.expires) || '—'],
      [t('Ngày nhận việc','Start date'),fullDate(o.start) || '—'],
    ]}/>
    <Facts title={can('budget') ? t('Đối chiếu ngân sách','Budget comparison') : t('Chi tiết offer','Offer details')} rows={[
      [tr('Project'),j.client],
      [tr('Position'),j.title],
      [t('Khung lương','Salary range'),ranged && usd(low)+' – '+usd(high)],
      [t('Trần lương','Salary ceiling'),!ranged && high>0 && usd(high)],
      [t('Vị trí trong khung','Range status'),ranged && (diff<0 ? t('Vượt trần','Above maximum') :
        o.salary<low ? t('Dưới sàn','Below minimum') : t('Trong khung đã duyệt','Within approved range'))],
      [t('Chênh lệch với trần','Difference from ceiling'),high>0 && o.salary>0 &&
        (diff===0 ? t('Bằng mức trần','At ceiling') :
          (diff>0 ? t('Thấp hơn ','Below by ') : t('Cao hơn ','Above by ')) + usd(Math.abs(diff)))],
      [t('Mức lương offer','Offer pay level'),c.payCheck?.offer && <PayLevel level={c.payCheck.offer.level}/>],
      [t('Lương mong muốn','Expected salary'),can('expected') && c.expected],
      [t('Giá bán cho khách mỗi tháng','Monthly client rate'),can('rate') && j.monthly>0 && usd(j.monthly)],
      [t('Trần thương lượng','Negotiation ceiling'),o.state!=='Proposed' && o.requestedHigh>0 && usd(o.authority?.high || o.requestedHigh)],
      [t('Biên gộp tại trần (GM)','Gross margin at ceiling'),can('margin') && Number.isFinite(o.margin) && o.margin.toFixed(2)+'%'],
      [t('Biên trực tiếp tại trần (DM)','Direct margin at ceiling'),can('margin') && Number.isFinite(o.dm) && o.dm.toFixed(2)+'%'],
    ]}/>
    <Records title={t('Điều khoản làm việc','Employment terms')}
      columns={[t('Điều khoản','Term'),t('Nội dung','Value'),tr('Source')]} rows={terms}/>
    <Facts title={t('Theo dõi offer','Offer tracking')} rows={[
      [tr('Assigned recruiter'),c.owner || j.owner],
      [t('Người đề xuất','Submitted by'),tr(o.author)],
      [t('Ngày trình','Submitted'),fullDate(o.submitted)],
      [t('Ngày quyết định','Decision date'),fullDate(o.decided)],
      [t('Ngày gửi ứng viên','Sent to candidate'),fullDate(o.sent)],
      [t('Ngày phản hồi','Response date'),fullDate(o.responded)],
      [t('Kiểm tra tham chiếu','Reference check'),o.check ? tr(o.check) :
        o.checks ? tr('Checks pending') : o.checks === false ? t('Không yêu cầu','Not required') : null],
    ]}/>
  </div>;
}

function OfferHistory({ c }) {
  const { tr, lang, fullDate } = useLanguage();
  const t = (vi,en) => lang==='vi' ? vi : en;
  const versions = [...(c.versions || []),c.offer].filter(Boolean);
  const rows = versions.map((v,i)=>[v.version || i+1,fullDate(v.decided || v.submitted),
    usd(v.salary),tr(v.author),tr(v.approver),tr(v.state)]);
  return <>
    <Records title={t('Lịch sử offer','Offer history')} className="offerVersions"
      columns={[t('Lần','Version'),t('Ngày','Date'),t('Lương tháng','Monthly pay'),
        t('Người trình','Submitter'),t('Người xử lý','Reviewer'),tr('Status')]} rows={rows}/>
    <Facts rows={versions.flatMap((v,i)=>{
      const prefix = t('Lần ','Version ')+(v.version || i+1);
      return [
        [tr('Reason')+' ('+prefix+')',v.reason],
        [tr('Offer letter')+' ('+prefix+')',v.letter &&
          <a download={`offer-v${v.version || i+1}.txt`}
            href={`data:text/plain;charset=utf-8,${encodeURIComponent(v.letter)}`}>{tr('Offer letter')}</a>],
      ];
    })}/>
  </>;
}

export function ExpenseFields({offer}) {
  const {lang}=useLanguage(),vi=lang==='vi';
  return <details><summary>{vi?'Phụ cấp và chi phí tuyển dụng (USD)':'Allowances and recruiting costs (USD)'}</summary>
    <div className="workpair">{[
      ['allowance','Phụ cấp tháng','Monthly allowance'],['earlyStart','Thưởng đi làm sớm','Early start bonus'],
      ['relocation','Hỗ trợ di chuyển','Relocation'],['referral','Phí giới thiệu','Referral fee'],['agency','Phí tuyển dụng','Agency fee']
    ].map(([key,v,e])=><Field key={key} label={vi?v:e} name={key} type="number" required={false} min="0" defaultValue={offer?.charges?.[key]||0}/>)}</div>
  </details>
}
export function OfferFields({d,job,offer:o}) {
  const {lang,tr} = useLanguage();
  const t = (vi,en) => lang==='vi' ? vi : en;
  const [typed,setTyped] = React.useState(o?.salary ?? '');
  const [expires,setExpires] = React.useState(o?.expires >= date() ? o.expires : date(3));
  const typedLevel = job && d.payLevelOf?.(job.id,typed);
  const [cost,setCost] = React.useState({...o?.charges, bonus:o?.bonus, high:o?.authority?.high || (o?.requestedHigh > o?.salary ? o.requestedHigh : undefined)});
  const monthly = Number(typed) + Number(cost.allowance || 0);
  const once = ['bonus','earlyStart','relocation','agency','referral'].reduce((sum,k)=>sum+Number(cost[k]||0),0);
  return <div className="flow offerTerms" onChange={e=>{
    const {name,value} = e.target;
    if (e.target.type==='number') setCost(prev=>({...prev,[name]:value}));
  }}>
  <div className="payInput">
    <Field
      name="salary"
      label="Proposed salary / month (USD)"
      type="number"
      min="1"
      defaultValue={o?.salary}
      onChange={(e) => setTyped(e.target.value)}
    />
    <span role="status">{typedLevel && <PayLevel level={typedLevel} />}</span>
  </div>
  <div className="workpair">
    {d.access.can('ta') && <Field name="high" required={false} label={t('Trần thương lượng (USD)','Negotiation ceiling (USD)')} type="number" min={typed || 1} placeholder={typed || undefined} defaultValue={o?.authority?.high || (o?.requestedHigh > o?.salary ? o.requestedHigh : undefined)} />}
    <Field
      name="bonus" label="Signing bonus (USD)" type="number" min="0" defaultValue={o?.bonus??0} />
    <Field
      name="expires"
      label="Valid until"
      type="date"
      min={date()}
      defaultValue={expires} onChange={e=>setExpires(e.target.value)}
    />
    <Field
      name="start"
      label="Start date"
      type="date"
      min={expires || date()} max={job?.endDate || undefined}
      defaultValue={o?.start || date(7)}
    />
  </div>
  <ExpenseFields offer={o}/>
  <div className="workpair">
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
      catalogue={d.db}
      places={['location','contract'].includes(k) ? choices(d.db,label) : []}
      required={false}
      defaultValue={
        o?.[k] ??
        job?.plans?.[lang]?.[k] ?? job?.plans?.vi?.[k] ??
        job?.[k] ??
        (k === 'location' ? job?.city : '')
      }
    />
  ))}
  </div>
  <label className="tick">
    <input type="checkbox" name="checks" defaultChecked={o?.checks} />
    {tr('Require reference check')}
  </label>
    {typed>0 && <div className="notice" role="status">
      <div>{t('Lương và phụ cấp mỗi tháng','Monthly salary and allowance')} <b>{usd(monthly)}</b></div>
      <div>{t('Chi phí một lần','One-time costs')} <b>{usd(once)}</b></div>
      {d.access.can('ta') && <div>{t('Trần lương trình duyệt','Salary ceiling for approval')} <b>{usd(cost.high || typed)}</b></div>}
    </div>}
  </div>;
}

export function Offer({ d, c }) {
  const { tr, lang } = useLanguage(),
    t = (vi, en) => (lang === 'vi' ? vi : en),
    o = d.access.can('approveOffer') ? offerReview(d.db, d.position(c), c) : c.offer,
    confirmed = hireConfirmed(c,d.position(c)),
    canPrepare = canDraftOffer(d,c) && !o?.recall && (!o || ['Proposed','Counter','Expired','Returned'].includes(o.state)),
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
        offerDecision(n, c.id, state, {...v,actor:d.access.identity,version:o?.version}, actor);
      },
      () => {
        if ((state === 'Accepted' && !o.checks) || ['Passed', 'Waived'].includes(state))
          d.allowed('onboarding') ? d.nav('onboarding') : d.close();
      },
    );
  return (
    <section className="flow profileOffer">
      {(!o || canPrepare) && d
        .position(c)
        .offerBands?.filter((b) => !b.seat || b.seat === c.seat)
        .map((b) => (
          <p key={b.seat || 'base'} className="notice">
            {t('Lương offer được duyệt', 'Approved salary')}: {usd(b.low)} – {usd(b.high)}
          </p>
        ))}
      {!canPrepare && o?.bonus>0 && <p>{t('Thưởng ký hợp đồng','Signing bonus')} {usd(o.bonus)}</p>}
      {o && (canPrepare && confirmed ?
        <details>
          <summary>{tr(o.state)} · {usd(o.salary)} · {t('Xem chi tiết','View details')}</summary>
          <OfferSummary d={d} c={{...c,offer:o}} />
        </details> : <OfferSummary d={d} c={{...c,offer:o}} />)}
      {o?.state==='Proposed' && canPrepare && confirmed &&
        <p>{t('Rà soát lương, phụ cấp và trần thương lượng trước khi trình CPO.', 'Review salary, allowances and the negotiation ceiling before submitting to CPO.')}</p>}
      {d.manage &&
        d.access.field('offer') === 2 &&
        d.access.can('ta') && o?.state==='Returned' && o.approver && o.priorExpires>=date() &&
          <Action label={t('Mở lại quyền nhận lời bản đã gửi','Reopen last sent offer')}
            run={v=>d.write('Reopen offer',db=>reopenOffer(db,d.access,{id:c.id,version:o.version,note:v.note}))}>
            <Field name="note" label={t('Lý do mở lại','Reason to reopen')}/>
          </Action>}
      {c.stage==='Offer' && !o?.recall && (!o || ['Counter', 'Expired', 'Returned'].includes(o.state)) && !canPrepare && (
        <p role="status">{t('Quản lý tuyển dụng phụ trách soạn và trình duyệt offer. Bạn có thể theo dõi trạng thái tại đây.', 'The TA Manager prepares and submits the offer. You can track its status here.')}</p>
      )}
      {c.stage==='Offer' && canPrepare && !confirmed && <p role="status">{tr('HM approval required.')}</p>}
      {c.stage==='Offer' && canPrepare && confirmed && (
          <Action
            key={o?.version}
            label={d.rec ? t('Gửi TAM rà soát','Send to TA Manager') : 'Submit offer for approval'}
            run={(v) => decide(d.rec ? 'Proposed' : 'Draft', v)}
          >
            {(o?.state==='Counter'||o?.priorExpires) && <Field name="reason" label={t('Lý do sửa Offer','Reason for revision')}/>}
            <OfferFields d={d} job={d.position(c)} offer={o} />
          </Action>
        )}
      {o?.state === 'Draft' && (o.overLimit || o.route) && (
        <p className="notice">
          {o.route==='blocked'?tr('Check the budget.'):offerNeedsCEO(o)?tr('CEO approval required'):t('Chờ CPO xem xét','Awaiting CPO review')}
        </p>
      )}
      {o?.state === 'Draft' &&
        (canApprove && offerNeedsCEO(o)===d.access.has('ceo') ? (
          <>
            {o.route==='blocked' ? null : (d.access.has('ceo') || !o.exception)?<Action label="Approve offer" run={v=>decide('Approved',v)}><Field label="Reason" name="reason" required={d.access.has('ceo') || o.status==='explain'}/></Action>:
              <button type="button" onClick={()=>decide('Approved')}>{tr('Send to CEO')}</button>}
            <Action label="Return for revision" run={(v) => decide('Returned', v)}>
              <Field label="Reason" name="reason" />
            </Action>
          </>
        ) : (
          <div className="row">
            {!o.route && <p>{tr('Awaiting CPO or CEO approval')}</p>}
            {d.manage && o.authorId===d.access.identity && d.access.field('offer') === 2 && (
              <button type="button" onClick={() => decide('Withdrawn')}>
                {tr('Withdraw to edit')}
              </button>
            )}
          </div>
        ))}
      {d.manage && o?.delivery && <section className="notice">
        <p>{t('Đang giữ chỗ. Đối chiếu kết quả trước khi gửi lại.','Seat held. Reconcile delivery before retrying.')}</p>
        <Action label={t('Lưu kết quả gửi','Save delivery result')} run={v=>decide(v.result,v)}>
          <select name="result" aria-label={t('Kết quả gửi','Delivery result')}>
            <option value="Unknown">{t('Chưa rõ kết quả','Unknown')}</option>
            <option value="Delivered">{t('Đã gửi thành công','Delivered')}</option>
            <option value="FailedSend">{t('Đã xác minh gửi thất bại','Confirmed failure')}</option>
          </select>
          <Field name="reference" label={t('Bằng chứng đối chiếu','Reconciliation evidence')}/>
        </Action>
      </section>}
      {d.manage && o?.state === 'Approved' && !o.delivery && (
        <>
          <small>{tr('Sample record only. No email is sent.')}</small>
          <ul>
            <li>{t('Kết luận HM','HM decision')} / {confirmed?t('Đạt','Passed'):t('Chờ HM chốt kết quả','Awaiting HM')}</li>
            {d.position(c).customerApprovalRequired && <li>{t('Khách hàng','Customer')} / {c.customerApproval?.reference?t('Đã xác nhận','Confirmed'):t('Chờ HM bổ sung','Awaiting HM')}</li>}
            <li>{t('Hợp đồng','Contract')} / {(pendingContract(d.position(c)) || !hasContractEvidence(d.position(c)))?tr(offerStatus(d.position(c),o)):t('Đủ điều kiện','Confirmed')}</li>
            <li>{t('Phiên bản','Version')} {o.version} / {t('Hạn','Expiry')} {o.expires}</li>
            {o.start>d.position(c).due && <li>{t('Ngày đi làm muộn hơn ngày cần người','Starts after required date')}</li>}
            {o.authority && o.salary>=o.authority.high*0.95 && <li>{t('Gần trần thương lượng','Near negotiation limit')}</li>}
            {d.position(c).approvalUntil<=date(7) && <li>{t('Kiểm tra hạn phê duyệt','Review approval expiry')}</li>}
          </ul>
          {(pendingContract(d.position(c)) || !hasContractEvidence(d.position(c))) ? <section className="notice">
          <strong>{tr(offerStatus(d.position(c),o))}</strong>
          <p>{c.softHold?.until && (c.softHold.until<date()?t('Hết ưu tiên','Priority expired'):t('Ưu tiên đến ','Priority until ')+c.softHold.until)} {c.softHold && ' · '+t('Liên hệ lại ','Follow up ')+c.softHold.followUp}</p>
          {d.position(c).commercialStatus!=='Lost' && (!c.softHold || (d.access.can('ta') && !c.softHold.extended && c.softHold.until>=date())) && <button type="button" onClick={()=>d.write('Soft hold',db=>{
            const x=db.candidates.find(r=>r.id===c.id);
            if(!x.softHold) x.softHold={from:date(),until:date(7),followUp:date(3),review:date(5)};
            else if(d.access.can('ta') && !x.softHold.extended && x.softHold.until>=date()) x.softHold={...x.softHold,extended:true,until:new Date(Date.parse(x.softHold.until)+7*86400000).toISOString().slice(0,10)};
          })}>{c.softHold?t('Gia hạn 7 ngày','Extend 7 days'):t('Giữ ưu tiên 7 ngày','Hold priority for 7 days')}</button>}
          </section> : rateChangePending(d.position(c)) ? (
            <p className="notice" role="status">
              {tr('A client rate change is awaiting approval.')}
            </p>
          ) : (
            !confirmed||(d.position(c).customerApprovalRequired && !c.customerApproval?.reference) ?
              <p role="status">{t('Chờ HM bổ sung kết quả','Waiting for HM decision')}</p> :
            <Action label={t('Giữ chỗ để gửi','Reserve for sending')} run={v=>decide('Reserve',v)}>
              <Field name="reference" label={t('Mã lần gửi','Delivery reference')}/>
            </Action>
          )}
        </>
      )}
      {o?.recall && <section className="notice">
        <p>{t('Chờ duyệt thu hồi','Recall pending')} — {o.recall.note}</p>
        {d.access.has(o.approver==='CEO'?'ceo':'cpo') && ['approve','reject'].map(action=>
          <Action key={action} label={action==='approve'?t('Duyệt thu hồi','Approve recall'):t('Từ chối thu hồi','Reject recall')}
            run={v=>d.write('Recall',db=>recall(db,d.access,{id:c.id,action,note:v.note,version:o.version}))}>
            <Field name="note" label={t('Căn cứ quyết định','Decision rationale')}/>
          </Action>)}
      </section>}
      {d.access.can('ta') && !o?.recall && ['Sent','Counter'].includes(o?.state) && <details>
        <summary>{t('Thu hồi Offer','Recall offer')}</summary>
        <Action label={t('Đề nghị thu hồi','Request recall')} run={v=>d.write('Recall',db=>
          recall(db,d.access,{id:c.id,action:v.reasonType,note:v.note,version:o.version}))}>
          <select name="reasonType" aria-label={t('Loại thu hồi','Recall type')}>
            <option value="correction">{t('Sai thông tin','Incorrect details')}</option>
            <option value="unsuitable">{t('Không phù hợp','Unsuitable')}</option>
          </select>
          <Field name="note" label={t('Lý do thu hồi','Reason for recall')}/>
        </Action>
      </details>}
      {d.manage && !o?.recall && o?.state === 'Sent' && (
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
      {(o || c.versions?.length > 0) && <OfferHistory c={c}/>}
    </section>
  );
}
export function Onboarding({ d }) {
  const { tr, fmt, lang } = useLanguage();
  const allHires = d.candidates.filter(c => c.stage === 'Hired');
  const allTransfers = d.live ? [] : (d.db.moves || []).filter(m =>
    m.state === 'Approved' && d.jobs.some(j => j.id === m.job));
  const inJob = c => !d.route.job || c.job === d.route.job;
  const hires = allHires.filter(c => inJob(c) && d.search(c.name, d.position(c).title, c.skills));
  const transfers = allTransfers.filter(m => {
    const job = d.jobs.find(j => j.id === m.job);
    const person = d.people.find(p => p.id === m.pid);
    return inJob(m) && d.search(person?.name || m.pid, job.title, person?.skills);
  });
  const bar = useFilterTypes('onboarding', d.role, [
    {
      key: 'job',
      label: 'Position',
      on: false,
      clear: () => d.route.job && d.filt('job', null),
    },
  ]);
  const jobsFor = (candidates, moves) => [
    ...new Map([
      ...candidates.map(c => [c.job, d.position(c)]),
      ...moves.map(m => [m.job, d.jobs.find(j => j.id === m.job)]),
    ]).values(),
  ].filter(j => j?.id);
  const hiredJobs = jobsFor(hires, transfers);
  const filtered = !!(d.route.job || d.route.q);
  const count = hires.length + transfers.length;
  return (
    <section className="panel tablepanel">
      <div className="tools radarTools">
        {d.query('Name, position or skill')}
        <FilterDropdown active={Number(!!d.route.job)}>
          {bar.has('job') && d.select('job', 'All positions', jobsFor(allHires, allTransfers))}
          {React.cloneElement(bar.chooser, { customize: true })}
          {filtered && d.reset}
        </FilterDropdown>
      </div>
      {count>0 && <div className="result">
        <small>{count} {lang === 'vi' ? 'hồ sơ' : count === 1 ? 'record' : 'records'}</small>
      </div>}
      {hires.length > 0 && <div className="scroll">
        <table className="dataTable">
          <thead>
            <tr>
              {['Candidate', 'Position', 'Start date', 'Status', 'Action'].map((s) => (
                <th key={s} data-col={s}>
                  {tr(s)}
                </th>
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
                  <td data-label={tr('Position')}>{d.position(c).title}</td>
                  <td data-label={tr('Start date')}>{fmt(c.onboarding?.start || worker?.start)}</td>
                  <td data-label={tr('Status')}>
                    {tr(worker || c.onboarding?.status==='Completed' ? 'Completed' : d.live ? 'Verify worker record' : 'Pending')}
                    {c.onboarding?.incident && <small>{incidentLabel(c.onboarding.incident,lang)}</small>}
                  </td>
                  <td data-label={tr('Action')}>
                    <button
                      type="button"
                      onClick={() =>
                        !worker ? d.open('onboard', c.id) : d.recruitmentOnly ? d.open('candidate', c.id) : d.open('worker', worker.id)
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
      </div>}
      {transfers.map(m=>{
        const j=d.jobs.find(x=>x.id===m.job);
        if(!j) return null;
        return <details key={m.id}>
          <summary>{j.title} — {d.people.find(p=>p.id===m.pid)?.name||m.pid} — {m.joined?.day|| (lang==='vi'?'Chờ nhận việc':'Pending arrival')}</summary>
          {!m.joined && m.receiver===d.access.identity && <Action label={lang==='vi'?'Xác nhận điều chuyển':'Confirm internal placement'}
            run={v=>d.write('Internal Placement',db=>applyJoining(db,d.access,{id:m.id,action:'internal',day:v.day,note:v.note}))}>
            <Field name="day" label={lang==='vi'?'Ngày bắt đầu thực tế':'Actual start date'} type="date" max={date()}/>
            <Field name="note" label={lang==='vi'?'Bằng chứng':'Evidence'}/>
          </Action>}
        </details>
      })}
      {!d.live && hiredJobs.map(j=>{
        if(!joiningRights(d.access,j,{}).manager) return null;
        const {joined,commitments,scheduled,ready}=jobCounts(d,j);
        return <div className="row" key={j.id}>
          <strong>{j.title}</strong>
          <span>{lang==='vi'?'Đã đi làm':'Joined'} {joined}/{j.qty} · {lang==='vi'?'Đã cam kết':'Commitments'} {commitments}</span>
          {scheduled && <span>{lang==='vi'?'Còn lịch phỏng vấn':'Open interviews'}</span>}
          {j.gate==='Filled'? <span>{j.requestStatus || tr('Filled')}</span> :
            <Action label={lang==='vi'?'Đối chiếu và đóng Job':'Reconcile and close job'} disabled={!ready}
              run={()=>d.write('Position filled',db=>applyJoining(db,d.access,{action:'close',id:j.id}))}/>}
        </div>
      })}
      {!hires.length && !transfers.length && <ListEmpty filtered={filtered} reset={d.reset}>{tr('No hires in this view.')}</ListEmpty>}
    </section>
  );
}

function incidentLabel(issue,lang) {
  const labels={
    verify:['Chờ Recruiter xác minh','Awaiting recruiter verification'],
    delay:['Chờ TAM duyệt ngày mới','Awaiting new date approval'],
    release:['Chờ TAM xác nhận trả chỗ','Awaiting release approval'],
  };
  return labels[issue.status]?.[lang==='vi'?0:1];
}

export function Checklist({d,c}) {
  const {lang,fullDate,tr}=useLanguage();
  const t=(vi,en)=>lang==='vi'?vi:en;
  const o=c.onboarding,j=d.position(c);
  if(d.live || !o) return <p>{t('Chưa kết nối với WorkVerity để xác nhận ngày đi làm.','WorkVerity handoff is unavailable.')}</p>;
  const r=joiningRights(d.access,j,c);
  const issue=o.incident;
  const form=(action,label,field,extra)=>(
    <Action key={action} label={label} run={v=>d.write(label,db=>applyJoining(db,d.access,
      {id:c.id,action,day:v.day,note:v.note}))}>
      {extra}
      <Field name="note" label={field||t('Lý do','Reason')} required/>
    </Action>
  );
  return <>
    <h2>{c.name}</h2>
    <p>{j.title} / {fullDate(o.start)}</p>
    {o.status==='Completed' ? <>
      <p>{[t('Đã đi làm','Joined'), o.receivedBy, o.placement?.type === 'Internal Placement'
        ? t('Điều chuyển nội bộ','Internal placement') : o.placement?.type && t('Tuyển mới','New hire')].filter(Boolean).join(' · ')}</p>
      {o.workVerity && <p>WorkVerity / {o.workVerity.status==='Linked'?t('Đã bàn giao','Linked'):o.workVerity.status==='Verify identity'?
        t('Chờ HR xác minh trùng hồ sơ','Awaiting HR identity review'):t('Chờ bàn giao','Handoff pending')}</p>}
    </>:<>
      <p>{projectJob(j)?t('Quản lý tiếp nhận xác nhận ngày đi làm.','Receiving HM confirms arrival.'):
        t('Recruiter phụ trách xác nhận ngày đi làm.','Assigned recruiter confirms arrival.')}</p>
      {issue && <p>{incidentLabel(issue,lang)} / {issue.reason} {issue.proposed && fullDate(issue.proposed)}</p>}
      {r.manager && !issue && <Action label="Save progress" run={values=>d.write('Progress saved',db=>{
        const record=db.candidates.find(x=>x.id===c.id).onboarding;
        if(record.status!=='Pending') throw Error('Access denied.');
        for(const key of Object.keys(onboardingTasks)) record[key]=!!values[key];
      })}>
        {Object.entries(onboardingTasks).map(([key,label])=><label key={key}>
          <input type="checkbox" name={key} defaultChecked={!!o[key]}/>{tr(label)}
        </label>)}
        {o.start>date() && <p>{tr('Verify documents and arrival on or after the start date.')}</p>}
      </Action>}
      {r.join && !issue && !o.noShow && form('join',t('Xác nhận đi làm','Confirm arrival'),t('Bằng chứng nhận việc','Arrival evidence'),
        <Field name="day" type="date" max={date()} defaultValue={o.start<=date()?o.start:''} label={t('Ngày đi làm thực tế','Actual start date')}/>)}
      {r.recruiter && !issue && !o.noShow && <details>
        <summary>{t('Rút hoặc vắng mặt','Withdrawal or absence')}</summary>
        {form('withdraw',t('Báo rút','Report withdrawal'))}
        {o.start<=date() && form('absent',t('Báo vắng','Report absence'))}
      </details>}
      {r.recruiter && (issue?.status==='verify'||o.noShow) && <>
        {form('resume',t('Tiếp tục nhận việc','Resume onboarding'))}
        {issue?.type==='absent' && form('delay',t('Đề nghị lùi ngày','Request delay'),null,
          <Field name="day" type="date" min={date()} label={t('Ngày đề nghị','Proposed date')}/>)}
        {issue && form('verified',t('Gửi TAM xác nhận','Submit to TAM'),t('Bằng chứng đã xử lý nghĩa vụ','Evidence of resolved obligations'))}
      </>}
      {r.manager && issue?.status==='delay' && <>
        {form('approve',t('Duyệt lùi ngày','Approve delay'))}
        {form('reject',t('Từ chối lùi ngày','Reject delay'))}
      </>}
      {r.manager && issue?.status==='release' && <>
        <p>{issue.evidence}</p>
        {form('release',t('Xác nhận hoàn tất và trả chỗ','Confirm resolution and release'))}
      </>}
    </>}
  </>;
}
