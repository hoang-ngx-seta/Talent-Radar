import React, { useState, useEffect, useRef, Fragment } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Info,
  ClipboardCheck,
  X,
} from 'lucide-react';
import { useLanguage } from './i18n.js';
import { date } from './model.js';
import { plus, dayCapacity, holdsFor } from './capacity.js';
import {
  iso as isoDay,
  project,
  requests,
  intervals,
  hiringSeries,
  workforce,
  skills,
  month,
} from './hmStats.js';
import './hm.css';
const useText = () => {
  const { lang, tr, locale, fmt } = useLanguage();
  return {
    t: (vi, en) => (lang === 'vi' ? vi : en),
    tr,
    fmt,
    locale,
    num: (n) => (n == null ? '—' : Number(n).toLocaleString(locale, { maximumFractionDigits: 2 })),
  };
};
function Switch({ items, value, change }) {
  return (
    <div className="hmSwitch">
      {items.map(([key, label]) => (
        <button key={key} aria-pressed={value === key} onClick={() => change(key)}>
          {label}
        </button>
      ))}
    </div>
  );
}
function Hint({ text }) {
  return (
    <span className="hmHint" tabIndex={0} aria-label={text}>
      <Info size={14} />
      <span role="tooltip">{text}</span>
    </span>
  );
}
function Stats({ items }) {
  return (
    <div className="hmStats">
      {items.map(([label, value, tip]) => (
        <div key={label}>
          <span>
            {label}
            {tip && <Hint text={tip} />}
          </span>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
}
function Chart({ points, labels, choose, weekly = false, stack = false, today }) {
  const { t, num, locale } = useText();
  const top = Math.max(
    1,
    ...points.flatMap(({ values: v }) => (stack ? [v[0] + v[1], v[2] + v[3]] : v)),
  );
  const ticks = top <= 2 ? 2 : 4,
    step = Math.ceil(top / ticks),
    max = step * ticks;
  const format = (p) =>
    weekly
      ? p.start.slice(5).split('-').reverse().join('/')
      : locale === 'vi-VN'
        ? p.start.slice(5, 7) + '/' + p.start.slice(2, 4)
        : new Date(p.start + 'T12:00Z').toLocaleDateString(locale, {
            month: 'short',
            year: '2-digit',
          });
  const height = (v) => (100 * v) / max + '%';
  return (
    <div className="hmChart">
      <div className="hmLegend">
        {labels.map((label, k) => (
          <span key={label}>
            <i className={'hmColor' + k} />
            {label}
          </span>
        ))}
      </div>
      <div className="hmPlot">
        {Array.from({ length: ticks + 1 }, (_, i) => i).map((i) => (
          <div className="hmGrid" key={i} style={{ bottom: (i * 100) / ticks + '%' }}>
            <span>{i * step}</span>
          </div>
        ))}
        {points.map((p, i) => {
          const future = p.start > today;
          return (
            <button
              key={p.start}
              className="hmBin"
              data-future={future}
              data-now={p.start <= today && p.end >= today}
              onClick={() => choose(p, format(p))}
              aria-label={[format(p), ...p.values.map((v, k) => labels[k] + ' ' + num(v))].join(
                ', ',
              )}
            >
              {stack
                ? [0, 2].map((k) => (
                    <span className="hmStack" key={k}>
                      <i className={'hmColor' + k} style={{ height: height(p.values[k]) }} />
                      <i
                        className={'hmColor' + (k + 1)}
                        style={{ height: height(p.values[k + 1]) }}
                      />
                    </span>
                  ))
                : p.values.map((v, k) => (
                    <i key={k} className={'hmColor' + k} style={{ height: height(v) }}>
                      {v > 0 && <b>{num(v)}</b>}
                    </i>
                  ))}
              {p.values.some((v) => v == null) && <span className="hmMissing">—</span>}
              <span className="hmTick" data-skip={points.length > 9 ? i % 3 !== 0 : i % 2 !== 0}>
                {format(p)}
              </span>
              <span className="hmHover" style={i < points.length / 2 ? { left: 0 } : { right: 0 }}>
                {format(p)} {future && t('Dự báo', 'Forecast')}
                {p.values.map((v, k) => (
                  <span key={k}>
                    {labels[k]}
                    <b>{num(v)}</b>
                  </span>
                ))}
                {stack && p.values[0] != null && (
                  <span>
                    {t('Chênh lệch', 'Balance')}
                    <b>{num(balance(p))}</b>
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
function Details({ detail, close }) {
  const ref = useRef();
  const { t } = useText();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog ref={ref} className="hmDialog" aria-label={detail.title} onCancel={close}>
      <div className="hmHead">
        <h2>{detail.title}</h2>
        <button aria-label={t('Đóng', 'Close')} onClick={close}>
          <X size={18} />
        </button>
      </div>
      {detail.groups.map(([label, rows]) => (
        <section key={label}>
          <h3>{label}</h3>
          {rows.length
            ? rows.map(([name, value, open], i) => (
                <button
                  className="hmRow"
                  key={i}
                  disabled={!open}
                  onClick={() => {
                    close();
                    open?.();
                  }}
                >
                  <b>{name}</b>
                  <span>{value}</span>
                  {open && <ChevronRight size={15} />}
                </button>
              ))
            : '—'}
        </section>
      ))}
    </dialog>
  );
}
function Progress({ ctx }) {
  const { jobs, d, show, appRows } = ctx;
  const { t, tr, fmt, num } = useText();
  const [filter, set] = useState('all'),
    [expanded, expand] = useState(null);
  const statuses = {
    late: t('Quá hạn', 'Overdue'),
    risk: t('Nguy cơ trễ', 'At risk'),
    pending: t('Chờ duyệt', 'Pending'),
    open: t('Đang tuyển', 'Hiring'),
    done: t('Hoàn thành', 'Filled'),
  };
  const list = jobs
    .filter((j) => filter === 'all' || j.status === filter)
    .sort(
      (a, b) =>
        Object.keys(statuses).indexOf(a.status) - Object.keys(statuses).indexOf(b.status) ||
        (a.due || '9999').localeCompare(b.due || '9999'),
    );
  const pipeline = ['CV', t('PV', 'Interviews'), 'Offer'];
  const source = (j) => [
    [t('Nội bộ', 'Internal'), j.staff.map((a) => [a.name, a.pct + '%', ctx.worker(a.pid)])],
    ['Talent Pool', appRows(j.hires.filter((c) => c.poolOrigin || c.source === 'Talent Pool'))],
    [
      t('Tuyển ngoài', 'External'),
      appRows(j.hires.filter((c) => !c.poolOrigin && c.source !== 'Talent Pool')),
    ],
  ];
  return (
    <section className="panel">
      <div className="hmHead">
        <h2>{t('Tiến độ tuyển dụng', 'Hiring progress')}</h2>
        <select
          aria-label={t('Tình trạng', 'Status')}
          value={filter}
          onChange={(e) => set(e.target.value)}
        >
          {Object.entries({ all: t('Tất cả', 'All statuses'), ...statuses }).map(([key, label]) => (
            <option value={key} key={key}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <div className="hmScroll">
        <table>
          <thead>
            <tr>
              {[
                t('Vị trí', 'Position'),
                t('Dự án', 'Project'),
                t('Hạn', 'Due'),
                t('Đã có / Cần', 'Filled / Need'),
                t('Thiếu', 'Gap'),
                ...pipeline,
                t('Tình trạng', 'Status'),
                t('Phụ trách', 'Recruiter'),
              ].map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.map((j) => {
              const open = expanded === j.id;
              const detail = source(j);
              const unknown = Math.max(
                0,
                j.filled - j.hires.length - j.staff.reduce((s, a) => s + a.pct / 100, 0),
              );
              const status =
                j.status === 'pending' ? t('Chờ ', 'Awaiting ') + tr(j.gate) : statuses[j.status];
              return (
                <Fragment key={j.id}>
                  <tr>
                    <td>
                      <div className="hmFlex">
                        <button
                          aria-label={t('Nguồn tuyển', 'Sources') + ' ' + j.title}
                          aria-expanded={open}
                          onClick={() => expand(open ? null : j.id)}
                        >
                          {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                        </button>
                        <button className="hmLink" onClick={() => d.open('job', j.id)}>
                          {j.title}
                        </button>
                      </div>
                    </td>
                    <td>{project(j)}</td>
                    <td>{j.due ? fmt(j.due) : '—'}</td>
                    <td>
                      <button className="hmBar" onClick={() => show(j.title, detail)}>
                        {num(j.filled)} / {j.qty}
                        <i
                          style={{ '--pct': Math.min(100, (j.filled * 100) / (j.qty || 1)) + '%' }}
                        />
                      </button>
                    </td>
                    <td>{num(j.missing)}</td>
                    {j.stages.map((apps, i) => (
                      <td key={i}>
                        {!d.allowed('candidates') ? (
                          '—'
                        ) : apps.length ? (
                          <button
                            className="hmLink"
                            onClick={() => show(j.title, [[pipeline[i], appRows(apps)]])}
                          >
                            {apps.length}
                          </button>
                        ) : (
                          0
                        )}
                      </td>
                    ))}
                    <td>
                      <span
                        className={'hmStatus ' + j.status}
                        title={
                          j.status === 'risk'
                            ? t(
                                'Còn tối đa 7 ngày, chưa đủ người xác nhận',
                                'Due within 7 days with unconfirmed seats',
                              )
                            : status
                        }
                      >
                        {status}
                      </span>
                    </td>
                    <td>{j.owner || '—'}</td>
                  </tr>
                  {open && (
                    <tr>
                      <td colSpan={10}>
                        <div className="hmSources">
                          {detail.map(([label, rows], i) => (
                            <button
                              key={label}
                              disabled={!rows.length}
                              onClick={() => show(j.title, [[label, rows]])}
                            >
                              {label}
                              <b>
                                {i === 0
                                  ? num(j.staff.reduce((s, a) => s + a.pct / 100, 0))
                                  : rows.length}
                              </b>
                            </button>
                          ))}
                          {unknown > 0 && (
                            <span>
                              {t('Chưa rõ nguồn', 'Unattributed')} {num(unknown)}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      {!list.length && <Empty />}
    </section>
  );
}
function Empty() {
  const { t } = useText();
  return (
    <div className="hmEmpty">{t('Không có dữ liệu trong kỳ', 'No records in this period')}</div>
  );
}
function Hiring({ ctx }) {
  const { d, jobs, today, show, jobRows, weekly, ranges, meetings, client } = ctx;
  const { t, tr, num, fmt, locale } = useText();
  const [seats, unit] = useState(false);
  const points = hiringSeries(jobs, ranges, seats);

  const due = jobs.filter(
    (j) => j.due >= ranges[0].start && j.due <= today && (j.missing || j.ready),
  );
  const timed = jobs.filter(
    (j) =>
      j.completed >= ranges[0].start &&
      j.completed <= today &&
      j.created &&
      j.completed >= j.created,
  );
  const labels = seats
    ? [t('Cần tuyển', 'Requested'), t('Đã bố trí', 'Staffed')]
    : [t('Yêu cầu mới', 'New requests'), t('Hoàn thành', 'Completed')];
  const meet = (m) => d.go({ modal: 'interview', id: m.app || m.id, appointment: m.id });
  const next = meetings.filter(
    (m) => Date.parse(m.meeting) >= Date.now() && Date.parse(m.meeting) < Date.now() + 7 * 86400000,
  );
  const tasks = [];
  for (const j of jobs)
    if (j.gate === 'Hiring Manager' && (!j.requesterId || j.requesterId === d.access?.identity))
      tasks.push([
        j.due,
        t('Xác nhận yêu cầu', 'Confirm request'),
        j.title,
        () => d.open('job', j.id),
      ]);
  for (const m of meetings)
    if (
      Date.parse(m.meeting) + (m.duration || 60) * 60000 < Date.now() &&
      !m.cards?.[ctx.viewer] &&
      !m.feedback
    )
      tasks.push([
        isoDay(m.meeting),
        t('Đánh giá phỏng vấn', 'Interview feedback'),
        m.name,
        () => meet(m),
      ]);
  if (!d.live && d.allowed('demand'))
    for (const r of d.db.releases || [])
      if (
        r.manager === d.access.identity &&
        r.state === 'pending' &&
        (!client || [r.destination, r.project].includes(client))
      )
        tasks.push([
          r.start,
          t('Xác nhận điều chuyển', 'Confirm transfer'),
          r.person,
          () => d.nav('demand'),
        ]);
  if (d.allowed('mobility'))
    for (const m of d.visible.moves || [])
      if (
        ['Release review', 'Receiving review'].includes(m.state) &&
        jobs.some((j) => j.id === m.job)
      )
        tasks.push([
          jobs.find((j) => j.id === m.job).due,
          t('Xem điều chuyển', 'Review transfer'),
          d.people.find((p) => p.id === m.pid)?.name,
          () => d.nav('mobility'),
        ]);
  const total = (k) =>
    points.every((p) => p.values[k] == null)
      ? '—'
      : num(points.reduce((s, p) => s + p.values[k], 0));
  return (
    <>
      <div className="hmColumns">
        <section className="panel">
          <div className="hmHead">
            <h2>{t('Xu hướng tuyển dụng', 'Hiring trends')}</h2>
            <Switch
              value={seats}
              change={unit}
              items={[
                [false, t('Yêu cầu', 'Requests')],
                [true, t('Số người', 'People')],
              ]}
            />
          </div>
          <Stats
            items={[
              [labels[0], total(0), t('Theo ngày gửi yêu cầu', 'By submission date')],
              [
                labels[1],
                total(1),
                seats
                  ? t('Theo ngày bố trí hoặc tuyển', 'By booking or hire date')
                  : t('Đã đủ số lượng được duyệt', 'All approved seats filled'),
              ],
              [
                t('Đúng hạn', 'On time'),
                due.length
                  ? Math.round(
                      (100 * due.filter((j) => !j.missing && j.ready <= j.due).length) / due.length,
                    ) + '%'
                  : '—',
                t(
                  'Yêu cầu đủ người đúng hạn trong số đã đến hạn có dữ liệu',
                  'On-time requests among due requests with known outcomes',
                ),
              ],
              [
                t('Số ngày TB', 'Avg days'),
                timed.length
                  ? num(
                      Math.round(
                        timed.reduce(
                          (s, j) =>
                            s + (Date.parse(j.completed) - Date.parse(j.created)) / 86400000,
                          0,
                        ) / timed.length,
                      ),
                    )
                  : '—',
                t('Từ lúc gửi đến khi đủ người', 'Submission to all seats filled'),
              ],
            ]}
          />
          <Chart
            points={points}
            weekly={weekly}
            labels={labels}
            today={today}
            choose={(p, title) =>
              show(title, [
                [labels[0] + ' · ' + num(p.values[0]), jobRows(p.opened)],
                [labels[1] + ' · ' + num(p.values[1]), jobRows(p.won)],
              ])
            }
          />
        </section>
        <section className="panel hmTasks">
          <div className="hmHead">
            <h2>
              {t('Việc cần làm', 'To do')} <span>{tasks.length}</span>
            </h2>
            <ClipboardCheck size={19} />
          </div>
          {tasks.length ? (
            tasks
              .sort((a, b) => (a[0] || '9999').localeCompare(b[0] || '9999'))
              .map(([day, label, name, action], i) => (
                <button key={i} className="hmRow" onClick={action}>
                  <b>
                    {label}
                    <small>{name}</small>
                  </b>
                  <span>{day ? fmt(day) : '—'}</span>
                  <ChevronRight size={15} />
                </button>
              ))
          ) : (
            <div className="hmEmpty">
              <CheckCircle2 size={26} />
              {t('Không có việc đang chờ', 'All caught up')}
            </div>
          )}
        </section>
      </div>
      <Progress ctx={ctx} />
      {d.allowed('interviews') && (
        <section className="panel">
          <div className="hmHead">
            <h2>{t('Lịch phỏng vấn sắp tới', 'Upcoming interviews')}</h2>
            <button className="hmLink" onClick={() => d.nav('interviews', { view: 'calendar' })}>
              <CalendarDays size={16} />
              {t('Lịch', 'Calendar')} <ArrowUpRight size={14} />
            </button>
          </div>
          {next.length ? (
            next.map((m) => (
              <button key={m.id} className="hmRow" onClick={() => meet(m)}>
                <b>
                  {new Date(m.meeting).toLocaleString(locale, {
                    day: '2-digit',
                    month: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </b>
                <b>{m.name}</b>
                <span>{jobs.find((j) => j.id === m.job)?.title || m.title}</span>
                <span>{tr(m.round || m.type || 'Interview')}</span>
                <ChevronRight size={15} />
              </button>
            ))
          ) : (
            <div className="hmEmpty">
              {t('Không có lịch trong 7 ngày tới', 'No interviews in the next 7 days')}
            </div>
          )}
        </section>
      )}
    </>
  );
}

function balance({ values: [assigned, free, confirmed, pending] }) {
  return assigned == null ? null : assigned + free - confirmed - pending;
}
function Team({ ctx }) {
  const { d, people, jobs, client, today, show, jobRows, personRows, count } = ctx;
  const { t, num } = useText();
  const [mm, unit] = useState(false),
    [min, level] = useState(3),
    [scope, mode] = useState('all'),
    [query, search] = useState('');
  const dates = intervals(month(today, 3), false, count + 3);
  const points = dates.map((p) => workforce(people, jobs, p, client, mm, today, d.jobs));
  const current = points[count - 1];
  const labels = [
    t('Đang phân bổ', 'Assigned'),
    'Bench',
    t('Đã duyệt', 'Approved demand'),
    t('Chờ duyệt', 'Pending demand'),
  ];
  const [assigned, free, confirmed, pending] = current.values;
  const team = people.filter(
    (p) =>
      !p.inactive &&
      (!client ||
        p.assignments?.some(
          (a) => a.project === client && a.start <= plus(today, 30) && a.end >= today,
        )),
  );
  const pool = team.filter((p) => {
    const holds = holdsFor(d.jobs, p.id);
    const now = dayCapacity(p, today, holds);
    if (scope === 'bench') return now.free === 100;
    if (scope === 'soon')
      return now.free < 100 && dayCapacity(p, plus(today, 30), holds).free > now.free;
    return true;
  });
  const data = skills(
    pool,
    jobs.filter((j) => j.due <= points.at(-1).end && (!j.endDate || j.endDate >= today)),
    min,
    today,
    points.at(-1).end,
    d.jobs,
  );
  const rows = data.filter((r) => r.name.toLowerCase().includes(query.trim().toLowerCase()));
  const scale = Math.max(1, ...rows.flatMap((r) => r.groups.map((g) => g.length)));
  const select = (r, list, label) => show(r.name, [[label, personRows(list, r.name)]]);
  const strong = data
    .filter((r) => r.qualified.length > r.need && !r.short && r.qualified.length >= 2)
    .sort((a, b) => b.qualified.length - b.need - (a.qualified.length - a.need));
  const risks = data.filter((r) => r.need && (r.short || r.experts === 1));
  const insights = (list, isRisk) => (
    <section className="panel">
      <h2>{isRisk ? t('Rủi ro kỹ năng', 'Skill risks') : t('Điểm mạnh', 'Strengths')}</h2>
      {list.length ? (
        list.slice(0, 4).map((r) => {
          const next = min === 1 ? [] : r.groups[min - 1];
          const single = r.experts === 1;
          const action = r.short
            ? r.qualified.length >= r.need
              ? t('Rà soát phân bổ', 'Review allocation')
              : next.length
                ? t('Đào tạo lên L', 'Train to L') + min
                : t('Tìm thêm nhân sự', 'Source talent')
            : isRisk
              ? t('Đào tạo kế thừa', 'Plan succession')
              : t('Xem nhân sự', 'View team');
          return (
            <button
              className="hmRow"
              key={r.name}
              onClick={() =>
                show(r.name, [
                  [t('Đạt cấp độ', 'Qualified'), personRows(r.qualified, r.name)],
                  [t('Có thể đào tạo', 'Training candidates'), personRows(next, r.name)],
                  [
                    t('Vị trí liên quan', 'Related positions'),
                    jobRows(jobs.filter((j) => j.skills?.includes(r.name))),
                  ],
                ])
              }
            >
              <b>
                {r.name}
                <small>
                  {isRisk
                    ? [
                        r.short ? t('Thiếu ', 'Short ') + r.short : null,
                        single ? t('Chỉ 1 người L4+', 'Only 1 at L4+') : null,
                      ]
                        .filter(Boolean)
                        .join(' / ')
                    : r.qualified.length + t(' người từ L', ' at L') + min + '+'}
                </small>
              </b>
              <span>{action}</span>
              <ChevronRight size={15} />
            </button>
          );
        })
      ) : (
        <Empty />
      )}
    </section>
  );
  return (
    <>
      <section className="panel">
        <div className="hmHead">
          <h2>{t('Cung cầu nhân sự', 'Workforce supply and demand')}</h2>
          <Switch
            value={mm}
            change={unit}
            items={[
              [false, 'Headcount'],
              [true, 'MM'],
            ]}
          />
        </div>
        <Stats
          items={[
            [
              t('Nguồn lực', 'Supply'),
              num(assigned == null ? null : assigned + free),
              mm
                ? t(
                    'Tỷ lệ phân bổ và phần trống theo ngày làm việc. 22 MD = 1 MM',
                    'Working-day allocation and free capacity. 22 MD = 1 MM',
                  )
                : t(
                    'Hiện tại trong tháng này, cuối tháng ở các kỳ khác',
                    'Today for this month, month end otherwise',
                  ),
            ],
            [labels[0], num(assigned)],
            ['Bench', num(free)],
            [
              t('Nhu cầu', 'Demand'),
              num(confirmed + pending),
              t('Gồm nhu cầu chờ duyệt', 'Includes pending requests'),
            ],
            [t('Chênh lệch', 'Balance'), num(balance(current))],
          ]}
        />
        <Chart
          points={points}
          labels={labels}
          stack
          today={today}
          choose={(p, title) =>
            show(
              title,
              [
                [labels[0], personRows(p.on)],
                [labels[1], personRows(p.bench)],
                [labels[2], jobRows(p.confirmed)],
                [labels[3], jobRows(p.pending)],
              ].map(([name, rows], i) => [
                name + ' · ' + num(p.values[i]) + (mm ? ' MM' : ''),
                rows,
              ]),
            )
          }
        />
      </section>
      {d.allowed('skills') && (
        <>
          <section className="panel">
            <div className="hmHead">
              <h2>
                {t('Ma trận năng lực', 'Skill matrix')}{' '}
                <Hint
                  text={t(
                    'Tính riêng từng kỹ năng. Thiếu nếu không đủ người đạt cấp độ và sẵn sàng toàn thời gian cho các yêu cầu đã duyệt trong 3 tháng tới.',
                    'Shortfall counts approved seats without a qualified full-time match through the next three months, independently per skill.',
                  )}
                />
              </h2>
              <div className="hmFlex">
                <input
                  type="search"
                  placeholder={t('Tìm kỹ năng', 'Find skill')}
                  aria-label={t('Tìm kỹ năng', 'Find skill')}
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
                <select
                  aria-label={t('Cấp độ tối thiểu', 'Minimum level')}
                  value={min}
                  onChange={(e) => level(+e.target.value)}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option value={n} key={n}>
                      L{n}+
                    </option>
                  ))}
                </select>
                <select
                  aria-label={t('Nhân sự', 'Staff')}
                  value={scope}
                  onChange={(e) => mode(e.target.value)}
                >
                  <option value="all">{t('Tất cả', 'All staff')}</option>
                  <option value="bench">Bench</option>
                  <option value="soon">{t('Sắp rảnh (30 ngày)', 'Freeing up (30 days)')}</option>
                </select>
              </div>
            </div>
            <div className="hmScroll">
              <table className="hmMatrix">
                <thead>
                  <tr>
                    {[
                      t('Kỹ năng', 'Skill'),
                      'L1',
                      'L2',
                      'L3',
                      'L4',
                      'L5',
                      t('Chưa rõ', 'Unknown'),
                      'L' + min + '+',
                      t('Cần', 'Need'),
                      t('Thiếu', 'Short'),
                    ].map((k) => (
                      <th key={k}>{k}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.name}>
                      <th scope="row">{r.name}</th>
                      {[1, 2, 3, 4, 5, 0].map((k) => {
                        const group = r.groups[k];
                        const label = k ? 'L' + k : t('Chưa rõ', 'Unknown');
                        return (
                          <td key={k}>
                            {group.length ? (
                              <button
                                className="hmCell"
                                data-shade={k ? Math.ceil((4 * group.length) / scale) : 0}
                                aria-label={r.name + ' ' + label + ' ' + group.length}
                                onClick={() => select(r, group, label)}
                              >
                                {group.length}
                              </button>
                            ) : (
                              '–'
                            )}
                          </td>
                        );
                      })}
                      <td>
                        <b>{r.qualified.length}</b>
                      </td>
                      <td>{r.need}</td>
                      <td>{r.short ? <span className="hmStatus late">{r.short}</span> : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!rows.length && <Empty />}
          </section>
          <div className="hmInsights">
            {insights(strong, false)}
            {insights(risks, true)}
          </div>
        </>
      )}
    </>
  );
}
export default function HiringOverview({ d }) {
  const { t, tr } = useText();
  const [detail, setDetail] = useState(null);
  const today = date();
  const team = d.route.section === 'team' && ['skills', 'bench', 'allocation'].some(d.allowed);
  const all = ['positions', 'demand', 'approvals'].some(d.allowed) ? d.jobs : [];
  const people = ['skills', 'bench', 'allocation'].some(d.allowed) ? d.people : [];
  const projects = [...new Set(all.map(project).filter(Boolean))].sort();
  const client = projects.includes(d.route.hmProject) ? d.route.hmProject : '';
  const raw = all.filter((j) => !client || project(j) === client);
  const jobs = requests(raw, people, d.allowed('candidates') ? d.candidates : [], today);
  const viewer = d.live ? d.server.viewerId : d.access.person;
  const meetings = d.allowed('interviews')
    ? d.meetings
        .filter(
          (m) =>
            m.meeting &&
            (!m.status || m.status === 'scheduled') &&
            (!client || raw.some((j) => j.id === m.job)) &&
            m.panel?.some((p) =>
              viewer
                ? p.user_id === viewer
                : d.live && d.server.name && p.display_name === d.server.name,
            ),
        )
        .sort((a, b) => Date.parse(a.meeting) - Date.parse(b.meeting))
    : [];
  const count = d.route.hmRange === '12' ? 12 : 6;
  const weekly = d.route.hmMode === 'week' && !team;
  const worker = (id) => () => d.open('worker', id);
  const ctx = {
    d,
    jobs,
    people,
    client,
    today,
    viewer,
    meetings,
    count,
    weekly,
    ranges: intervals(today, weekly, count),
    worker,
    show: (title, groups) => setDetail({ title, groups }),
    jobRows: (list) => list.map((j) => [j.title, project(j), () => d.open('job', j.id)]),
    personRows: (list, skill) =>
      list.map((p) => [
        p.name,
        skill ? (p.levels?.[skill] ? 'L' + p.levels[skill] : '—') : p.title,
        worker(p.id),
      ]),
    appRows: (list) => list.map((c) => [c.name, tr(c.stage), () => d.open('candidate', c.id)]),
  };
  return (
    <div className="hmOverview">
      <div className="hmHead hmToolbar">
        <div className="hmTabs">
          {[
            [false, t('Tuyển dụng', 'Recruitment')],
            ...(['skills', 'bench', 'allocation'].some(d.allowed)
              ? [[true, t('Tình hình nhân sự', 'Workforce')]]
              : []),
          ].map(([key, label]) => (
            <button
              key={label}
              aria-pressed={team === key}
              onClick={() => d.go({ section: key ? 'team' : 'home' })}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="hmFlex">
          <select
            aria-label={t('Lọc dự án', 'Filter projects')}
            value={client}
            onChange={(e) => d.go({ hmProject: e.target.value })}
          >
            <option value="">{t('Tất cả dự án', 'All projects')}</option>
            {projects.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
          {!team && (
            <Switch
              items={[
                [true, t('Tuần', 'Week')],
                [false, t('Tháng', 'Month')],
              ]}
              value={weekly}
              change={(v) => d.go({ hmMode: v ? 'week' : 'month' })}
            />
          )}
          <select
            aria-label={t('Khoảng thời gian', 'Time range')}
            value={count}
            onChange={(e) => d.go({ hmRange: e.target.value })}
          >
            {[6, 12].map((n) => (
              <option key={n} value={n}>
                {n} {weekly ? t('tuần', 'weeks') : t('tháng', 'months')}
              </option>
            ))}
          </select>
        </div>
      </div>
      {team ? <Team ctx={ctx} /> : <Hiring ctx={ctx} />}
      {detail && <Details detail={detail} close={() => setDetail(null)} />}
    </div>
  );
}
