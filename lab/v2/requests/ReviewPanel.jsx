import { accepted, gateLabel } from '../workflow.js';
import { Team, Research, Benchmark } from '../TA.jsx';
import { timing, transfers } from '../ta.js';
import { rank, ranked } from '../evaluation.js';
import { nearTalent } from '../decision.js';
import React from 'react';

import { Candidates } from './Tables.jsx';
import { Attachment } from './IntakePanel.jsx';
import { JobSummary, Fit } from '../JobSummary.jsx';
import { roster } from '../recruiting.js';
import { different } from '../evaluation.js';
import { PayLevel } from '../CandidateReview.jsx';
import { date } from '../model.js';
const today = date();
export function RecruiterProposal({ app, db, j, v, t, l, patch, field }) {
  return (
    <section className="reviewProposal">
      <h2>{t('Đề xuất tuyển dụng', 'Hiring proposal')}</h2>
      {app && (
        <div className="pair">
          {field('targetDate', t('Ngày bắt đầu dự kiến', 'Expected start date'), 'date', {
            value: v.targetDate ?? j.due ?? '',
            min: j.due && j.due < today ? j.due : today,
            max: j.due,
            required: false,
          })}
          {field('targetEnd', t('Ngày kết thúc dự kiến', 'Expected end date'), 'date', {
            value: v.targetEnd ?? j.endDate ?? '',
            min: v.targetDate ?? j.due ?? today,
            required: false,
          })}
        </div>
      )}
      <div className="pair">
        {field('low', t('Lương offer đề xuất – từ (USD/tháng)', 'Proposed salary – from (USD/month)'), 'number', { min: 1 })}
        {field('high', t('Lương offer đề xuất – đến (USD/tháng)', 'Proposed salary – to (USD/month)'), 'number', {
          min: v.low || 1,
        })}
      </div>

      {app ? (
        <Team {...{ db, j, t, patch, v }} />
      ) : (
        <label>
          {t('Chuyên viên tuyển dụng', 'Recruiter')}
          <select
            name="owner"
            value={v.owner}
            required
            onChange={(e) => patch({ owner: e.target.value })}
          >
            <option value="">{l.tr('Choose a recruiter.')}</option>
            {roster(db, j).map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
      )}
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
  // People who cover part of the need: listed so the TAM sees why they fall short.
  const listed = new Set([...staff, ...later].map((p) => p.id));
  const near = app
    ? db.people
        .filter(
          (p) =>
            !p.inactive &&
            !listed.has(p.id) &&
            j.skills.some((s) => p.skills?.some((x) => x.toLowerCase() === s.toLowerCase())),
        )
        .map((p) => ({ ...p, fit: rank(p, j), partial: true }))
    : [];
  const nearPool = app ? nearTalent(db, j).filter((c) => !pool.some((x) => x.id === c.id)) : [];
  const permissions = app ? transfers(db, j, v.selected) : [];
  const outside = j.qty - v.selected.length;
  // Level of the last saved maximum pay. Evaluated on save only, so the TAM cannot
  // probe the ceiling by typing.
  const verdict = outside ? j.payCheck?.range?.level || null : null;
  const required =
    different(j, v.selected, v.talentIds) ||
    (outside > 0 && (staff.length > v.selected.length || verdict === 'Over'));
  return (
    <>
      <section className="widePanel">
        <Candidates
          {...{ staff: [...staff, ...later, ...near], pool: [...pool, ...nearPool], v, patch, t, l, j, app }}
        />
        {permissions.map((r) => (
          <p className="taVerdict" key={r.key}>
            {r.person} ({r.project}):{' '}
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
            <summary>{t('Tìm thêm ứng viên', 'Find more candidates')}</summary>
            <p>
              {t(
                'Bạn có thể lập danh sách sơ bộ. Chờ duyệt rồi mới gửi offer hoặc hứa tuyển.',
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
        {check('reviewed', t('Đã kiểm tra nhân sự nội bộ', 'Internal availability reviewed'), {
          required: true,
        })}
      </section>
      <section className="reviewReason">
        <h2>{t('Căn cứ đề xuất', 'Proposal details')}</h2>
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
              <p className="payLevelRow" role="status">
                <span>{t('Mức lương tối đa đã lưu', 'Saved maximum pay')}</span>
                <PayLevel level={verdict} />
              </p>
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
    [accepted(j) ? t('Hạn trình CPO', 'Submit by') : t('Hạn tiếp nhận', 'Accept by'),
      ta && last && app ? l.dateTime(timing(j, db.rules).due) : null],
    [t('Đã chờ', 'Waiting'), last && (!app || !ta)
      ? Math.floor((Date.now() - last) / 3600000) + t(' giờ / hạn ', ' h of ') + (db.rules?.sla || 48) + t(' giờ', ' h') : null],
    [l.tr('Reserved until'), j.holdUntil > 0 ? l.dateTime(j.holdUntil) : null],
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
                <tr key={x.id}><td>{x.title}</td><td>{x.qty}</td><td>{l.tr(gateLabel(x))}</td></tr>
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
            'Nhân sự phù hợp đã thay đổi. Cần kiểm tra lại trước khi duyệt.',
            'Availability changed. Review before approving.',
          )}
        </blockquote>
      )}
      {j.attachment && <Attachment file={j.attachment} t={t} />}

    </div>
  );
}
