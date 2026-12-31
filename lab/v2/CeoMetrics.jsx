import React, { useState } from 'react';
import HiringPerformance, { ScopeFilters, inScope } from './HiringPerformance.jsx';
import { ChevronRight } from 'lucide-react';
import { ceoRows, summarize } from './ceoMetrics.js';
import { date } from './model.js';
import { usd } from './money.js';
import { useLanguage } from './i18n.js';

export default function CeoMetrics({ d, t }) {
  const { locale } = useLanguage();
  const [axis, setAxis] = useState('project');
  const [month, setMonth] = useState('');
  const [expanded, setExpanded] = useState(null);
  const [sort, setSort] = useState({ key: 'margin', dir: 1 });
  const today = date();
  const all = ceoRows(d, today);
  const [scope, change] = useState({ project: '', job: '' });
  // Deadline months that have requests, newest first.
  const months = [...new Set(all.map(({ j }) => j.due?.slice(0, 7)).filter(Boolean))].sort().reverse();
  const dated = all.filter(({ j }) => !month || j.due?.slice(0, 7) === month);
  const rows = dated.filter(({j}) => inScope(j,scope));
  const pct = n => n == null ? '—' : n.toLocaleString(locale, { style: 'percent', maximumFractionDigits: 1 });
  const labels = { project: t('Dự án', 'Project'), title: t('Vị trí', 'Position') };
  const columns = [
    ['name', labels[axis]], ['margin', t('Biên gộp', 'GM')], ['timely', t('Đúng hạn', 'On time')],
    ['fill', t('Đã tuyển', 'Fill rate')], ['target', t('Mục tiêu GM', 'GM target')],
    ['revenue', t('Doanh thu', 'Revenue')], ['cost', t('Chi phí', 'Cost')], ['profit', t('Lãi gộp', 'Gross profit')],
  ];
  const grouped = new Map();
  for (const r of rows) {
    const key = r[axis] || t('Chưa phân nhóm', 'Unassigned');
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(r);
  }
  const stats = (list, position) => {
    const s = summarize(list, position);
    return { ...s, profit: s.revenue == null ? null : s.revenue - s.cost,
      fill: s.qty ? s.filled / s.qty : null, timely: s.due ? s.onTime / s.due : null };
  };
  const groups = [...grouped].map(([name, list]) => ({
    name, list, ...stats(list, axis === 'title'),
  })).sort((a, b) => {
    const x = a[sort.key], y = b[sort.key];
    if (x == null || y == null) return Number(x == null) - Number(y == null);
    return sort.dir * (typeof x === 'string' ? x.localeCompare(y, locale) : x - y);
  });
  const cells = s => (
    <>
      <td><b className={s.margin == null ? '' : s.target != null && s.margin < s.target ? 'hot' : 'gmValue'}>
        {pct(s.margin)}</b></td>
      <td>{pct(s.timely)}{s.due > 0 && <small>{s.onTime}/{s.due}</small>}</td>
      <td>{pct(s.fill)}<small>{s.filled}/{s.qty}</small></td>
      <td>{pct(s.target)}</td>
      <td>{usd(s.revenue)}</td><td>{usd(s.cost)}</td><td>{usd(s.profit)}</td>
    </>
  );
  const total = stats(rows, false);
  return (
    <>
    <section className="ceoMetrics">
      <div className="doTitle">
        <h3>{t('Biên lợi nhuận gộp và tiến độ tuyển', 'Gross margin and hiring performance')}</h3>
        <div className="metricFilters">
          <div role="group" aria-label={t('Nhóm theo', 'Group by')}>
            {Object.entries(labels).map(([key, label]) => (
              <button key={key} aria-pressed={axis === key} onClick={() => {
                setAxis(key); setExpanded(null);
              }}>{label}</button>
            ))}
          </div>
          <ScopeFilters jobs={dated.map(r=>r.j)} scope={scope} change={s=>{ change(s); setExpanded(null); }} t={t}/>
          <select aria-label={t('Hạn tuyển', 'Hiring deadline')} value={month}
            onChange={e => { setMonth(e.target.value); change({ project: '', job: '' }); setExpanded(null); }}>
            <option value="">{t('Tất cả các tháng', 'All months')}</option>
            {months.map(m => <option key={m} value={m}>{t('Tháng ', '') + m.slice(5) + '/' + m.slice(0, 4)}</option>)}
          </select>
        </div>
      </div>
      {!rows.length ? <p>{t('Không có yêu cầu đến hạn trong kỳ này.', 'No requests due in this period.')}</p> : <>
        <div className="metricScroll" role="region" tabIndex={0} aria-label={t('Kết quả tuyển dụng', 'Hiring results')}>
          <table>
            <thead><tr>{columns.map(([key, label]) => (
              <th key={key} scope="col" aria-sort={sort.key !== key ? 'none' : sort.dir === 1 ? 'ascending' : 'descending'}>
                <button onClick={() => setSort({ key, dir: sort.key === key ? -sort.dir : 1 })}>
                  {label} {sort.key === key ? sort.dir === 1 ? '↑' : '↓' : '↕'}
                </button>
              </th>
            ))}</tr></thead>
            <tbody>
              <tr className="metricTotal"><th scope="row">{t('Tổng cộng', 'Total')}</th>{cells(total)}</tr>
              {groups.map(g => (
                <React.Fragment key={g.name}>
                  <tr>
                    <th scope="row"><button aria-expanded={expanded === g.name}
                      onClick={() => setExpanded(expanded === g.name ? null : g.name)}>
                      <ChevronRight size={15}/>{g.name}</button></th>
                    {cells(g)}
                  </tr>
                  {expanded === g.name && g.list.map(r => (
                    <tr key={r.j.id} className="metricJob">
                      <th scope="row"><button onClick={() => d.open('job', r.j.id)}>
                        {axis === 'project' ? r.title : r.project || '—'}
                        <small>{r.j.due?.split('-').reverse().join('/') || '—'}</small>
                      </button></th>
                      {cells(stats([r], true))}
                    </tr>
                  ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
        <p>{t('Kế hoạch theo tháng (USD). Đúng hạn tính trên yêu cầu đã đến hạn và có kết quả xác định.',
          'Monthly plan (USD). On-time rate counts due requests with known outcomes.')}
          {!total.due && t(' Chưa có yêu cầu đủ dữ liệu để tính tỷ lệ đúng hạn.', ' No eligible deadlines yet.')}
          {rows.some(r => r.plan?.estimated) && t(' Chi phí thiếu được ước tính từ trần lương và phụ phí.', ' Missing costs estimated from salary caps and overhead.')}
          {rows.some(r => r.plan?.shared) && t(' Hợp đồng trọn gói chỉ tính ở cấp dự án.', ' Fixed-price revenue is shared at project level.')}
        </p>
      </>}
    </section>
    {rows.length > 0 && <HiringPerformance d={d} t={t} jobs={rows.map(r=>r.j)} executive />}
    </>
  );
}
