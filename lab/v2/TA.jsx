import { matchable } from './candidateFlow.js';
import { internalRanking } from './internalMatch.js';
import { MatchList } from './JobSummary.jsx';
import { accepted, gateLabel } from './workflow.js';
import React, { useState } from 'react';
import { timing, saveTA, transfers, staffing } from './ta.js';
import {marketReference,marketAge} from './governance.js';
import { useLanguage } from './i18n.js';
import { useFilterTypes } from './filters.jsx';
import { closed, date, dueLabel } from './model.js';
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
    new: t('Chờ TAM tiếp nhận', 'New requests'),
    draft: t('Đang xử lý', 'In progress'),
    pending: t('Chờ phê duyệt', 'Awaiting approval'),
    back: t('CPO, CEO trả về', 'Returned'),
    open: t('Đang tuyển', 'Recruiting'),
    done: t('Hoàn thành', 'Completed'),
    all: t('Tất cả', 'All'),
  };
  const rows = d.jobs
    .map((j) => {
      const time = timing(j, d.db.rules);
      const state =
        j.gate === 'TA Manager'
          ? time.returned
            ? 'back'
            : j.taAccepted
              ? 'draft'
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
  const unset = (k) => () => filters[k] && filter({ ...filters, [k]: '' });
  const fields = {
    client: t('Dự án', 'Project'),
    skills: tr('All skills'),
    rec: tr('Recruiter'),
    hm: t('Người yêu cầu', 'Requester'),
  };
  const bar = useFilterTypes('queue', d.role, [
    { key: 'status', label: 'Status', clear: () => set('all') },
    { key: 'client', label: 'Project', clear: unset('client') },
    { key: 'skills', label: 'Skills', clear: unset('skills') },
    { key: 'rec', label: 'Recruiter', clear: unset('rec') },
    {
      key: 'due',
      label: 'Due date',
      clear: () => {
        setSpan('');
        unset('due')();
      },
    },
    { key: 'hm', label: 'Requester', on: false, clear: unset('hm') },
  ]);
  const label = (j) =>
    j.time.late && j.state !== 'open' && j.state !== 'done'
      ? tr('Overdue')
      : j.state === 'pending'
        ? tr(gateLabel(j))
        : tabs[j.state] || tr(gateLabel(j));
  return (
    <section className="panel tablepanel taQueue">
      <div className="tools">
        {d.query('Find a position or account')}
        {bar.has('status') && (
          <select aria-label={tr('Status')} value={tab} onChange={(e) => set(e.target.value)}>
            {Object.entries(tabs).map(([k, text]) => (
              <option key={k} value={k} disabled={k !== 'all' && !count(k)}>
                {k === 'all' ? t('Tất cả trạng thái', 'All statuses') : text}
              </option>
            ))}
          </select>
        )}
        {Object.entries(fields)
          .filter(([k]) => bar.has(k))
          .map(([k, label]) => (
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
        {bar.has('due') && <select
          aria-label={tr('Due date')}
          value={span}
          onChange={(e) => {
            setSpan(e.target.value);
            if (e.target.value !== 'custom') filter({ ...filters, due: '' });
          }}
        >
          <option value="">{tr('All deadlines')}</option>
          <option value="overdue">{tr('Overdue')}</option>
          <option value="7">{t('Trong 7 ngày', 'Within 7 days')}</option>
          <option value="30">{t('Trong 30 ngày', 'Within 30 days')}</option>
          <option value="custom">{t('Chọn ngày…', 'Pick a date…')}</option>
        </select>}
        {bar.has('due') && span === 'custom' && (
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
        {bar.chooser}
      </div>
      <div className="taScroll">
        <table>
          <thead>
            <tr>
              {[
                t('Vị trí', 'Position'),
                t('Dự án', 'Project'),
                t('Hạn', 'Due'),
                t('Tiến độ', 'Progress'),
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
                      (c) => c.job === j.id && !closed(c),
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
  const { t, tr, dateTime } = useText();
  const rows = d.pending
    .filter((j) => j.gate === 'TA Manager')
    .map((j) => ({ ...j, ...{ clock: timing(j, d.db.rules) } }))
    .filter((j) => j.clock.due)
    .sort((a, b) => a.clock.due - b.clock.due);
  if (!rows.length) return null;
  return (
    <section className="panel taTasks">
      <h2>{t('Hạn xử lý yêu cầu tuyển dụng', 'Request deadlines')}</h2>
      <div className="scroll">
        <table className="dataTable">
          <thead>
            <tr>
              {[
                t('Vị trí', 'Position'),
                t('Dự án', 'Project'),
                t('Việc cần làm', 'To do'),
                t('Hạn', 'Due'),
              ].map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((j) => (
              <tr key={j.id}>
                <td>
                  <button type="button" className="link" onClick={() => d.open('job', j.id)}>
                    {j.title}
                  </button>
                </td>
                <td>{j.client}</td>
                <td>{accepted(j) ? t('Trình CPO', 'Submit to CPO') : t('Tiếp nhận', 'Accept')}</td>
                <td className={j.clock.late ? 'taLate' : ''}>
                  {dateTime(j.clock.due)}
                  {j.clock.late ? ', ' + tr('Overdue').toLowerCase() : ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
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
        : accepted(j)
          ? t('Lưu nháp', 'Save draft')
          : t('Tiếp nhận và lưu nháp', 'Accept and save draft')}
    </button>
  );
}
export function Team({ db, j, t, patch, v }) {
  const team = staffing(db, j);
  const name = t('Chuyên viên tuyển dụng', 'Recruiter');
  return (
    <div className="taTeam">
      <MatchList ranking={internalRanking(db,j)} />
      <h3>{name}</h3>
      {/* Keeps the choice a required form value now that it is picked from the table. */}
      <input
        className="jdHidden"
        name="owner"
        aria-label={name}
        tabIndex={-1}
        required
        value={v.owner || ''}
        onChange={(e) => patch({ owner: e.target.value })}
      />
      <div className="taScroll">
        <table aria-label={name}>
          <thead>
            <tr>
              {[
                'Recruiter',
                t('Đang mở', 'Open'),
                t('Trễ', 'Late'),
                t('Đúng hạn', 'On time'),
                t('TB ngày', 'Average days'),
                t('Tổng', 'Total'),
                t('Kỹ năng đã tuyển', 'Past searches'),
                t('Điểm phù hợp', 'Fit score'),
                '',
              ].map((x, i) => (
                <th scope="col" key={i}>
                  {x}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {team.map((p) => {
              const active = v.owner === p.name;
              return (
                <tr key={p.name} data-active={active}>
                  <th scope="row">{p.name}</th>
                  <td>{p.open}</td>
                  <td>{p.late}</td>
                  <td>{p.total ? p.onTime + '/' + p.total : '—'}</td>
                  <td>{p.avg ?? '—'}</td>
                  <td>{p.total}</td>
                  <td>{p.skills.join(', ') || '—'}</td>
                  <td>
                    <b>{p.fit}</b>
                  </td>
                  <td>
                    <button
                      type="button"
                      className={active ? 'primary' : ''}
                      aria-pressed={active}
                      aria-label={(active ? t('Đã chọn', 'Selected') : t('Chọn', 'Choose')) + ' ' + p.name}
                      onClick={() => patch({ owner: active ? '' : p.name })}
                    >
                      {active ? t('Đã chọn', 'Selected') : t('Chọn', 'Choose')}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
export function Research({ db, t, v, patch }) {
  const [q, search] = useState('');
  const results = db.candidates.filter(
    (c) =>
      c.pool &&
      matchable(c) &&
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
        const line = c.name + ', ' + (c.skills || []).join(', ');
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
  const ref=marketReference(db,j);
  if(ref) return <small>{ref.source} / {ref.survey} / {marketAge(ref.survey)} / n={ref.n} / P25–P50–P75 / {ref.low} – {ref.median} – {ref.high} USD</small>;
  if (history.length < 3) return <small>{t('Chưa có dữ liệu thị trường phù hợp','No matching market data')}</small>;
  return (
    <small>
      {t('Lịch sử tuyển dụng mẫu', 'Sample hiring history')} ({history.length}) / {j.city} /{' '}
      {j.grade} / {Math.min(...history)}–{Math.max(...history)}{' '}
      USD/{t('tháng', 'month')}
    </small>
  );
}
