import { RadarTable } from './RadarTable.jsx';
import React, { useState } from 'react';
import { useLanguage } from './i18n.js';
import { xlsx } from './xlsx.js';
import { date } from './model.js';
import { plus } from './capacity.js';
import { usd } from './money.js';

export const outcomeLabel = (e, l) => {
  const t = (vi, en) => (l.lang === 'vi' ? vi : en);
  return (
    {
      CPO: t('Trình CPO', 'Submitted to CPO'),
      CEO: t('Trình CEO', 'Escalated to CEO'),
      'TA Manager': t('Trả lại TAM', 'Returned to TAM'),
      'Hiring Manager': t('Trả lại quản lý', 'Returned to manager'),
      Draft: t('Trình offer', 'Offer submitted'),
      Returned: t('Trả lại', 'Returned'),
      Approved: t('Đã duyệt', 'Approved'),
      Declined: t('Từ chối', 'Declined'),
    }[e.gate] || l.tr(e.gate)
  );
};
export function Decisions({ d }) {
  const l = useLanguage(),
    t = (vi, en) => (l.lang === 'vi' ? vi : en);
  const all = d.db.decisions;
  const [filters, set] = useState({});
  const [period, change] = useState('all'),
    [day, pick] = useState(date());
  const start =
    period === 'month'
      ? day.slice(0, 7) + '-01'
      : plus(day, -((new Date(day).getUTCDay() + 6) % 7));
  const end = period === 'month' ? plus(plus(start, 32).slice(0, 7) + '-01', -1) : plus(start, 6);
  const fields = {
    project: t('Dự án', 'Project'),
    title: l.tr('Position'),
    role: t('Vai trò', 'Role'),
    actor: t('Người thực hiện', 'Actor'),
  };
  const finance = ['margin', 'budget', 'rate', 'offer'].every((k) => d.access.field(k) > 0);
  const [source, chooseSource] = useState('');
  const [maxMargin, threshold] = useState('');
  const scoped = all.filter((e) => {
    if (source && !(e[source] > 0)) return false;
    if (finance && maxMargin !== '' && (e.margin == null || e.margin >= Number(maxMargin)))
      return false;
    const stamp = new Date(e.time).toLocaleDateString('sv-SE');
    return (
      (period === 'all' || (stamp >= start && stamp <= end)) &&
      Object.entries(filters).every(([k, v]) => ['outcome', 'role'].includes(k) || !v || e[k] === v)
    );
  });
  const rows = scoped.filter(
    (e) => (!filters.role || e.role === filters.role) && (!filters.outcome || filters.outcome === e.role + '|' + e.gate),
  );
  const [selected, select] = useState(d.route.event);
  const current = rows.find((e) => e.id === selected);
  const job = current && d.jobs.find((j) => j.id === current.job);
  const outcomes = new Map([
    ['Approved', t('CPO duyệt', 'CPO approved')],
    ['Declined', t('CPO từ chối', 'CPO declined')],
    ['CEO', t('Trình CEO', 'Sent to CEO')],
    ['TA Manager', t('Trả lại TAM', 'Returned to TAM')],
  ].map(([gate,label]) => ['CPO|' + gate, label]));
  for (const e of all) {
    const id = e.role + '|' + e.gate;
    if (!outcomes.has(id)) outcomes.set(id, (e.role === 'TA Manager' ? 'TAM' : e.role) + ' · ' + outcomeLabel(e,l));
  }
  const stamp = (e) =>
    new Date(e.time).toLocaleString(l.locale, { dateStyle: 'short', timeStyle: 'short' });
  const margin = (e) => (e.margin == null ? '—' : e.margin.toFixed(1) + '%');
  const kind = (e) =>
    ({
      source: t('Đổi nguồn', 'Source change'),
      offer: 'Offer',
      amendment: t('Điều chỉnh', 'Amendment'),
      request: t('Yêu cầu', 'Request'),
    })[e.kind] || '—';

  const headers = [
    t('Thời gian', 'Time'),
    fields.project,
    fields.title,
    fields.actor,
    t('Loại', 'Type'),
    l.tr('Status'),
    ...(finance ? [t('Biên lợi nhuận', 'Margin')] : []),
  ];
  const cells = (e) => [
    stamp(e),
    e.project,
    e.title,
    e.actor === 'TA Manager' ? 'TAM' : e.actor,
    kind(e),
    outcomeLabel(e, l),
    ...(finance ? [margin(e)] : []),
  ];
  function download() {
    const a = document.createElement('a');
    const extra = [
      l.tr('Internal'),
      'Talent Pool',
      t('Tuyển mới', 'New hires'),
      l.tr('Reason'),
      ...(finance
        ? [
            t('Chi phí tháng (USD)', 'Monthly cost (USD)'),
            t('Doanh thu tháng (USD)', 'Monthly revenue (USD)'),
          ]
        : []),
    ];
    const body = rows.map((e) => [
      ...cells(e),
      e.internal,
      e.pool,
      e.open,
      e.reason,
      ...(finance ? [e.total, e.revenue] : []),
    ]);
    a.href = URL.createObjectURL(
      new Blob([xlsx([['Radar', [...headers, ...extra], body]])], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      }),
    );
    a.download = 'decisions.xlsx';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const controls = Object.entries(fields).map(([k, label]) => (
    <select
      key={k}
      aria-label={label}
      value={filters[k] || ''}
      onChange={(e) => set({ ...filters, ...(k === 'role' ? {outcome:''} : {}), [k]: e.target.value })}
    >
      <option value="">{label}</option>
      {[...new Set(all.map((e) => e[k]).filter(Boolean))].map((v) => (
        <option value={v} key={v}>
          {v === 'TA Manager' ? 'TAM' : v}
        </option>
      ))}
    </select>
  ));
  const countFilters =
    ['role', 'actor'].filter((k) => filters[k]).length +
    Number(!!source) +
    Number(maxMargin !== '');
  return (
    <section className="panel radarDesk">
      <div className="radarLine">
        <h2>{t('Lịch sử đề xuất và quyết định', 'Proposals and decisions')}</h2>
        <button disabled={!rows.length} onClick={download}>
          {t('Xuất Excel', 'Export Excel')}
        </button>
      </div>
      <div className="radarLine">
        <select
          aria-label={t('Kỳ báo cáo', 'Period')}
          value={period}
          onChange={(e) => change(e.target.value)}
        >
          <option value="all">{t('Mọi thời điểm', 'All dates')}</option>
          <option value="week">{t('Theo tuần', 'By week')}</option>
          <option value="month">{t('Theo tháng', 'By month')}</option>
        </select>
        {period !== 'all' && (
          <>
            <input
              type="date"
              aria-label={t('Ngày trong kỳ', 'Day in period')}
              value={day}
              onChange={(e) => e.target.value && pick(e.target.value)}
            />
            <small>
              {l.fmt(start)} – {l.fmt(end)}
            </small>
          </>
        )}
        {controls.slice(0, 2)}
        <select aria-label={t('Kết quả xử lý','Decision outcome')} value={filters.outcome || ''}
          onChange={e => set({...filters, role:'', outcome:e.target.value})}>
          <option value="">{t('Tất cả trạng thái','All statuses')}</option>
          {[...outcomes].map(([id,label]) => <option key={id} value={id}>{label}</option>)}
        </select>
        <details className="radarAdvanced">
          <summary>
            {l.tr('Filters')} {countFilters ? ' (' + countFilters + ')' : ''}
          </summary>
          <div className="radarLine">
            {controls.slice(2)}
            <select
              value={source}
              onChange={(e) => chooseSource(e.target.value)}
              aria-label={l.tr('Source')}
            >
              <option value="">{l.tr('All sources')}</option>
              <option value="internal">{l.tr('Internal')}</option>
              <option value="pool">Talent Pool</option>
              <option value="open">{t('Tuyển mới', 'New hires')}</option>
            </select>
            {finance && (
              <label>
                {t('Biên dưới (%)', 'Margin below (%)')}
                <input
                  type="number"
                  value={maxMargin}
                  onChange={(e) => threshold(e.target.value)}
                />
              </label>
            )}
          </div>
        </details>
        {(period !== 'all' || countFilters > 0 || Object.values(filters).some(Boolean)) && (
          <button
            className="link"
            onClick={() => {
              set({});
              change('all');
              chooseSource('');
              threshold('');
            }}
          >
            {l.tr('Reset')}
          </button>
        )}
      </div>
      {current && (
        <div className="radarDetail">
          <div className="radarLine">
            <strong>
              {current.title} — {current.project}
            </strong>
            <button onClick={() => select(null)}>{l.tr('Close')}</button>
          </div>
          {all
            .filter((e) => e.job === current.job)
            .map((e) => (
              <div key={e.id} className="radarEntry" aria-current={e.id === selected}>
                <strong>
                  {stamp(e)} — {e.role === 'TA Manager' ? 'TAM' : e.role} — {outcomeLabel(e, l)}
                </strong>
                {e.reason && <p>{e.reason}</p>}
                {finance && e.terms && <p>Offer v{e.offerVersion} · {usd(e.terms.salary)} – {usd(e.terms.high)}</p>}
                {finance && e.policy && <p>{t('Mục tiêu','Targets')} · GM {e.policy.targetGM}% · DM {e.policy.targetDM}%</p>}
                {finance && Number.isFinite(e.dm) && <p>DM {e.dm.toFixed(2)}%</p>}
                {e.count != null && (
                  <p>
                    {l.tr('Internal')} {e.internal}, Talent Pool {e.pool},{' '}
                    {t('tuyển mới', 'new hires')} {e.open}
                  </p>
                )}
                {finance && (
                  <small>
                    {t('Chi phí tháng', 'Monthly cost')} {e.total ? usd(e.total) : '—'} /{' '}
                    {t('Doanh thu', 'Revenue')} {e.revenue ? usd(e.revenue) : '—'} / {margin(e)}
                  </small>
                )}
              </div>
            ))}
          {job?.gate === 'Approved' && (
            <p>
              {t('Đã bố trí hiện tại', 'Currently staffed')} {job.filled}/{job.qty}
            </p>
          )}
          <button onClick={() => d.open('job', current.job)}>
            {t('Xem yêu cầu', 'View request')}
          </button>
        </div>
      )}
      {!rows.length ? (
        <p>
          {t(
            'Chưa có lượt trình hoặc quyết định trong phạm vi này.',
            'No submissions or decisions in this view.',
          )}
        </p>
      ) : (
        <div className="radarScroll">
          <RadarTable>
            <thead>
              <tr>
                {headers.map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.id} onClick={() => select(e.id)}>
                  {cells(e).map((v, i) => (
                    <td key={i}>
                      {i === 0 ? (
                        <button className="link" onClick={() => select(e.id)}>
                          {v}
                        </button>
                      ) : (
                        v
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </RadarTable>
        </div>
      )}
    </section>
  );
}
