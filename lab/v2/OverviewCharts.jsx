import React, { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { date } from './model.js';
import { roleList, users } from './access.js';
import { dayOf, due } from './Schedule.jsx';
import { useLanguage } from './i18n.js';
import DecisionOverview from './DecisionOverview.jsx';
import './overviewCharts.css';

const short = (s) => s.slice(5).split('-').reverse().join('/');

export const ceoHome = (d) =>
  d.role === 'CEO' && !d.live && !!d.recruitmentOnly && d.allowed('approvals') && d.allowed('candidates');

const combinedRoles = ['Recruiter', 'TA Manager', 'Hiring Manager'];
export const combinedOverview = d => d.recruitmentOnly && combinedRoles.includes(d.role);
export const reportSection = section => ['progress', 'bi', 'hiring', 'capacity'].includes(section);

export function OverviewNav({ d }) {
  const { lang } = useLanguage();
  const vi = lang === 'vi';
  const section = combinedOverview(d) && reportSection(d.route.section) ? null : d.route.section;
  // The CEO opens on their work; the overview charts are the first hiring report.
  const ceo = ceoHome(d);
  const tab = section === 'decisions' ? 'decisions' : !section
    ? ceo ? 'home' : 'overview'
    : reportSection(section)
      ? 'hiring'
      : 'home';
  const links = [
    ...(ceo ? [] : [['overview', vi ? 'Tổng quan' : 'Overview']]),
    ['home', vi ? 'Công việc' : 'Work'],
  ];
  if (!combinedOverview(d) && !d.member && !d.live && d.allowed('candidates'))
    links.push(['hiring', vi ? 'Báo cáo tuyển dụng' : 'Hiring reports']);
  if (!d.live && d.role === 'CPO' && d.allowed('approvals'))
    links.push(['decisions', vi ? 'Giám sát tuyển dụng' : 'Hiring oversight']);
  return (
    <div
      className="ocNav"
      role="group"
      aria-label={vi ? 'Tổng quan tuyển dụng' : 'Hiring overview'}
    >
      {links.map(([key, label]) => (
        <button
          key={key}
          type="button"
          aria-pressed={tab === key}
          onClick={() => d.nav('overview', key === 'overview' || (ceo && key === 'home') ? {}
            : { section: ceo && key === 'hiring' ? 'progress' : key })}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function InterviewList({ d, rows, title, empty }) {
  const { locale } = useLanguage();
  return (
    <section>
      <h3>
        {title} ({rows.length})
      </h3>
      <div className="doList">
        {!rows.length && <p>{empty}</p>}
        {rows.map((m) => (
          <button
            className="doRow"
            key={m.id}
            onClick={() => d.go({ modal: 'interview', id: m.app || m.id, appointment: m.id })}
          >
            <strong>
              {m.name}
              <small>{m.title || d.position(m).title}</small>
            </strong>
            <span>
              {short(dayOf(m.meeting))} ·{' '}
              {new Date(m.meeting).toLocaleTimeString(locale, {
                hour: '2-digit',
                minute: '2-digit',
                hour12: false,
              })}
            </span>
            <ArrowUpRight size={15} />
          </button>
        ))}
      </div>
    </section>
  );
}

function ScheduleOverview({ d, t }) {
  const [week, setWeek] = useState(0);
  const [selected, select] = useState(null);
  const meetings = d.allowed('interviews')
    ? d.meetings
        .filter((m) => m.meeting && !m.internal && m.status?.toLowerCase() !== 'cancelled')
        .sort((a, b) => Date.parse(a.meeting) - Date.parse(b.meeting))
    : [];
  const waiting = meetings.filter((m) => due(m) && !m.cards?.[d.access?.person]);
  const now = Date.now();
  const upcoming = meetings.filter(
    (m) =>
      (!m.status || m.status.toLowerCase() === 'scheduled') &&
      Date.parse(m.meeting) + 60000 * (m.duration || 60) > now &&
      dayOf(m.meeting) >= date(week * 7) &&
      dayOf(m.meeting) < date(week * 7 + 7),
  );
  const points = Array.from({ length: 7 }, (_, i) => {
    const day = date(week * 7 + i);
    const list = upcoming.filter((m) => dayOf(m.meeting) === day);
    const line = list.reduce((n, m) => n + Number(m.duration || 60), 0);
    const label = short(day);
    return {
      label,
      count: list.length,
      line,
      detail:
        label + ' · ' + list.length + t(' buổi · ', ' interviews · ') + line + t(' phút', ' min'),
    };
  });
  return (
    <div className="decision">
      <div className="doPanels memberOverview">
        <InterviewList
          d={d}
          rows={selected == null ? upcoming : upcoming.filter(m => dayOf(m.meeting) === date(week * 7 + selected))}
          title={t('Lịch phỏng vấn', 'Interview schedule')}
          empty={t('Không có lịch trong kỳ.', 'No interviews in this period.')}
        />
        <InterviewList
          d={d}
          rows={waiting}
          title={t('Chờ tôi đánh giá', 'Awaiting my feedback')}
          empty={t('Không còn phiếu cần đánh giá.', 'No feedback outstanding.')}
        />
        <section className="ocSchedule">
          <div className="doTitle">
            <h3>{t('Thời lượng phỏng vấn', 'Interview workload')}</h3>
            <select
              value={week}
              aria-label={t('Khoảng thời gian', 'Time range')}
              onChange={(e) => {
                setWeek(+e.target.value);
                select(null);
              }}
            >
              {[0, 1, 2, 3].map((i) => (
                <option key={i} value={i}>
                  {short(date(i * 7))} – {short(date(i * 7 + 6))}
                </option>
              ))}
            </select>
          </div>
          <div className="doPlot calendarDays">
            {points.map((p, i) => (
              <button key={p.label} aria-pressed={selected === i} aria-label={p.detail}
                onClick={() => select(selected === i ? null : i)}>
                <span>{p.label}</span>
                <strong>{p.count ? p.count + t(' buổi', ' mtg') : '—'}</strong>
                {p.count > 0 && <small>{p.line}{t(' phút', ' min')}</small>}
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function AdminOverview({ d, t }) {
  const { tr, locale, event } = useLanguage();
  const accounts = users(d.db);
  const permissions = roleList(d.db);

  const [range, filter] = useState(7);
  const log = (d.db.log || []).filter(
    (l) => !range || (l.timestamp && dayOf(l.timestamp) >= date(1 - range)),
  );
  return (
    <div className="decision">
      <div className="doPanels adminOverview">
        <section>
          <div className="doTitle">
            <h3>{t('Phân quyền theo vai trò', 'Permissions by role')}</h3>
            <button className="doLink" onClick={() => d.nav('settings')}>
              {tr('Settings')} <ArrowUpRight size={15} />
            </button>
          </div>
          <table className="permissionSummary">
            <thead><tr>
              <th>{t('Vai trò', 'Role')}</th>
              <th>{t('Tài khoản', 'Accounts')}</th>
              <th>{t('Quyền', 'Permissions')}</th>
            </tr></thead>
            <tbody>{permissions.map(r => (
              <tr key={r.id}>
                <th scope="row">{tr(r.name)}</th>
                <td>{accounts.filter(u => !u.disabled && u.roles.includes(r.id)).length}</td>
                <td>{r.permissions.length}</td>
              </tr>
            ))}</tbody>
          </table>
        </section>
        <section>
          <div className="doTitle">
            <h3>{t('Hoạt động gần đây', 'Recent activity')}</h3>
            <select
              aria-label={t('Khoảng thời gian', 'Time range')}
              value={range}
              onChange={(e) => filter(+e.target.value)}
            >
              {[7, 30, 0].map((n) => (
                <option key={n} value={n}>
                  {n ? n + t(' ngày qua', ' days back') : t('Tất cả', 'All')}
                </option>
              ))}
            </select>
          </div>
          {!log.length ? (
            <p>{t('Chưa ghi nhận hoạt động trong kỳ.', 'No activity recorded for this period.')}</p>
          ) : (
            <div
              className="doList"
              tabIndex={0}
              role="region"
              aria-label={t('Nhật ký hoạt động', 'Activity log')}
            >
              {log.map((l) => (
                <div className="doRow" key={l.id}>
                  <strong>
                    {event(l.msg)}
                    <small>{tr(l.role)}</small>
                  </strong>
                  <span>{l.timestamp ? new Date(l.timestamp).toLocaleString(locale) : l.time}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default function OverviewCharts({ d }) {
  const { lang } = useLanguage();
  const t = (vi, en) => (lang === 'vi' ? vi : en);
  const jobs =
    !d.member && (d.allowed('demand') || d.allowed('positions'))
      ? d.jobs.filter((j) => j.gate === 'Approved')
      : [];
  const apps = !d.member && d.allowed('candidates') ? d.candidates.filter((c) => !c.pool) : [];
  const schedule =
    d.member || (!d.allowed('candidates') && !d.allowed('demand') && !d.allowed('positions'));
  return (
    <div className="oc">
      {d.role === 'Super Admin' && d.admin && d.allowed('settings') ? (
        d.live ? (
          <button className="link" onClick={() => d.nav('settings')}>
            {t('Quản trị hệ thống', 'Workspace settings')}
          </button>
        ) : (
          <AdminOverview d={d} t={t} />
        )
      ) : schedule ? (
        <ScheduleOverview d={d} t={t} />
      ) : (
        <DecisionOverview d={d} jobs={jobs} apps={apps} />
      )}
    </div>
  );
}
