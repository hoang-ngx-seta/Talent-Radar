import React, { useState } from 'react';
import { useLanguage } from './i18n.js';
import { date, gap, matchedSkills } from './model.js';
import { capacityWindow, forecastCapacity, holdsFor, indefinite, plus } from './capacity.js';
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
export function opportunity(p, j, holds) {
  if (
    j.gate !== 'Approved' ||
    gap(j) <= 0 ||
    !j.skills.length ||
    matchedSkills(p, j).length !== j.skills.length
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
export function Resources({ d }) {
  const { t, fmt, tr, locale, fullDate } = useText();
  const bench = d.page === 'bench';
  const [horizon, span] = useState(30),
    [from, change] = useState(date()),
    [status, filter] = useState(''),
    [cost, price] = useState(''),
    [focus, show] = useState(null);
  const start = bench ? date() : from,
    count = bench ? horizon : 42;
  const names = {
    free: t('Trống toàn thời gian', 'Fully free'),
    part: t('Còn công suất', 'Partly available'),
    busy: t('Đủ tải', 'Fully booked'),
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
  const days = Array.from({ length: 6 }, (_, i) => plus(start, 7 * i));
  const list = d.people
    .filter(
      (p) =>
        d.search(p.name, p.title, p.skills, p.project) &&
        (!d.route.skill || p.skills.includes(d.route.skill)),
    )
    .map((p) => {
      const holds = holdsFor(d.jobs, p.id);
      const result = forecastCapacity(p, start, count, holds);
      const roles =
        bench && !d.member && ['positions', 'demand', 'approvals'].some(d.allowed)
          ? d.jobs
              .map((j) => opportunity(p, j, holds))
              .filter((x) => x && x.start <= result.days.at(-1).day)
              .sort((a, b) => a.start.localeCompare(b.start))
          : [];
      return { p, ...result, now: result.days[0], roles, holds };
    })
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
        : !status || r.days.some((x) => tone(x) === status),
    )
    .sort((a, b) =>
      bench ? a.first.day.localeCompare(b.first.day) || b.now.free - a.now.free : b.peak - a.peak,
    );
  const idle = list.reduce((sum, r) => sum + r.idle, 0);
  const fmtNum = (n) => n.toLocaleString(locale, { maximumFractionDigits: 2 });
  const headers = bench
    ? [
        tr('Employee'),
        tr('Skills'),
        t('Trống hôm nay', 'Free today'),
        t('Trống 100% từ', 'First full day free'),
        t('Ngày công trống', 'Free workdays'),
        tr('Matching roles'),
      ]
    : [
        tr('Employee'),
        t('Dự án trong kỳ', 'Projects in period'),
        ...days.map((day) => fmt(day) + ' – ' + fmt(plus(day, 6))),
      ];
  const assign = (p, x) =>
    d.go({ modal: 'assign', id: p.id, allocationJob: x?.j.id, effort: x?.effort });
  return (
    <section className="panel tablepanel resourceView">
      <div className="tools">
        {d.query('Name, skill or project')}
        {d.select('skill', 'All skills', [...new Set(d.people.flatMap((p) => p.skills))].sort())}
        <select
          aria-label={t('Lọc công suất', 'Capacity filter')}
          value={status}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">{t('Mọi trạng thái', 'All availability')}</option>
          {Object.entries(opts).map(([key, label]) => (
            <option value={key} key={key}>
              {label}
            </option>
          ))}
        </select>
        {bench && (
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
            d.go({ skill: null, q: null }, true);
          }}
        >
          {tr('Reset')}
        </button>
      </div>
      {bench ? (
        <div className="resourceSummary">
          <div>
            <strong>
              {fmtNum(idle)} {t('ngày công trống', 'free person-days')}
            </strong>
            <p>
              {t(
                'Chỉ tính phần thời gian còn trống từ thứ Hai đến thứ Sáu, sau khi trừ thời gian giữ chỗ.',
                'Free person-days count unused time on weekdays and exclude reserved time.',
              )}
            </p>
          </div>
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
          {+cost > 0 && (
            <strong>
              {(idle * cost).toLocaleString(locale, { style: 'currency', currency: 'USD' })}
            </strong>
          )}
        </div>
      ) : (
        <div className="resourceSummary">
          <div className="raNav">
            <button
              aria-label={t('Tuần trước', 'Previous week')}
              onClick={() => {
                change(plus(start, -7));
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
              aria-label={t('Tuần sau', 'Next week')}
              onClick={() => {
                change(plus(start, 7));
                show(null);
              }}
            >
              <ChevronRight />
            </button>
            <input
              type="date"
              aria-label={t('Xem từ ngày', 'View from')}
              min="1901-01-01"
              max="9998-12-31"
              value={start}
              onChange={(e) => {
                if (e.target.value && e.target.validity.valid) {
                  change(e.target.value);
                  show(null);
                }
              }}
            />
          </div>
          <div className="raLegend">
            {Object.entries(names).map(([key, name]) => (
              <span key={key}>
                <i data-tone={key} />
                {name}
              </span>
            ))}
          </div>
        </div>
      )}
      <div className="raCaption">
        <b>
          {list.length} {tr('people')}
        </b>{' '}
        {bench
          ? !d.canAllocate
            ? t('Chọn tên để xem hồ sơ.', 'Select a name to view the profile.')
            : t(
                'Chọn vị trí để xem và xác nhận phân bổ.',
                'Choose a position to review the allocation.',
              )
          : t(
              'Mỗi vạch là một ngày. Chọn tuần để xem chi tiết.',
              'Each bar is one day. Select a week for details.',
            )}
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {headers.map((h) => (
                <th key={h}>{h}</th>
              ))}
              {d.canAllocate && <th>{tr('Action')}</th>}
            </tr>
          </thead>
          <tbody>
            {list.map(({ p, days: series, now, full, first, idle, roles, holds }) => {
              const projects = [
                ...new Set(
                  series.flatMap((x) => x.assignments.map((a) => a.project)).filter(Boolean),
                ),
              ];
              const detail =
                focus?.id === p.id ? series.slice(focus.week * 7, focus.week * 7 + 7) : [];
              return (
                <React.Fragment key={p.id}>
                  <tr>
                    <td>
                      <button className="rowbutton" onClick={() => d.open('worker', p.id)}>
                        <strong>{p.name}</strong>
                        <small>
                          {p.title}
                          {p.grade ? ' / ' + p.grade : ''}
                        </small>
                      </button>
                    </td>
                    {bench ? (
                      <>
                        <td>{p.skills.join(', ')}</td>
                        <td>
                          <b>{pct(now.free)}</b>
                          {!now.free && (
                            <small>
                              {fmt(first.day)} / {pct(first.free)}
                            </small>
                          )}
                        </td>
                        <td>{full ? fmt(full.day) : '—'}</td>
                        <td>{fmtNum(idle)}</td>
                        <td>
                          {roles.length
                            ? roles.map((x) => (
                                <button
                                  key={x.j.id}
                                  className="link raMatch"
                                  onClick={() =>
                                    d.canAllocate ? assign(p, x) : d.open('job', x.j.id)
                                  }
                                >
                                  {x.j.title} <ArrowUpRight />
                                  <small>
                                    {x.j.client} / {fmt(x.start)} / {pct(x.effort)}
                                  </small>
                                </button>
                              ))
                            : '—'}
                        </td>
                      </>
                    ) : (
                      <>
                        <td>{projects.join(', ') || '—'}</td>
                        {days.map((day, i) => {
                          const week = series.slice(i * 7, i * 7 + 7),
                            min = Math.min(...week.map((x) => x.load)),
                            max = Math.max(...week.map((x) => x.load));
                          const text = week.every((x) => !x.ready)
                            ? '—'
                            : week.every((x) => x.held)
                              ? names.held
                              : min === max
                                ? pct(max)
                                : min + '–' + pct(max);
                          const active = detail.length > 0 && focus.week === i;
                          return (
                            <td key={day}>
                              <button
                                className="raWeek"
                                aria-label={p.name + ' / ' + fmt(day) + ' / ' + text}
                                aria-expanded={active}
                                onClick={() => show(active ? null : { id: p.id, week: i })}
                              >
                                <span>{text}</span>
                                <span className="raBars">
                                  {week.map((x) => (
                                    <i
                                      key={x.day}
                                      data-tone={tone(x)}
                                      title={
                                        fmt(x.day) + ' / ' + pct(x.load) + ' / ' + names[tone(x)]
                                      }
                                    />
                                  ))}
                                </span>
                              </button>
                            </td>
                          );
                        })}
                      </>
                    )}
                    {d.canAllocate && (
                      <td>
                        <button type="button" className="link" onClick={() => assign(p)}>
                          {t('Phân bổ', 'Allocate')}
                        </button>
                      </td>
                    )}
                  </tr>
                  {!bench && detail.length > 0 && (
                    <tr>
                      <td colSpan={headers.length + Number(d.canAllocate)}>
                        <div className="raDays">
                          {detail.map((x) => (
                            <div key={x.day}>
                              <b>{fmt(x.day)}</b>
                              <small>{names[tone(x)]}</small>
                              {x.assignments.map((a, i) => (
                                <p key={i}>
                                  {a.project || t('Dự án khác', 'Other project')} {pct(a.pct)}
                                </p>
                              ))}
                              {x.held &&
                                holds
                                  .filter((h) => h.start <= x.day && h.end >= x.day)
                                  .map((h, i) => (
                                    <p key={i}>
                                      {h.project} / {t('Giữ đến', 'Held until')}{' '}
                                      {new Date(h.until).toLocaleString(locale, {
                                        dateStyle: 'short',
                                        timeStyle: 'short',
                                      })}
                                    </p>
                                  ))}
                              <strong>
                                {t('Trống ', 'Free ')}
                                {pct(x.free)}
                              </strong>
                            </div>
                          ))}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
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
          {t('Không còn vị trí nào có thể phân bổ cho người này.', 'No positions are available for this person under the approved sourcing plan.')}
        </p>
      ) : j?.sources && effort !== 100 ? (
        <p className="warning">
          {t('Yêu cầu này chỉ nhận phân bổ 100%.', 'This request requires a full seat.')}
        </p>
      ) : (
        max > 0 &&
        max < effort && (
          <button type="button" className="link" onClick={() => change(max)}>
            {t('Dùng công suất còn trống', 'Use remaining capacity')} {max}%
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
            'Filling this seat closes pending applications and transfers for it.',
          )}
        </p>
      )}
      {j && j.endDate && end < j.endDate && (
        <p className="warning">
          {t(
            'Phân bổ kết thúc trước ngày cần người cuối cùng',
            'Allocation ends before demand ends',
          )}{' '}
          ({fullDate(j.endDate)})
        </p>
      )}
      {j && gap(j) >= effort / 100 && (
        <p>
          {t('Nhu cầu còn lại sau phân bổ', 'Remaining after allocation')} /{' '}
          {Number((gap(j) - effort / 100).toFixed(2))} FTE
        </p>
      )}
    </div>
  );
}
