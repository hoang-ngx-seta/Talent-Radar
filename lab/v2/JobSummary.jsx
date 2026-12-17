import { ScoreHint } from './ScoreHint.jsx';
import React from 'react';
import { useLanguage } from './i18n.js';
import { gap } from './model.js';
import { fitProfile, term } from './requests/matching.js';
import './job-summary.css';

export function Fit({ person, job }) {
  const { lang } = useLanguage(),
    vi = lang === 'vi';
  const fit = fitProfile(person, job);
  const describe = (skill, unknown) => {
    const key = person.skills.find((s) => s.toLowerCase() === skill.toLowerCase());
    if (!key) return skill;
    const years = Number(job['years' + job.skills.indexOf(skill)]);
    const level = person.levels?.[key];
    const min = job.minimum?.[skill] || 1;
    const exp = person.experience?.[key];
    const reasons = [];
    if (unknown) {
      if (level == null) reasons.push(vi ? 'cấp độ' : 'level');
      if (years && exp == null) reasons.push(vi ? 'kinh nghiệm' : 'experience');
    } else {
      if (level != null && level < min)
        reasons.push(vi ? `cấp ${level}, cần ${min}` : `level ${level}, needs ${min}`);
      if (years && exp != null && exp < years)
        reasons.push(vi ? `${exp} năm, cần ${years}` : `${exp} years, needs ${years}`);
    }
    return reasons.length ? skill + ' (' + reasons.join(', ') + ')' : skill;
  };
  const groups = [
    [
      vi ? 'Phù hợp' : 'Meets',
      [
        ...fit.matched.map((s) =>
          fit.missing.includes(s) || fit.verify.includes(s)
            ? s + (vi ? ' (cấp độ)' : ' (level)')
            : s,
        ),
        ...fit.bonus,
        fit.gradeOk && job.grade,
      ],
    ],
    [
      vi ? 'Chưa phù hợp' : 'Gaps',
      [
        ...fit.missing.map((s) => describe(s, false)),
        job.grade &&
          !fit.gradeOk &&
          (person.grade || person.seniority) &&
          (vi ? 'Cấp bậc' : 'Grade'),
      ],
    ],
    [
      vi ? 'Cần xác minh' : 'Verify',
      [
        ...fit.verify.map((s) => describe(s, true)),
        job.grade && !person.grade && !person.seniority && (vi ? 'Cấp bậc' : 'Grade'),
      ],
    ],
  ];
  const free = person.free || person.available;
  if (job.due)
    groups[!free ? 2 : free > job.due ? 1 : 0][1].push(vi ? 'Ngày bắt đầu' : 'Start date');
  return (
    <div className="fitBreak">
      <div>
        <b>{fit.score}%</b>
        <ScoreHint t={(v, e) => (vi ? v : e)} />
      </div>
      {groups.map(
        ([label, values]) =>
          values.some(Boolean) && (
            <div key={label}>
              <strong>{label}</strong>
              <ul>
                {values.filter(Boolean).map((value, i) => (
                  <li key={i}>{value}</li>
                ))}
              </ul>
            </div>
          ),
      )}
    </div>
  );
}

export function JobSummary({ j, d, review = false, reviewFields = [], funded, section }) {
  const { tr, lang, locale, fullDate } = useLanguage();
  const t = (v, e) => (lang === 'vi' ? v : e);
  const fmt = (x) => (x ? fullDate(x) : '—');
  const number = (x) => Number(x).toLocaleString(locale, { maximumFractionDigits: 2 });
  const fields = [
    [tr('Project'), j.client],
    [tr('Required by'), fmt(j.due)],
    [tr('Requested by'), tr(j.requesterName || j.requestedBy || j.requesterId || '—')],
    [tr('Recruiter'), j.owner || '—'],
    [tr('Vacancies'), number(gap(j)) + ' / ' + j.qty],
    [tr('Grade'), j.grade],
    [tr('Demand type'), tr(j.demandType)],
    [tr('Priority'), tr(j.priority)],
    [tr('Account manager'), j.am],
    [tr('Work location'), j.city],
    [tr('Region'), tr(j.region)],
    [tr('Contract type'), tr(j.contract)],
    [tr('Contract reference'), j.contractRef],
    [tr('Vacant position ID'), j.vacancy],
    [tr('Round'), j.rounds?.map(tr).join(' → ')],
    [t('Hạn tuyển', 'Hiring deadline'), j.targetDate && fmt(j.targetDate)],
    [t('Phân bổ (MM)', 'Allocation (MM)'), j.endDate && number(term(j.due, j.endDate))],
    ['Allocation', j.endDate && fmt(j.due) + ' – ' + fmt(j.endDate)],
    ['Billing', j.billingStart && fmt(j.billingStart) + ' – ' + fmt(j.billingEnd)],
    [
      tr('Billable months'),
      j.months ? number(term(j.billingStart, j.billingEnd) ?? j.months) : null,
    ],
    [
      t('Đơn giá', 'Rate'),
      review && j.inputRate ? number(j.inputRate) + ' ' + j.currency + ' / ' + tr(j.unit) : null,
    ],
    ...reviewFields,
    [tr('Business justification'), j.purpose],
    [tr('Fallback plan'), j.backup],
    ...Object.entries({
      description: 'About the role',
      responsibilities: 'Responsibilities',
      requirements: 'Requirements',
      preferred: 'Nice to have',
      benefits: 'Benefits',
    }).map(([key, label]) => [tr(label), j[key]]),
  ].filter(([, x]) => x != null && x !== '');
  const source = (a, b, known = true) =>
    known
      ? [
          a?.length || 0,
          b?.length || 0,
          Math.max(0, j.qty - (a?.length || 0) - (b?.length || 0)),
          j.qty,
        ]
      : Array(4).fill('—');
  const hm = source(j.hmInternal, j.hmTalent),
    tam = source(j.selected, j.talentIds, Array.isArray(j.selected));
  if (!j.external && hm[2] > 0) hm[2] = t('Chờ đề xuất', 'Undecided') + ' (' + hm[2] + ')';
  const approvedInternal = Math.min(j.selected?.length || 0, funded);
  const pool = Math.min(j.talentIds?.length || 0, funded - approvedInternal);
  const approved = Number.isFinite(funded)
    ? [approvedInternal, pool, funded - approvedInternal - pool, funded]
    : null;
  const labels = {
    title: 'Position title',
    grade: 'Grade',
    qty: t('Số lượng', 'Headcount'),
    client: 'Project',
    due: 'Required by',
    city: 'Work location',
    priority: 'Priority',
    description: 'About the role',
    skills: 'Skills',
    responsibilities: 'Responsibilities',
    requirements: 'Requirements',
    preferred: 'Nice to have',
    benefits: 'Benefits',
    billingStart: t('Bắt đầu tính phí', 'Billing start'),
    billingEnd: t('Kết thúc tính phí', 'Billing end'),
    endDate: 'Allocation end',
    owner: 'Recruiter',
    rounds: 'Round',
    monthly: t('Giá bán', 'Selling rate'),
    costRows: t('Chi phí / MM', 'Cost / MM'),
    budget: t('Trần lương', 'Salary cap'),
    funded: t('SL duyệt', 'Approved headcount'),
  };
  const changeValue = (key, value) => {
    if (value == null || value === '') return '—';
    if (key === 'costRows')
      return value.map((r, i) => '#' + (i + 1) + ' USD ' + number(r.cost)).join(', ');
    if (Array.isArray(value)) return value.map(tr).join(', ') || '—';
    if (
      ['due', 'endDate', 'billingStart', 'billingEnd'].includes(key) &&
      /^\d{4}-\d{2}-\d{2}$/.test(value)
    )
      return fmt(value);
    return key === 'priority' ? tr(value) : String(value);
  };
  const LogContainer = section ? 'section' : 'details';
  const finance =
    section === 'history' && ['margin', 'rate', 'budget'].every((k) => d.access?.field?.(k));
  const history = (j.history || []).map((h) => ({
    ...h,
    changes: h.changes?.filter(
      (c) =>
        Object.hasOwn(labels, c.key) &&
        (finance || !['monthly', 'costRows', 'budget'].includes(c.key)),
    ),
  }));
  return (
    <div className="jobSummary">
      {(section === 'history' || (!section && history.length > 0)) && (
        <LogContainer open={section ? undefined : true} className="approvalLog">
          {section ? (
            <h3>{t('Lịch sử duyệt', 'Approval history')}</h3>
          ) : (
            <summary>{t('Lịch sử duyệt', 'Approval history')}</summary>
          )}
          <div className="jobSheet">
            <table>
              <thead>
                <tr>
                  {[
                    '#',
                    t('Bước', 'Step'),
                    t('Hành động', 'Action'),
                    t('Người xử lý', 'Actor'),
                    t('Thời gian', 'Time'),
                    t('Lý do', 'Reason'),
                  ].map((x) => (
                    <th key={x}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {history.map((h, i) => {
                  const role = (x) =>
                    ({ 'Hiring Manager': 'HM', 'TA Manager': 'TAM' })[x] || tr(x || '—');
                  const order = ['Hiring Manager', 'TA Manager', 'CPO', 'CEO'];
                  const event = h.assignment
                    ? t('Phân công', 'Assigned')
                    : h.gate === 'Declined'
                      ? t('Từ chối', 'Declined')
                      : h.gate === 'Approved'
                        ? t('Đã duyệt', 'Approved')
                        : h.role === h.gate
                          ? t('Cập nhật', 'Updated')
                          : (order.indexOf(h.gate) < order.indexOf(h.role)
                              ? t('Trả về ', 'Return to ')
                              : i && h.role === 'Hiring Manager'
                                ? t('Gửi lại ', 'Resubmit to ')
                                : t('Trình ', 'Submit to ')) + role(h.gate);
                  return (
                    <tr key={i}>
                      <td data-label={'#'}>{String(i + 1).padStart(2, '0')}</td>
                      <td data-label={t('Bước', 'Step')}>{role(h.role)}</td>
                      <td data-label={t('Hành động', 'Action')}>
                        {event}
                        {!!h.changes?.length && (
                          <details>
                            <summary>{t('Chi tiết', 'Details')}</summary>
                            <table>
                              <thead>
                                <tr>
                                  <th>{t('Trường', 'Field')}</th>
                                  <th>{t('Trước', 'Before')}</th>
                                  <th>{t('Sau', 'After')}</th>
                                </tr>
                              </thead>
                              <tbody>
                                {h.changes.map((c) => (
                                  <tr key={c.key}>
                                    <td>{tr(labels[c.key])}</td>
                                    <td>{changeValue(c.key, c.from)}</td>
                                    <td>{changeValue(c.key, c.to)}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </details>
                        )}
                      </td>
                      <td data-label={t('Người xử lý', 'Actor')}>{tr(h.actor || h.role || '—')}</td>
                      <td data-label={t('Thời gian', 'Time')}>
                        {h.time
                          ? new Date(h.time).toLocaleString(locale, {
                              dateStyle: 'short',
                              timeStyle: 'short',
                            })
                          : '—'}
                      </td>
                      <td data-label={t('Lý do', 'Reason')}>
                        {h.reason || (finance && h.financeNote) || '—'}
                      </td>
                    </tr>
                  );
                })}
                {['Hiring Manager', 'TA Manager', 'CPO', 'CEO'].includes(j.gate) && (
                  <tr>
                    <td data-label={'#'}>{String(history.length + 1).padStart(2, '0')}</td>
                    <td data-label={t('Bước', 'Step')}>
                      {j.gate === 'TA Manager' ? 'TAM' : tr(j.gate)}
                    </td>
                    <td data-label={t('Hành động', 'Action')}>
                      <strong>{t('Chờ duyệt', 'Pending')}</strong>
                    </td>
                    <td data-label={t('Người xử lý', 'Actor')}>{j.delegate?.name || tr(j.gate)}</td>
                    <td data-label={t('Thời gian', 'Time')}>—</td>
                    <td data-label={t('Lý do', 'Reason')}>—</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </LogContainer>
      )}
      {(!section || section === 'summary') && (
        <>
          <h3>{t('Thông tin vị trí', 'Job details')}</h3>
          <dl className="jobFacts factGrid">
            {fields.map(([k, x]) => (
              <div key={k} className={typeof x === 'string' && x.length > 60 ? 'wide' : undefined}>
                <dt>{k}</dt>
                <dd>{x}</dd>
              </div>
            ))}
          </dl>
          {!!j.skills?.length && (
            <div className="jobSheet">
              <table>
                <thead>
                  <tr>
                    {[tr('Skills'), t('Loại', 'Type'), t('Cấp độ', 'Level'), t('Năm', 'Years')].map(
                      (h) => (
                        <th key={h}>{h}</th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {[...j.skills, ...(j.bonus || [])].map((s, i) => {
                    const extra = i >= j.skills.length;
                    return (
                      <tr key={i}>
                        <td>{s}</td>
                        <td>{extra ? tr('Nice to have') : t('Bắt buộc', 'Required')}</td>
                        <td>{(extra ? j.bonusCriteria?.[s]?.level : j.minimum?.[s]) || 1}/5</td>
                        <td>{(extra ? j.bonusCriteria?.[s]?.years : j['years' + i]) || '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
      {(!section || section === 'sources') && (j.workflow || j.hmInternal || j.selected) && (
        <>
          <h3>{t('Đề xuất nguồn tuyển', 'Staffing proposals')}</h3>
          <div className="jobSheet">
            <table aria-label={t('Phân bổ nguồn lực', 'Staffing mix')}>
              <thead>
                <tr>
                  <th>{tr('Source')}</th>
                  <th>HM</th>
                  <th>TAM</th>
                  {section && <th>Δ</th>}
                  {approved && <th>CPO</th>}
                </tr>
              </thead>
              <tbody>
                {[
                  t('Nội bộ', 'Internal'),
                  'Talent Pool',
                  t('Tuyển ngoài', 'External'),
                  t('Tổng', 'Total'),
                ].map((k, i) => (
                  <tr key={k}>
                    <th scope="row">{k}</th>
                    <td>{hm[i]}</td>
                    <td>{tam[i]}</td>
                    {section && (
                      <td>
                        {Number.isFinite(hm[i]) && Number.isFinite(tam[i]) ? tam[i] - hm[i] : '—'}
                      </td>
                    )}
                    {approved && <td>{approved[i]}</td>}
                  </tr>
                ))}
                {(j.hmReason || j.benchReason) && (
                  <tr>
                    <th>{tr('Proposal rationale')}</th>
                    <td>{j.hmReason || '—'}</td>
                    <td>{j.benchReason || '—'}</td>
                    {section && <td>—</td>}
                    {approved && <td>{j.cpoNote || '—'}</td>}
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {(() => {
            const rows = [
              ['hmInternal', 'selected', d?.people, true],
              ['hmTalent', 'talentIds', d?.candidates, false],
            ].flatMap(([a, b, list, internal]) =>
              [...new Set([...(j[a] || []), ...(j[b] || [])])]
                .map((id) => list?.find((p) => p.id === id))
                .filter((p) => p?.skills)
                .map((p) => ({ p, a, b, internal })),
            );
            if (!rows.length) return null;
            return (
              <div className="jobSheet profileScores">
                <table aria-label={t('Nhân sự được đề xuất', 'Proposed people')}>
                  <thead>
                    <tr>
                      {[
                        t('Tên', 'Name'),
                        t('Nguồn', 'Source'),
                        t('Kỹ năng khớp', 'Matched skills'),
                        t('Cấp bậc', 'Seniority'),
                        t('Sẵn sàng từ', 'Available from'),
                        t('Điểm', 'Score'),
                        t('Đã chọn', 'Picked by'),
                      ].map((h) => (
                        <th key={h}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(({ p, a, b, internal }) => {
                      const fit = fitProfile(p, j);
                      const free = p.free || p.available;
                      const picks = [
                        j[a]?.includes(p.id) && 'HM',
                        j[b]?.includes(p.id) && 'TAM',
                        approved &&
                          j[b]?.slice(0, internal ? approvedInternal : pool).includes(p.id) &&
                          'CPO',
                      ].filter(Boolean);
                      return (
                        <tr key={a + p.id}>
                          <th scope="row">
                            {p.name}
                            {p.cv?.data && d?.allowed?.('candidates') && (
                              <a href={p.cv.data} download={p.cv.name}>
                                CV
                              </a>
                            )}
                            {!review && d.allowed(internal ? 'skills' : 'candidates') && (
                              <button
                                type="button"
                                className="link"
                                onClick={() => d.open(internal ? 'worker' : 'candidate', p.id)}
                              >
                                {t('Xem hồ sơ', 'View profile')}
                              </button>
                            )}
                          </th>
                          <td data-label={t('Nguồn', 'Source')}>
                            {internal
                              ? t('Nội bộ', 'Internal')
                              : p.lastContact || p.previousMeetings?.length
                                ? t('Đã liên hệ', 'Prior contacts')
                                : 'Talent Pool'}
                          </td>
                          <td data-label={t('Kỹ năng khớp', 'Matched skills')}>
                            {fit.matched.join(', ') || '—'}
                          </td>
                          <td data-label={t('Cấp bậc', 'Seniority')}>
                            {p.grade || p.seniority || '—'}
                          </td>
                          <td data-label={t('Sẵn sàng từ', 'Available from')}>
                            {free ? fmt(free) : '—'}
                          </td>
                          <td data-label={t('Điểm', 'Score')}>
                            <details className="scorePop">
                              <summary>
                                <b>{fit.score}%</b>
                                <span aria-hidden="true">?</span>
                              </summary>
                              <Fit person={p} job={j} />
                            </details>
                          </td>
                          <td data-label={t('Đã chọn', 'Picked by')}>{picks.join(', ') || '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            );
          })()}
        </>
      )}
    </div>
  );
}
