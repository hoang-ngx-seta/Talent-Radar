import { Team, Research, Benchmark } from '../TA.jsx';
import { timing, transfers } from '../ta.js';
import { ranked } from '../evaluation.js';
import React from 'react';

import { Candidates } from './Tables.jsx';
import { Attachment } from './IntakePanel.jsx';
import { JobSummary, Fit } from '../JobSummary.jsx';
import { roster } from '../recruiting.js';
import { different } from '../evaluation.js';
import { band } from '../decision.js';
export function RecruiterProposal({ app, db, j, v, t, l, patch, field }) {
  return (
    <section className="reviewProposal">
      <h2>{t('Phân công và dải offer đề xuất', 'Recruiter and proposed offer range')}</h2>
      <div className="pair">
        <label>
          {t('Chuyên viên tuyển dụng', 'Recruiter')}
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
          j.qty > v.selected.length &&
          field('targetDate', t('Hạn hoàn thành tuyển dụng', 'Recruitment deadline'), 'date', {
            value: v.targetDate ?? j.due ?? '',
            max: j.due,
          })}
      </div>
      <div className="pair">
        {field('low', t('Lương tối thiểu (USD/tháng)', 'Min pay ($)'), 'number', { min: 1 })}
        {field('high', t('Lương tối đa (USD/tháng)', 'Max ($/month)'), 'number', {
          min: v.low || 1,
        })}
      </div>

      {app && <Team {...{ db, j, t, patch, v }} />}
      {app && j.qty > v.selected.length && <Benchmark {...{ db, j, t }} />}
    </section>
  );
}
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
        {check('reviewed', t('Đã rà soát nguồn lực nội bộ', 'Internal availability reviewed'), {
          required: true,
        })}
      </section>
      <section className="reviewReason">
        <h2>{t('Cơ sở đề xuất', 'Proposal details')}</h2>
        {outside > 0 && (
          <>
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
export function Dossier({ j, v, t, l, f, ta, cpo, staff, pool, db, app }) {
  const changed =
    !ta &&
    (j.selected.some((id) => !staff.some((p) => p.id === id)) ||
      (j.qty > j.selected.length && staff.some((p) => !j.checked?.includes(p.id))) ||
      (j.talentIds || []).slice(0, f.pool).some((id) => !pool.some((p) => p.id === id)));

  const last = j.history?.findLast((x) => !x.assignment)?.time;
  const reviewFields = [
    [l.tr('Sourcing notes'), !ta && j.scout || null],
    [j.taAccepted ? t('Hạn trình CPO', 'Submit by') : t('Hạn tiếp nhận', 'Accept by'),
      ta && last && app ? new Date(timing(j, db.rules).due).toLocaleString(l.locale) : null],
    [t('Đã chờ', 'Waiting'), last && (!app || !ta)
      ? Math.floor((Date.now() - last) / 3600000) + 'h / ' + (db.rules?.sla || 48) + 'h' : null],
    [l.tr('Reserved until'), j.holdUntil > 0 ? new Date(j.holdUntil).toLocaleString(l.locale) : null],
  ];
  return (
    <div className="dossier">
      <JobSummary
        j={
          ta
            ? {
                ...j,
                owner: v.owner,
                selected: v.selected,
                talentIds: v.talentIds,
                benchReason: v.reason,
              }
            : j
        }
        d={app || db}
        review
        reviewFields={reviewFields}
        funded={!ta && app ? (cpo ? f.count : j.funded) : undefined}
      />
      {!ta && app && !!j.talentIds?.some((id) => j.poolPay?.[id]) && (
        <div className="taBrief">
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
      {j.requestGroup && (
        <details>
          <summary>{t('Các vị trí cùng yêu cầu', 'Related positions')}</summary>
          <div className="jobSheet">
            <table>
              <thead><tr><th>{l.tr('Position')}</th><th>{t('Số lượng', 'Seats')}</th><th>{l.tr('Current step')}</th></tr></thead>
              <tbody>{db.jobs.filter((x) => x.requestGroup === j.requestGroup).map((x) => (
                <tr key={x.id}><td>{x.title}</td><td>{x.qty}</td><td>{l.tr(x.gate)}</td></tr>
              ))}</tbody>
            </table>
          </div>
        </details>
      )}

      {!!j.suggestions?.length && (
        <div className="jobSheet">
          <table>
            <thead>
              <tr>
                <th>{t('HM đề xuất', 'HM suggestion')}</th>
                <th>{l.tr('Source')}</th>
                <th>{t('Cần xác minh', 'Verify')}</th>
              </tr>
            </thead>
            <tbody>
              {j.suggestions.map((r) => {
                const p = (
                  r.internal ? app?.people || db.people : app?.candidates || db.candidates
                )?.find((x) => x.id === r.id);
                return (
                  <tr key={r.id}>
                    <td>{p?.name || '—'}</td>
                    <td>{r.internal ? t('Nội bộ', 'Internal') : 'Talent Pool'}</td>
                    <td>{p?.skills && <Fit person={p} job={j} />}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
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

    </div>
  );
}
