import React from 'react';
import { JobSummary } from '../JobSummary.jsx';
import { limits, lines } from '../approvalFinance.js';
import { Decision } from './Tables.jsx';
import { usd } from './Approval.jsx';
import './finance-review.css';

export function FinanceReview({ common, section, select }) {
  const { t, j, l, v, db, cpo, app, f, draft, flags, field, patch, check, unpriced } = common;
  const tabs = [
    ['summary', t('Yêu cầu', 'Request')],
    ['sources', t('Nhân sự', 'People')],
    ['finance', t('Đề xuất', 'Proposal')],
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
      ? t('Thiếu thời hạn, giá bán cho khách hoặc lương', 'Missing term, client rate or salary')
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
  const gm = x.margin ?? f.margin;
  const below = gm != null && gm + 1e-9 < x.targetGM;
  const terms = (
    <div className="finMetrics">
      {[
        [t('Doanh thu cả kỳ', 'Term revenue'), usd(x.revenue)],
        [t('Tổng chi cả kỳ', 'Total cost'), usd(x.total)],
        [t('Lãi gộp cả kỳ', 'Term profit'), usd(x.result)],
        [
          hint(
            t('Biên lợi nhuận dự kiến', 'Projected margin'),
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
        <h2>{j.title}</h2>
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
                <b>{t('Lý do trình CEO', 'Reasons for CEO review')}</b> {notices.join(', ')}
              </div>
            )}
            <section className="reviewPlans">
              <h2>{t('So sánh phương án', 'Compare decisions')}</h2>
              <Decision {...common} />
            </section>
          </>
        ) : section === 'finance' ? (
          <>
            {cpo && (
              <div className="finFields">
                {field('funded', t('Số người duyệt tuyển', 'Approved headcount'), 'number', {
                  min: Math.max(1, j.selected.length),
                  max: j.qty,
                })}
                <div className="finRate">
                  {field(
                    'monthly',
                    t('Giá bán cho khách (USD/tháng)', 'Client rate (USD/month)'),
                    'number',
                    {
                      min: 0.01,
                      step: 'any',
                      required: false,
                      disabled: app.access.field('rate') !== 2,
                    },
                  )}
                  {j.hmRate > 0 && (
                    <small>{t('HM đề xuất: ', 'Proposed by HM: ') + usd(j.hmRate)}</small>
                  )}
                </div>
                {field('status', t('Nguồn ngân sách', 'Budget source'), ['Budgeted', 'Unbudgeted'])}
                {f.outside > 0 &&
                  field(
                    'approvedLow',
                    t('Lương offer được duyệt – từ (USD)', 'Approved salary – min (USD)'),
                    'number',
                    { min: 1, step: 'any' },
                  )}
                {field('envelope', t('Trần chi mỗi tháng (USD)', 'Monthly spend cap (USD)'), 'number', {
                  min: 1,
                  required: false,
                })}
              </div>
            )}
            {showTable(
              [t('Khoản mục', 'Item'), t('Giá trị', 'Value')],
              [
                [
                  t('Thời gian phân bổ', 'Allocation period'),
                  x.costDuration > 0 ? num(x.costDuration) + ' ' + t('tháng mỗi người', 'months per person') : '—',
                ],
                [
                  t('Thời gian tính phí', 'Billing period'),
                  x.duration > 0 ? num(x.duration) + ' MM / ' + t('người', 'person') : '—',
                ],
                [
                  t('Lương offer đề xuất / tháng', 'Proposed salary / month'),
                  j.low && j.high ? usd(j.low) + ' – ' + usd(j.high) : '—',
                ],
                !cpo && [t('Giá bán cho khách / tháng', 'Client rate / month'), usd(draft.monthly)],
                [t('Biên lợi nhuận tối thiểu', 'Minimum margin'), pc(x.targetGM)],
                [t('Chi phí ngoài lương', 'Overhead'), pc(overhead)],
                [
                  hint(
                    t('Lương offer tối đa / tháng', 'Salary ceiling / month'),
                    t(
                      'Mức lương cao nhất vẫn giữ biên lợi nhuận tối thiểu',
                      'Highest salary that keeps the minimum margin',
                    ),
                  ),
                  usd(
                    x.max != null
                      ? Math.floor((x.max / f.count / (1 + overhead / 100)) * 100) / 100
                      : null,
                  ),
                ],
              ],
            )}
            <h2>{t('Chi phí theo người (USD/tháng)', 'Cost by person (USD/month)')}</h2>
            {showTable(
              [
                t('Nhân sự', 'Person'),
                t('Nguồn', 'Source'),
                t('Lương offer đề xuất', 'Proposed salary'),
                t('Lương offer được duyệt', 'Approved salary'),
                t('Chi phí mỗi người / tháng', 'Monthly cost per head'),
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
                      ? input('high', t('Lương offer được duyệt', 'Approved salary'), high, +v.approvedLow || 1)
                      : usd(row?.high ?? j.budget),
                  internal && cpo
                    ? input('cost', t('Chi phí mỗi người / tháng', 'Monthly cost per head'), cost, 0.01)
                    : usd(row ? row.cost || null : internal ? j.internalCost || j.cost : j.cost),
                ];
              }),
              true,
            )}
            <h2>{t('Hiệu quả tài chính', 'Financial outcome')}</h2>
            {showTable(
              [t('Chỉ tiêu', 'Metric'), t('Tháng đủ công', 'Full month'), t('Cả kỳ', 'Full term')],
              [
                [t('Doanh thu', 'Revenue'), usd(f.revenue), usd(x.revenue)],
                [t('Tổng chi', 'Total cost'), usd(f.total), usd(x.total)],
                [t('Lợi nhuận gộp', 'Gross profit'), usd(f.profit), usd(x.result)],
                [t('Biên lợi nhuận dự kiến', 'Projected margin'), pc(f.margin), pc(x.margin)],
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
                [t('Giá bán cần đạt / tháng', 'Required client rate / month'), usd(x.rate)],
              ],
            )}
            {cpo ? (
              <div className="finActions">
                {unpriced ? (
                  <div className="finWarning" role="alert">
                    {l.tr('Enter the client rate and salary before approving.')}
                  </div>
                ) : below ? (
                  <div className="finWarning" role="status">
                    {t(
                      `Biên ${pc(gm)} thấp hơn ${pc(x.targetGM)}, cần CEO duyệt`,
                      `Margin ${pc(gm)} is below ${pc(x.targetGM)}, CEO approval required`,
                    )}
                  </div>
                ) : (
                  check('escalate', t('Trình CEO duyệt', 'Escalate to CEO'))
                )}
                {f.pool > 0 &&
                  check('fallback', l.tr('Allow external sourcing if Talent Pool falls through'))}
                {!!notices.length && <div className="finWarning">{notices.join(', ')}</div>}
                {field('cpoNote', t('Lý do của CPO', 'CPO reason'), 'area', {
                  required: v.escalate || x.margin == null || below,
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
          </>
        )}
      </article>
    </>
  );
}
