import './ceo-monitor.css';
import {useColumnSort} from '../HiringTools.jsx';
import { useLanguage } from '../i18n.js';
import {Teams} from '../Governance.jsx';
import { executiveReview } from '../workflow.js';
import React from 'react';
import { useFilterTypes } from '../filters.jsx';
import { date, dueLabel } from '../model.js';
import { proposal, reasons, requestApproval, scenario, sourceCost } from '../decision.js';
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
        if (x.status === 'Unbudgeted') risks.push(tr('Unbudgeted'));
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
  const doneHead = [
            tr('Position'),
            tr('Project'),
            t('Quyết định', 'Decision'),
            t('Ngày', 'Date'),
            t('Lý do', 'Reason'),
          ];
  const queueHead = [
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
          ];
  const historySort = useColumnSort(done,(x,k)=>[x.j.title,x.j.client,x.what,x.time,x.reason][doneHead.indexOf(k)]);
  const queueSort = useColumnSort(rows,(x,k)=>[x.j.title,x.j.client,requestType(x.j,t),x.j.due,x.count,
    ...(money?[x.rate,x.pay,x.margin]:[]),x.risks.join(', ')][queueHead.indexOf(k)]);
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
          head={doneHead} sorting={historySort}
          rows={historySort.sorted.map((x) => [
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
          head={queueHead} sorting={queueSort}
          rows={queueSort.sorted.map(({ id, j, margin, risks, count, rate, pay }) => [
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

const canMonitor = (d, j) =>
  j.workflow && d.access.includesJob(j) && d.access.forJob(j).can('exception');

const monitored = (d) => {
  const pending = new Set(d.pending.map(j => j.id));
  return d.jobs.filter(j => ['TA Manager', 'CPO', 'Approved'].includes(j.gate) && !pending.has(j.id) && canMonitor(d, j));
};

// On the CEO's own queue the two other views are links in the queue header, not a bar above it.
export function MonitorLinks({ d, t }) {
  if (d.role !== 'CEO' || d.live) return null;
  return <span className="monitorLinks">
    <button type="button" className="link" onClick={() => d.nav('approvals', {section:'monitor'})}>
      {t('Theo dõi', 'Monitoring')} ({monitored(d).length})
    </button>
    <button type="button" className="link" onClick={() => d.nav('approvals', {section:'decisions'})}>
      {t('Lịch sử quyết định', 'Decision history')}
    </button>
  </span>;
}

export function ExecutiveMonitor({ d, l }) {
  const t = (vi, en) => (l.lang === 'vi' ? vi : en);
  const status = {
    'TA Manager': t('Chờ TAM xử lý', 'Pending TAM review'),
    CPO: t('Chờ CPO duyệt', 'Pending CPO approval'),
    Approved: t('Đã duyệt', 'Approved'),
  };
  const jobs = monitored(d);
  const section = d.route.section;
  if (!section) return null;
  const headings = [t('Vị trí', 'Position'), t('Khách hàng', 'Client'), t('Số lượng', 'Headcount'),
    'GM', 'DM', t('Trạng thái', 'Status')];
  const percent = new Intl.NumberFormat(l.lang === 'vi' ? 'vi-VN' : 'en-US', { maximumFractionDigits: 2 });
  const margin = n => Number.isFinite(n) ? percent.format(n) + '%' : '—';
  const rows = jobs.filter(j => d.search(j.title, j.client));
  return <div className="ceoMonitor">
    <nav className="radarLine radarNav">
      <button aria-pressed={!section} onClick={() => d.nav('approvals')}>
        {t('Chờ tôi duyệt', 'Awaiting my approval')} ({d.pending.length + d.offersPending.length})
      </button>
      <button aria-pressed={section === 'monitor'} onClick={() => d.nav('approvals', {section:'monitor'})}>
        {t('Theo dõi', 'Monitoring')} ({jobs.length})
      </button>
      <button className="link" aria-pressed={section === 'decisions'} onClick={() => d.nav('approvals', {section:'decisions'})}>
        {t('Lịch sử quyết định', 'Decision history')}
      </button>
    </nav>
    {section === 'monitor' && <>
      {d.query('Find a position or account')}
      {rows.length ? <table aria-label={t('Theo dõi tuyển dụng', 'Recruitment monitoring')}>
        <thead><tr>{headings.map(h => <th scope="col" key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.map(j => {
          const grant = d.access.forJob(j);
          const visible = ['margin','budget','rate'].every(k => grant.field(k) > 0);
          const { gm, dm } = visible ? requestApproval(d.db, j) : {};
          const open = () => d.open('job', j.id);
          return <tr key={j.id} onClick={open}>
            <td><button type="button" className="link" onClick={e => {e.stopPropagation(); open();}}>{j.title}</button></td>
            {[j.client, j.qty, margin(gm), margin(dm), status[j.gate]].map((value, i) =>
              <td key={headings[i+1]} data-label={headings[i+1]}>{value ?? '—'}</td>)}
          </tr>;
        })}</tbody>
      </table> : <p>{jobs.length ? t('Không tìm thấy yêu cầu phù hợp.', 'No matching requests.')
        : t('Chưa có yêu cầu để theo dõi.', 'No requests to monitor.')}</p>}
    </>}
  </div>;
}

export function ExecutiveDiscussion({ d, j }) {
  const { lang } = useLanguage();
  const t = (vi, en) => lang === 'vi' ? vi : en;
  const [recipient, sendTo] = React.useState('HM');
  const [question, type] = React.useState('');
  if (!canMonitor(d, j)) return null;
  const send = () => d.write('CEO',
    db => executiveReview(db, j.id, 'question', question, d.access, recipient),
    () => type(''));
  return <details className="ceoDiscussion">
    <summary>{t('Trao đổi', 'Discussion')} ({j.questions?.length || 0})</summary>
    {j.questions?.map(q => <div key={q.id}>
      <p><strong>CEO → {q.recipient}</strong> · {q.reason}</p>
      <p>{q.answer?.text || t('Chờ trả lời', 'Awaiting reply')}</p>
    </div>)}
    <label>{t('Người nhận', 'Recipient')}
      <select value={recipient} onChange={e => sendTo(e.target.value)}>
        <option>HM</option><option>TAM</option><option>CPO</option>
      </select>
    </label>
    <label>{t('Câu hỏi', 'Question')}
      <textarea rows={2} value={question} onChange={e => type(e.target.value)}/>
    </label>
    <button type="button" disabled={!question.trim()} onClick={send}>{t('Gửi câu hỏi', 'Send question')}</button>
  </details>;
}
