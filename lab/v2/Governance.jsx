import {hiringGroups} from './hiringGroups.js';
import {hiringLimit,groupLabel} from './hiringLimits.js';
import './followUps.css';
import { contractDecision, contractStates } from './poPolicy.js';
import React, { useState } from 'react';
import { portfolio, expiry, extendApproval, moveSaving } from './commitments.js';
import { answerQuestion, profileKey, pendingInternal } from './workflow.js';
import { settleOffer, date, receiveHire } from './model.js';
import { useLanguage } from './i18n.js';
import {
  demandSummary,
  fulfillment,
  importMarket,
  marketAction,
  marketAge,
  reviewTeam,
  teamTotals,
} from './governance.js';

function useText() {
  const { lang } = useLanguage();
  return (vi, en) => (lang === 'vi' ? vi : en);
}
export function Coverage({ d }) {
  const t = useText(),
    [day, setDay] = useState(date()),
    [skill, setSkill] = useState('');
  if (
    d.live ||
    !(
      d.access.can('exception') ||
      d.access.can('budget') ||
      d.access.can('ta') ||
      d.access.can('assign')
    )
  )
    return null;
  const s = demandSummary(d.db, day, skill);
  const b = portfolio(d.db, date());
  return (
    <details className="panel flow">
      <summary>{t('Nhu cầu và nguồn lực theo ngày', 'Daily demand and supply')}</summary>
      <div className="row">
        <label>
          {t('Ngày', 'Date')}
          <input type="date" value={day} onChange={(e) => setDay(e.target.value || date())} />
        </label>
        <label>
          {t('Kỹ năng', 'Skill')}
          <input list="forecast-skills" value={skill} onChange={(e) => setSkill(e.target.value)} />
        </label>
        <datalist id="forecast-skills">
          {[...new Set(d.jobs.flatMap((j) => j.skills || []))].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </datalist>
      </div>
      <table>
        <tbody>
          {[
            [t('Nhu cầu còn thiếu tối đa', 'Maximum open demand'), s.max],
            [t('Nhu cầu theo xác suất', 'Weighted open demand'), s.expected],
            [t('Đã phân bổ theo lịch', 'Scheduled capacity'), s.scheduled],
            [t('Tạm giữ nội bộ', 'Internal holds'), s.held],
            [t('Khả dụng theo kỹ năng', 'Available by skill'), s.free],
          ].map(([key, value]) => (
            <tr key={key}>
              <th>{key}</th>
              <td>{value.toFixed(2)} FTE</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        {t(
          'Ứng viên đang phỏng vấn hoặc ở bước Offer',
          'Distinct candidates in interview or offer',
        )}{' '}
        / {s.candidates}
      </p>
      {d.access.field('budget') > 0 && (
        <>
          <h4>
            {t(
              'Lương tuyển ngoài trong phạm vi xem hôm nay (USD/tháng)',
              'External payroll in view today (USD/month)',
            )}
          </h4>
          <p>
            {t('Ngân sách còn dành cho tuyển dụng', 'Open positions')} {b.base} / {t('Đã cam kết', 'Committed')}{' '}
            {b.committed} / {t('Giữ khi thương lượng', 'Negotiation holds')} {b.held} /{' '}
            {t('Giữ dự phòng', 'Reserved')} {b.reserved} / {t('Có điều kiện', 'Conditional')}{' '}
            {b.conditional}
          </p>
          <p>
            {t('Thưởng một lần', 'One-time bonuses')} {b.bonus} USD / {t('Đang giữ', 'Held')}{' '}
            {b.bonusHeld} USD
          </p>
        </>
      )}
      <small>
        {t(
          'Dự báo theo kế hoạch. Finance đối soát giờ thực tế riêng.',
          'Planned capacity. Finance reconciles actual hours separately.',
        )}
      </small>
    </details>
  );
}
export function HiringMilestones({ d }) {
  const t = useText();
  return (
    <details className="panel flow">
      <summary>{t('Tiến độ đáp ứng theo vị trí', 'Position fulfillment')}</summary>
      <table>
        <thead>
          <tr>
            {[
              t('Vị trí', 'Position'),
              t('Đã nhận Offer', 'Accepted'),
              t('Đã gia nhập', 'Joined'),
              t('Đã đáp ứng', 'Fulfilled'),
              t('Qua thử việc', 'Passed probation'),
            ].map((x) => (
              <th key={x}>{x}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {d.jobs
            .filter((j) => j.gate === 'Approved')
            .map((j) => {
              const x = fulfillment(d.db, j);
              return (
                <tr key={j.id}>
                  <td>{j.title}</td>
                  <td>{x.secured}</td>
                  <td>{x.joined}</td>
                  <td>
                    {x.fulfilled}/{j.qty}
                  </td>
                  <td>{x.passed || '—'}</td>
                </tr>
              );
            })}
        </tbody>
      </table>
    </details>
  );
}
export function Market({ d }) {
  const t = useText(),
    a = d.access;
  if (d.live || !(a.can('budget') || a.can('ta') || a.has('ta_manager'))) return null;
  const act = (cmd) =>
    d.write(
      t('Dữ liệu thị trường', 'Market data'),
      (db) => marketAction(db, a, cmd),
      () => {},
    );
  const submit = (type) => (e) => {
    e.preventDefault();
    act({ ...Object.fromEntries(new FormData(e.currentTarget)), type });
  };
  return (
    <details className="panel flow">
      <summary>{t('Nguồn dữ liệu thị trường', 'Market data sources')}</summary>
      {a.can('budget') && (
        <form className="row" onSubmit={submit('source')}>
          <label>
            {t('Nguồn được phép sử dụng', 'Authorized provider')}
            <input name="source" required />
          </label>
          <button>{t('Thêm nguồn', 'Add provider')}</button>
        </form>
      )}
      <p>
        {d.db.marketSources?.join(', ') ||
          t('Chưa có nguồn chính thức.', 'No authorized source yet.')}
      </p>
      {(a.can('ta') || a.has('ta_manager')) && d.db.marketSources?.length > 0 && (
        <form className="flow" onSubmit={submit('submit')}>
          <label>
            {t('Nguồn', 'Provider')}
            <select name="source">
              {d.db.marketSources.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <div className="row">
            {Object.entries({
              title: t('Chức danh', 'Job title'),
              grade: t('Cấp bậc', 'Grade'),
              city: t('Địa điểm', 'City'),
              survey: t('Ngày khảo sát', 'Survey date'),
              n: t('Số mẫu', 'Sample size'),
              low: 'P25',
              median: 'P50',
              high: 'P75',
            }).map(([k, name]) => (
              <label key={k}>
                {name}
                <input
                  name={k}
                  type={
                    k === 'survey'
                      ? 'date'
                      : ['title', 'grade', 'city'].includes(k)
                        ? 'text'
                        : 'number'
                  }
                  required
                />
              </label>
            ))}
          </div>
          <small>
            {t(
              'Lương gross theo tháng, USD. Tối thiểu 3 mẫu.',
              'Gross monthly USD, at least three observations.',
            )}
          </small>
          <button>{t('Gửi HR kiểm tra', 'Submit to HR')}</button>
        </form>
      )}
      {(a.can('ta') || a.has('ta_manager')) && !!d.db.marketSources?.length && (
        <details>
          <summary>{t('Nhập nhiều dòng từ bảng tính', 'Import spreadsheet rows')}</summary>
          <form
            className="flow"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              d.write(
                'Market data',
                (db) => importMarket(db, a, f.get('source'), f.get('rows')),
                () => e.target.reset(),
              );
            }}
          >
            <label>
              {t('Nguồn', 'Provider')}
              <select name="source">
                {d.db.marketSources.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              {t(
                'Dán tối đa 500 dòng, không có tiêu đề. Cột cách nhau bằng phím Tab.',
                'Paste up to 500 tab-separated rows without headers.',
              )}
              <textarea
                required
                name="rows"
                rows={4}
                placeholder="Title / Grade / City / YYYY-MM-DD / P25 / P50 / P75 / N"
              />
            </label>
            <small>
              {t(
                'Lương gross tháng bằng USD. Tất cả dòng cần HR kiểm tra.',
                'Gross monthly USD. HR must review each row.',
              )}
            </small>
            <button>{t('Nhập và gửi HR', 'Import for HR review')}</button>
          </form>
        </details>
      )}
      {d.db.market?.map((r) => (
        <p key={r.id}>
          {r.source} / {r.title} / {r.city} / {r.grade} / {r.survey} / {marketAge(r.survey)} /{' '}
          {r.low} – {r.median} – {r.high} USD
          {r.publishedBy ? (
            ' / ' + t('Đã phát hành', 'Published')
          ) : a.has('cpo') && r.by !== a.identity ? (
            <button onClick={() => act({ type: 'publish', id: r.id })}>
              {t('Phát hành', 'Publish')}
            </button>
          ) : (
            ' / ' + t('Chờ HR', 'Pending HR')
          )}
        </p>
      ))}
    </details>
  );
}
function Team({ d, group, jobs }) {
  const t = useText();
  const [values, set] = useState({});
  const choices = Object.fromEntries(
    jobs.map((j) => [j.id, { funded: j.funded, ...values[j.id] }]),
  );
  const summary = teamTotals(jobs, choices);
  const change = (j, k, value) =>
    set((prev) => ({ ...prev, [j.id]: { ...prev[j.id], [k]: value } }));
  return (
    <details className="panel flow">
      <summary>
        {t('Duyệt nhóm', 'Team approval')} / {jobs[0].client} / {jobs.length}
      </summary>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          d.write(
            'CEO',
            (db) => reviewTeam(db, group, choices, d.access),
            () => {},
          );
        }}
      >
        {jobs.map((j) => (
          <div className="row" key={j.id}>
            <label>
              {j.title} / CPO {j.funded} / HM {j.qty}
              <input
                type="number"
                min={Math.max(1, j.selected.length)}
                max={j.qty}
                required
                value={choices[j.id].funded}
                onChange={(e) => change(j, 'funded', +e.target.value)}
              />
            </label>
            <label>
              {t('Giải trình', 'Rationale')}
              <input required onChange={(e) => change(j, 'reason', e.target.value)} />
            </label>
            {choices[j.id].funded < j.qty && (
              <label>
                {t('Phần dư', 'Remainder')}
                <select onChange={(e) => change(j, 'remainder', e.target.value)}>
                  <option>TA Manager</option>
                  <option>Hiring Manager</option>
                  <option>Declined</option>
                </select>
              </label>
            )}
            {choices[j.id].funded < j.minPeople && (
              <strong>{t('Cần HM xác nhận', 'HM confirmation required')}</strong>
            )}
          </div>
        ))}
        <p>
          {summary.people} / {summary.fte.toFixed(2)} FTE / GM{' '}
          {summary.gm == null ? '—' : summary.gm.toFixed(2) + '%'}
        </p>
        <button className="primary">{t('Duyệt các vị trí', 'Approve team')}</button>
      </form>
    </details>
  );
}
export function Teams({ d }) {
  const groups = new Map();
  for (const j of d.jobs.filter(
    (x) => x.requestGroup && !x.parent && !['Cancelled', 'Declined'].includes(x.gate),
  )) {
    if (!groups.has(j.requestGroup)) groups.set(j.requestGroup, []);
    groups.get(j.requestGroup).push(j);
  }
  return [...groups]
    .filter(([, jobs]) => jobs.length > 1 && jobs.every((j) => j.gate === 'CEO'))
    .map(([group, jobs]) => <Team key={group} {...{ group, jobs, d }} />);
}

export function FollowUps({ d, jobs = d.jobs, tasks }) {
  const t = useText();
  const { tr, fmt } = useLanguage();
  const a = d.access;
  const [selection, select] = useState(null);
  const close = () => select(null);
  const rows = (tasks || [])
    .slice()
    .sort((x, y) => (x[0] || '9999').localeCompare(y[0] || '9999'))
    .map(([day, label, name, action, job], i) => ({
      id: 'task-' + i,
      label,
      action,
      day,
      j: { ...job, title: name || job?.title },
    }));
  const contracts = [],
    transfers = [];
  const visible =
    !d.live &&
    a &&
    (a.has('ta_manager') || ['ta', 'budget', 'endorse', 'commercial'].some((k) => a.can(k)));
  for (const j of visible ? jobs : []) {
    const add = (kind, label, form) => {
      const row = { j, kind, label, form, id: j.id + '/' + form.key };
      if (kind === 'contract') contracts.push(row);
      else if (kind === 'transfer') transfers.push(row);
      else rows.push(row);
    };
    const grant = a.forJob(j);
    if (grant.can('endorse') && a.identity === (j.requesterId || 'hiring_manager')) {
      for (const c of d.candidates.filter(
        (c) =>
          c.job === j.id &&
          c.onboarding?.status === 'Pending' &&
          c.onboarding.arrival &&
          c.onboarding.arrival.by !== a.identity,
      ))
        add(
          'receive',
          t('Tiếp nhận', 'Receive') + ' / ' + c.name,
          <div key={'receive-' + c.id} className="row">
            <span>
              {j.title} / {c.name} / {c.onboarding.arrival.start}
            </span>
            <button
              type="button"
              onClick={() => d.write('Receive hire', (db) => receiveHire(db, c.id, a), close)}
            >
              {t('Xác nhận tiếp nhận', 'Confirm receipt')}
            </button>
          </div>,
        );
    }
    if (['Approved', 'Paused', 'Cancellation Pending'].includes(j.gate))
      for (const c of d.candidates.filter(
        (c) =>
          c.job === j.id &&
          ['Sent', 'Accepted'].includes(c.offer?.state) &&
          c.resolution &&
          !c.resolution.closed,
      )) {
        const review = c.resolution.review;
        if (review ? !grant.can('budget') || review.by === a.identity : !grant.has('ta_manager'))
          continue;
        add(
          'resolve',
          t('Xử lý Offer', 'Resolve offer') + ' / ' + c.name,
          <form
            key={'resolve-' + c.id}
            className="flow"
            onSubmit={(e) => {
              e.preventDefault();
              const ref = new FormData(e.currentTarget).get('ref');
              d.write('Offer cancellation', (db) => settleOffer(db, c.id, a, ref), close);
            }}
          >
            <strong>
              {j.title} / {c.name} / {c.resolution.withdrawal || c.offer.state}
            </strong>
            <small>
              {t(
                'Chỉ ghi nhận kết quả đã xử lý ngoài hệ thống. Không gửi thông báo cho ứng viên.',
                'Record an external settlement only. No message will be sent to the candidate.',
              )}
            </small>
            {review && (
              <p>
                {review.at} / {review.reference}
              </p>
            )}
            <label>
              {review
                ? t('Mã xác nhận đã hoàn tất thu hồi', 'Completed withdrawal reference')
                : t('Mã hồ sơ xử lý HR và pháp chế', 'HR and legal review reference')}
              <input name="ref" required />
            </label>
            <button>
              {review
                ? t('Ghi nhận đã thu hồi Offer', 'Record offer cancellation')
                : t('Trình CPO xác nhận', 'Submit for CPO confirmation')}
            </button>
          </form>,
        );
      }
    for (const q of j.questions || [])
      if (
        !q.answer &&
        grant.can({ HM: 'endorse', TAM: 'ta', CPO: 'budget' }[q.recipient]) &&
        (q.recipient !== 'HM' || j.requesterId === a.identity)
      )
        add(
          'reply',
          t('Trả lời CEO', 'Reply to CEO') + ' / ' + q.reason,
          <form
            key={q.id}
            className="row"
            onSubmit={(e) => {
              e.preventDefault();
              const text = new FormData(e.currentTarget).get('text');
              d.write(
                'CEO',
                (db) =>
                  answerQuestion(
                    db.jobs.find((x) => x.id === j.id),
                    q.id,
                    a,
                    text,
                  ),
                close,
              );
            }}
          >
            <label>
              {j.title} / CEO / {q.reason}
              <input name="text" required />
            </label>
            <button>{t('Trả lời CEO', 'Reply to CEO')}</button>
          </form>,
        );
    if (
      j.gate === 'Approved' &&
      (grant.has('ceo') || grant.has('cpo')) &&
      j.sources &&
      d.candidates.some((c) => c.job === j.id && c.handoff?.pm && c.offer?.state === 'Accepted')
    ) {
      const targets = d.jobs.filter((x) => x.gate === 'Approved' && x.financialEvidence);
      if (targets.length)
        add(
          'transfer',
          t('Điều chuyển ngân sách', 'Transfer savings'),
          <details open key={'transfer-' + j.id}>
            <summary>
              {t('Điều chuyển ngân sách', 'Transfer savings')} / {j.title}
            </summary>
            <form
              className="row"
              onSubmit={(e) => {
                e.preventDefault();
                const values = Object.fromEntries(new FormData(e.currentTarget));
                d.write(
                  'Transfer savings',
                  (db) =>
                    moveSaving(
                      db,
                      a,
                      {
                        from: { job: j.id, seat: +values.origin },
                        to: JSON.parse(values.destination),
                        amount: +values.amount,
                        reason: values.reason,
                        reference: values.reference,
                      },
                      date(),
                    ),
                  close,
                );
              }}
            >
              <label>
                {t('Nhân sự đã đối soát','Source hire')}
                <select name="origin" required>
                  {d.db.candidates.filter(c=>c.job===j.id && c.offer?.state==='Accepted' &&
                    c.onboarding?.status==='Completed' && c.handoff?.pm).map(c=>
                    <option key={c.id} value={c.seat}>{c.name}</option>)}
                </select>
              </label>
              <label>
                {t('Vị trí nhận','Target position')}
                <select name="destination" required>
                  {targets.flatMap(x=>hiringLimit(d.db,x).groups.filter(g=>g.available.length).map(g=>
                    <option key={x.id+'-'+g.available[0]} value={JSON.stringify({job:x.id,seat:g.available[0]})}>
                      {x.title} / {groupLabel(g,t(true,false))}
                    </option>))}
                </select>
              </label>
              <label>
                {t('USD mỗi tháng', 'USD per month')}
                <input type="number" min="0.01" step="0.01" name="amount" required />
              </label>
              <label>
                {t('Mã đối soát', 'Reconciliation reference')}
                <input name="reference" required />
              </label>
              <label>
                {t('Lý do', 'Reason')}
                <input name="reason" required />
              </label>
              <button>{t('Điều chuyển', 'Transfer')}</button>
            </form>
          </details>,
        );
    }
    if (
      j.gate === 'Approved' &&
      (grant.has('ceo') || (grant.has('cpo') && j.delegation?.extendUntil))
    ) {
      const seats = Object.keys(j.sources || {}).filter(
        (k) => !j.taken?.includes(+k) && !j.closedSeats?.includes(+k) && expiry(j, +k) <= date(7),
      );
      if (seats.length)
        add(
          'renew',
          t('Gia hạn phê duyệt', 'Extend approval'),
          <form
            key={'renew-' + j.id}
            className="row"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              d.write(
                'Extend approval',
                (db) => {
                  extendApproval(
                    db.jobs.find((x) => x.id === j.id),
                    a,
                    Number(f.get('group')),
                    f.get('until'),
                    f.get('reason'),
                    date(),
                  );
                },
                close,
              );
            }}
          >
            <label>
              {j.title} / {t('Điều kiện duyệt','Approval terms')}
              <select name="group" required>
                {hiringGroups(j).map((g,index)=>{
                  const due=g.members.filter(n=>seats.includes(String(n)));
                  return due.length>0 && <option key={due[0]} value={index}>
                    {groupLabel({...g,quantity:due.length},t(true,false))}
                  </option>;
                })}
              </select>
            </label>
            <label>
              {t('Hạn mới', 'New expiry')}
              <input name="until" type="date" min={date(1)} required />
            </label>
            <label>
              {t('Lý do', 'Reason')}
              <input name="reason" required />
            </label>
            <button>{t('Gia hạn phê duyệt', 'Extend approval')}</button>
          </form>,
        );
    }
    if (grant.has('hiring_manager') || grant.has('cpo') || grant.has('ceo')) {
      const pending = j.contractProposal;
      const confirm =
        !!pending && pending.by !== a.identity && (grant.has('cpo') || grant.has('ceo'));
      if (confirm || grant.has('cpo') || grant.has('hiring_manager'))
        add(
          confirm ? 'confirm' : 'contract',
          confirm
            ? t('Xác nhận hợp đồng', 'Confirm contract')
            : t('Cập nhật hợp đồng', 'Update contract'),
          <form
            key={'contract-' + j.id}
            className="row"
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              const value = confirm ? pending.value : data.get('status');
              d.write(
                'Contract',
                (db) =>
                  contractDecision(
                    db.jobs.find((x) => x.id === j.id),
                    grant,
                    a.identity,
                    value,
                    confirm,
                    data.get('reference') || '',
                  ),
                close,
              );
            }}
          >
            <label>
              {confirm
                ? t('Trạng thái đề xuất', 'Proposed status')
                : t('Trạng thái mới', 'New status')}
              {confirm ? (
                <strong>{tr(pending.value)}</strong>
              ) : (
                <select
                  name="status"
                  defaultValue={pending?.value || j.commercialStatus || 'Unconfirmed'}
                >
                  {contractStates
                    .filter(
                      (k) =>
                        k !== 'Not applicable' || ['Internal', 'Strategic'].includes(j.demandType),
                    )
                    .map((k) => (
                      <option value={k} key={k}>
                        {tr(k)}
                      </option>
                    ))}
                </select>
              )}
            </label>
            <label>
              {t('Mã hợp đồng hoặc căn cứ miễn áp dụng', 'Contract or exemption reference')}
              <input
                name="reference"
                defaultValue={pending?.reference || j.contractRef || ''}
                required={confirm && ['Signed', 'Not applicable'].includes(pending.value)}
              />
            </label>
            <button>
              {confirm
                ? t('Xác nhận hợp đồng', 'Confirm contract')
                : t('Đề xuất cập nhật', 'Propose change')}
            </button>
          </form>,
        );
    }
    if (grant.can('ta') && j.internalAudit && j.gate === 'Approved') {
      const team = pendingInternal(d.db, j);
      if (team.length)
        add(
          'staff',
          t('Rà soát nguồn nội bộ', 'Review internal matches'),
          <form
            key={'staff' + j.id}
            className="row"
            onSubmit={(e) => {
              e.preventDefault();
              const reason = new FormData(e.currentTarget).get('reason');
              d.write(
                'Internal review',
                (db) => {
                  const x = db.jobs.find((x) => x.id === j.id);
                  for (const p of team) x.internalAudit[p.id] = profileKey(p, j);
                  x.history.push({
                    role: 'TA Manager',
                    actor: a.identity,
                    reason,
                    time: Date.now(),
                    gate: x.gate,
                    people: team.map((p) => p.id),
                  });
                },
                close,
              );
            }}
          >
            <label>
              {j.title} / {team.map((p) => p.name).join(', ')}
              <input
                name="reason"
                required
                placeholder={t(
                  'Lý do sau khi rà soát với HM và RM',
                  'Reason after HM and RM review',
                )}
              />
            </label>
            <button>{t('Xác nhận tiếp tục tuyển ngoài', 'Confirm external search')}</button>
          </form>,
        );
    }
  }
  if (!tasks && !rows.length && !contracts.length && !transfers.length) return null;
  const options =
    selection?.kind === 'contract' ? contracts : selection?.kind === 'transfer' ? transfers : null;
  const current = (options || rows).find((r) => r.id === selection?.id);
  const title = options?.[0]?.label || current?.label;
  const position = (j) => [j.title, j.project || j.client].filter(Boolean).join(' / ');
  return (
    <section className="panel followQueue">
      <div className="followHeader">
        <h2>
          {tasks
            ? t('Việc cần xử lý', 'To do')
            : rows.length
              ? t('Việc cần xác nhận', 'Follow-up actions')
              : transfers.length
                ? t('Hợp đồng và ngân sách', 'Contracts and budget')
                : t('Hợp đồng', 'Contracts')}
          {(tasks || rows.length > 0) && <span>{rows.length}</span>}
        </h2>
        <div>
          {transfers.length > 0 && (
            <button onClick={() => select({ kind: 'transfer' })}>{transfers[0].label}</button>
          )}
          {contracts.length > 0 && (
            <button onClick={() => select({ kind: 'contract' })}>{contracts[0].label}</button>
          )}
        </div>
      </div>
      {rows.length ? (
        <div className="followScroll">
          <table>
            <thead>
              <tr>
                <th>{t('Vị trí / Nhân sự', 'Position / Person')}</th>
                <th>{t('Dự án', 'Project')}</th>
                <th>{t('Nội dung', 'Task')}</th>
                <th>{t('Thao tác', 'Action')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ id, j, label, action, day }) => (
                <tr key={id} onClick={action || (() => select({ id }))}>
                  <td>{j.title}</td>
                  <td>{j.project || j.client || '—'}</td>
                  <td>
                    {label}
                    {day && <small>{fmt(day)}</small>}
                  </td>
                  <td>
                    <button aria-label={[label, position(j)].join(' / ')}>
                      {t('Xem', 'Open')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : tasks ? (
        <p>{t('Không có việc đang chờ', 'All caught up')}</p>
      ) : null}
      {title && (
        <FollowDrawer title={title} close={close}>
          {options ? (
            <label>
              {t('Vị trí tuyển dụng', 'Position')}
              <select
                value={current?.id || ''}
                onChange={(e) => select({ ...selection, id: e.target.value })}
              >
                <option value="">{t('Chọn vị trí', 'Select position')}</option>
                {options.map((o) => (
                  <option value={o.id} key={o.id}>
                    {position(o.j)} ({o.j.id})
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <strong>{position(current.j)}</strong>
          )}
          {current && (
            <div key={current.id}>
              {['contract', 'confirm'].includes(current.kind) && (
                <p>
                  {t('Hiện tại', 'Current status')}{' '}
                  <strong>{tr(current.j.commercialStatus || 'Unconfirmed')}</strong>
                </p>
              )}
              {current.form}
            </div>
          )}
        </FollowDrawer>
      )}
    </section>
  );
}

function FollowDrawer({ title, close, children }) {
  const ref = React.useRef(null);
  const t = useText();
  React.useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="followDrawer"
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>
        <div className="followHeader">
          <h2>{title}</h2>
          <button onClick={close} aria-label={t('Đóng', 'Close')}>
            ×
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
