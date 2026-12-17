import React, { useState } from 'react';
import { timing, saveTA, transfers, staffing } from './ta.js';
import { useLanguage } from './i18n.js';
import { date, dueLabel } from './model.js';
import './ta.css';

const useText = () => {
  const l = useLanguage();
  return { ...l, t: (vi, en) => (l.lang === 'vi' ? vi : en) };
};
export function TAQueue({ d }) {
  const { t, tr } = useText();
  const [tab, set] = useState('all'),
    [filters, filter] = useState({});
  const tabs = {
    new: t('Chờ xử lý', 'New requests'),
    draft: t('Đang xử lý', 'In progress'),
    pending: t('Chờ phê duyệt', 'Awaiting approval'),
    back: t('Bị trả về', 'Returned'),
    open: t('Đang tuyển', 'Recruiting'),
    done: t('Hoàn thành', 'Completed'),
    all: t('Tất cả', 'All'),
  };
  const rows = d.jobs
    .map((j) => {
      const time = timing(j, d.db.rules);
      const state =
        j.gate === 'TA Manager'
          ? j.taAccepted
            ? 'draft'
            : time.returned
              ? 'back'
              : 'new'
          : ['CEO', 'CPO'].includes(j.gate)
            ? 'pending'
            : j.gate === 'Approved'
              ? j.filled >= j.qty
                ? 'done'
                : 'open'
              : null;
      return {
        ...j,
        state,
        time,
        hm: j.requesterName || j.requesterId,
        rec: j.taDraft?.owner || j.owner,
      };
    })
    .sort((a, b) => (a.time.due || Infinity) - (b.time.due || Infinity));
  const [span, setSpan] = useState('');
  const dueOk = (j) =>
    !span ||
    (!!j.due &&
      (span === 'overdue'
        ? j.due < date()
        : span === 'custom'
          ? !filters.due || j.due <= filters.due
          : j.due <= date(+span)));
  const shown = rows.filter(
    (j) =>
      (tab === 'all' || j.state === tab) &&
      dueOk(j) &&
      d.search(j.title, j.client, j.id, j.skills, j.hm, j.requestGroup) &&
      Object.entries(filters).every(
        ([k, x]) => !x || k === 'due' || (k === 'skills' ? j.skills.includes(x) : j[k] === x),
      ),
  );
  const count = (k) => (k === 'all' ? rows.length : rows.filter((j) => j.state === k).length);
  const label = (j) =>
    j.time.late && j.state !== 'open' && j.state !== 'done'
      ? tr('Overdue')
      : j.state === 'pending'
        ? tr(j.gate === 'CEO' ? 'Awaiting CEO approval' : 'Awaiting CPO approval')
        : tabs[j.state] || tr(j.gate);
  return (
    <section className="panel tablepanel taQueue">
      <div className="tools">
        {d.query('Find a position or account')}
        <select
          aria-label={tr('Status')}
          value={tab}
          onChange={(e) => set(e.target.value)}
        >
          {Object.entries(tabs).map(([k, text]) => (
            <option key={k} value={k} disabled={k !== 'all' && !count(k)}>
              {(k === 'all' ? tr('Status') + ': ' : '') + text} ({count(k)})
            </option>
          ))}
        </select>
        {Object.entries({
          client: t('Dự án', 'Project'),
          skills: tr('All skills'),
          rec: tr('Recruiter'),
        }).map(([k, label]) => (
          <select
            key={k}
            aria-label={t('Lọc theo ', 'Filter by ') + label}
            value={filters[k] || ''}
            onChange={(e) => filter({ ...filters, [k]: e.target.value })}
          >
            <option value="">{label}</option>
            {[...new Set(rows.flatMap((j) => j[k]).filter(Boolean))].sort().map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        ))}
        <select
          aria-label={tr('Due date')}
          value={span}
          onChange={(e) => {
            setSpan(e.target.value);
            if (e.target.value !== 'custom') filter({ ...filters, due: '' });
          }}
        >
          <option value="">{t('Thời hạn: Tất cả', 'Due: All')}</option>
          <option value="overdue">{tr('Overdue')}</option>
          <option value="7">{t('Trong 7 ngày', 'Within 7 days')}</option>
          <option value="30">{t('Trong 30 ngày', 'Within 30 days')}</option>
          <option value="custom">{t('Chọn ngày…', 'Pick a date…')}</option>
        </select>
        {span === 'custom' && (
          <input
            type="date"
            aria-label={t('Cần trước hoặc vào', 'Due by')}
            value={filters.due || ''}
            onChange={(e) => filter({ ...filters, due: e.target.value })}
          />
        )}
        <button
          onClick={() => {
            filter({});
            set('all');
            setSpan('');
            d.filt('q', null);
          }}
        >
          {tr('Reset')}
        </button>
      </div>
      <div className="taScroll">
        <table>
          <thead>
            <tr>
              {[
                t('Vị trí', 'Position'),
                t('Dự án', 'Project'),
                t('Hạn', 'Due'),
                t('Đã tuyển / Cần', 'Filled / needed'),
                t('Ứng viên', 'Applicants'),
                tr('Recruiter'),
                tr('Status'),
              ].map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((j) => (
              <tr key={j.id} onClick={() => d.open('job', j.id)}>
                <td>
                  <button className="link">{j.title}</button>
                </td>
                <td>{j.client}</td>
                <td className="nowrap">{dueLabel(j.due)}</td>
                <td>
                  <div className="line">
                    <span className="meter">
                      {j.filled > 0 && (
                        <i
                          className="tone0"
                          style={{ width: `${Math.min(100, (j.filled * 100) / (j.qty || 1))}%` }}
                        />
                      )}
                    </span>
                    <span>
                      {j.filled}/{j.qty}
                    </span>
                  </div>
                </td>
                <td>
                  {
                    (d.candidates || []).filter(
                      (c) => c.job === j.id && !['Hired', 'Pool', 'Rejected'].includes(c.stage),
                    ).length
                  }
                </td>
                <td>{j.rec || '—'}</td>
                <td>
                  <span className={'tag' + (j.time.late ? ' taLate' : '')}>{label(j)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!shown.length && <p>{tr('No results for these filters.')}</p>}
    </section>
  );
}
export function TATasks({ d }) {
  const { t, tr, locale } = useText();
  const rows = d.pending
    .filter((j) => j.gate === 'TA Manager')
    .map((j) => ({ ...j, ...{ clock: timing(j, d.db.rules) } }))
    .filter((j) => j.clock.due)
    .sort((a, b) => a.clock.due - b.clock.due);
  if (!rows.length) return null;
  return (
    <section className="panel taTasks">
      <h2>{t('Hạn xử lý yêu cầu tuyển dụng', 'Request deadlines')}</h2>
      {rows.map((j) => (
        <button key={j.id} onClick={() => d.open('job', j.id)}>
          <b>
            {j.title} / {j.client}
          </b>
          <span className={j.clock.late ? 'taLate' : ''}>
            {j.clock.late ? tr('Overdue') + ' / ' : ''}
            {j.taAccepted ? t('Trình CPO', 'Submit to CPO') : t('Tiếp nhận', 'Accept')}　
            {new Date(j.clock.due).toLocaleString(locale, {
              dateStyle: 'short',
              timeStyle: 'short',
            })}
          </span>
        </button>
      ))}
    </section>
  );
}
export function ReleaseTasks({ d }) {
  const { t, fmt } = useText();
  const list = (d.db.releases || []).filter(
    (r) => r.manager === d.access.identity && r.state === 'pending',
  );
  if (!list.length) return null;
  const decide = (r, state) =>
    d.write(
      ['Transfer', r.person, state],
      (db) => {
        db.releases.find((x) => x.key === r.key).state = state;
      },
      () => {},
    );
  return (
    <section className="panel taTasks">
      <h2>{t('Xác nhận điều chuyển', 'Confirm transfers')}</h2>
      {list.map((r) => (
        <div key={r.key}>
          <strong>{r.person}</strong>　{r.project} → {r.destination} / {r.title} / {fmt(r.start)}{' '}
          <button onClick={() => decide(r, 'approved')}>{t('Đồng ý', 'Approve transfer')}</button>
          <button onClick={() => decide(r, 'declined')}>{t('Từ chối', 'Decline transfer')}</button>
        </div>
      ))}
    </section>
  );
}
export function DraftButton({ app, j, v, t }) {
  const pending = transfers(app.db, j, v.selected).some((r) => r.state === 'pending');
  return (
    <button
      type="button"
      onClick={() =>
        app.write(
          ['TA', j.title],
          (db) => saveTA(db, j.id, v, app.access.identity),
          app.onDraftSaved,
        )
      }
    >
      {pending
        ? t('Lưu và xin xác nhận', 'Save and request confirmation')
        : j.taAccepted
          ? t('Lưu nháp', 'Save draft')
          : t('Tiếp nhận và lưu nháp', 'Accept and save draft')}
    </button>
  );
}
export function Team({ db, j, t, patch, v }) {
  const team = staffing(db, j);
  return (
    <details className="taTeam">
      <summary>
        {t('Gợi ý phân công', 'Suggested recruiter')} / {team[0]?.name}
      </summary>
      <div className="taScroll">
        <table>
          <thead>
            <tr>
              {[
                'Recruiter',
                t('Đang mở', 'Open'),
                t('Trễ', 'Late'),
                t('TB ngày', 'Avg days'),
                t('Kỹ năng đã tuyển', 'Past searches'),
              ].map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {team.map((p) => (
              <tr key={p.name}>
                <td>
                  <button type="button" className="link" onClick={() => patch({ owner: p.name })}>
                    {p.name}
                  </button>
                </td>
                <td>{p.open}</td>
                <td>{p.late}</td>
                <td>{p.avg ?? '—'}</td>
                <td>{p.skills.join(', ') || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
export function Research({ db, t, v, patch }) {
  const [q, search] = useState('');
  const results = db.candidates.filter(
    (c) =>
      c.stage === 'Pool' &&
      c.consent === 'Granted' &&
      (!c.retainUntil || c.retainUntil >= date()) &&
      [c.name, ...(c.skills || [])].join(' ').toLowerCase().includes(q.trim().toLowerCase()),
  );
  return (
    <div className="taResearch">
      <label>
        {t('Tìm trong Talent Pool theo tên hoặc kỹ năng', 'Search Talent Pool by name or skill')}
        <input
          type="search"
          value={q}
          onChange={(e) => search(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.preventDefault();
          }}
        />
      </label>
      {results.slice(0, 10).map((c) => {
        const line = c.name + ' / ' + (c.skills || []).join(', ');
        return (
          <div key={c.id}>
            <span>{line}</span>
            <button
              type="button"
              disabled={
                v.scout?.split('\n').includes(line) ||
                (v.scout?.length || 0) + line.length + 1 > 2000
              }
              onClick={() => patch({ scout: [v.scout, line].filter(Boolean).join('\n') })}
            >
              {t('Thêm vào danh sách', 'Add to research list')}
            </button>
          </div>
        );
      })}
      {!results.length && <p>{t('Không có hồ sơ phù hợp', 'No matches')}</p>}
    </div>
  );
}
export function Benchmark({ db, j, t }) {
  const history = db.candidates
    .filter(
      (c) =>
        c.stage === 'Hired' &&
        Number(c.offer?.salary) > 0 &&
        db.jobs.some(
          (x) => x.id === c.job && x.grade === j.grade && x.city === j.city && x.title === j.title,
        ),
    )
    .map((c) => Number(c.offer.salary));
  const levels = {
    Intern: '200–400',
    Fresher: '400–700',
    Junior: '700–1,100',
    Middle: '1,100–1,800',
    Senior: '1,800–2,800',
    Lead: '2,400–3,500',
    Expert: '3,000–4,500',
  };
  if (!levels[j.grade])
    return (
      <small>{t('Chưa có cấp bậc để đối chiếu lương.', 'No grade for salary comparison.')}</small>
    );
  return (
    <small>
      {history.length >= 3
        ? t('Lịch sử tuyển dụng mẫu', 'Sample hiring history') +
          ' (' +
          history.length +
          ') / ' +
          j.city
        : t('Lương tham khảo giả lập theo cấp bậc', 'Simulated salary benchmark by grade')}{' '}
      / {j.grade} /{' '}
      {history.length >= 3 ? Math.min(...history) + '–' + Math.max(...history) : levels[j.grade]}{' '}
      USD/{t('tháng', 'month')}
    </small>
  );
}
