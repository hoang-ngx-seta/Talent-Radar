import React from 'react';
import { recordActuals, reconciliation } from './actuals.js';
import { date } from './model.js';
import { useLanguage } from './i18n.js';
export function ActualsPanel({ d }) {
  const { lang } = useLanguage(),
    t = (vi, en) => (lang === 'vi' ? vi : en);
  if (d.live || !d.access.can('reconcile')) return null;
  const jobs = d.jobs.filter(
    (j) =>
      d.access.forJob(j).can('reconcile') &&
      ['Approved', 'Paused', 'Cancellation Pending', 'Cancelled'].includes(j.gate),
  );
  if (!jobs.length) return null;
  const labels = {
    plannedHours: t('Giờ kế hoạch', 'Planned hours'),
    hours: t('Giờ thường', 'Regular hours'),
    overtime: t('Giờ tăng ca', 'Overtime hours'),
    plannedCost: t('Chi phí kế hoạch (USD)', 'Planned cost (USD)'),
    actualCost: t('Chi phí gồm OT (USD)', 'Actual cost with OT (USD)'),
  };
  return (
    <details className="panel flow">
      <summary>{t('Đối soát bảng công và chi phí', 'Timesheet and cost reconciliation')}</summary>
      <p>
        {t(
          'Nhập tổng tháng theo bảng công đã chốt. Bản mới thay số liệu cùng yêu cầu và tháng, vẫn giữ lịch sử.',
          'Enter approved monthly totals. A revision replaces the same month and request in the report and preserves its history.',
        )}
      </p>
      <form
        className="flow"
        onSubmit={(e) => {
          e.preventDefault();
          const f = e.currentTarget,
            values = Object.fromEntries(new FormData(f));
          d.write(
            'Timesheet',
            (db) => recordActuals(db, d.access, values, date()),
            () => f.reset(),
          );
        }}
      >
        <div className="row">
          <label>
            {t('Yêu cầu', 'Request')}
            <select name="job">
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title} / {j.client} / {j.id}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t('Tháng', 'Month')}
            <input required type="month" name="month" max={date().slice(0, 7)} />
          </label>
          <label>
            {t('Mã bảng công', 'Timesheet reference')}
            <input name="reference" required />
          </label>
        </div>
        <div className="row">
          {Object.entries(labels).map(([k, label]) => (
            <label key={k}>
              {label}
              <input name={k} type="number" step="0.01" min="0" required />
            </label>
          ))}
        </div>
        <button>{t('Ghi nhận đối soát', 'Record totals')}</button>
      </form>
      {reconciliation(d.db.actuals || []).map((r) => (
        <p key={JSON.stringify([r.job, r.month])}>
          {r.month} / {r.job} / {r.reference} · {t('Chênh lệch', 'Variance')}{' '}
          {r.hourVariance.toFixed(2)} h · {r.costVariance.toFixed(2)} USD
        </p>
      ))}
    </details>
  );
}
