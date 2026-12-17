import React from 'react';
import { date } from '../model.js';
import { scenario } from '../decision.js';
import { financials } from '../evaluation.js';
export const usd = (n) =>
  n == null || !Number.isFinite(+n)
    ? '—'
    : (n < 0 ? '−$' : '$') + Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: 2 });
import './approval.css';

export function Alignment({ j, db, staff, pool, f, draft, cpo, t, l, flags }) {
  const names = (ids, people) =>
    ids?.map((id) => people.find((p) => p.id === id)?.name || l.tr('Unavailable')).join(', ') ||
    '—';
  const people = [...staff, ...db.people];
  const hm = j.hmInternal || [],
    talent = j.hmTalent || [],
    other = j.qty - hm.length - talent.length;
  const range = (lo, hi) => (lo && hi ? usd(lo) + ' – ' + usd(hi) : '—');
  const rows = [
    [
      'HM',
      j.qty,
      names(hm, people),
      names(talent, pool),
      other && !j.external ? t('Chưa chọn nguồn', 'Undecided') : other,
      '—',
      usd(j.hmRate),
    ],
    [
      'TA Manager',
      j.qty,
      names(j.selected, people),
      names(j.talentIds, pool),
      j.qty - j.selected.length - (j.talentIds?.length || 0),
      range(j.low, j.high),
      '—',
    ],
    [
      'CPO',
      cpo ? f.count : j.funded,
      names(j.selected, people),
      names(j.talentIds?.slice(0, (cpo ? f.count : j.funded) - f.internal), pool),
      Math.max(0, (cpo ? f.count : j.funded) - f.internal - (j.talentIds?.length || 0)),
      range(draft.approvedLow, draft.budget),
      usd(draft.monthly),
    ],
  ];
  const columns = [
    t('Người đề xuất', 'Proposed by'),
    t('Số người', 'Seats'),
    t('Nội bộ', 'Internal'),
    'Talent Pool',
    t('Tìm mới', 'New search'),
    t('Lương tháng', 'Monthly salary'),
    t('Giá bán mỗi người', 'Rate per person'),
  ];
  const reasons = cpo ? flags : j.exceptions || [];
  const payExceptions = (j.talentIds || [])
    .slice(0, f.pool)
    .filter(
      (id) =>
        j.poolPay?.[id] && (j.poolPay[id] < draft.approvedLow || j.poolPay[id] > draft.budget),
    );
  return (
    <section className="widePanel alignment">
      <h2>{t('Đối chiếu đề xuất', 'Proposal comparison')}</h2>
      <div className="sheet">
        <table aria-label={t('Đối chiếu đề xuất', 'Proposal comparison')}>
          <thead>
            <tr>
              {columns.map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([role, ...cells]) => (
              <tr key={role}>
                <th scope="row">{role}</th>
                {cells.map((x, i) => (
                  <td key={i} data-label={columns[i + 1]}>
                    {x}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <details className="metricHelp">
        <summary>{t('Đơn vị và điều kiện', 'Units and terms')}</summary>
        <p>{t(
          'Lương và giá bán tính bằng USD/người/tháng. Ứng viên Talent Pool vẫn cần đồng ý nhận việc.',
          'Pay and rates are in USD per person per month. Talent Pool candidates still need to accept an offer.',
        )}</p>
      </details>
      {payExceptions.length > 0 && (
        <p className="taLate">
          {t('Lương TA đề xuất nằm ngoài khoảng CPO duyệt cho ', 'TA pay outside CPO range for ')}
          {names(payExceptions, pool)}.{' '}
          {t('Offer phải theo khoảng đã duyệt.', 'Offers must follow the approved range.')}
        </p>
      )}
      <div className="routeNote">
        <strong>
          {reasons.length
            ? t('Lý do trình CEO', 'Reasons for CEO review')
            : cpo
              ? t('CPO có thể duyệt trực tiếp', 'Within CPO authority')
              : t('CPO trình duyệt', 'Submitted by CPO')}
        </strong>
        {reasons.length > 0 && (
          <ul>
            {reasons.map((r) => (
              <li key={r}>{l.tr(r)}</li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

export function Outlook({ f, draft, t, l, cpo, patch, db }) {
  const x = financials(draft, f);
  const pct = (n) =>
    n == null ? '—' : n.toLocaleString(l.locale, { maximumFractionDigits: 2 }) + '%';
  const months = (n) => Number(n).toLocaleString(l.locale, { maximumFractionDigits: 2 });
  const charge = +draft.months,
    allocation = +draft.allocationMonths || charge;
  const estimate = Math.ceil((draft.budget * (100 + Number(db.rules?.overhead ?? 20))) / 100);
  const show = (n) => <strong className={n < 0 ? 'loss' : ''}>{usd(n)}</strong>;
  const rows = [
    [t('Doanh thu', 'Revenue'), usd(f.revenue), usd(x.revenue)],
    [t('Chi phí', 'Cost'), usd(f.total), usd(x.total)],
    [t('Lợi nhuận gộp', 'Gross profit'), show(f.profit), show(x.result)],
    [t('Biên lợi nhuận gộp', 'Gross margin'), pct(f.margin), pct(x.margin)],
  ];
  const low = (f.margin != null && f.margin < 35) || (x.margin != null && x.margin < 35);
  return (
    <div className="termView">
      {cpo && f.outside > 0 && estimate > 0 && (
        <div className="costHint">
          <span>
            {t('Trần lương cộng phụ phí', 'Salary cap plus overhead')} ({db.rules?.overhead ?? 20}%)
          </span>
          <button type="button" onClick={() => patch({ cost: String(estimate) })}>
            {t('Dùng ', 'Use ')}
            {usd(estimate)}
          </button>
        </div>
      )}
      {f.internal > 0 && f.outside > 0 && !draft.internalCost && (
        <p>
          {t(
            'Chưa có chi phí riêng cho nhân sự nội bộ nên tạm tính theo chi phí của một nhân viên mới.',
            'Until you enter a separate cost for internal staff, the estimate uses the cost per new hire.',
          )}
        </p>
      )}
      <div className="sheet">
        <table aria-label={t('Hiệu quả cả kỳ', 'Term economics')}>
          <thead>
            <tr>
              <th>USD</th>
              <th>{t('Mỗi tháng', 'Monthly')}</th>
              <th>{t('Cả kỳ', 'Full term')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, m, total]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                <td>{m}</td>
                <td>{total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {x.total != null && (
        <p>
          {l.tr('Cost over term')} = {usd(f.total)} × {months(allocation)}{' '}
          {t('tháng phân bổ', 'allocated months')}
        </p>
      )}
      <p>
        {!x.total && allocation > 0
          ? t('Phân bổ ', 'Allocated for ') + months(allocation) + t(' tháng.', ' months.') + ' '
          : ''}
        {charge > 0
          ? t('Tính phí ', 'Billed for ') + months(charge) + t(' tháng.', ' months.')
          : t(
              'Thiếu thời gian tính phí để dự báo cả kỳ.',
              'Billing duration is needed for the full forecast.',
            )}
      </p>
      {!f.revenue && (
        <p className="risk">
          {t(
            'Chưa có giá bán nên chưa thể tính lãi và biên lợi nhuận.',
            'Selling rate missing. Profit and margin are unknown.',
          )}
        </p>
      )}
      {low && (
        <p className="risk">
          {x.result < 0
            ? t('Dự kiến lỗ cả kỳ ', 'Projected loss over the term ') + usd(-x.result)
            : x.margin != null && x.margin < 35
              ? t('Biên cả kỳ dưới 35%.', 'Term margin is below 35%.')
              : t('Biên tháng dưới 35%.', 'Monthly margin is below 35%.')}
        </p>
      )}
      {x.breakEven != null && (
        <dl>
          <dt>{t('Giá hòa vốn', 'Break-even rate')}</dt>
          <dd>{usd(x.breakEven)}</dd>
          <dt>{t('Giá đạt biên 35%', 'Rate for 35% margin')}</dt>
          <dd>{usd(x.target)}</dd>
        </dl>
      )}
      {x.breakEven != null && (
        <small>
          {t(
            'Giá bán dựa trên chi phí cả kỳ, quy đổi theo từng người và từng tháng tính phí.',
            'Per person per billed month, based on full-term cost.',
          )}
        </small>
      )}
      {x.balance < 0 && (
        <p className="risk">
          {t('Vượt ngân sách tháng ', 'Monthly budget exceeded by ')}
          {usd(-x.balance)}
        </p>
      )}
      {x.delay != null && (
        <p>
          {t('Nếu trễ ', 'If delayed by ')}
          {draft.delayDays}
          {t(' ngày làm việc, doanh thu có rủi ro giảm ', ' working days, revenue at risk is ')}
          {usd(x.delay)}. {t('Chưa trừ vào dự báo.', 'Excluded from forecast.')}
        </p>
      )}
    </div>
  );
}

export function ApprovalList({ d, Table, l }) {
  const { tr, locale } = l;
  const t = (vi, en) => (l.lang === 'vi' ? vi : en);
  const [filter, set] = React.useState('');
  const rows = d.pending
    .map((j) => {
      const extra = j.amendment || j.changeSource;
      const amount = extra ? null : scenario(j);
      const term = amount && financials(j, amount);
      const status = j.amendment
        ? tr('Request changes')
        : j.changeSource
          ? tr('Switch to external sourcing')
          : j.parent && j.gate === 'CPO'
            ? t('Duyệt phần còn lại', 'Remaining seats')
            : j.gate === 'CPO' && j.history?.findLast((e) => !e.assignment)?.role === 'CEO'
              ? t('CEO trả về', 'Returned by CEO')
              : j.gate === 'CEO'
                ? t('Quyết định cuối', 'Final decision')
                : t('Thẩm định ngân sách', 'Budget review');
      const risks = [];
      if (!extra) {
        if (!j.monthly) risks.push(t('Thiếu giá bán', 'Missing rate'));
        if (term.result < 0) risks.push(t('Lỗ cả kỳ', 'Term loss'));
        if (term.balance < 0) risks.push(t('Vượt ngân sách', 'Over budget'));
        if (j.status === 'Unbudgeted') risks.push(tr('Unbudgeted'));
        if (j.holdUntil && j.holdUntil < Date.now())
          risks.push(t('Hết hạn giữ người', 'Hold expired'));
        if (j.due && j.due < date()) risks.push(t('Đã quá ngày cần người', 'Past due'));
      }
      return { j, amount, term, status, risks, extra };
    })
    .filter(
      ({ j, risks, extra }) =>
        d.search(j.client, j.title, j.skills, j.requesterName, j.id, j.owner) &&
        (!d.route.skill || j.skills.includes(d.route.skill)) &&
        (!filter ||
          (filter === 'risk'
            ? risks.length
            : filter === 'extra'
              ? extra
              : !extra && j.due <= date(14))),
    )
    .sort((a, b) => (a.j.due || '9999').localeCompare(b.j.due || '9999'));
  const money = d.access.field('margin') && d.access.field('budget') && d.access.field('rate');
  return (
    <section className="panel tablepanel">
      <div className="tools">
        {d.query('Find a position or account')}
        {d.select('skill', 'All skills', [...new Set(d.pending.flatMap((j) => j.skills))])}
        <select
          aria-label={t('Lọc yêu cầu', 'Filter requests')}
          value={filter}
          onChange={(e) => set(e.target.value)}
        >
          <option value="">{tr('All requests')}</option>
          <option value="risk">{t('Có cảnh báo', 'With warnings')}</option>
          <option value="due">
            {t('Cần trong 14 ngày hoặc đã trễ', 'Due within 14 days or overdue')}
          </option>
          <option value="extra">{t('Điều chỉnh sau duyệt', 'Post-approval changes')}</option>
        </select>
        <button
          onClick={() => {
            set('');
            d.go({ q: null, skill: null, filter: null }, true);
          }}
        >
          {tr('Reset')}
        </button>
      </div>
      <Table
        head={[
          tr('Position'),
          t('Ngày cần người', 'Required by'),
          t('Số người', 'Seats'),
          t('Lương TA đề xuất', 'TA salary range'),
          ...(money
            ? [
                t('Chi phí tháng', 'Monthly cost'),
                t('Biên tháng', 'Monthly margin'),
                t('Lãi cả kỳ', 'Term profit'),
              ]
            : []),
          t('Cần xử lý', 'Review'),
        ]}
        rows={rows.map(({ j, amount, term, risks, status, extra }) => [
          j.id,
          <>
            <strong>{j.title}</strong>
            <small>{j.client}</small>
          </>,
          j.due ? new Date(j.due + 'T12:00').toLocaleDateString(locale) : '—',
          extra ? '—' : amount.count + '/' + j.qty,
          !extra && j.low && j.high ? usd(j.low) + ' – ' + usd(j.high) : '—',
          ...(money
            ? [
                usd(amount?.total),
                amount?.margin == null
                  ? '—'
                  : amount.margin.toLocaleString(locale, { maximumFractionDigits: 1 }) + '%',
                usd(term?.result),
              ]
            : []),
          <>
            {status}
            {risks.map((x) => (
              <small key={x} className="taLate">
                {x}
              </small>
            ))}
          </>,
        ])}
        open={(id) => d.open('job', id)}
        empty={
          d.pending.length ? 'No results for these filters.' : 'No requests awaiting your approval.'
        }
      />
    </section>
  );
}
