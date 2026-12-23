import { updateAllocation } from './operations.js';
import { Fit } from './JobSummary.jsx';
import { MD_PER_MM, workdays, fitProfile } from './requests/matching.js';
import { reviseMonth } from './model.js';
import React, { useState } from 'react';
import { useLanguage } from './i18n.js';
import { useFilterTypes } from './filters.jsx';
import { date, gap, matchedSkills } from './model.js';
import { workday, capacityWindow, forecastCapacity, holdsFor, indefinite, plus } from './capacity.js';
import { freeSources } from './seats.js';
import { ChevronLeft, ChevronRight, ArrowUpRight } from 'lucide-react';
import './resources.css';

const useText = () => {
  const l = useLanguage();
  return { ...l, t: (vi, en) => (l.lang === 'vi' ? vi : en) };
};
const pct = (n) => n + '%';
const startFor = (j) => (j.due > date() ? j.due : date());
const endFor = (j) => j.endDate || plus(startFor(j), 90);
export function opportunity(p, j, holds, allowPartial = false) {
  if (
    j.gate !== 'Approved' ||
    gap(j) <= 0 ||
    !j.skills.length ||
    (allowPartial
      ? !j.skills.some((s) => p.skills.some((k) => k.toLowerCase() === s.toLowerCase()))
      : matchedSkills(p, j).length !== j.skills.length)
  )
    return null;
  if (j.sources && !freeSources(j, j.selected?.includes(p.id) ? 'internal' : 'open').length)
    return null;
  const start = startFor(j),
    end = endFor(j);
  const free = capacityWindow(p, start, end, holds).free;
  const effort = Math.min(free, Math.round(gap(j) * 100));
  if (!effort || (j.sources && effort !== 100)) return null;
  return { j, start, end, effort };
}
const tone = (x) =>
  x.load > 100
    ? 'over'
    : x.held
      ? 'held'
      : !x.ready
        ? 'unknown'
        : x.load === 100
          ? 'busy'
          : x.load
            ? 'part'
            : 'free';
function monthStart(day, offset = 0) {
  return new Date(Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1 + offset, 1))
    .toISOString()
    .slice(0, 10);
}
function opportunities(d, p, holds) {
  if (d.member || !['positions', 'demand', 'approvals'].some(d.allowed)) return [];
  return d.jobs
    .map((j) => {
      const match = opportunity(p, j, holds);
      if (match) return match;
      const partial = opportunity(p, j, holds, true);
      return partial && { ...partial, suggestion: true };
    })
    .filter(Boolean)
    .map((x) => ({ ...x, score: fitProfile({ ...p, free: x.start }, x.j).score }))
    .sort((a, b) => b.score - a.score || a.start.localeCompare(b.start));
}
export function BenchProfile({ d, p }) {
  const { t, tr, fullDate } = useText();
  const history = [
    ...(p.assignments || []),
    ...(p.allocationHistory || []).map((a) => ({ ...a, end: plus(a.released, -1) })),
  ]
    .filter((a) => a.start <= date() && a.end >= a.start)
    .sort((a, b) => b.start.localeCompare(a.start));
  const all = opportunities(d, d.live ? { ...p, ready: p.free } : p, holdsFor(d.jobs, p.id));
  const selected = all.find((x) => x.j.id === d.route.matchId);
  const matches = selected ? [selected] : all;
  const projects = (
    <>
      <h3>{t('Lịch sử dự án', 'Project history')}</h3>
      {history.length ? (
        <div className="jobSheet">
          <table>
            <thead>
              <tr>
                <th>{tr('Project')}</th>
                <th>{t('Vai trò', 'Role')}</th>
                <th>{tr('Skills')}</th>
                <th>{tr('Responsibilities')}</th>
              </tr>
            </thead>
            <tbody>
              {history.map((a) => (
                <tr key={a.id}>
                  <td>
                    <b>{a.project}</b>
                    <small>
                      {a.start === '1900-01-01' ? '—' : fullDate(a.start)} –{' '}
                      {a.end === indefinite ? '…' : fullDate(a.end)}
                    </small>
                    {a.pct}%
                  </td>
                  <td>{a.role || '—'}</td>
                  <td>
                    {Object.entries(a.skillLevels || {})
                      .map(([s, n]) => s + ' ' + (n ? 'L' + n : '—'))
                      .join(', ') || '—'}
                  </td>
                  <td>{a.work || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>{t('Chưa có lịch sử dự án', 'No project history')}</p>
      )}
    </>
  );
  return (
    <>
      {!selected && projects}
      {!!matches.length && (
        <div className="jobSheet">
          <table>
            <thead>
              <tr>
                <th>{tr('Matching roles')}</th>
                <th>{t('Đối chiếu', 'Match')}</th>
              </tr>
            </thead>
            <tbody>
              {matches.map((x) => (
                <tr key={x.j.id}>
                  <td>
                    <button className="link" onClick={() => d.open('job', x.j.id)}>
                      {x.j.title}
                    </button>
                    <small>{x.j.client}</small>
                    {!d.live && d.canAllocate && !x.suggestion && (
                      <button
                        type="button"
                        className="link"
                        onClick={() =>
                          d.go({
                            modal: 'assign',
                            id: p.id,
                            allocationJob: x.j.id,
                            effort: x.effort,
                          })
                        }
                      >
                        {t('Phân bổ', 'Allocate')}
                      </button>
                    )}
                  </td>
                  <td>
                    <Fit person={{ ...p, free: x.start }} job={x.j} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {selected && all.length > 1 && (
        <button type="button" className="link" onClick={() => d.go({ matchId: null }, true)}>
          {t('Xem tất cả vị trí phù hợp', 'Show all matching roles')} ({all.length})
        </button>
      )}
      {selected && projects}
    </>
  );
}
function MonthEdit({ d, p, a, show, day }) {
  const { t, tr, fullDate } = useText();
  const [busy, setBusy] = useState(false);
  const [error, warn] = useState('');
  const next = monthStart(day, 1);
  const permitted = d.canAllocate && (d.live ? a.canManage : !a.job);
  // A single server PATCH must never resize an overlapping month or rewrite past effort.
  const editable =
    permitted &&
    a.end >= date() &&
    next > date() &&
    (!d.live || (a.version != null && a.start >= day && a.start >= date() && a.end < next));
  const start = [day, a.start, date()].sort().at(-1);
  const end = a.end < next ? a.end : plus(next, -1);
  async function save(e) {
    e.preventDefault();
    if (!editable || busy) return;
    const value = Number(e.currentTarget.elements.effort.value);
    if (!d.live) {
      d.write(
        ['Allocation saved', p.name],
        (db) => reviseMonth(db, p.id, a.id, day.slice(0, 7), value),
        () => show(null),
      );
      return;
    }
    setBusy(true);
    warn('');
    try {
      await updateAllocation(p.id, a, a.start, a.end, value);
      show(null);
      d.saved('allocation');
    } catch (err) {
      warn(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="monthEdit" onSubmit={save}>
      <span>{a.project}</span>
      {editable ? (
        <>
          <span>
            {fullDate(start)} – {fullDate(end)}
          </span>
          <input
            aria-label={a.project + ' %'}
            name="effort"
            type="number"
            min={d.live ? 1 : 0}
            max="100"
            defaultValue={a.pct}
            required
            disabled={busy}
          />
          %<button disabled={busy}>{busy ? tr('Saving…') : t('Lưu', 'Save')}</button>
        </>
      ) : (
        <>
          <span>{a.pct}%</span>
          {permitted && d.live && (
            <button type="button" className="link" onClick={() => d.open('worker', p.id)}>
              {t('Xem toàn kỳ', 'View full period')}
            </button>
          )}
        </>
      )}
      {error && <span role="alert">{tr(error)}</span>}
    </form>
  );
}
function monthTotals(days, series, live) {
  return days.map((day) => {
    const month = series.filter((x) => x.day.startsWith(day.slice(0, 7)) && workdays(x.day, x.day));
    // The running month is judged on the days that are left, not on days already gone.
    const left = month.filter((x) => x.day >= date());
    const work = left.length ? left : month;
    const md = work.reduce((n, x) => n + x.load, 0) / 100;
    const free = work.reduce((n, x) => n + x.free, 0) / 100;
    const peak = Math.max(...work.map((x) => x.load));
    let status = 'busy';
    if (peak > 100) status = 'over';
    else if (work.some((x) => x.held)) status = 'held';
    else if (!work.some((x) => x.ready) && (!live || !md)) status = 'unknown';
    else if (!md) status = 'free';
    else if (free || (live && md < work.length)) status = 'part';
    return { day, work, md, free, peak, status };
  });
}
// What a person does in one month: each project with its share and any start or end inside it.
function monthProjects(work) {
  const found = new Map();
  work.forEach((x, i) =>
    x.assignments.forEach((a) => {
      const row = found.get(a.project) || { project: a.project, pct: 0, first: i, last: i };
      const load = x.assignments
        .filter((b) => b.project === a.project)
        .reduce((n, b) => n + b.pct, 0);
      found.set(a.project, { ...row, pct: Math.max(row.pct, load), last: i });
    }),
  );
  return [...found.values()]
    .map((r) => ({
      ...r,
      from: r.first > 0 ? work[r.first].day : null,
      to: r.last < work.length - 1 ? work[r.last].day : null,
    }))
    .sort((a, b) => b.pct - a.pct);
}
function Months({ d, p, months, days, focus, show, from, share }) {
  const { t, tr, locale, fullDate } = useText();
  const fmt = (n) => n.toLocaleString(locale, { maximumFractionDigits: 2 });
  const short = (day) => day.slice(8, 10) + '/' + day.slice(5, 7);
  const name = (
    <td>
      <button className="rowbutton" onClick={() => d.open('worker', p.id)}>
        {p.name}
      </button>
      <small>{p.title}</small>
    </td>
  );
  if (d.live && !p.assignments)
    return (
      <tr>
        {name}
        <td>—</td>
        {days.map((day) => (
          <td key={day}>—</td>
        ))}
      </tr>
    );
  const active = focus?.id === p.id && months.find((m) => m.day === focus.day);
  const toggle = (day) => show(active?.day === day ? null : { id: p.id, day });
  const cell = ({ work, peak, status, free }) => {
    const projects = monthProjects(work);
    if (!projects.length) {
      const ready = work.find((x) => x.ready);
      return (
        <b>
          {status === 'held'
            ? t('Giữ chỗ', 'Reserved')
            : status === 'unknown'
              ? t('Chưa sẵn sàng', 'Not ready')
              : t('Trống', 'Free') + (ready && ready !== work[0] ? ' ' + t('từ ', 'from ') + short(ready.day) : '')}
        </b>
      );
    }
    return (
      <>
        {projects.slice(0, 2).map((r) => (
          <span key={r.project || 'other'}>
            <b>{r.project || tr('Other project')}</b> {fmt(r.pct)}%
            {r.from && ' ' + t('từ ', 'from ') + short(r.from)}
            {r.to && ' ' + t('đến ', 'to ') + short(r.to)}
          </span>
        ))}
        {projects.length > 2 && (
          <span>+{projects.length - 2 + ' ' + t('dự án', 'more')}</span>
        )}
        {peak > 100 ? (
          <strong>
            {t('Quá tải', 'Overload')} {fmt(peak)}%
          </strong>
        ) : (
          free > 0 && (
            <span>{t('Trống ', 'Free ') + fmt(Math.round((free * 100) / work.length)) + '%'}</span>
          )
        )}
      </>
    );
  };
  return (
    <>
      <tr className="monthTotal">
        {name}
        <td>
          {from ? (from <= date() ? t('Hôm nay', 'Today') : fullDate(from)) : '—'}
          {from && share < 100 && ' (' + fmt(share) + '%)'}
        </td>
        {months.map((m) => (
          <td key={m.day}>
            <button
              className="raWeek"
              data-tone={m.status}
              aria-expanded={active?.day === m.day}
              aria-label={p.name + ' ' + m.day.slice(0, 7) + ' ' + fmt(m.md) + t(' ngày công', ' days')}
              onClick={() => toggle(m.day)}
            >
              {cell(m)}
            </button>
          </td>
        ))}
      </tr>
      {active && (
        <tr>
          <td colSpan={days.length + 2}>
            <div className="raDays monthEditor">
              <strong>
                {p.name}, {active.day.slice(5, 7) + '/' + active.day.slice(0, 4)}
              </strong>
              <span>
                {t('Đã phân bổ ', 'Allocated ')}
                {fmt(active.md)} {t('ngày công', 'days')}
                {!d.live && (
                  <>
                    {t(', còn trống ', ', free ')}
                    {fmt(active.free)} {t('ngày công', 'days')}
                  </>
                )}
              </span>
              {(p.assignments || [])
                .filter((a) => a.start < monthStart(active.day, 1) && a.end >= active.day)
                .map((a) => (
                  <MonthEdit
                    key={a.id + active.day + a.pct}
                    {...{ d, p, a, show }}
                    day={active.day}
                  />
                ))}
              {d.canAllocate && monthStart(active.day, 1) > date() && (
                <button
                  type="button"
                  onClick={() =>
                    d.go({ modal: 'assign', id: p.id, raMonth: active.day.slice(0, 7) })
                  }
                >
                  {t('Phân bổ', 'Allocate')}
                </button>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
export function Resources({ d }) {
  const { t, fmt, tr, locale, fullDate } = useText();
  const bench = d.page === 'bench';
  const [horizon, span] = useState(30),
    [from, change] = useState(date()),
    [status, filter] = useState(''),
    [cost, price] = useState(''),
    [focus, show] = useState(null);
  const start = bench ? date() : monthStart(from),
    count = bench ? horizon : (Date.parse(monthStart(start, 6)) - Date.parse(start)) / 86400000;
  const names = {
    free: t('Trống hoàn toàn', 'Fully free'),
    part: t('Trống một phần', 'Partly free'),
    busy: t('Kín lịch', 'Fully booked'),
    held: t('Giữ chỗ', 'Reserved'),
    unknown: t('Chưa sẵn sàng', 'Not ready'),
    over: t('Quá tải', 'Over capacity'),
  };
  const opts = bench
    ? {
        now: t('Có thể bắt đầu hôm nay', 'Available today'),
        part: names.part,
        later: t('Sắp có thể bắt đầu', 'Available later'),
        match: t('Có vị trí phù hợp', 'Matching roles'),
      }
    : names;
  const days = Array.from({ length: 6 }, (_, i) => monthStart(start, i));
  const drop = (k) => () => d.route[k] && d.filt(k, null);
  const bar = useFilterTypes(d.page, d.role, [
    { key: 'skill', label: 'Skills', clear: drop('skill') },
    ...(bench
      ? [
          { key: 'status', label: 'Availability', clear: () => filter('') },
          { key: 'horizon', label: 'Forecast horizon', clear: () => span(30) },
        ]
      : []),
    { key: 'level', label: 'Seniority', on: false, clear: drop('level') },
    { key: 'project', label: 'Project', on: false, clear: drop('project') },
  ]);
  const pick = (get) => [...new Set(d.people.map(get).filter(Boolean))].sort();
  const everyone = d.people
    .filter(
      (p) =>
        d.search(p.name, p.title, p.skills, p.project) &&
        (!d.route.skill || p.skills.includes(d.route.skill)) &&
        (!d.route.level || p.grade === d.route.level) &&
        (!d.route.project || p.project === d.route.project),
    )
    .map((p) => {
      const holds = holdsFor(d.jobs, p.id);
      const person = d.live ? { ...p, ready: p.free } : p;
      const result = forecastCapacity(person, start, count, holds);
      const roles = bench
        ? opportunities(d, person, holds).filter((x) => x.start <= result.days.at(-1).day)
        : [];
      const months = bench ? [] : monthTotals(days, result.days, d.live);
      return { p, months, ...result, now: result.days[0], roles, holds };
    });
  const list = everyone
    .filter((r) =>
      bench
        ? r.first &&
          (!status ||
            (status === 'match'
              ? r.roles.length
              : status === 'now'
                ? r.now.free
                : status === 'later'
                  ? !r.now.free
                  : tone(r.now) === 'part'))
        : // The chips describe the first month shown, so each person is counted once.
          !status || r.months[0]?.status === status,
    )
    .sort((a, b) =>
      bench
        ? a.first.day.localeCompare(b.first.day) || b.now.free - a.now.free
        : // Problems first: overloaded people, then whoever is free soonest.
          (b.peak > 100) - (a.peak > 100) ||
          (a.first?.day || '9999').localeCompare(b.first?.day || '9999') ||
          a.p.name.localeCompare(b.p.name),
    );
  const idle = list.reduce((sum, r) => sum + r.idle, 0);
  const fmtNum = (n) => n.toLocaleString(locale, { maximumFractionDigits: 2 });
  const headers = bench
    ? [
        tr('Employee'),
        tr('Skills'),
        t('Trống hôm nay', 'Free today'),
        t('Rảnh từ', 'Free from'),
        t('Đã chờ', 'Waiting'),
        tr('Matching roles'),
      ]
    : [
        tr('Employee'),
        t('Rảnh từ', 'Free from'),
        ...days.map((day) => day.slice(5, 7) + '/' + day.slice(0, 4)),
      ];
  const assign = (p, x) =>
    d.go({ modal: 'assign', id: p.id, allocationJob: x?.j.id, effort: x?.effort });
  return (
    <section className="panel tablepanel resourceView">
      <div className="tools">
        {d.query('Name, skill or project')}
        {bar.has('skill') &&
          d.select('skill', 'All skills', [...new Set(d.people.flatMap((p) => p.skills))].sort())}
        {bar.has('level') && d.select('level', 'All levels', pick((p) => p.grade))}
        {bar.has('project') && d.select('project', 'All projects', pick((p) => p.project))}
        {bar.has('status') && <select
          aria-label={t('Lọc tình trạng', 'Availability filter')}
          value={status}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">{t('Mọi trạng thái', 'All availability')}</option>
          {Object.entries(opts).map(([key, label]) => (
            <option value={key} key={key}>
              {label}
            </option>
          ))}
        </select>}
        {bar.has('horizon') && (
          <select
            aria-label={tr('Forecast horizon')}
            value={horizon}
            onChange={(e) => span(+e.target.value)}
          >
            {[14, 30, 60, 90].map((n) => (
              <option key={n} value={n}>
                {n} {tr('days')}
              </option>
            ))}
          </select>
        )}
        <button
          type="button"
          className="link"
          onClick={() => {
            filter('');
            span(30);
            change(date());
            show(null);
            price('');
            d.go({ skill: null, q: null, level: null, project: null }, true);
          }}
        >
          {tr('Reset')}
        </button>
        {bar.chooser}
        <small>
          {list.length} {tr('people')}
        </small>
      </div>
      {bench ? (
        <div className="resourceSummary">
          <div>
            <strong>
              {fmtNum(idle)} {t('ngày chưa có dự án', 'days without a project')}
            </strong>
          </div>
          {d.access.field('margin') > 0 && (
            <label>
              {tr('Daily cost per person (USD)')}
              <input
                type="number"
                min="0"
                placeholder="USD"
                value={cost}
                onChange={(e) => price(e.target.value)}
              />
            </label>
          )}
          {d.access.field('margin') > 0 && +cost > 0 && (
            <div>
              {t('Chi phí chờ dự án', 'Cost of waiting')}{' '}
              <strong>{'$' + Math.round(idle * cost).toLocaleString('en-US')}</strong>
            </div>
          )}
        </div>
      ) : (
        <div className="resourceSummary">
          <div className="raNav">
            <button
              aria-label={t('Tháng trước', 'Previous month')}
              onClick={() => {
                change(monthStart(start, -1));
                show(null);
              }}
            >
              <ChevronLeft />
            </button>
            <button
              onClick={() => {
                change(date());
                show(null);
              }}
            >
              {tr('Today')}
            </button>
            <button
              aria-label={t('Tháng sau', 'Next month')}
              onClick={() => {
                change(monthStart(start, 1));
                show(null);
              }}
            >
              <ChevronRight />
            </button>
            <input
              type="month"
              aria-label={t('Tháng bắt đầu', 'Start month')}
              min="1901-01"
              max="9998-12"
              value={start.slice(0, 7)}
              onChange={(e) => {
                if (e.target.value && e.target.validity.valid) {
                  change(e.target.value + '-01');
                  show(null);
                }
              }}
            />
          </div>
          <div className="raLegend">
            {Object.entries(names).map(([key, name]) => {
              const n = everyone.filter((r) => r.months[0]?.status === key).length;
              return n || status === key ? (
                <button
                  key={key}
                  type="button"
                  aria-pressed={status === key}
                  onClick={() => filter(status === key ? '' : key)}
                >
                  <i data-tone={key} />
                  {name}
                  <b>{n + t(' người', '')}</b>
                </button>
              ) : null;
            })}
          </div>
        </div>
      )}
      <div className="scroll">
        <table className={bench ? 'benchGrid' : 'allocationGrid'}>
          <thead>
            <tr>
              {headers.map((h) => (
                <th key={h}>{h}</th>
              ))}
              {bench && d.canAllocate && <th>{tr('Action')}</th>}
            </tr>
            {!bench && list.length > 0 && (
              <tr className="monthFree">
                <th scope="row">{t('Số người còn trống', 'People with free time')}</th>
                <th />
                {days.map((day, i) => (
                  <th key={day}>
                    {list.filter((r) => ['free', 'part'].includes(r.months[i].status)).length}
                  </th>
                ))}
              </tr>
            )}
          </thead>
          <tbody>
            {list.map(({ p, months, now, first, roles, holds }) => {
              if (!bench) return <Months key={p.id} {...{ d, p, months, days, focus, show }} from={first && workday(first.day, d.db?.rules?.holidays)} share={first?.free} />;
              const freeFrom = d.live && now.free ? p.benchSince :
                now.free && p.ready && p.ready > '1900-01-01' && p.ready <= date()
                  ? capacityWindow(p, p.ready, date(), holds).segments.reduce(
                      (start, x) => (x.free ? start : plus(x.end, 1)),
                      p.ready,
                    )
                  : first.day;
              // Same rule as the allocation and skills pages: a weekend rolls to the next working day.
              const shown = freeFrom && freeFrom >= date() ? workday(freeFrom, d.db?.rules?.holidays) : freeFrom;
              const waited =
                now.free && freeFrom && freeFrom <= date() && (d.live || p.ready > '1900-01-01')
                  ? workdays(freeFrom, date())
                  : 0;
              return (
                <tr key={p.id}>
                  <td>
                    <button className="rowbutton" onClick={() => d.open('worker', p.id)}>
                      <strong>{p.name}</strong>
                      <small>{[p.title, p.grade].filter(Boolean).join(', ')}</small>
                    </button>
                  </td>
                  <td>
                    <div className="benchSkills">
                      {p.skills.map((s) => (
                        <span key={s}>
                          {s}
                          {p.levels?.[s] ? ' ' + p.levels[s] : ''}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td data-label={headers[2]}>{pct(now.free)}</td>
                  <td data-label={headers[3]}>
                    {!shown ? '—' : shown <= date() ? t('Hôm nay', 'Today') : fullDate(shown)}
                  </td>
                  <td data-label={headers[4]}>
                    {waited > 1 ? waited + t(' ngày', ' days') : '—'}
                  </td>
                  <td data-label={headers[5]}>
                    {roles.length
                      ? roles.map((x) => (
                          <button
                            key={x.j.id}
                            className="link raMatch"
                            aria-label={
                              p.name + ', ' + x.j.title + ', ' + x.j.client + ', ' + x.score + '%'
                            }
                            onClick={() => d.go({ modal: 'worker', id: p.id, matchId: x.j.id })}
                          >
                            {x.j.title} {x.score}%<ArrowUpRight />
                          </button>
                        ))
                      : '—'}
                  </td>
                  {d.canAllocate && (
                    <td>
                      <button type="button" className="link" onClick={() => assign(p)}>
                        {t('Phân bổ', 'Allocate')}
                      </button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {!list.length && <p className="raCaption">{tr('No results for these filters.')}</p>}
    </section>
  );
}

export function CheckWindow({ d, p, j, start, end, effort, change }) {
  const { tr, fmt, t, fullDate } = useText();
  if (!start || !end || start > end) return null;
  const w = capacityWindow(p, start, end, holdsFor(d.jobs, p.id, j?.id));
  const missing = j?.skills.filter((s) => !matchedSkills(p, j).includes(s)) || [];
  const max = Math.min(w.free, j ? Math.round(gap(j) * 100) : 100);
  const locked =
    j?.sources && !freeSources(j, j.selected?.includes(p.id) ? 'internal' : 'open').length;
  return (
    <div className="raCheck" aria-live="polite">
      <div>
        <strong>{tr('Peak load')}</strong>
        <b className={w.peak + effort > 100 ? 'warning' : ''}>
          {w.peak}% + {effort}% = {effort + w.peak}%
        </b>
      </div>
      {w.peak + effort > 100 && <p className="warning">{tr('Capacity exceeds 100%.')}</p>}
      {missing.length > 0 && (
        <p className="warning">
          {tr('Skills to verify')} / {missing.join(', ')}
        </p>
      )}
      {locked ? (
        <p className="warning">
          {t(
            'Không còn vị trí nào có thể phân bổ cho người này.',
            'No positions are available for this person under the approved sourcing plan.',
          )}
        </p>
      ) : j?.sources && effort !== 100 ? (
        <p className="warning">
          {t('Yêu cầu này chỉ nhận phân bổ 100%.', 'This request requires a full-time placement.')}
        </p>
      ) : (
        max > 0 &&
        max < effort && (
          <button type="button" className="link" onClick={() => change(max)}>
            {t('Dùng phần còn trống', 'Use remaining capacity')} {max}%
          </button>
        )
      )}
      {w.segments.map((x) => (
        <div key={x.day} className={x.free < effort ? 'warning' : ''}>
          <span>
            {fmt(x.day)} – {fmt(x.end)}
            <small>
              {x.held
                ? t('Đang giữ chỗ chờ duyệt', 'Reserved pending approval')
                : !x.ready
                  ? t('Chưa sẵn sàng', 'Not ready')
                  : x.assignments
                      .map((a) => (a.project || tr('Other project')) + ' ' + pct(a.pct))
                      .join(', ')}
            </small>
          </span>
          <span>
            {t('Trống ', 'Free ')}
            {x.free}%
          </span>
        </div>
      ))}
      {j && Math.ceil(gap(j)) > Math.ceil(gap(j) - effort / 100) && (
        <p className="warning">
          {t(
            'Khi vị trí này có đủ người, hệ thống sẽ đóng các hồ sơ ứng tuyển và yêu cầu điều chuyển đang chờ cho vị trí đó.',
            'Filling this position closes pending applications and transfers for it.',
          )}
        </p>
      )}
      {j && j.endDate && end < j.endDate && (
        <p className="warning">
          {t(
            'Phân bổ kết thúc trước khi hết nhu cầu',
            'Allocation ends before demand ends',
          )}{' '}
          ({fullDate(j.endDate)})
        </p>
      )}
      {j && gap(j) >= effort / 100 && (
        <p>
          {t('Nhu cầu còn lại sau phân bổ', 'Remaining after allocation')} /{' '}
          {Number((gap(j) - effort / 100).toFixed(2))} {tr('people')}
        </p>
      )}
    </div>
  );
}
