import { Team, Research, Benchmark } from '../TA.jsx';
import { timing, transfers } from '../ta.js';
import { ranked } from '../evaluation.js';
import React from 'react';
import { fitProfile } from './matching.js';
import { Candidates, Sources } from './Tables.jsx';
import { Attachment } from './IntakePanel.jsx';
import { jdLabels } from './parse.js';
import { roster } from '../recruiting.js';
import { different } from '../evaluation.js';
import { band } from '../decision.js';
export function Sourcing({ app, db, j, v, t, l, patch, staff, pool, field, check }) {
  const later = app
    ? ranked(
        db.people.filter(
          (p) =>
            !staff.some((x) => x.id === p.id) &&
            p.free &&
            p.free > j.due &&
            j.skills.length &&
            j.skills.every((s) => p.skills.includes(s)),
        ),
        j,
      ).map((p) => ({ ...p, late: true }))
    : [];
  const permissions = app ? transfers(db, j, v.selected) : [];
  const outside = j.qty - v.selected.length;
  const verdict =
    outside && +v.high ? (app ? app.rateBand(j.id, v.high) : band(j, v.high, db.rules)) : null;
  const required =
    different(j, v.selected, v.talentIds) ||
    (outside > 0 && (staff.length > v.selected.length || verdict === 'Below target'));
  return (
    <>
      <section className="widePanel">
        <Candidates {...{ staff: [...staff, ...later], pool, v, patch, t, l, j, app }} />
        {permissions.map((r) => (
          <p className="taVerdict" key={r.key}>
            {r.person} / {r.project} /{' '}
            {r.state === 'approved'
              ? l.tr('Transfer confirmed')
              : r.state === 'declined'
                ? l.tr('Transfer declined')
                : t(
                    'Lưu nháp để gửi yêu cầu xác nhận điều chuyển cho quản lý hiện tại.',
                    'Save the draft to ask the current manager to confirm the transfer.',
                  )}
          </p>
        ))}
        {outside > 0 && app && (
          <details className="taTeam">
            <summary>{t('Tìm ứng viên trước khi duyệt', 'Pre-approval sourcing')}</summary>
            <p>
              {t(
                'Bạn có thể lập danh sách sơ bộ. Chờ phê duyệt trước khi gửi thư mời nhận việc hoặc cam kết tuyển dụng.',
                'You can draw up a shortlist now. Wait for approval before making an offer or committing to a hire.',
              )}
            </p>
            <Research {...{ db, t, v, patch }} />
            {field(
              'scout',
              t(
                'Danh sách sơ bộ và ghi chú cho chuyên viên tuyển dụng',
                'Prospects and notes for the recruiter',
              ),
              'area',
              { required: false, maxLength: 2000 },
            )}
          </details>
        )}
      </section>
      <section>
        <Sources {...{ t, j, v }} />
        <small>
          {t(
            'Sau khi yêu cầu được duyệt, nhân sự nội bộ sẽ làm toàn thời gian cho dự án từ ngày cần người.',
            'Once approved, internal assignments run full time from the requested start date.',
          )}
        </small>
        {check('reviewed', t('Đã rà soát nguồn lực nội bộ', 'Internal availability reviewed'), {
          required: true,
        })}
      </section>
      <section className="reviewProposal">
        <h2>{t('Đề xuất tuyển dụng', 'Hiring proposal')}</h2>
        {outside > 0 && (
          <>
            {app && <Team {...{ db, j, t, patch, v }} />}
            <label>
              {t('Chuyên viên tuyển dụng (số yêu cầu đang mở)', 'Recruiter / open requests')}
              <select
                name="owner"
                aria-label={app ? l.tr('Recruiter') : undefined}
                value={v.owner}
                required
                onChange={(e) => patch({ owner: e.target.value })}
              >
                <option value="">{l.tr('Choose a recruiter.')}</option>
                {roster(db, j).map((name) => (
                  <option key={name} value={name}>
                    {name} (
                    {
                      db.jobs.filter(
                        (x) => x.owner === name && x.gate === 'Approved' && x.filled < x.qty,
                      ).length
                    }
                    )
                  </option>
                ))}
              </select>
            </label>
            {app &&
              field('targetDate', t('Hạn hoàn thành tuyển dụng', 'Recruitment deadline'), 'date', {
                value: v.targetDate || j.due || '',
                max: j.due,
              })}
            {app && <Benchmark {...{ db, j, t }} />}
            <div className="pair">
              {field('low', t('Lương tối thiểu (USD/tháng)', 'Min pay ($)'), 'number', { min: 1 })}
              {field('high', t('Lương tối đa (USD/tháng)', 'Max ($/month)'), 'number', {
                min: v.low,
              })}
            </div>
            {app &&
              v.talentIds.map((id) => (
                <label key={id}>
                  {pool.find((p) => p.id === id)?.name || id} /{' '}
                  {t(
                    'Lương riêng trong khoảng đề xuất (USD, tùy chọn)',
                    'Individual pay within range (USD, optional)',
                  )}
                  <input
                    type="number"
                    min={v.low || 1}
                    max={v.high || undefined}
                    name={'pay-' + id}
                    value={v.poolPay?.[id] ?? ''}
                    onChange={(e) => patch({ poolPay: { ...v.poolPay, [id]: e.target.value } })}
                  />
                </label>
              ))}
            {verdict && (
              <div className="taVerdict" role="status" data-level={verdict}>
                {t('Đánh giá tài chính theo lương tối đa', 'Financial assessment at maximum pay')} /{' '}
                {l.tr(verdict)}
              </div>
            )}
          </>
        )}
        {field(
          'reason',
          t('Lý do đề xuất', 'Proposal rationale') + (required ? ' *' : ''),
          'area',
          { required },
        )}
      </section>
    </>
  );
}
export function Dossier({ j, t, l, f, ta, cpo, staff, pool, db, app }) {
  const changed =
    !ta &&
    (j.selected.some((id) => !staff.some((p) => p.id === id)) ||
      (j.qty > j.selected.length && staff.some((p) => !j.checked?.includes(p.id))) ||
      (j.talentIds || []).slice(0, f.pool).some((id) => !pool.some((p) => p.id === id)));

  const last = j.history?.findLast((x) => !x.assignment)?.time;
  return (
    <div className="dossier">
      <details className="reviewBrief">
        <summary>
          {t('JD và thông tin dự án', 'Job and project details')}
          <span>{j.skills.slice(0, 4).join(', ')}</span>
        </summary>
        {app && (
          <div className="taBrief">
            {[
              [l.tr('Hiring Manager'), l.tr(j.requesterName || j.requesterId)],
              [t('Cấp bậc', 'Seniority'), j.grade],
              [
                t('Kỹ năng', 'Skills'),
                j.skills
                  .map(
                    (s, i) =>
                      s + (+j['years' + i] ? ' (' + j['years' + i] + t(' năm)', ' years)') : ''),
                  )
                  .join(', '),
              ],
              [t('Hình thức', 'Contract'), l.tr(j.contract)],
              [t('Nơi làm việc', 'Location'), j.city],
            ].map(([label, x]) => (
              <div key={label}>
                <small>{label}</small>
                <b>{x || '—'}</b>
              </div>
            ))}
          </div>
        )}
        {!ta && app && (
          <div className="taBrief">
            {j.owner && (
              <div>
                <small>Recruiter</small>
                <b>{j.owner}</b>
              </div>
            )}
            {j.targetDate && (
              <div>
                <small>{t('Hạn hoàn thành', 'Recruitment deadline')}</small>
                <b>{l.fmt(j.targetDate)}</b>
              </div>
            )}
            {Object.entries(j.poolPay || {})
              .filter(([id]) => j.talentIds?.includes(id))
              .map(([id, pay]) => (
                <div key={id}>
                  <small>{pool.find((p) => p.id === id)?.name || id}</small>
                  <b>
                    {pay} USD/{t('tháng', 'month')}
                  </b>
                </div>
              ))}
          </div>
        )}
        {!ta && j.scout && (
          <p>
            {l.tr('Sourcing notes')} / {j.scout}
          </p>
        )}
        {j.requestGroup && (
          <details>
            <summary>
              {t('Yêu cầu', 'Request')} #{j.requestGroup.slice(0, 8)}
            </summary>
            <ul>
              {db.jobs
                .filter((x) => x.requestGroup === j.requestGroup)
                .map((x) => (
                  <li key={x.id}>
                    {x.title} ({x.qty}) / {l.tr(x.gate)}
                  </li>
                ))}
            </ul>
          </details>
        )}
        {j.matchingVersion === 2 && (
          <table>
            <tbody>
              {[
                [t('Dự án', 'Project'), j.projectStart, j.projectEnd],
                [t('Phân bổ', 'Allocation'), j.due, j.endDate],
                [t('Tính phí', 'Billing'), j.billingStart, j.billingEnd],
              ]
                .filter(([, a, b], i) => (i === 1 || j.client !== 'N/A') && (a || b))
                .map(([label, a, b]) => (
                  <tr key={label}>
                    <th>{label}</th>
                    <td>{a || '—'}</td>
                    <td>{b || '—'}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        )}
      </details>
      {!!j.suggestions?.length && (
        <div>
          <b>
            {t(
              'HM đề xuất, cần xác minh trước khi bố trí',
              'HM suggestions to verify before staffing',
            )}
          </b>
          <ul>
            {j.suggestions.map((r) => {
              const p = (r.internal ? app?.people || db.people : db.candidates)?.find(
                (x) => x.id === r.id,
              );
              const fit = p?.skills && fitProfile(p, j);
              return (
                <li key={r.id}>
                  {r.internal ? t('Nội bộ', 'Internal') : 'Talent Pool'} / {p?.name || '#' + r.id}
                  {fit && (
                    <ul>
                      <li>
                        {t('Điểm phù hợp', 'Match score')} {fit.score}%
                      </li>
                      {!!fit.missing.length && (
                        <li>
                          {t('Chưa đạt ', 'Missing ')}
                          {fit.missing.join(', ')}
                        </li>
                      )}
                      {!!fit.verify.length && (
                        <li>
                          {t('Cần xác minh ', 'Verify ')}
                          {fit.verify.join(', ')}
                        </li>
                      )}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {changed && (
        <blockquote>
          {t(
            'Nguồn đã thay đổi. Cần rà soát lại trước khi duyệt.',
            'Availability changed. Review before approving.',
          )}
        </blockquote>
      )}
      {j.attachment && <Attachment file={j.attachment} t={t} />}
      {(ta || cpo) && j.purpose && <p>{j.purpose}</p>}
      {j.hmReason && <p>HM / {j.hmReason}</p>}
      {j.benchReason && <p>TAM / {j.benchReason}</p>}
      {ta && last && app && (
        <small>
          {j.taAccepted ? t('Hạn trình CPO', 'Submit by') : t('Hạn tiếp nhận', 'Accept by')} /{' '}
          {new Date(timing(j, db.rules).due).toLocaleString(l.locale)}
        </small>
      )}
      {last && (!app || !ta) && (
        <small>
          {t('Đã chờ', 'Waiting')} {Math.floor((Date.now() - last) / 3600000)}h /{' '}
          {db.rules?.sla || 48}h
        </small>
      )}
      {j.holdUntil > 0 && (
        <small>
          {' '}
          / {l.tr('Reserved until')} {new Date(j.holdUntil).toLocaleString(l.locale)}
        </small>
      )}
      <details>
        <summary>
          {t('Yêu cầu gốc và lịch sử', 'Original brief and history')} / {l.tr(j.demandType)}{' '}
          {j.city}
        </summary>
        <p>
          {[j.am, j.priority && l.tr(j.priority), j.contract, j.contractRef, j.endDate, j.vacancy]
            .filter(Boolean)
            .join(' / ')}
        </p>
        <p>{j.purpose}</p>
        <p>{j.backup}</p>
        {j.inputRate && (
          <p>
            {j.inputRate} {j.currency} / {l.tr(j.unit)} {j.currency === 'VND' && j.fx}{' '}
            {j.unit === 'Day' && j.daysPerMonth}
          </p>
        )}
        <p>
          {j.skills
            .map(
              (s, n) =>
                s +
                ' / ' +
                (j.minimum?.[s] || 1) +
                '/5' +
                (j['years' + n] ? ' / ' + j['years' + n] + t(' năm', ' years') : ''),
            )
            .join('　')}
        </p>
        {j.bonus?.length > 0 && (
          <p>
            {l.tr('Nice to have')} / {j.bonus.join(', ')}
          </p>
        )}
        {Object.entries(jdLabels).map(
          ([k, label]) =>
            j[k] && (
              <div key={k}>
                <b>{l.tr(label)}</b>
                <p>{j[k]}</p>
              </div>
            ),
        )}
        {j.history?.map((x, n) => (
          <div key={n}>
            <b>
              {x.actor || x.role} → {x.gate}
            </b>{' '}
            / {new Date(x.time).toLocaleString(l.locale)} {x.reason}
            {x.changes
              ?.filter(
                (a) =>
                  !ta ||
                  !['cost', 'budget', 'envelope', 'internalCost', 'approvedLow'].includes(a.key),
              )
              .map((a) => (
                <p key={a.key}>
                  {a.key} / {String(a.from ?? '—')} → {String(a.to ?? '—')}
                </p>
              ))}
          </div>
        ))}
      </details>
    </div>
  );
}
