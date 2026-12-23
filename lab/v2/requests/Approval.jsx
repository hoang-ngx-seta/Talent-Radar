import {Teams} from '../Governance.jsx';
import { executiveReview } from '../workflow.js';
import React from 'react';
import { useFilterTypes } from '../filters.jsx';
import { date, dueLabel } from '../model.js';
import { proposal, reasons, scenario, sourceCost } from '../decision.js';
import { price } from '../approvalFinance.js';
import { initialValues } from './submission.js';
import { financials } from '../evaluation.js';
import { targetGM } from '../approvalFinance.js';
import { usd } from './DecisionParts.jsx';

export const requestType = (j, t) =>
  j.offer
    ? 'Offer'
    : j.amendment
      ? Object.hasOwn(j.amendment.changes || {}, 'monthly')
        ? t('Đổi giá', 'Rate change')
        : t('Thay đổi yêu cầu', 'Request change')
      : j.changeSource
        ? t('Đổi nguồn', 'Source change')
        : j.parent
          ? t('Phần còn lại', 'Remaining positions')
          : t('Tuyển mới', 'New request');

export function ApprovalList({ d, Table, l }) {
  const { tr, locale } = l;
  const t = (vi, en) => (l.lang === 'vi' ? vi : en);
  const [filter, set] = React.useState('');
  const drop = (k) => () => d.route[k] && d.filt(k, null);
  const bar = useFilterTypes('approvalList', d.role, [
    { key: 'skill', label: 'Skills', clear: drop('skill') },
    { key: 'filter', label: 'Request type', clear: () => set('') },
    { key: 'project', label: 'Project', on: false, clear: drop('project') },
  ]);
  const floor = targetGM(d.db);
  const all = [
    ...d.pending.map((j) => {
      const extra = !!(j.amendment || j.changeSource);
      // Same starting numbers as the decision screen, so both show one margin.
      const values = !extra && j.workflow && j.gate === 'CPO' ? initialValues(d, j) : null;
      const x = values ? proposal(j, { ...values, ...price(d.db, j, values) }) : j;
      // A pending change is listed with the numbers it would lead to.
      const rate = j.amendment?.changes?.monthly ?? j.monthly;
      const pay = j.changeSource?.high ?? (j.budget || j.high);
      const f = scenario({ ...x, monthly: extra ? rate : x.monthly });
      const margin = j.changeSource
        ? rate > 0
          ? (100 * (rate - (j.changeSource.cost || sourceCost(d.db, j.changeSource)))) / rate
          : null
        : extra
          ? f.margin
          : (financials(x, f).margin ?? f.margin);
      const risks = [];
      if (margin != null && margin + 1e-9 < floor)
        risks.push(t(`Biên dưới ${floor}%`, `Margin below ${floor}%`));
      if (!extra) {
        if (!j.monthly) risks.push(t('Thiếu giá bán', 'Missing rate'));
        else if (margin == null) risks.push(t('Thiếu chi phí nội bộ', 'Missing internal cost'));
        if (reasons(d.db, x).includes('Requested by CPO'))
          risks.push(t('CPO chủ động trình', 'Sent up by the CPO'));
        if (j.status === 'Unbudgeted') risks.push(tr('Unbudgeted'));
        if (j.holdUntil && j.holdUntil < Date.now())
          risks.push(t('Hết hạn giữ người', 'Hold expired'));
        if (j.due && j.due < date()) risks.push(t('Đã quá ngày cần người', 'Past due'));
      }
      return { id: j.id, j, extra, margin, risks, count: f.count, rate, pay };
    }),
    ...d.offersPending.map((c) => {
      const j = d.db.jobs.find((x) => x.id === c.job) || {};
      const margin = c.offer.margin ?? null;
      return {
        id: c.id,
        offer: c,
        j: { ...j, id: c.id, title: c.name + ', ' + j.title, offer: c.offer },
        extra: true,
        margin,
        risks:
          margin != null && margin < floor
            ? [t(`Biên dưới ${floor}%`, `Margin below ${floor}%`)]
            : [],
        count: 1,
        rate: j.monthly,
        pay: c.offer.salary,
      };
    }),
  ];
  const rows = all
    .filter(
      ({ j, risks, extra }) =>
        d.search(j.client, j.title, j.skills, j.requesterName, j.id, j.owner) &&
        (!d.route.skill || j.skills?.includes(d.route.skill)) &&
        (!d.route.project || j.client === d.route.project) &&
        (!filter ||
          (filter === 'risk'
            ? risks.length
            : filter === 'extra'
              ? extra
              : !extra && j.due <= date(14))),
    )
    .sort((a, b) => (a.j.due || '9999').localeCompare(b.j.due || '9999'));
  const money = d.access.field('margin') && d.access.field('budget') && d.access.field('rate');
  // What this approver already decided, newest first.
  const order = ['Hiring Manager', 'TA Manager', 'CPO', 'CEO'];
  const done = d.jobs
    .flatMap((j) => (j.history || []).map((h, i) => ({ j, h, key: j.id + '/' + i })))
    .filter(({ h }) => h.role === d.role && !h.assignment && !h.action)
    .map(({ j, h, key }) => ({
      j,
      key,
      time: h.time,
      reason: h.reason,
      what:
        h.gate === 'Approved'
          ? t('Đã duyệt', 'Approved')
          : h.gate === 'Declined'
            ? t('Từ chối', 'Declined')
            : order.indexOf(h.gate) < order.indexOf(h.role)
              ? t('Trả về ', 'Returned to ') +
                (h.gate === 'TA Manager' ? 'TAM' : h.gate === 'Hiring Manager' ? 'HM' : h.gate)
              : t('Trình ', 'Sent to ') + h.gate,
    }))
    .filter((x) => d.search(x.j.client, x.j.title))
    .sort((a, b) => String(b.time || '').localeCompare(String(a.time || '')));
  return (
    <section className="panel tablepanel">
      {d.access?.can('exception') && <Teams d={d}/>}
      <div className="tools">
        {d.query('Find a position or account')}
        {bar.has('skill') &&
          d.select('skill', 'All skills', [...new Set(d.pending.flatMap((j) => j.skills))])}
        {bar.has('project') &&
          d.select(
            'project',
            'All projects',
            [...new Set(all.map((x) => x.j.client).filter(Boolean))].sort(),
          )}
        {bar.has('filter') && (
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
            <option value="extra">
              {t('Offer và thay đổi sau duyệt', 'Offers and later changes')}
            </option>
            <option value="done">{t('Đã xử lý', 'Decided')}</option>
          </select>
        )}
        <button
          onClick={() => {
            set('');
            d.go({ q: null, skill: null, filter: null, project: null }, true);
          }}
        >
          {tr('Reset')}
        </button>
        {bar.chooser}
      </div>
      {filter === 'done' ? (
        <Table
          head={[
            tr('Position'),
            tr('Project'),
            t('Quyết định', 'Decision'),
            t('Ngày', 'Date'),
            t('Lý do', 'Reason'),
          ]}
          rows={done.map((x) => [
            x.key,
            <strong>{x.j.title}</strong>,
            x.j.client,
            x.what,
            l.day(x.time),
            x.reason || '—',
          ])}
          open={(key) => d.open('job', done.find((x) => x.key === key).j.id)}
          empty={t('Bạn chưa xử lý yêu cầu nào.', 'You have not decided any request yet.')}
        />
      ) : (
        <Table
          head={[
            tr('Position'),
            tr('Project'),
            t('Loại', 'Type'),
            t('Cần trước', 'Required by'),
            t('Số người', 'Headcount'),
            ...(money
              ? [
                  t('Giá bán / tháng', 'Rate / month'),
                  t('Lương tối đa', 'Maximum salary'),
                  t('Biên', 'Margin'),
                ]
              : []),
            t('Cảnh báo', 'Warnings'),
          ]}
          rows={rows.map(({ id, j, margin, risks, count, rate, pay }) => [
            id,
            <strong>{j.title}</strong>,
            j.client,
            requestType(j, t),
            dueLabel(j.due),
            count,
            ...(money
              ? [
                  usd(rate || null),
                  usd(pay || null),
                  margin == null
                    ? '—'
                    : margin.toLocaleString(locale, { maximumFractionDigits: 1 }) + '%',
                ]
              : []),
            risks.length ? <span className="tag pending">{risks.join(', ')}</span> : '—',
          ])}
          open={(id) => d.open(rows.find((x) => x.id === id)?.offer ? 'candidate' : 'job', id)}
          empty={
            all.length ? 'No results for these filters.' : 'No requests awaiting your approval.'
          }
        />
      )}
    </section>
  );
}

export function ExecutiveMonitor({ d, l }) {
  const t = (vi, en) => (l.lang === 'vi' ? vi : en);
  const { tr } = l;
  return (
    <>
      {' '}
      {d.access?.can('exception') && (
        <details className="flow">
          <summary>{t('CEO theo dõi từ TAM đến CPO', 'CEO monitoring from TA to CPO')}</summary>
          {d.jobs
            .filter(
              (j) =>
                j.workflow &&
                ['TA Manager', 'CPO','CEO', 'Approved'].includes(j.gate) &&
                d.search(j.title, j.client),
            )
            .map((j) => (
              <form
                key={j.id}
                className="row"
                onSubmit={(e) => {
                  e.preventDefault();
                  const reason = new FormData(e.currentTarget).get('reason');
                  const action = e.nativeEvent.submitter.value; const recipient=new FormData(e.currentTarget).get('recipient');
                  d.write(
                    'CEO',
                    (db) => executiveReview(db, j.id, action, reason, d.access,recipient),
                    () => {},
                  );
                }}
              >
                {j.gate==='CEO'?<span>{j.title} / {j.client}</span>:<button type="button" className="link" onClick={() => d.open('job', j.id)}>
                  {j.title} / {j.client}
                </button>}
                {j.questions?.map(q=><small key={q.id}>{q.recipient} / {q.reason} / {q.answer?.text||'…'}</small>)}
                <span>
                  {tr(j.gate)} {j.ceoMessage?.reason}
                </span>
                <input
                  required
                  name="reason"
                  aria-label={tr('Reason')}
                  placeholder={tr('Reason')}
                />
                <select name="recipient" aria-label={t('Người nhận','Recipient')}><option>HM</option><option>TAM</option><option>CPO</option></select><button value="question">{t('Hỏi thêm','Ask')}</button>
                {j.reviewHold && j.resubmitted?.time >= j.reviewHold.time && (
                  <button value="resume">{t('Cho phép tiếp tục', 'Resume commitments')}</button>
                )}
                <button value="review">{t('Yêu cầu CPO xem lại', 'Request CPO review')}</button>
              </form>
            ))}
        </details>
      )}
    </>
  );
}
