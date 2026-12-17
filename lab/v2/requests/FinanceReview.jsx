import React from 'react';
import { JobSummary } from '../JobSummary.jsx';
import { limits, lines } from '../approvalFinance.js';
import { Candidates, Decision } from './Tables.jsx';
import { usd } from './Approval.jsx';
import './finance-review.css';

export function FinanceReview({ common, section, select }) {
  const { t, j, l, v, db, cpo, app, f, draft, flags, field, patch, check } = common;
  const tabs = [
    ['summary', t('Tổng quan', 'Overview')],
    ['sources', t('Nguồn lực', 'Sources')],
    ['finance', t('Tài chính', 'Financials')],
    ...(!cpo ? [['plans', t('Phương án', 'Options')]] : []),
    ['history', t('Lịch sử', 'History')],
  ];
  const x = limits(db, draft, f);
  const num = (n) =>
    n == null || !Number.isFinite(n)
      ? '—'
      : n.toLocaleString(l.locale, { maximumFractionDigits: 2 });
  const pc = (n) => (n == null ? '—' : num(n) + '%');
  const hint = (label, description) => (
    <span tabIndex={0} title={description} className="finHint">
      {label}
    </span>
  );
  const notices = (cpo ? flags : j.exceptions || []).map((reason) =>
    reason === 'Incomplete term data'
      ? t('Thiếu thời hạn, giá bán hoặc chi phí', 'Missing term, selling rate or cost')
      : l.tr(reason),
  );
  const saveLine = (i, key, value) => {
    const rows = [...(v.costRows || [])];
    rows[i] = { ...rows[i], [key]: value };
    patch({ costRows: rows });
  };
  const count = Math.min(j.qty, Math.max(0, Math.floor(f.count) || 0));
  const people = lines(j, count);
  const overhead = draft.overhead ?? db.rules?.overhead ?? 20;
  const loss =
    x.duration > 0 && x.costDuration > x.duration && f.total
      ? (x.costDuration - x.duration) * f.total
      : null;
  const showTable = (columns, rows, perPerson = false) => (
    <div className="jobSheet">
      <table className={perPerson ? 'seatCosts' : undefined}>
        <thead>
          <tr>
            {columns.map((k) => (
              <th key={k}>{k}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.filter(Boolean).map(([title, ...cells]) => (
            <tr key={title}>
              <th scope="row">{title}</th>
              {cells.map((c, i) => (
                <td key={i} data-label={perPerson ? columns[i + 1] : undefined}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const pct = x.margin == null ? null : x.margin - x.targetGM;
  const terms = (
    <div className="finMetrics">
      {[
        [t('Doanh thu cả kỳ', 'Term revenue'), usd(x.revenue)],
        [t('Chi phí cả kỳ', 'Term cost'), usd(x.total)],
        [t('Lãi gộp cả kỳ', 'Term profit'), usd(x.result)],
        [
          hint(
            'GM',
            t('Lãi gộp chia cho doanh thu cả kỳ', 'Term gross profit divided by term revenue'),
          ),
          pc(x.margin),
        ],
      ].map(([name, value], i) => (
        <div key={i}>
          <span>{name}</span>
          <b className={i === 3 && pct != null && pct < 0 ? 'finLoss' : ''}>{value}</b>
        </div>
      ))}
    </div>
  );
  return (
    <>
      <div className="finHeader">
        <div>
          <h2>{j.title}</h2>
          <span>
            {j.client} / {j.qty} {t('người', j.qty === 1 ? 'seat' : 'seats')} / {l.fullDate(j.due)}
          </span>
        </div>
        {app.discardEdit && (
          <button type="button" onClick={app.discardEdit}>
            {t('Bỏ thay đổi', 'Discard edits')}
          </button>
        )}
      </div>
      <div
        className="reviewShortcuts finTabs"
        role="tablist"
        aria-label={t('Phê duyệt', 'Approval')}
        onKeyDown={(e) => {
          if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
          e.preventDefault();
          const pos = tabs.findIndex(([id]) => id === section);
          const n =
            e.key === 'Home'
              ? 0
              : e.key === 'End'
                ? tabs.length - 1
                : (pos + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
          select(tabs[n][0]);
          e.currentTarget.children[n].focus();
        }}
      >
        {tabs.map(([id, name]) => (
          <button
            type="button"
            key={id}
            role="tab"
            aria-selected={id === section}
            tabIndex={id === section ? 0 : -1}
            onClick={() => select(id)}
          >
            {name}
          </button>
        ))}
      </div>
      <article
        key={section}
        role="tabpanel"
        aria-label={tabs.find(([id]) => id === section)?.[1]}
        className="finBody"
      >
        {section === 'plans' ? (
          <>
            {terms}
            {!!notices.length && (
              <div className="finWarning">
                <b>{t('Lý do trình CEO', 'Reasons for CEO review')}</b> {notices.join(' / ')}
              </div>
            )}
            <section className="reviewPlans">
              <h2>{t('So sánh phương án', 'Compare decisions')}</h2>
              <Decision {...common} />
            </section>
          </>
        ) : section === 'finance' ? (
          <>
            <h2>{t('Điều kiện thương mại', 'Commercial terms')}</h2>
            {cpo && (
              <div className="finFields">
                {field('funded', t('Số người duyệt', 'Funded seats'), 'number', {
                  min: Math.max(1, j.selected.length),
                  max: j.qty,
                })}
                {field('monthly', t('Giá bán (USD/MM)', 'Selling rate (USD/MM)'), 'number', {
                  min: 0.01,
                  step: 'any',
                  required: false,
                  disabled: app.access.field('rate') !== 2,
                })}
                {field('status', t('Kế hoạch chi', 'Budget status'), ['Budgeted', 'Unbudgeted'])}
                {f.outside > 0 &&
                  field('approvedLow', t('Sàn lương (USD)', 'Salary floor (USD)'), 'number', {
                    min: 1,
                    step: 'any',
                  })}
              </div>
            )}
            {showTable(
              [t('Khoản mục', 'Item'), t('Giá trị', 'Value')],
              [
                [
                  'Allocation',
                  x.costDuration > 0 ? num(x.costDuration) + ' MM / ' + t('người', 'person') : '—',
                ],
                [
                  'Billing',
                  x.duration > 0 ? num(x.duration) + ' MM / ' + t('người', 'person') : '—',
                ],
                [
                  t('Lương TAM / tháng', 'TA salary range'),
                  j.low && j.high ? usd(j.low) + ' – ' + usd(j.high) : '—',
                ],
                [t('Giá bán HM / MM', 'HM rate / MM'), usd(j.hmRate)],
                !cpo && [t('Giá bán CPO / MM', 'CPO rate / MM'), usd(draft.monthly)],
                [t('GM mục tiêu', 'Target GM'), pc(x.targetGM)],
                [t('Phụ phí trên lương', 'Salary overhead'), pc(overhead)],
                [
                  t('Trần tổng chi cả kỳ', 'Term cost limit'),
                  hint(
                    usd(x.cap),
                    t('Doanh thu cả kỳ × (1 − GM mục tiêu)', 'Term revenue × (1 − target GM)'),
                  ),
                ],
                [
                  t('Trần chi mỗi người / MM', 'Cost limit per person / MM'),
                  usd(x.max != null ? x.max / f.count : null),
                ],
                [
                  t('Lương tối đa bình quân / MM', 'Average salary limit / MM'),
                  usd(
                    x.max != null
                      ? Math.floor((x.max / f.count / (1 + overhead / 100)) * 100) / 100
                      : null,
                  ),
                ],
              ],
            )}
            <h2>{t('Chi phí theo người', 'Cost by person')} / USD/MM</h2>
            {showTable(
              [
                t('Nhân sự', 'Person'),
                t('Nguồn', 'Source'),
                t('Lương TAM', 'TA salary'),
                t('Trần lương', 'Salary cap'),
                t('Chi phí', 'Cost'),
              ],
              people.map(({ id, type }, i) => {
                const internal = type === 'internal',
                  pool = type === 'pool';
                const p = internal
                  ? db.people.find((p) => p.id === id)
                  : db.candidates.find((p) => p.id === id);
                const name =
                  type === 'external' ? t('Vị trí ', 'Seat ') + id : p?.name || '#' + (i + 1);
                const row = draft.costRows?.[i];
                const high = v.costRows?.[i]?.high ?? ((pool && j.poolPay?.[id]) || v.budget);
                const cost = v.costRows?.[i]?.cost ?? p?.monthlyCost ?? v.internalCost;
                const input = (key, label, value, min) => (
                  <input
                    type="number"
                    aria-label={label + ' / ' + name}
                    name={key + '-' + i}
                    required
                    min={min}
                    step="any"
                    value={value ?? ''}
                    onChange={(e) => saveLine(i, key, e.target.value)}
                  />
                );
                return [
                  name,
                  internal
                    ? t('Nội bộ', 'Internal')
                    : pool
                      ? 'Talent Pool'
                      : t('Tuyển mới', 'New hire'),
                  internal
                    ? '—'
                    : pool && j.poolPay?.[id]
                      ? usd(j.poolPay[id])
                      : usd(j.low) + ' – ' + usd(j.high),
                  internal
                    ? '—'
                    : cpo
                      ? input('high', t('Trần lương', 'Salary cap'), high, +v.approvedLow || 1)
                      : usd(row?.high ?? j.budget),
                  internal && cpo
                    ? input('cost', t('Chi phí', 'Cost'), cost, 0.01)
                    : usd(row ? row.cost || null : internal ? j.internalCost || j.cost : j.cost),
                ];
              }),
              true,
            )}
            <h2>{t('Hiệu quả tài chính', 'Financials')}</h2>
            {showTable(
              [t('Chỉ tiêu', 'Metric'), t('Tháng đủ công', 'Full month'), t('Cả kỳ', 'Full term')],
              [
                [t('Doanh thu', 'Revenue'), usd(f.revenue), usd(x.revenue)],
                [t('Chi phí', 'Cost'), usd(f.total), usd(x.total)],
                [t('Lợi nhuận gộp', 'Gross profit'), usd(f.profit), usd(x.result)],
                ['GM', pc(f.margin), pc(x.margin)],
                [
                  t('So với mục tiêu', 'Vs target'),
                  f.margin == null ? '—' : num(f.margin - x.targetGM) + ' pp',
                  pct == null ? '—' : num(pct) + ' pp',
                ],
              ],
            )}
            {showTable(
              [t('Đối chiếu', 'Checks'), t('Cả kỳ', 'Full term')],
              [
                loss && [
                  t('Phân bổ chưa tính phí', 'Unbilled allocation'),
                  num((x.costDuration - x.duration) * f.count) + ' MM',
                ],
                loss && [t('Chi phí chưa tính phí khách hàng', 'Unbilled cost'), usd(loss)],
                [t('Giá bán cần đạt / MM', 'Required selling rate / MM'), usd(x.rate)],
                x.cap != null &&
                  x.total != null && [
                    t('Trần chi còn lại', 'Remaining allowance'),
                    usd(x.cap - x.total),
                  ],
              ],
            )}
            {cpo ? (
              <div className="finActions">
                {check('escalate', t('Chủ động trình CEO', 'Request CEO review'))}
                {f.pool > 0 &&
                  check('fallback', l.tr('Allow external sourcing if Talent Pool falls through'))}
                {!!notices.length && <div className="finWarning">{notices.join(' / ')}</div>}
                {field('cpoNote', t('Ý kiến CPO', 'CPO rationale'), 'area', {
                  required: v.escalate || x.margin == null || pct < -1e-9,
                })}
              </div>
            ) : (
              <p>{j.cpoNote}</p>
            )}
          </>
        ) : (
          <>
            {section === 'summary' && j.reason && <blockquote>{j.reason}</blockquote>}
            <JobSummary section={section} review j={j} d={app} funded={cpo ? f.count : j.funded} />
            {section === 'sources' && cpo && (
              <details>
                <summary>{t('Đối chiếu hồ sơ', 'Compare profiles')}</summary>
                <Candidates {...common} mode="cpo" />
              </details>
            )}
          </>
        )}
      </article>
    </>
  );
}
