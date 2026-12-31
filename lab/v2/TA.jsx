import { HiringTools, sortJobs } from './HiringTools.jsx';
import { Board } from './Flows.jsx';
import { matchable } from './candidateFlow.js';
import { internalRanking } from './internalMatch.js';
import { MatchList } from './JobSummary.jsx';
import { gateLabel } from './workflow.js';
import React, { useState } from 'react';
import { timing, staffing } from './ta.js';
import {marketReference,marketAge} from './governance.js';
import { useLanguage } from './i18n.js';
import { ListEmpty, useFilterTypes } from './filters.jsx';
import { date } from './model.js';
import './ta.css';

const useText = () => {
  const l = useLanguage();
  return { ...l, t: (vi, en) => (l.lang === 'vi' ? vi : en) };
};
export function TAQueue({ d, JobTable }) {
  const { t, tr } = useText();
  const { route } = d;
  const inbox = d.page === 'approvals';
  const tab = route.queueStatus || 'all';
  const set = (value) => d.filt('queueStatus', value === 'all' ? null : value);
  const keys = { client: 'queueProject', skills: 'queueSkill', rec: 'queueOwner', hm: 'queueRequester' };
  const filters = Object.fromEntries(Object.entries(keys).map(([field, key]) => [field, route[key]]));
  const tabs = {
    new: t('Chờ TAM tiếp nhận', 'New requests'),
    draft: t('Đang xử lý', 'In progress'),
    pending: t('Chờ phê duyệt', 'Awaiting approval'),
    back: t('CPO, CEO trả về', 'Returned'),
    open: t('Đang tuyển', 'Recruiting'),
    done: t('Hoàn thành', 'Completed'),
    all: t('Tất cả', 'All'),
  };
  const rows = (inbox ? d.pending : d.jobs)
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
  const span = route.queueDue || '';
  const setSpan = (value) =>
    d.go({ queueDue: value || null, queueDate: value === 'custom' ? route.queueDate : null }, true);
  const dueOk = (j) =>
    !span ||
    (!!j.due &&
      (span === 'overdue'
        ? j.due < date()
        : span === 'custom'
          ? !route.queueDate || j.due <= route.queueDate
          : j.due <= date(+span)));
  const shown = sortJobs(rows.filter(
    (j) =>
      (tab === 'all' || j.state === tab) &&
      dueOk(j) &&
      d.search(j.title, j.client, j.id, j.skills, j.hm, j.requestGroup) &&
      Object.entries(filters).every(
        ([k, x]) => !x || (k === 'skills' ? j.skills.includes(x) : j[k] === x),
      ),
  ), d.route);
  const count = (k) => (k === 'all' ? rows.length : rows.filter((j) => j.state === k).length);
  const unset = (k) => () => filters[k] && d.filt(keys[k], null);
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
      clear: () => setSpan(''),
    },
    { key: 'hm', label: 'Requester', on: false, clear: unset('hm') },
  ]);
  const requestStatus = (j) => (
    <span key="status" className={'tag' + (j.time.late ? ' taLate' : '')}>
      {j.state === 'pending' ? tr(gateLabel(j)) : tabs[j.state] || tr(gateLabel(j))}
      {j.time.late && j.state !== 'open' && j.state !== 'done' && ', ' + tr('Overdue')}
    </span>
  );
  const active = [tab !== 'all', span, ...Object.values(filters)].filter(Boolean).length;
  return (
    <section className="panel tablepanel taQueue">
      <HiringTools d={d} count={shown.length} chooser={bar.chooser} active={active} reset={d.reset}>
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
            onChange={(e) => d.filt(keys[k], e.target.value)}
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
          onChange={(e) => setSpan(e.target.value)}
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
            value={route.queueDate || ''}
            onChange={(e) => d.filt('queueDate', e.target.value)}
          />
        )}
      </HiringTools>
      {!shown.length ? (
        <ListEmpty filtered={!!(active || route.q)} reset={d.reset}>
          {inbox ? tr('No outstanding items.') : t('Chưa có yêu cầu tuyển dụng.', 'No recruitment requests yet.')}
          {inbox && d.allowed('demand') && <button type="button" className="link" onClick={() => d.nav('demand')}>
            {t('Xem tất cả nhu cầu', 'View all requests')}
          </button>}
        </ListEmpty>
      ) : d.page === 'demand' && d.route.layout === 'board' ? (
        <Board d={d} rows={shown} positions groupBy={j => tabs[j.state] || tr(gateLabel(j))} />
      ) : (
        <JobTable {...d} rows={shown.map(j => ({ ...d.jobBy(j.id), state: j.state, time: j.time, rec: j.rec }))}
          requestStatus={requestStatus} />
      )}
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
                <td>{t('Xem xét đề xuất', 'Review proposal')}</td>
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
