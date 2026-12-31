import { usd } from './DecisionParts.jsx';
import { PersonDetail } from './PersonDetail.jsx';
import React from 'react';
import { scenario } from '../decision.js';
import { financials } from '../evaluation.js';
export { usd };
const pct = (n) => (n == null ? '—' : +n.toFixed(1) + '%');
function Table({ name, columns, rows }) {
  return (
    <div className="sheet">
      <table aria-label={name}>
        <thead>
          <tr>
            {columns.map((col, i) => (
              <th scope="col" key={i}>
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.filter(Boolean).map(([title, ...cells]) => (
            <tr key={title}>
              <th scope="row">{title}</th>
              {cells.map((cell, index) => (
                <td key={index}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export function MatchReasons({ t, met, gaps, unknown }) {
  return (
    <dl className="jdReasons">
      {[
        ['met', t('Phù hợp', 'Meets'), met],
        ['gap', t('Chưa phù hợp', 'Gaps'), gaps],
        ['verify', t('Cần xác minh', 'Verify'), unknown],
      ].map(
        ([kind, label, items]) =>
          items.length > 0 && (
            <div key={kind} data-kind={kind}>
              <dt>{label}</dt>
              <dd><ul>{items.map((item,i)=><li key={i}>{item}</li>)}</ul></dd>
            </div>
          ),
      )}
    </dl>
  );
}

// 08/01/27: the short date used inside lists.
const short = (x) => {
  const [y, m, d] = String(x).slice(0, 10).split('-');
  return d ? d + '/' + m + '/' + y.slice(2) : '—';
};
export function Candidates({ staff, pool, v, patch, t, l, j, app, mode = 'tam' }) {
  const hm = mode === 'hm',
    read = mode === 'cpo';
  const [person, view] = React.useState(null),
    [tab, filter] = React.useState('all');
  const name = t('Nhân sự phù hợp', 'Matching talent');
  // Everything a row and the drawer say about one person, worked out once.
  function describe(p, k) {
    const internal = k === 'selected';
    const full = { ...(!internal && app?.candidates.find((x) => x.id === p.id)), ...p };
    const missing = p.fit.missing || [];
    const matched = j.skills.filter(
      (s) =>
        ![...missing, ...p.fit.verify].includes(s) &&
        p.skills.some((x) => x.toLowerCase() === s.toLowerCase()),
    );
    const met = [],
      gaps = [],
      unknown = [];
    if (matched.length) met.push(matched.join(', '));
    if (p.fit.bonus.length) met.push('+ ' + p.fit.bonus.join(', '));
    if (missing.length) gaps.push(t('Thiếu ', 'Missing ') + missing.join(', '));
    if (p.fit.verify.length) unknown.push(p.fit.verify.join(', '));
    const skills = { met: [...met], gaps: [...gaps], unknown: [...unknown] };
    const free = p.free || p.available;
    if (!free) unknown.push(t('Ngày bắt đầu', 'Start date'));
    else if (p.late || (j.due && free > j.due))
      gaps.push(t('Sẵn sàng từ ', 'Available ') + l.fullDate(free));
    else met.push(t('Sẵn sàng từ ', 'Available ') + l.fullDate(free));
    const meetings = [...(full.previousMeetings || []), full].filter((x) => x.meeting);
    const contacted = !internal && (full.lastContact || meetings.length > 0);
    const kind = internal ? 'staff' : contacted ? 'contacted' : 'pool';
    const origin = internal
      ? t('Nội bộ', 'Internal')
      : contacted
        ? t('Đã liên hệ', 'Prior contacts')
        : 'Talent Pool';
    // Why this person can be read but not picked.
    const blocked = p.late
      ? t('Sẵn sàng sau ngày cần người', 'Available after the start date')
      : p.partial
        ? missing.length
          ? t('Thiếu kỹ năng bắt buộc', 'Missing a required skill')
          : t('Đang bận trong thời gian cần', 'Busy during the needed period')
        : '';
    const last = internal
      ? [...(p.assignments || [])].sort((x, y) => String(y.end).localeCompare(String(x.end)))[0]
      : meetings.at(-1);
    const history = !last
      ? (internal && p.project) || '—'
      : internal
        ? last.project +
          ', ' +
          last.pct +
          '%' +
          (last.end && last.end !== '9999-12-31' ? ', ' + t('đến ', 'to ') + short(last.end) : '')
        : t('Phỏng vấn ', 'Interview ') +
          short(last.meeting) +
          (last.result ? ', ' + l.tr(last.result) : '');
    return { p, k, internal, full, kind, origin, free, blocked, history, skills, verdict: { met, gaps, unknown } };
  }
  const rows = [
    ...staff.map((p) => describe(p, 'selected')),
    ...pool.map((p) => describe(p, 'talentIds')),
  ].sort(
    (a, b) =>
      (read ? Number(v[b.k].includes(b.p.id)) - Number(v[a.k].includes(a.p.id)) : 0) ||
      Number(!!a.blocked) - Number(!!b.blocked) ||
      b.p.fit.score - a.p.fit.score,
  );
  const tabs = [
    ['all', t('Tất cả', 'All'), t('Chưa có ai khớp kỹ năng yêu cầu.', 'Nobody matches the required skills.')],
    ['staff', t('Nội bộ', 'Internal'), t('Chưa có người nội bộ khớp kỹ năng yêu cầu.', 'No internal people match the required skills.')],
    ['pool', 'Talent Pool', t('Chưa có hồ sơ Talent Pool khớp kỹ năng yêu cầu.', 'No Talent Pool profiles match the required skills.')],
    ['contacted', t('Đã liên hệ', 'Prior contacts'), t('Chưa có ứng viên đã liên hệ khớp kỹ năng yêu cầu.', 'No previously contacted candidates match the required skills.')],
  ];
  const shown = rows.filter((r) => tab === 'all' || r.kind === tab);
  return (
    <div className="candidateList" data-read={read || undefined}>
      <h2>{name}</h2>
      {person && (
        <PersonDetail
          t={t}
          l={l}
          p={person.full}
          internal={person.internal}
          origin={person.origin}
          free={person.free}
          fit={person.p.fit}
          verdict={person.verdict}
          need={j}
          pay={!hm}
          close={() => view(null)}
        />
      )}
      <div className="sourceFilter" role="group" aria-label={t('Nguồn', 'Source')}>
        {tabs.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={tab === id} onClick={() => filter(id)}>
            {label} <b>{rows.filter((r) => id === 'all' || r.kind === id).length}</b>
          </button>
        ))}
      </div>
      <div className="sheet talent">
        <table aria-label={name}>
          <thead>
            <tr>
              {[
                t('Tên', 'Name'),
                t('Nguồn', 'Source'),
                t('Điểm', 'Score'),
                t('Vì sao phù hợp', 'Why they fit'),
                t('Sẵn sàng từ', 'Available from'),
                t('Lịch sử', 'History'),
                t('Đã chọn', 'Picked by'),
              ].map((label) => (
                <th scope="col" key={label}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => {
              const { p, k, internal, origin, free, blocked, history, verdict } = r;
              const source = internal ? 'hmInternal' : 'hmTalent';
              const active = v[k].includes(p.id);
              const who = <span>{p.name}</span>;
              const picks = [
                j[source]?.includes(p.id) && 'HM',
                !hm && active && 'TAM',
              ].filter(Boolean);
              return (
                <tr key={k + p.id} data-active={active} data-blocked={!!blocked}>
                  <th scope="row">
                    {read ? (
                      <>
                        {app ? <button type="button" className="link profileName" onClick={() => view(r)}
                          title={t('Xem hồ sơ', 'View profile')}>{p.name}</button> : who}
                        {active && <em className="proposedTag">{t('Được đề xuất', 'Proposed')}</em>}
                      </>
                    ) : (
                      <label>
                        <input
                          type="checkbox"
                          aria-label={p.name}
                          checked={active}
                          disabled={
                            !!blocked ||
                            (!active && v.selected.length + v.talentIds.length >= j.qty)
                          }
                          onChange={(e) =>
                            patch({
                              [hm ? source : k]: e.target.checked
                                ? [...v[k], p.id]
                                : v[k].filter((id) => id !== p.id),
                              reviewed: false,
                            })
                          }
                        />
                        {who}
                      </label>
                    )}
                    {app && !read && (
                      <button type="button" className="link taDetails" onClick={() => view(r)}>
                        {t('Xem hồ sơ', 'View profile')}
                      </button>
                    )}
                    {blocked && <small className="taBlocked">{blocked}</small>}
                  </th>
                  <td>{origin}</td>
                  <td>
                    <b>{p.fit.score}%</b>
                    {read && <span className="fitMeter" aria-hidden="true"><span style={{width: p.fit.score + '%'}} /></span>}
                  </td>
                  <td>
                    <MatchReasons t={t} {...(read ? r.skills : verdict)} />
                  </td>
                  <td>{free ? l.fullDate(free) : '—'}
                    {read && free && !p.late && j.due && free > j.due && <small className="taBlocked">{t('Sau hạn', 'After deadline')}</small>}
                  </td>
                  <td>{history}</td>
                  <td>{picks.join(', ') || '—'}</td>
                </tr>
              );
            })}
            {!shown.length && (
              <tr>
                <td colSpan={7}>{tabs.find((x) => x[0] === tab)[2]}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
export function Economics(props) {
  const { t, l, j, draft, f, cpo, app } = props;
  const calc = financials(draft, f),
    name = t('Hiệu quả mỗi tháng', 'Monthly economics');
  const line = (title, n, unit) => [title, n + ' × ' + usd(unit), usd(unit ? n * unit : null)];
  const profit = (n) => <strong className={n < 0 ? 'loss' : 'gain'}>{usd(n)}</strong>;
  return (
    <section className={app && !cpo ? 'economics decisionFinance' : 'economics'}>
      <h2>
        {app ? t('Hiệu quả tài chính', 'Financial outlook') : name}
      </h2>
      <details className="costBreakdown" open={!app}>
        <summary>
          {t('Chi tiết chi phí và ngân sách tháng', 'Monthly cost and budget breakdown')}
        </summary>
        <Table
          name={name}
          columns={[t('Hạng mục', 'Item'), t('Cách tính', 'Calculation'), 'USD']}
          rows={[
            line(t('Doanh thu', 'Revenue'), f.count, draft.monthly),
            !!f.internal &&
              line(
                t('Nhân sự nội bộ', 'Internal staff'),
                f.internal,
                draft.internalCost || draft.cost,
              ),
            !!f.outside && line(t('Tuyển ngoài', 'External hires'), f.outside, draft.cost),
            [t('Tổng chi phí', 'Total cost'), '', <b>{usd(f.total)}</b>],
            [
              l.tr('Gross profit'),
              <b>
                {pct(f.margin)} {!cpo && t('biên lợi nhuận', 'margin')}
              </b>,
              profit(f.profit),
            ],
            calc.savings != null && [
              t('Tiết kiệm nhờ nội bộ', 'Internal savings'),
              f.internal + ' × ' + usd(draft.cost - draft.internalCost),
              usd(calc.savings),
            ],
            !app &&
              draft.delayDays > 0 && [
                t('Doanh thu có thể mất', 'Revenue at risk'),
                draft.delayDays + t(' ngày trễ', ' days late'),
                usd(calc.delay),
              ],
            !app &&
              calc.duration > 0 && [
                l.tr('Cost over term'),
                calc.costDuration.toFixed(2) + t(' tháng phân bổ', ' allocated months'),
                usd(calc.total),
              ],
            !app &&
              calc.duration > 0 && [
                t('Lãi gộp cả kỳ', 'Total gross profit'),
                calc.duration.toFixed(2) + t(' tháng tính phí', ' billed months'),
                profit(calc.result),
              ],
          ]}
        />
      </details>
      {j.qty > f.count && (
        <p>
          {j.qty - f.count}{' '}
          {t(
            'vị trí còn lại cần phương án xử lý.',
            'remaining positions need a decision.',
          )}
        </p>
      )}
      {f.pool > 0 && (
        <p>
          {l.tr(
            draft.fallback
              ? 'Allow external sourcing if Talent Pool falls through'
              : 'Changes outside the approved terms require new approval.',
          )}
        </p>
      )}
    </section>
  );
}
export function Decision({ t, j, f, l, db, patch, act, action, app }) {
  const columns = [
    t('Phương án', 'Plan'),
    t('Nội bộ', 'Internal'),
    'Pool',
    t('Tìm mới', 'New'),
    t('Chi phí/tháng', 'Monthly cost'),
    t('Lãi gộp/tháng', 'Monthly profit'),
    app?t('Biên cả kỳ','Full-term margin'):t('Biên lợi nhuận', 'Margin'),
    ...(app ? [t('Lãi cả kỳ', 'Term profit'), t('Còn lại', 'Remaining')] : []),
    t('Quyết định', 'Decision'),
  ];
  const minimum = Math.max(1, j.selected.length),
    total = j.qty - minimum + 1;
  const [page, setPage] = React.useState(0);
  const name = t('So sánh phương án', 'Compare decisions');
  const choose = (n, kind) => {
    patch({ funded: n });
    if (kind) act(kind);
  };
  return (
    <>
      <p>{j.purpose}</p>
      <div className="sheet options">
        <table aria-label={name}>
          <thead>
            <tr>
              {columns.map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: Math.min(5, total - page * 5) }, (_, index) => {
              const n = j.qty - page * 5 - index,
                plan = scenario({ ...j, funded: n }),
                gm=app?financials(j,plan).margin:plan.margin,
                reason = j.rejectedPlans?.[n],
                qty = n + t(' vị trí', n === 1 ? ' position' : ' positions');
              return (
                <tr key={n} data-active={n === f.count}>
                  <th scope="row">
                    <button
                      type="button"
                      disabled={!!action}
                      aria-label={t('Xem ', 'View ') + qty}
                      aria-pressed={n === f.count}
                      onClick={() => choose(n)}
                    >
                      {qty}
                    </button>
                    {n===j.funded && (
                      <span className="tag approved">{t('CPO đề xuất', 'CPO proposal')}</span>
                    )}
                  </th>
                  {[
                    plan.internal,
                    plan.pool,
                    plan.open,
                    usd(plan.total),
                    usd(plan.profit),
                    gm == null
                      ? '—'
                      : gm.toLocaleString(l.locale, { maximumFractionDigits: 2 }) + '%',
                    ...(app ? [usd(financials(j, plan).result), j.qty - n] : []),
                  ].map((cell, i) => (
                    <td key={columns[i + 1]} data-label={columns[i + 1]}>
                      {cell}
                    </td>
                  ))}
                  <td>
                    {reason ? (
                      <div className="planReason">
                        <b>{t('Đã từ chối', 'Declined')}</b>
                        <small>{reason}</small>
                      </div>
                    ) : (
                      <div className="planButtons">
                        <button
                          name="approveFull"
                          type={
                            app && n === j.funded && n === f.count && !action ? 'submit' : 'button'
                          }
                          disabled={!!action}
                          aria-label={
                            app && total === 1
                              ? l.tr('Approve position')
                              : t('Duyệt ', 'Approve ') + qty
                          }
                          onClick={
                            app && n === j.funded && n === f.count
                              ? undefined
                              : () => choose(n, 'approvePlan')
                          }
                        >
                          {t('Duyệt', 'Approve')}
                        </button>
                        <button
                          type="button"
                          disabled={!!action}
                          aria-label={t('Từ chối ', 'Decline ') + qty}
                          onClick={() => choose(n, 'rejectPlan')}
                        >
                          {t('Từ chối', 'Decline')}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {total > 5 && (
        <div className="tools">
          <button type="button" disabled={!!action || !page} onClick={() => setPage(page - 1)}>
            ←
          </button>
          {page + 1} / {Math.ceil(total / 5)}
          <button
            type="button"
            disabled={!!action || (page + 1) * 5 >= total}
            onClick={() => setPage(page + 1)}
          >
            →
          </button>
        </div>
      )}
      <p className="notice">
        {t(
          'Duyệt phương án này sẽ đóng các phương án còn lại.',
          'Approving one plan closes the other options.',
        )}
      </p>
      <div className="caseNote">
        <b>{t('Lý do của CPO', 'CPO reason')}</b>
        <p>{j.cpoNote || t('Chưa có ghi chú', 'No note provided')}</p>
      </div>
      <details>
        <summary>{t('Căn cứ trình duyệt', 'Approval basis')}</summary>
        <dl className="jobFacts factGrid basisGrid">
          {[
            [t('Phụ trách tuyển', 'Recruiter'), j.owner || '—'],
            [
              t('Nhân sự nội bộ', 'Internal staff'),
              j.selected
                .map((id) => db.people.find((p) => p.id === id)?.name || l.tr('Unavailable'))
                .join(', ') || '—',
            ],
            [t('Lý do trình CEO', 'Reasons for CEO review'), (j.exceptions || []).map((k) => l.tr(k)).join(', ') || '—'],
            [t('Giá bán cho khách', 'Client rate'), usd(j.monthly)],
            [t('Cần trước ngày', 'Required by'), l.fullDate(j.due)],
          ].map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        {j.backup && <p>{j.backup}</p>}
      </details>
    </>
  );
}
