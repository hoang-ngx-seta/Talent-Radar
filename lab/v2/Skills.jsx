import React from 'react';
import { useLanguage } from './i18n.js';
import { date, gap } from './model.js';
import { forecastCapacity, holdsFor, workday } from './capacity.js';
import './skills.css';

const same = (a, b) => a.toLowerCase() === b.toLowerCase();
const STRONG = 4;
const SOON = 30;

// Supply of each skill next to what open positions ask for. People count as ready when they
// are fully free within 30 days and meet the lowest level any open position accepts.
export function skillSupply(people, jobs) {
  const names = [];
  for (const s of [...people.flatMap((p) => p.skills), ...jobs.flatMap((j) => j.skills || [])])
    if (!names.some((n) => same(n, s))) names.push(s);
  return names
    .map((skill) => {
      const asks = (j) => j.skills?.some((s) => same(s, skill));
      const open = jobs.filter((j) => j.gate === 'Approved' && gap(j) > 0 && asks(j));
      const waiting = jobs.filter((j) => ['TA Manager', 'CPO', 'CEO'].includes(j.gate) && asks(j));
      const floor = open.length
        ? Math.min(...open.map((j) => j.minimum?.[j.skills.find((s) => same(s, skill))] || 0))
        : 0;
      const level = (p) => p.levels?.[p.skills.find((s) => same(s, skill))] || 0;
      const have = people.filter((p) => p.skills.some((s) => same(s, skill)));
      const ready = have.filter((p) => p.soon && level(p) >= floor).length;
      const need = open.reduce((n, j) => n + Math.ceil(gap(j)), 0);
      const pending = waiting.reduce((n, j) => n + Math.ceil(gap(j)), 0);
      return {
        skill,
        have: have.length,
        strong: have.filter((p) => level(p) >= STRONG).length,
        ready,
        need,
        pending,
        short: Math.max(0, need - ready),
        // Requests still waiting for approval will need these people too.
        spare: Math.max(0, ready - need - pending),
      };
    })
    .sort(
      (a, b) =>
        b.short - a.short || b.need - a.need || b.have - a.have || a.skill.localeCompare(b.skill),
    );
}

export function Skills({ d, list, people, selected }) {
  const { tr, lang, fullDate } = useLanguage();
  const t = (vi, en) => (lang === 'vi' ? vi : en);
  const demand = ['positions', 'demand', 'approvals'].some((k) => d.allowed(k));
  // Hiring managers and recruiters only see their own positions.
  const own = d.hm || d.rec;
  const [view, show] = React.useState(selected || d.route.q ? 'people' : 'skills');
  // Searching or picking a skill is always about people, so land on their list.
  React.useEffect(() => {
    if (selected || d.route.q) show('people');
  }, [selected, d.route.q]);
  const forecast = (p) => {
    const days = forecastCapacity(
      d.live ? { ...p, ready: p.free } : p,
      date(),
      90,
      holdsFor(d.jobs, p.id),
    );
    return { ...p, from: days.full && workday(days.full.day, d.db?.rules?.holidays), soon: !!days.full && days.full.day <= date(SOON) };
  };
  const team = people.map(forecast);
  const rows = skillSupply(team, demand ? d.jobs : []);
  const pick = (skill) => {
    d.go({ skill }, true);
    show('people');
  };
  const people_ = (n) => n + ' ' + (lang === 'vi' ? 'người' : n === 1 ? 'person' : 'people');
  const groups = [
    demand && [
      'short',
      t('Đang thiếu', 'Short'),
      rows.filter((r) => r.short),
      (r) => t('thiếu ', 'short ') + r.short,
      t('Đủ người cho mọi vị trí đang mở', 'Every open position is covered'),
    ],
    [
      'strong',
      t('Thế mạnh', 'Strengths'),
      [...rows].filter((r) => r.strong >= 2).sort((a, b) => b.strong - a.strong),
      (r) => people_(r.strong) + t(' giỏi', ' strong'),
      t('Chưa có kỹ năng nào có từ 2 người giỏi', 'No skill has two or more strong people'),
    ],
    demand && [
      'spare',
      t('Đang dư người', 'Spare people'),
      [...rows].filter((r) => r.spare).sort((a, b) => b.spare - a.spare),
      (r) => people_(r.spare),
      t('Không có ai rảnh ngoài nhu cầu', 'No one is free beyond current demand'),
    ],
  ].filter(Boolean);
  const verdict = (r) =>
    r.short ? (
      <span className="skillTag" data-tone="short">
        {t('Thiếu ', 'Short ') + r.short}
      </span>
    ) : r.spare ? (
      <span className="skillTag" data-tone="spare">
        {t('Dư ', 'Spare ') + r.spare}
      </span>
    ) : r.need || r.pending ? (
      <span className="skillTag" data-tone="ok">
        {t('Đủ', 'Covered')}
      </span>
    ) : (
      '—'
    );
  const visible = selected ? rows.filter((r) => same(r.skill, selected)) : rows;
  const ids = new Set(list.map((p) => p.id));
  const levelOf = (p, s) => p.levels?.[s] || 0;
  const best = (p) =>
    selected
      ? levelOf(p, p.skills.find((s) => same(s, selected)))
      : p.skills.filter((s) => levelOf(p, s) >= STRONG).length;
  const staff = team
    .filter((p) => ids.has(p.id))
    .sort((a, b) => best(b) - best(a) || (a.from || '9999').localeCompare(b.from || '9999'));
  const unrated = staff.some((p) => p.skills.some((s) => !levelOf(p, s)));
  const bands = [
    [t('Giỏi (4–5)', 'Strong (4–5)'), (n) => n >= 4],
    [t('Khá (3)', 'Solid (3)'), (n) => n === 3],
    [t('Cơ bản (1–2)', 'Basic (1–2)'), (n) => n === 1 || n === 2],
    ...(unrated ? [[t('Chưa đánh giá', 'Not rated'), (n) => !n]] : []),
  ];
  return (
    <div className="skillBoard">
      <div className="skillGroups">
        {groups.map(([key, name, items, note, empty]) => (
          <section key={key} data-tone={key}>
            <h3>{name}</h3>
            {items.length ? (
              <ul>
                {(key === 'short' ? items : items.slice(0, 5)).map((r) => (
                  <li key={r.skill}>
                    <button type="button" onClick={() => pick(r.skill)}>
                      <span>{r.skill}</span>
                      <b>{note(r)}</b>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p>{empty}</p>
            )}
          </section>
        ))}
      </div>
      <div className="jobTabs skillTabs" role="tablist">
        {[
          ['skills', t('Theo kỹ năng', 'By skill')],
          ['people', t('Theo nhân viên', 'By person')],
        ].map(([id, name]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={view === id}
            onClick={() => show(id)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="scroll">
        {view === 'skills' ? (
          <table className="skillTable" aria-label={t('Cung và cầu theo kỹ năng', 'Supply and demand by skill')}>
            <thead>
              <tr>
                <th>{tr('Skills')}</th>
                <th>{t('Có kỹ năng', 'Have it')}</th>
                <th>{t('Giỏi (4–5)', 'Strong (4–5)')}</th>
                <th>{t('Rảnh trong 30 ngày', 'Free within 30 days')}</th>
                {demand && (
                  <>
                    <th>{own ? t('Vị trí của bạn cần', 'Your positions need') : t('Vị trí đang mở cần', 'Open positions need')}</th>
                    <th>{t('Chờ duyệt', 'Awaiting approval')}</th>
                    <th>{t('Kết luận', 'Verdict')}</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => (
                <tr key={r.skill}>
                  <td>
                    <button type="button" className="link" onClick={() => pick(r.skill)}>
                      {r.skill}
                    </button>
                  </td>
                  <td>{r.have}</td>
                  <td data-weak={(r.need > 0 && r.strong === 0) || undefined}>{r.strong}</td>
                  <td>{r.ready}</td>
                  {demand && (
                    <>
                      <td>{r.need || '—'}</td>
                      <td>{r.pending || '—'}</td>
                      <td>{verdict(r)}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        ) : staff.length ? (
          <table className="skillTable skillPeople" aria-label={t('Kỹ năng theo nhân viên', 'Skills by person')}>
            <thead>
              <tr>
                <th>{tr('Employee')}</th>
                <th>{tr('Position title')}</th>
                {bands.map(([name]) => (
                  <th key={name}>{name}</th>
                ))}
                <th>{t('Rảnh từ', 'Free from')}</th>
              </tr>
            </thead>
            <tbody>
              {staff.map((p) => (
                <tr key={p.id}>
                  <td>
                    <button type="button" className="link" onClick={() => d.open('worker', p.id)}>
                      {p.name}
                    </button>
                  </td>
                  <td>{p.title || '—'}</td>
                  {bands.map(([name, fits]) => {
                    const items = p.skills
                      .filter((s) => fits(levelOf(p, s)))
                      .sort((a, b) => levelOf(p, b) - levelOf(p, a));
                    return (
                      <td key={name}>
                        {items.length ? (
                          <span className="skillChips">
                            {items.map((s) => (
                              <span
                                key={s}
                                data-level={levelOf(p, s)}
                                data-on={(selected && same(s, selected)) || undefined}
                              >
                                {s}
                                {levelOf(p, s) ? ' ' + levelOf(p, s) : ''}
                              </span>
                            ))}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                    );
                  })}
                  <td className="skillFrom">
                    {p.from ? (p.from <= date() ? t('Đang rảnh', 'Free now') : fullDate(p.from)) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="raCaption">{tr('No results for these filters.')}</p>
        )}
      </div>
    </div>
  );
}
