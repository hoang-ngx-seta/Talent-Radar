import { Outlook, usd } from './Approval.jsx';
import { Popup } from './FilePreview.jsx';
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
export function Sources({ j, v, t }) {
  const hm = j.hmInternal?.length || 0,
    pool = j.hmTalent?.length || 0;
  const name = t('Phân bổ nguồn lực', 'Staffing mix');
  return (
    <>
      <h2>{name}</h2>
      <Table
        name={name}
        columns={[
          t('Phương án', 'Plan'),
          t('Nội bộ', 'Internal'),
          'Pool',
          t('Tìm mới', 'New'),
          t('Tổng', 'Total'),
        ]}
        rows={[
          ['HM', hm, pool, j.external ? j.qty - hm - pool : '—', j.qty],
          [
            'TAM',
            v.selected.length,
            v.talentIds.length,
            j.qty - v.selected.length - v.talentIds.length,
            <b>{j.qty}</b>,
          ],
        ]}
      />
      {!j.external && j.qty > hm + pool && (
        <small>
          {t('HM giao TAM chọn nguồn cho', 'HM asks TAM to source')} {j.qty - hm - pool}{' '}
          {t('vị trí', 'seats')}
        </small>
      )}
    </>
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
              <dd>{items.join(' / ')}</dd>
            </div>
          ),
      )}
    </dl>
  );
}

export function Candidates({ staff, pool, v, patch, t, l, j, app, mode = 'tam' }) {
  const hm = mode === 'hm',
    read = mode === 'cpo';
  const [person, view] = React.useState(null);
  const rows = [...staff.map((p) => [p, 'selected']), ...pool.map((p) => [p, 'talentIds'])];
  const name = t('Nhân sự phù hợp', 'Matching talent');
  return (
    <div className="candidateList">
      <h2>{name}</h2>
      {person && (
        <Popup drawer title={person.name} close={() => view(null)}>
          <div className="taProfile">
            {[
              [t('Kỹ năng', 'Skills'), person.skills.join(', ')],
              [t('Cấp bậc', 'Level'), person.grade || person.seniority],
              [
                t('Kinh nghiệm', 'Experience'),
                Object.entries(person.experience || {})
                  .map(([s, n]) => s + ' ' + n + t(' năm', ' years'))
                  .join(', ') || person.years,
              ],
              [t('Sẵn sàng từ', 'Available from'), person.free || person.available],
              [t('Dự án', 'Project'), person.project],
              [t('Phân bổ', 'Allocation'), person.load != null ? person.load + '%' : null],
              [t('Cần xác minh', 'Verify'), person.fit.verify.join(', ')],
              [t('Lương kỳ vọng', 'Expected pay'), person.expected],
              [t('Liên hệ gần nhất', 'Last contact'), person.lastContact],
              [
                t('Phỏng vấn', 'Interviews'),
                [...(person.previousMeetings || []), person]
                  .filter((x) => x.meeting)
                  .map((x) => [x.meeting, x.result].filter(Boolean).join(' / '))
                  .join(', '),
              ],
            ].map(([label, x]) => (
              <div key={label}>
                <small>{label}</small>
                <strong>{x || '—'}</strong>
              </div>
            ))}
          </div>
        </Popup>
      )}
      <div className="sheet talent">
        <table aria-label={name}>
          <thead>
            <tr>
              {[
                t('Tên', 'Name'),
                t('Kỹ năng', 'Skills'),
                t('Cấp bậc', 'Seniority'),
                t('Điểm', 'Score'),
                t('Đối chiếu yêu cầu', 'Requirement check'),
              ].map((label) => (
                <th scope="col" key={label}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([p, k]) => {
              const internal = k === 'selected',
                source = internal ? 'hmInternal' : 'hmTalent';
              const active = v[k].includes(p.id);
              const level = p.seniority || p.grade || t('Chưa rõ', 'Unknown');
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
              if (missing.length) gaps.push(missing.join(', '));
              if (p.fit.verify.length) unknown.push(p.fit.verify.join(', '));
              const free = p.free || p.available;
              if (!free) unknown.push(t('Ngày bắt đầu', 'Start date'));
              else if (p.late || (j.due && free > j.due))
                gaps.push(t('Sẵn sàng từ ', 'Available ') + l.fullDate(free));
              else met.push(t('Sẵn sàng từ ', 'Available ') + l.fullDate(free));
              const who = (
                <span>
                  {p.name}
                  <small>
                    {internal ? t('Nội bộ', 'Internal') : 'Talent Pool'}
                    {!hm && j[source]?.includes(p.id) && t(' / HM chọn', ' / HM pick')}
                    {read && active && t(' / TAM chọn', ' / TAM pick')}
                  </small>
                </span>
              );
              return (
                <tr key={k + p.id} data-active={active}>
                  <th scope="row">
                    {read ? (
                      who
                    ) : (
                      <label>
                        <input
                          type="checkbox"
                          aria-label={p.name}
                          checked={active}
                          disabled={
                            p.late || (!active && v.selected.length + v.talentIds.length >= j.qty)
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
                    {app && (
                      <button
                        type="button"
                        className="link taDetails"
                        onClick={() =>
                          view({ ...app.candidates.find((x) => !internal && x.id === p.id), ...p })
                        }
                      >
                        {t('Xem hồ sơ', 'View profile')}
                      </button>
                    )}
                  </th>
                  <td>{p.skills.join(', ')}</td>
                  <td>{level}</td>
                  <td>
                    <b>{p.fit.score}%</b>
                  </td>
                  <td>
                    <MatchReasons {...{ t, met, gaps, unknown }} />
                  </td>
                </tr>
              );
            })}
            {!rows.length && (
              <tr>
                <td colSpan={5}>{l.tr('No matches')}</td>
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
        {!cpo && ' / ' + f.count + t(' vị trí', ' seats')}
      </h2>
      {app && <Outlook {...props} />}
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
                {pct(f.margin)} {!cpo && t('biên gộp', 'margin')}
              </b>,
              profit(f.profit),
            ],
            [
              t('Ngân sách còn lại', 'Available balance'),
              draft.envelope ? usd(draft.envelope) + ' − ' + usd(f.total) : '—',
              <span className={calc.balance < 0 ? 'loss' : ''}>{usd(calc.balance)}</span>,
            ],
            calc.savings != null && [
              t('Tiết kiệm nhờ nội bộ', 'Internal savings'),
              f.internal + ' × ' + usd(draft.cost - draft.internalCost),
              usd(calc.savings),
            ],
            !app &&
              draft.delayDays > 0 && [
                t('Doanh thu rủi ro', 'Revenue at risk'),
                draft.delayDays + t(' ngày trễ', ' days late'),
                usd(calc.delay),
              ],
            !app &&
              draft.months > 0 && [
                l.tr('Cost over term'),
                (+draft.allocationMonths || +draft.months).toFixed(2) +
                  t(' tháng phân bổ', ' allocated months'),
                usd(calc.total),
              ],
            !app &&
              draft.months > 0 && [
                t('Lãi gộp cả kỳ', 'Total gross profit'),
                (+draft.months).toFixed(2) + t(' tháng tính phí', ' billed months'),
                profit(calc.result),
              ],
          ]}
        />
      </details>
      {j.qty > f.count && (
        <p>
          {j.qty - f.count}{' '}
          {t(
            'vị trí còn lại sẽ chuyển về CPO sau khi duyệt.',
            'remaining seats will return to CPO on approval.',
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
    t('Biên gộp', 'Margin'),
    ...(app ? [t('Lãi cả kỳ', 'Term profit'), t('Còn lại', 'Deferred')] : []),
    t('Quyết định', 'Decision'),
  ];
  const minimum = Math.max(1, j.selected.length),
    total = j.funded - minimum + 1;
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
              const n = j.funded - page * 5 - index,
                plan = scenario({ ...j, funded: n }),
                reason = j.rejectedPlans?.[n],
                qty = n + t(' vị trí', n === 1 ? ' seat' : ' seats');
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
                    <small>
                      {index === 0 && !page
                        ? t('CPO đề xuất', 'CPO proposal')
                        : t('Duyệt một phần', 'Partial approval')}
                    </small>
                  </th>
                  {[
                    plan.internal,
                    plan.pool,
                    plan.open,
                    usd(plan.total),
                    usd(plan.profit),
                    plan.margin == null
                      ? '—'
                      : plan.margin.toLocaleString(l.locale, { maximumFractionDigits: 2 }) + '%',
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
      <small>
        {t(
          'Duyệt phương án này sẽ đóng các phương án còn lại.',
          'Approving one plan closes the other options.',
        )}
      </small>
      <div className="caseNote">
        <b>{t('Ý kiến CPO', 'CPO rationale')}</b>
        <p>{j.cpoNote || t('Chưa có ghi chú', 'No note provided')}</p>
      </div>
      <details>
        <summary>{t('Căn cứ trình duyệt', 'Approval basis')}</summary>
        <p>
          {t('Phụ trách tuyển', 'Recruiter')} / {j.owner || '—'}
        </p>
        <p>
          {t('Nhân sự nội bộ', 'Internal staff')} /{' '}
          {j.selected
            .map((id) => db.people.find((p) => p.id === id)?.name || l.tr('Unavailable'))
            .join(', ') || '—'}
        </p>
        <p>{(j.exceptions || []).map((k) => l.tr(k)).join(' / ')}</p>
        <p>
          {t('Ngân sách tháng', 'Monthly budget')} / {usd(j.envelope)}
        </p>
        <p>
          {t('Đơn giá bán', 'Selling rate')} / {usd(j.monthly)}
        </p>
        <p>
          {t('Ngày cần người', 'Required by')} / {l.fullDate(j.due)}
        </p>
        {j.backup && <p>{j.backup}</p>}
      </details>
    </>
  );
}
