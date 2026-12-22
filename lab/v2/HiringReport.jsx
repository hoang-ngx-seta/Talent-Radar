import React, { useState } from 'react';
import { useLanguage } from './i18n.js';

export function approvalCounts(jobs, org = {}, month = '', unit = '', project = '') {
  const rows = new Map(),
    total = { new: 0, backfill: 0, unknown: 0 };
  for (const j of jobs) {
    if (j.gate !== 'Approved') continue;
    const bu = org[j.client]?.unit || '—',
      name = j.project || j.client || '—';
    const time = j.finalDecision?.at || j.history?.find((h) => h.gate === 'Approved')?.time;
    const day = new Date(time);
    const period = Number.isFinite(day.getTime())
      ? day.getFullYear() + '-' + String(day.getMonth() + 1).padStart(2, '0')
      : '—';
    if ((month && period !== month) || (unit && unit !== bu) || (project && project !== name))
      continue;
    const key = JSON.stringify([period, bu, name]);
    if (!rows.has(key)) rows.set(key, { key, period, bu, name, new: 0, backfill: 0, unknown: 0 });
    const row = rows.get(key);
    for (let i = 0; i < Math.min(j.funded ?? j.qty, j.qty); i++) {
      const kind =
        j.seatPlan?.[i]?.kind ??
        (j.kind === 'backfill' && i >= (j.backfillCount ?? j.qty) ? 'new' : j.kind);
      const k = ['new', 'backfill'].includes(kind) ? kind : 'unknown';
      row[k]++;
      total[k]++;
    }
  }
  return { rows: [...rows.values()].sort((a, b) => b.period.localeCompare(a.period)), total };
}

export function HiringReport({ d }) {
  const { lang } = useLanguage(),
    t = (vi, en) => (lang === 'vi' ? vi : en);
  const [month, setMonth] = useState(''),
    [unit, setUnit] = useState(''),
    [project, setProject] = useState('');
  if (d.live || !['budget', 'ta', 'exception'].some((k) => d.access.can(k))) return null;
  const jobs = d.jobs.filter((j) =>
    ['budget', 'ta', 'exception'].some((k) => d.access.forJob(j).can(k)),
  );
  const all = approvalCounts(jobs, d.db.organization);
  const { rows, total } = approvalCounts(jobs, d.db.organization, month, unit, project);
  const labels = [
    t('Tháng duyệt', 'Approval month'),
    'BU',
    t('Dự án', 'Project'),
    t('Tuyển mới', 'New hires'),
    t('Tuyển thay thế', 'Backfills'),
    t('Chưa phân loại', 'Unclassified'),
    t('Tổng', 'Total'),
  ];
  const counts = (r) => (
    <>
      <td>{r.new}</td>
      <td>{r.backfill}</td>
      <td>{r.unknown}</td>
      <td>{r.new + r.backfill + r.unknown}</td>
    </>
  );
  return (
    <details className="panel flow">
      <summary>{t('Suất đã duyệt theo hình thức tuyển', 'Approved seats by hiring type')}</summary>
      <small>
        {t(
          'Theo phạm vi được xem. Dấu — chỉ dữ liệu chưa có. Số suất không phải số người đã nhận việc.',
          'Within your access. A dash marks missing data. Counts approved seats, not starts.',
        )}
      </small>
      <div className="row">
        {[
          ['period', month, setMonth],
          ['bu', unit, setUnit],
          ['name', project, setProject],
        ].map(([key, value, set], i) => (
          <label key={key}>
            {labels[i]}
            <select value={value} onChange={(e) => set(e.target.value)}>
              <option value="">{t('Tất cả', 'All')}</option>
              {[...new Set(all.rows.map((x) => x[key]))].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <div className="radarScroll">
        <table>
          <thead>
            <tr>
              {labels.map((l) => (
                <th key={l}>{l}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <td>{r.period}</td>
                <td>{r.bu}</td>
                <td>{r.name}</td>
                {counts(r)}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th colSpan={3}>{labels[6]}</th>
              {counts(total)}
            </tr>
          </tfoot>
        </table>
      </div>
    </details>
  );
}
