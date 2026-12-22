import React, { useState } from 'react';
import { portfolio } from './commitments.js';
import { answerQuestion, profileKey, pendingInternal } from './workflow.js';
import { settleOffer, date } from './model.js';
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
            {t('Còn giữ cho suất mở', 'Open seats')} {b.base} / {t('Đã cam kết', 'Committed')}{' '}
            {b.committed} / {t('Giữ dự phòng', 'Reserved')} {b.reserved} /{' '}
            {t('Có điều kiện', 'Conditional')} {b.conditional}
          </p>
          <p>
            {t('Thưởng một lần', 'One-time bonuses')} {b.bonus} USD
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
  if (d.live || !(a.can('budget') || a.can('ta') || a.has('hr_operations'))) return null;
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
      {(a.can('ta') || a.has('hr_operations')) && d.db.marketSources?.length > 0 && (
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
      {(a.can('ta') || a.has('hr_operations')) && !!d.db.marketSources?.length && (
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
          ) : a.has('hr_operations') && r.by !== a.identity ? (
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

export function FollowUps({ d }) {
  const t = useText(),
    a = d.access;
  if (
    d.live ||
    !a ||
    (!a.has('hr_operations') && !['ta', 'budget', 'endorse', 'commercial'].some((k) => a.can(k)))
  )
    return null;
  const forms = d.jobs.flatMap((j) => {
    const children = [];
    const grant = a.forJob(j);
    if (j.gate === 'Cancellation Pending')
      for (const c of d.candidates.filter(
        (c) =>
          c.job === j.id &&
          ['Sent', 'Accepted'].includes(c.offer?.state) &&
          c.resolution &&
          !c.resolution.closed,
      )) {
        const review = c.resolution.review;
        if (review ? !grant.can('budget') || review.by === a.identity : !grant.has('hr_operations'))
          continue;
        children.push(
          <form
            key={'resolve-' + c.id}
            className="flow"
            onSubmit={(e) => {
              e.preventDefault();
              const ref = new FormData(e.currentTarget).get('ref');
              d.write(
                'Offer cancellation',
                (db) => settleOffer(db, c.id, a, ref),
                () => {},
              );
            }}
          >
            <strong>
              {j.title} / {c.name} / {c.offer.state}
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
        children.push(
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
                () => {},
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
      grant.can('commercial') &&
      (j.commercialStatus || ['Pipeline', 'Backfill'].includes(j.demandType)) &&
      j.commercialStatus !== 'Not applicable'
    )
      children.push(
        <form
          key={j.id}
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            const value = new FormData(e.currentTarget).get('status');
            d.write(
              'Contract',
              (db) => {
                const x = db.jobs.find((x) => x.id === j.id);
                if (
                  ![
                    'Pipeline',
                    'Negotiating',
                    'Verbal Confirmation',
                    'Pending Signature',
                    'Signed',
                    'Lost',
                  ].includes(value)
                )
                  throw Error('Access denied.');
                x.commercialStatus = value;
                x.history = [
                  ...(x.history || []),
                  { role: 'AM', actor: a.identity, time: Date.now(), reason: value, gate: x.gate },
                ];
              },
              () => {},
            );
          }}
        >
          <label>
            {j.title}
            <select name="status" defaultValue={j.commercialStatus || 'Unconfirmed'}>
              <option disabled value="Unconfirmed">
                {t('Chưa xác nhận', 'Unconfirmed')}
              </option>
              {[
                'Pipeline',
                'Negotiating',
                'Verbal Confirmation',
                'Pending Signature',
                'Signed',
                'Lost',
              ].map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <button>{t('Cập nhật hợp đồng', 'Update contract')}</button>
        </form>,
      );
    if (grant.can('ta') && j.internalAudit && j.gate === 'Approved') {
      const team = pendingInternal(d.db, j);
      if (team.length)
        children.push(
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
                () => {},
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
    return children;
  });
  return forms.length ? (
    <section className="panel flow">
      <h3>{t('Việc cần xác nhận', 'Follow-up actions')}</h3>
      {forms}
    </section>
  ) : null;
}
