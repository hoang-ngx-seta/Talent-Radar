import {interviewName} from './roundCredit.js';
import { ScoreTable, scoreRows } from './ScoreTable.jsx';
import { ScoreHint } from './ScoreHint.jsx';
import { Facts, Metrics } from './ProfileUI.jsx';
import React from 'react';
import { useLanguage } from './i18n.js';
import { gap } from './model.js';
import { fitProfile, term } from './requests/matching.js';
import { Margin, usd } from './requests/DecisionParts.jsx';
import { scenario } from './decision.js';
import { targetGM } from './approvalFinance.js';
import { gateLabel } from './workflow.js';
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
      if (level == null) reasons.push(vi ? 'mức kỹ năng' : 'level');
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
            ? s + (vi ? ' (mức kỹ năng)' : ' (level)')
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
          (vi ? 'Cấp bậc' : 'Seniority'),
      ],
    ],
    [
      vi ? 'Cần xác minh' : 'Verify',
      [
        ...fit.verify.map((s) => describe(s, true)),
        job.grade && !person.grade && !person.seniority && (vi ? 'Cấp bậc' : 'Seniority'),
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

function bandName(t, band) {
  return {
    ready: t('Đáp ứng ngay', 'Ready'),
    potential: t('Tiềm năng', 'Potential'),
    unmet: t('Chưa đáp ứng', 'Below requirements'),
  }[band];
}
function matchReasons(m,t){
  return {
    skills:t('Thiếu kỹ năng hoặc cấp độ','Missing skills or level') + ' · ' + m.missing.join(', '),
    evidence:t('Cần xác minh','Verify') + ' · ' + m.verify.join(', '),
    capacity:t('Cần xem lại lịch phân bổ','Review allocation dates'),
    hold:t('Đang được giữ chỗ cho vị trí khác','Reserved for another position'),
    score:t('Điểm dưới ngưỡng đáp ứng ngay','Below the ready threshold'),
    grade:t('Chưa đạt cấp bậc yêu cầu','Grade requirement not met'),
    requirements:t('Cần bổ sung tiêu chí','Review requirements'),
  };
}
export function MatchDetails({ person }) {
  const { lang, fullDate } = useLanguage();
  const t = (vi,en) => lang === 'vi' ? vi : en;
  const m = person.match;
  const reasons = matchReasons(m,t);
  return (
    <details data-band={m.band}>
      <summary>
        <strong>{person.name} · {m.score}%</strong> · {bandName(t,m.band)}
        <span> · {t('Rảnh','Free')} {m.free}%</span>
        {m.required.filter(x=>x.freshness==='review').map(x=><span key={x.skill}> · {x.skill} {t('cần rà soát','needs review')}</span>)}
      </summary>
      <div className="radarDetail">
        <p>{fullDate(m.start)} – {m.end === '9999-12-31' ? t('Chưa có ngày kết thúc','Open end') : fullDate(m.end)}
          {' · '}{t('Cần','Requires')} {m.requiredPct}%</p>
        {m.reasons.map(k=><p key={k}>{reasons[k]}</p>)}
        <strong>{m.band === 'ready' ? t('Có thể đề xuất bố trí','Available for proposal')
          : m.band === 'potential' ? t('Xem xét lịch và điều kiện còn thiếu','Review schedule and outstanding conditions')
          : t('Tìm người khác cho vị trí này','Consider another person for this position')}</strong>
        <ScoreTable fit={m} t={t} />
        <div className="matchSkills">
          {[...m.required,...m.preferred].filter(x => x.years > 0 || x.last).map(x=><div key={x.skill}>
            <strong>{x.skill}</strong>
            {x.years > 0 && <span>{x.days + t(' ngày đã xác minh, cần ',' verified days, requires ') + x.years + t(' năm',' years')}</span>}
            {x.last && <span>{t('Gần nhất ','Last used ') + fullDate(x.last)}</span>}
          </div>)}
        </div>
        {m.projects.length > 0 ? <strong>{t('Dự án đã xác minh','Verified projects')}</strong>
          : <span>{t('Chưa có dự án liên quan đã xác minh','No verified relevant projects')}</span>}
        {m.projects.map(e=><p key={e.id}>{e.project} · {e.role} · {e.domain}
          <br/>{fullDate(e.start)} – {fullDate(e.end)} · {e.overlap.join(', ')}
          <br/>{e.evidence}</p>)}
      </div>
    </details>
  );
}

export function MatchList({ ranking }) {
  const { lang } = useLanguage();
  const t = (vi,en) => lang === 'vi' ? vi : en;
  const title=t('Đánh giá nội bộ','Internal assessment');
  return <details className="forecastSettings" data-matches="internal">
    <summary>{title}</summary>
    <div className="internalMatrix">
      <table aria-label={title}>
        <thead><tr>{[t('Họ tên','Name'),t('Điểm','Score'),t('Tiêu chí','Criteria'),t('Lý do','Reasons')].map(h=><th scope="col" key={h}>{h}</th>)}</tr></thead>
        <tbody>{ranking.map(({id,name,match:m})=>{
          const reasons=matchReasons(m,t);
          return <tr key={id} data-band={m.band}>
            <th scope="row">{name}<small>{t('Rảnh','Free')} {m.free}% · {t('Cần','Needed')} {m.requiredPct}%</small></th>
            <td><strong>{m.score}%</strong><small>{bandName(t,m.band)}</small></td>
            <td>{scoreRows(m,t).map(row=><div key={row.key}>
              <b>{row.label}</b> · {row.points} / {row.weight}<small>{row.result}</small>
            </div>)}</td>
            <td>{m.reasons.length ? <ul>{m.reasons.map(key=><li key={key}>{reasons[key]}</li>)}</ul>
              : t('Đủ điều kiện và có thể tham gia đúng hạn','Meets requirements and available on time')}</td>
          </tr>;
        })}</tbody>
      </table>
    </div>
  </details>;
}

export function JobSummary({ j, d, review = false, reviewFields = [], funded, section, staffing = false }) {
  const { tr, lang, locale, fullDate } = useLanguage();
  const t = (v, e) => (lang === 'vi' ? v : e);
  const fmt = (x) => (x ? fullDate(x) : '—');
  const number = (x) => Number(x).toLocaleString(locale, { maximumFractionDigits: 2 });
  // Some previews render this without a signed-in role; they see no money.
  const can = (k) => (d?.access?.field?.(k) ?? 0) > 0;
  const seesMoney = can('margin') && can('budget');
  const money = seesMoney ? { ...scenario(j) } : {};
  // An approved position always has a rate and a salary ceiling; that is enough for its margin.
  if (seesMoney && money.margin == null && j.monthly > 0 && j.budget > 0)
    money.margin =
      (100 * (j.monthly - j.budget * (1 + (j.overhead ?? d.db?.rules?.overhead ?? 20) / 100))) /
      j.monthly;
  const keyFacts = [
    // Where the request stands, for anyone opening it before approval.
    [t('Trạng thái', 'Status'), !review && j.gate !== 'Approved' && j.gate && tr(gateLabel(j))],
    [
      t('Người soạn thay', 'Drafted on behalf by'),
      !review &&
        j.submittedBy &&
        (d?.db?.directory?.find((u) => u.id === j.submittedBy)?.name ||
          tr({ recruiter: 'Recruiter', ta_manager: 'TA Manager' }[j.submittedBy] || j.submittedBy)),
    ],
    [tr('Project'), j.client],
    [t('Đề nghị ban đầu','Originally requested'),j.originalQty],
    [t('Phân bổ','Effort'),j.requiredPct && (j.requiredPct+'% × '+j.qty+' = '+(j.requiredPct*j.qty/100)+' FTE')],
    ['CEO',j.ceoMessage?.reason],
    [
      t('Giá bán cho khách / tháng', 'Client rate / month'),
      !review && j.gate !== 'Approved' && can('rate') && (j.monthly || j.hmRate) > 0 &&
        usd(j.monthly || j.hmRate),
    ],
    [tr('Monthly salary (USD)'), staffing && !d?.live && (j.publicSalary || d?.plan || d?.role === 'CEO') && j.salary && usd(j.salary)],
    [staffing ? t('Hạn cần nhân sự', 'Required by') : tr('Required by'), fmt(j.due)],
    !staffing && [
      t('Số người cần', 'Headcount'),
      gap(j) === j.qty
        ? t(`${j.qty} người`, String(j.qty))
        : gap(j) > 0
          ? t(`${j.qty} người, còn thiếu ${number(gap(j))}`, `${j.qty}, ${number(gap(j))} still open`)
          : t(`${j.qty} người, đã đủ`, `${j.qty}, all filled`),
    ],
    [tr('Seniority'), j.grade],
  ].filter((row) => row && row[1]);
  const place = [tr(j.city), j.region && tr(j.region)].filter(Boolean).join(', ');
  const groups = [
    [
      t('Phụ trách', 'People in charge'),
      [
        [tr('Requested by'), tr(j.requesterName || j.requestedBy || j.requesterId)],
        [tr('Recruiter'), j.owner],
        [tr('Account manager'), j.am],
      ],
    ],
    [
      t('Tuyển dụng', 'Recruitment'),
      [
        [tr('Priority'), tr(j.priority)],
        [tr('Demand type'), tr(j.demandType)],
        [t('Hạn tuyển xong', 'Hire by'), j.targetDate && j.targetDate !== j.due && fmt(j.targetDate)],
        [tr('Interview type'), j.rounds?.map(key=>interviewName(key,lang)).join(' → ')],
        [tr('Vacant position ID'), j.vacancy],
        ...reviewFields,
      ],
    ],
    [
      // Money, each line only for the roles allowed to see it.
      t('Tài chính', 'Finance'),
      j.gate === 'Approved' && !review
        ? [
            [
              t('Giá bán cho khách / tháng', 'Client rate / month'),
              can('rate') && j.monthly > 0 && usd(j.monthly),
            ],
            [
              t('Lương offer được duyệt / tháng', 'Approved salary / month'),
              seesMoney &&
                j.budget > 0 &&
                (j.approvedLow && j.approvedLow < j.budget
                  ? usd(j.approvedLow) + ' – ' + usd(j.budget)
                  : t('Tối đa ', 'Up to ') + usd(j.budget)),
            ],
            [
              t('Chi phí ngoài lương', 'Overhead'),
              seesMoney && j.budget > 0 && (j.overhead ?? d.db?.rules?.overhead ?? 20) + '%',
            ],
            [
              t('Biên lợi nhuận', 'Margin'),
              seesMoney && money.margin != null && (
                <Margin value={money.margin} floor={targetGM(d.db)} locale={locale} />
              ),
            ],
            [
              t('Số người được duyệt', 'Approved headcount'),
              seesMoney && j.funded && j.funded + '/' + j.qty,
            ],
            [t('Nguồn ngân sách', 'Budget source'), seesMoney && j.status && tr(j.status)],
          ]
        : [],
    ],
    [
      t('Hợp đồng', 'Contract'),
      [
        [tr('Work location'), place],
        [tr('Contract type'), tr(j.contract)],
        [tr('Contract reference'), j.contractRef],
        [
          t('Thời gian phân bổ', 'Allocation period'),
          j.endDate &&
            fmt(j.due) + ' – ' + fmt(j.endDate) + ' (' + number(term(j.due, j.endDate)) + t(' tháng', ' months') + ')',
        ],
        [
          t('Thời gian tính phí', 'Billing period'),
          j.billingStart && fmt(j.billingStart) + ' – ' + fmt(j.billingEnd),
        ],
        [
          tr('Billable months'),
          j.months ? number(term(j.billingStart, j.billingEnd) ?? j.months) : null,
        ],
        [
          t('Giá bán cho khách', 'Client rate'),
          review && j.inputRate
            ? (j.currency === 'USD' ? usd(Number(j.inputRate)) : number(j.inputRate) + ' ' + j.currency) +
              ' / ' +
              tr(j.unit).toLowerCase()
            : null,
        ],
        [tr('Fallback plan'), j.backup],
      ],
    ],
  ]
    .map(([name, rows]) => [name, rows.filter(([, x]) => x != null && x !== '' && x !== false)])
    .filter(([, rows]) => rows.length);
  const texts = [
    [t('Lý do tuyển', 'Why we are hiring'), j.purpose],
    [tr('About the role'), j.description],
    [tr('Responsibilities'), j.responsibilities],
    [tr('Requirements'), j.requirements],
    [tr('Nice to have'), j.preferred],
    [tr('Benefits'), j.benefits],
  ].filter(([, x]) => x);
  const skillRows = [...(j.skills || []), ...(j.bonus || [])].map((s, i) => {
    const extra = i >= j.skills.length;
    return {
      name: s,
      extra,
      level: (extra ? j.bonusCriteria?.[s]?.level : j.minimum?.[s]) || 0,
      years: (extra ? j.bonusCriteria?.[s]?.years : j['years' + i]) || 0,
    };
  });
  const skillText = (rows) =>
    rows
      .map((r) => {
        // Level 1 is the lowest, so it says nothing about what is required.
        const detail = [
          r.level > 1 && t('mức ', 'level ') + r.level,
          r.years > 0 && r.years + ' ' + t('năm', Number(r.years) === 1 ? 'year' : 'years'),
        ].filter(Boolean);
        return r.name + (detail.length ? ' (' + detail.join(', ') + ')' : '');
      })
      .join(', ');
  const prose = (text) => {
    const parts = String(text)
      .split('\n')
      .map((x) => x.replace(/^\s*[-•*]\s*/, '').trim())
      .filter(Boolean);
    return parts.length > 1 ? (
      <ul>
        {parts.map((x, i) => (
          <li key={i}>{x}</li>
        ))}
      </ul>
    ) : (
      parts[0]
    );
  };
  const sheet = [
    [
      t('Vị trí', 'Position'),
      [
        ...keyFacts,
        [t('Kỹ năng bắt buộc', 'Required skills'), skillText(skillRows.filter((r) => !r.extra))],
        [t('Kỹ năng cộng điểm', 'Bonus skills'), skillText(skillRows.filter((r) => r.extra))],
      ].filter(([, x]) => x),
    ],
    [t('Mô tả công việc', 'Job description'), texts.map(([k, x]) => [k, prose(x)])],
    ...groups,
  ].filter(([, rows]) => rows.length);
  const description = t('Mô tả công việc','Job description');
  const side = [t('Phụ trách','People in charge'),t('Tuyển dụng','Recruitment')];
  const split = sheet.some(([name])=>name===description) && sheet.some(([name])=>side.includes(name));
  const detailColumn = names => <div>{sheet.filter(([name])=>names.includes(name)).map(([name,rows])=>
    <section key={name}><h3>{name}</h3><dl>{rows.map(([label,value],index)=>
      <div key={index}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></section>)}</div>;
  // Short facts sit two to a line (label, value, label, value); long ones take the line.
  const long = (x) => (typeof x === 'string' ? x.length > 40 : typeof x !== 'number');
  const lines = (rows) => {
    const out = [];
    for (const row of rows) {
      const last = out.at(-1);
      if (!long(row[1]) && last?.length === 1 && !long(last[0][1]) && !last.full) last.push(row);
      else out.push([row]);
    }
    return out;
  };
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
    grade: 'Seniority',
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
    monthly: t('Giá bán', 'Client rate'),
    costRows: t('Chi phí / tháng', 'Cost / month'),
    budget: t('Lương offer tối đa', 'Maximum offer salary'),
    funded: t('Số người được duyệt', 'Approved headcount'),
  };
  const r0 = (rows) => Number(rows[0].cost) || 0;
  const changeValue = (key, value) => {
    if (value == null || value === '') return '—';
    if (key === 'costRows')
      return value.length === 1
        ? usd(Math.round(r0(value)))
        : Object.entries(Object.groupBy(value,r=>Math.round(r.cost))).map(([cost,rows])=>rows.length+' × '+usd(+cost)).join(', ');
    if (['monthly', 'budget'].includes(key) && Number.isFinite(+value)) return usd(+value);
    if (Array.isArray(value)) return value.map(tr).join(', ') || '—';
    if (
      ['due', 'endDate', 'billingStart', 'billingEnd'].includes(key) &&
      /^\d{4}-\d{2}-\d{2}$/.test(value)
    )
      return fmt(value);
    return key === 'priority' ? tr(value) : String(value);
  };
  const LogContainer = section ? 'section' : 'details';
  const role = (x) => ({ 'Hiring Manager': 'HM', 'TA Manager': 'TAM' })[x] || tr(x || '—');
  const when = (time) => {
    if (!time) return '—';
    const x = new Date(time);
    const pad = (n) => String(n).padStart(2, '0');
    const day = `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
    return fullDate(day) + ' ' + pad(x.getHours()) + ':' + pad(x.getMinutes());
  };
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
      {staffing && <>
        <Metrics rows={[
          [t('Cần tuyển', 'Required'), number(j.qty)],
          [t('Đã đáp ứng', 'Filled'), number(j.filled)],
          [t('Còn thiếu', 'Open'), number(gap(j))],
        ]}/>
        <div className="jobTable">
          <Facts rows={sheet.flatMap(([, rows]) => rows)} />
        </div>
      </>}
      {(section === 'history' || (!section && history.length > 0)) && (
        <LogContainer open={section ? undefined : true} className="approvalLog">
          {!section && <summary>{t('Lịch sử duyệt', 'Approval history')}</summary>}
          <table className="decTable logTable" aria-label={t('Lịch sử duyệt', 'Approval history')}>
            <thead>
              <tr>
                {[
                  t('Thời gian', 'Time'),
                  t('Người làm', 'By'),
                  t('Việc đã làm', 'Action'),
                  t('Thay đổi', 'Changes'),
                  t('Lý do', 'Reason'),
                ].map((x) => (
                  <th key={x} scope="col">
                    {x}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {history.map((h, i) => {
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
                            ? t('Trả về ', 'Returned to ')
                            : i && h.role === 'Hiring Manager'
                              ? t('Gửi lại ', 'Resubmitted to ')
                              : t('Trình ', 'Sent to ')) + role(h.gate);
                const who = h.actor && h.actor !== h.role ? tr(h.actor) : null;
                const reason =
                  h.reason ||
                  (finance && h.financeNote) ||
                  (h.role === 'Hiring Manager' && !i && j.hmReason);
                return (
                  <tr key={i}>
                    <td data-label={t('Thời gian', 'Time')} title={when(h.time)}>
                      {when(h.time).split(' ')[0]}
                    </td>
                    <td data-label={t('Người làm', 'By')}>
                      {who || role(h.role)}
                      {who && <span className="logRole">{role(h.role)}</span>}
                    </td>
                    <td data-label={t('Việc đã làm', 'Action')}>{event}</td>
                    <td data-label={t('Thay đổi', 'Changes')}>
                      {h.changes?.length ? (
                        <ul className="logChanges">
                          {h.changes.map((c) => (
                            <li key={c.key}>
                              <span>{tr(labels[c.key])}</span>
                              <div>
                                {c.from != null && c.from !== '' && c.from !== 0 && (
                                  <>
                                    <i>{changeValue(c.key, c.from)}</i>
                                    <i aria-hidden="true">→</i>
                                  </>
                                )}
                                <b>{changeValue(c.key, c.to)}</b>
                              </div>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td data-label={t('Lý do', 'Reason')}>{reason || '—'}</td>
                  </tr>
                );
              })}
              {['Hiring Manager', 'TA Manager', 'CPO', 'CEO'].includes(j.gate) && (
                <tr className="logNext">
                  <td data-label={t('Thời gian', 'Time')}>{t('Đang chờ', 'Waiting')}</td>
                  <td data-label={t('Người làm', 'By')}>
                    {j.delegate?.name || role(j.gate)}
                    {j.delegate?.name && <span className="logRole">{role(j.gate)}</span>}
                  </td>
                  <td data-label={t('Việc đã làm', 'Action')} colSpan={3}>
                    {t('Chưa xử lý', 'Not decided yet')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </LogContainer>
      )}
      {!staffing && (!section || section === 'summary') && (
        <>
          <table className="decTable jobTable" aria-label={t('Yêu cầu', 'Request')}>
            {sheet.filter(([name])=>!split || (name!==description && !side.includes(name))).map(([name, rows]) => (
              <tbody key={name}>
                {name !== sheet[0][0] && (
                  <tr className="decGroup">
                    <th colSpan={4} scope="colgroup">
                      {name}
                    </th>
                  </tr>
                )}
                {lines(rows).map((pair) => (
                  <tr key={pair[0][0]} data-wide={pair.length === 1}>
                    {pair.map(([k, x]) => (
                      <React.Fragment key={k}>
                        <th scope="row">{k}</th>
                        <td colSpan={pair.length === 1 ? 3 : 1}>{x}</td>
                      </React.Fragment>
                    ))}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
          {split && <div className="requestColumns">{detailColumn([description])}{detailColumn(side)}</div>}
        </>
      )}
      {(!section || section === 'sources') && (j.workflow || j.hmInternal || j.selected) && (
        <>
          <h3>{t('Đề xuất nguồn tuyển', 'Staffing proposal')}</h3>
          <div className="jobSheet staffingMix">
            <table aria-label={t('Cơ cấu nguồn', 'Staffing mix')}>
              <thead>
                <tr>
                  <th>{t('Nguồn', 'Source')}</th>
                  <th>{t('HM yêu cầu', 'HM request')}</th>
                  <th>{t('TAM đề xuất', 'TAM proposal')}</th>
                  {approved && <th>{t('CEO duyệt', 'CEO approval')}</th>}
                </tr>
              </thead>
              <tbody>
                {[
                  t('Nội bộ', 'Internal'),
                  'Talent Pool',
                  t('Tuyển ngoài', 'External'),
                  t('Tổng', 'Total'),
                ].map((k, i) => {
                  // Sources nobody uses only add rows of zeros.
                  const used = [0, 1, 2].filter((n) => hm[n] || tam[n] || approved?.[n]);
                  if (i < 3 ? !used.includes(i) : used.length < 2) return null;
                  return (
                  <tr key={k}>
                    <th scope="row">{k}</th>
                    <td>{hm[i]}</td>
                    <td>{tam[i]}</td>
                    {approved && <td>{approved[i]}</td>}
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {(() => {
            const rows = [
              ['hmInternal', 'selected', d?.people, true],
              ['hmTalent', 'talentIds', d?.candidates, false],
            ].flatMap(([a, b, list, internal]) =>
              [
                ...new Set([
                  ...(j[a] || []),
                  ...(j[b] || []),
                  // People HM asked TAM to look at even though they do not fully match.
                  ...(j.suggestions || []).filter((r) => r.internal === internal).map((r) => r.id),
                ]),
              ]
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
                        j.suggestions?.some((r) => r.id === p.id && r.internal === internal) &&
                          !j[a]?.includes(p.id) &&
                          t('HM đề nghị xem xét', 'HM, for review'),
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
