import { matchable } from './candidateFlow.js';
import React, { useId, useRef, useState } from 'react';
import { useLanguage } from './i18n.js';
import { Facts, Metrics, Records } from './ProfileUI.jsx';
import {
  completeHandoff, commercialDate,
  handoffOwners,
  confirmTransfer,
  declineToPool,
  handoffSteps,
  payLevelText,
  salaryCheck,
  profileFit,
} from './candidateFlow.js';
import { date,outcomes, stageKey } from './model.js';

const useT = () => {
  const { lang } = useLanguage();
  return (vi, en) => (lang === 'vi' ? vi : en);
};

// Pay assessment as a single status pill. Only the level, never the ceiling behind it.
export function PayLevel({ level }) {
  const t = useT(),
    x = payLevelText[level];
  if (!x) return null;
  return <span className={'tag payLevel ' + x.tone}>{t(x.vi, x.en)}</span>;
}

// Same tab pattern as the job detail: one pane visible, empty panes hidden.
export function CandidateTabs({ panes, initial }) {
  const t = useT();
  const names = {
    info: t('Thông tin', 'Information'),
    interviews: t('Phỏng vấn', 'Interviews'),
    history: t('Lịch sử', 'History'),
    offer: t('Offer', 'Offer'),
    notes: t('Đánh giá và ghi chú', 'Rating and notes'),
  };
  const shown = panes.filter(([, body]) => body);
  const [tab, set] = useState(initial || shown[0]?.[0]);
  const current = shown.some(([id]) => id === tab) ? tab : shown[0]?.[0];
  return (
    <div className="candidateTabs">
      {shown.length > 1 && (
        <div className="jobTabs" role="tablist">
          {shown.map(([id]) => (
            <button
              type="button"
              key={id}
              role="tab"
              aria-label={names[id]}
              aria-selected={id === current}
              tabIndex={id === current ? 0 : -1}
              onKeyDown={(e) => {
                if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
                e.preventDefault();
                const i = shown.findIndex(([key]) => key === id);
                const n =
                  e.key === 'Home'
                    ? 0
                    : e.key === 'End'
                      ? shown.length - 1
                      : (i + (e.key === 'ArrowLeft' ? -1 : 1) + shown.length) % shown.length;
                set(shown[n][0]);
                e.currentTarget.parentElement.children[n].focus();
              }}
              onClick={() => set(id)}
            >
              {id === 'notes' ? <><span className="fullNotesLabel">{names[id]}</span>
                <span className="shortNotesLabel">{t('Ghi chú','Notes')}</span></> : names[id]}
            </button>
          ))}
        </div>
      )}
      {shown.map(([id, body]) => (
        <div key={id} role="tabpanel" aria-label={names[id]} hidden={id !== current}>
          {body}
        </div>
      ))}
    </div>
  );
}

export function FitScore({ fit }) {
  if (!fit) return '—';
  const tone = fit.coverage !== 100 ? 'partial' : fit.low ? 'low' : '';
  return <span className="fitSummary">
    <span className={'fitScore ' + tone}>{fit.score == null ? '—' : fit.score + ' / 100'}</span>

  </span>;
}

function FitHint() {
  const t = useT(),
    id = useId(),
    ref = useRef(null);
  const open = (e) => {
    const tip = ref.current,
      r = e.currentTarget.getBoundingClientRect();
    tip.showPopover?.();
    tip.style.left = Math.max(8, Math.min(r.left, window.innerWidth - tip.offsetWidth - 8)) + 'px';
    tip.style.top = r.bottom + 6 + 'px';
  };
  const close = () => ref.current?.hidePopover?.();
  return (
    <span className="scoreWrap">
      <button
        type="button"
        className="scoreHint"
        aria-label={t('Cách tính điểm phù hợp', 'How matching works')}
        aria-describedby={id}
        onClick={open}
        onFocus={open}
        onMouseEnter={open}
        onMouseLeave={close}
        onBlur={close}
      >
        ?
      </button>
      <span ref={ref} id={id} role="tooltip" popover="auto" className="scoreFormula">
        {t(
          'Mỗi tiêu chí bắt buộc có trọng số gấp đôi tiêu chí ưu tiên cùng nhóm. Điểm được quy về thang 100, không tính lương. Điểm thấp không tự động loại ứng viên.',
          'Job weights apply. Required and preferred criteria use a 2:1 ratio. Criteria the JD does not ask for are dropped and the rest scaled to 100. Salary is not scored. Advisory only, it never rejects anyone.',
        )}
      </span>
    </span>
  );
}

export function FitReview({ c, j, rating, meta, showPay, showBudget }) {
  const t = useT();
  const { fullDate, locale } = useLanguage();
  const fit = profileFit(c, j);
  if(!fit && matchable(c)) return <p>{t('Chưa có tiêu chí để đối chiếu.','No job criteria to compare.')}</p>;
  if(!fit) return <p>{t('Chưa có quyền chấm hồ sơ','Scoring unavailable without consent')}</p>;
  const check = c.payCheck?.screening, pay = salaryCheck(c,j);
  const total = fit.items.reduce((sum,x)=>sum+x.weight,0);
  const points = n => n.toLocaleString(locale,{maximumFractionDigits:2});
  const unknown = t('Chưa xác minh','Unverified');
  const label = {
    required: t('Kỹ năng bắt buộc', 'Required skills'),
    preferred: t('Kỹ năng ưu tiên', 'Preferred skills'),
    level:t('Cấp bậc','Level'), experience:t('Kinh nghiệm','Experience'),domain:t('Lĩnh vực','Domain'),
    language: t('Ngôn ngữ', 'Language'),
    availability: t('Ngày có thể đi làm', 'Available from'),
  };
  const say = x => t(x.vi,x.en);
  const level = n => n ? t('Cấp ','Level ') + n : unknown;
  const rows = fit.items.flatMap(item => {
    const part = total?item.weight * 100 / total:0;
    if (item.rows) return item.rows.map(x => {
      const why = x.ratio === 0 ? t('Không đạt yêu cầu', 'Requirement not met')
        : !x.found ? t('Chưa thấy trong hồ sơ','Not listed in the profile')
        : !x.min ? t('JD không yêu cầu cấp độ','No level required')
        : !x.level ? t('Chưa có căn cứ về cấp độ','No level evidence')
        : x.ratio === 1 ? t('Đạt mức yêu cầu','Meets required level')
        : t('Thấp hơn yêu cầu','Below required level');
      return {name:x.skill, group:label[item.key], target:x.min ? level(x.min) : t('Có kỹ năng','Listed'),
        actual:x.ratio === 0 ? t('Không đạt', 'Not met') : !x.found ? unknown : !x.min && !x.level ? t('Có trong hồ sơ','Listed in profile') : level(x.level), why, quote:x.quote, ratio:x.ratio, max:x.ratio==null?0:part/item.rows.filter(x=>x.ratio!=null).length};
    });
    if(item.target!=null) return {name:label[item.key],target:item.target,actual:item.actual??unknown,
      why:item.confirmed?label[item.key]:unknown,quote:item.quote,ratio:item.ratio,max:part};
    const available = item.key === 'availability';
    const grade = item.key === 'level';
    const show = x => Array.isArray(x) ? x.join(', ') : x;
    const target = available ? fullDate(j.startDate || j.due) : grade ? j.grade || j.seniority : show(j.languages);
    const actual = available ? c.available && fullDate(c.available) : grade ? c.seniority : show(c.languages);
    const why = !actual || item.confirmed === false ? t('Thiếu thông tin trong hồ sơ','Missing from profile')
      : item.ratio === 1 ? t('Đạt yêu cầu','Meets requirement')
      : available ? (item.ratio ? t('Trễ tối đa 14 ngày','Up to 14 days late') : t('Trễ hơn 14 ngày','Over 14 days late'))
      : grade ? t('Thấp hơn cấp bậc yêu cầu','Below requested grade') : t('Chưa đủ ngôn ngữ yêu cầu','Missing requested languages');
    return {name:label[item.key],target,actual:actual || unknown,why,quote:available ? '' : item.quote,
      ratio:item.ratio,max:part};
  });
  const required = fit.items.find(item => item.key === 'required')?.rows || [];
  const quotes = rows.filter(r => r.quote);
  return <section className="fitReview" data-partial={fit.coverage !== 100} aria-label={t('Đối chiếu hồ sơ với yêu cầu','Profile match')}>
    <Metrics lead rows={[
      [t('Điểm phù hợp','Match score'), <span>
        <span className="profileScore">{fit.score==null?unknown:<>{points(fit.score)}<em> / 100</em></>}</span>

      </span>],
      [t('Phỏng vấn','Interview'),rating],
      [t('Kỹ năng đạt','Skills met'),required.length > 0 &&
        required.filter(r=>r.ratio===1).length + t(' trong ',' of ') + required.length],
    ]}/>

    {fit.coverage != null && fit.coverage < 100 && (
      <small className="fitCaution">{t('Chỉ tính điểm cho tiêu chí đã xác minh.', 'Unverified criteria are excluded from the score.')}</small>
    )}
    <Metrics rows={meta}/>
    <div className="reviewTitle"><h3>{t('Đối chiếu hồ sơ với yêu cầu','Profile match')}</h3><FitHint /></div>
    <div className="profileScroll">
      <table className="reviewGrid scoreGrid">
        <thead><tr>
          <th>{t('Tiêu chí','Criterion')}</th><th>JD</th><th>{t('Hồ sơ','Profile')}</th>
          <th>{t('Căn cứ','Evidence')}</th><th>{t('Điểm','Score')}</th>
        </tr></thead>
        <tbody>{rows.map((r,i)=><tr key={i}>
          <th scope="row">{r.name}</th><td>{r.target}</td><td>{r.actual}</td>
          <td data-label={t('Căn cứ','Evidence')}>{r.why}</td>
          <td><b className={r.ratio===1?'met':'gapScore'}>{r.ratio==null?'—':points(100*r.ratio)}</b></td>
        </tr>)}</tbody>
        <tfoot><tr className="scoreTotal"><th colSpan="4">{t('Tổng điểm trên thang 100','Total out of 100')}</th>
          <td>{fit.score??'—'}</td></tr></tfoot>
      </table>
    </div>
    <details className="profileBreakdown">
      <summary>{t('Căn cứ và cách tính điểm','Evidence and scoring')}</summary>
      <small>{t('Trọng số','Weights')} v{fit.weightVersion}</small>
      <Records columns={[t('Tiêu chí','Criterion'),t('Nhóm','Group'),t('Trọng số','Weight')]}
        rows={rows.map(r=>[r.name,r.group || r.name,points(r.max)+'%'])}/>
      <Facts rows={[
        [t('Điểm kỹ năng','Skill score'), t('Cấp độ có được chia cho mức yêu cầu, tối đa 100 điểm','Achieved level divided by required level, capped at 100 points')],
        [t('Chưa xác minh','Unverified'),t('Không tính vào điểm','Excluded from scoring')],
        [t('Điểm tổng','Total'),t('Trung bình có trọng số, làm tròn 2 chữ số','Weighted average rounded to two decimal places')],
        [t('Điểm trước đó','Previous score'),fit.previous != null && fit.previous !== fit.score && fit.previous+' / 100'],
        [t('Mức phù hợp','Match'),fit.low && t('Ít khớp','Weak match')],
      ]}/>
      {quotes.length>0 && <Facts title={t('Trích dẫn CV','CV excerpts')} rows={quotes.map(r=>[r.name,r.quote])}/>}
    </details>
    <Facts title={t('Nhận xét và câu hỏi','Review and questions')} className="reviewNotes"
      rows={[[t('Điểm mạnh','Strengths'),fit.strengths],
        [t('Cần cải thiện hoặc xác minh','Improve or verify'),fit.gaps],
        [t('Câu hỏi gợi ý','Suggested questions'),fit.questions]].map(([title,items])=>
          [title,items.length ? items.map((x,i)=><div key={i}>{say(x).replace(/\.$/,'')}</div>) :
            t('Chưa ghi nhận','None noted')])}/>
    {check && showPay && <Facts rows={[
      [t('Đánh giá lương','Salary assessment'),<PayLevel level={check.level}/>],
      [t('Lương mong muốn','Expected salary'),pay.want && pay.want+' USD'],
      [t('Trần lương','Salary ceiling'),showBudget && pay.cap && pay.cap+' USD'],
    ]}/>}
  </section>;
}

// Internal transfer, declined offer and the HR, PM, Finance handover after a hire.
export function AfterHire({ d, c, j, write, manage }) {
  const t = useT(),
    { fmt } = useLanguage();
  const done = (x) => (x ? fmt(x) : t('Chưa xong', 'Not done'));
  const run = (msg, fn) =>
    write(
      msg,
      (n) => fn(n),
      () => {},
    );
  const steps = {
    hr: t('tiếp nhận nhân viên', 'onboarding'),
    pm: t('phân bổ vào dự án', 'project allocation'),
    finance: t('bắt đầu tính phí', 'billing start'),
  };
  const nextStep = c.handoff && handoffSteps.find((k) => !c.handoff[k]);
  const step = nextStep || 'hr';
  const [effective,setEffective]=useState(date());
  const [reason,setReason]=useState('');
  const mine = handoffOwners[step].filter((r) => d.access.has(r));
  const owners = {
    hr:'TA Manager',
    pm: t('Hiring Manager', 'the Hiring Manager'),
    finance:'CPO',
  };
  return (
    <>
      {!d.recruitmentOnly && d.allowed('mobility') && c.origin === 'Internal' && c.stage !== 'Hired' && (
        <section className="afterHire">
          <h3>{t('Điều chuyển nội bộ', 'Internal transfer')}</h3>
          <dl className="jobFacts factGrid">
            <div>
              <dt>{t('PM bên nhận', 'Receiving PM')}</dt>
              <dd>{done(c.transfer?.receiving)}</dd>
            </div>
            <div>
              <dt>{t('PM bên giao', 'Releasing PM')}</dt>
              <dd>{done(c.transfer?.releasing)}</dd>
            </div>
          </dl>
          {manage && j.gate==='Approved' && !c.moveId && <select aria-label="Employee ID" value="" onChange={e=>{const id=e.target.value;run('Internal mobility',n=>confirmTransfer(n,c.id,id));}}>
            <option value="" disabled>Employee ID</option>
            {d.db.people.map(p=><option key={p.id} value={p.id}>{p.name} · {p.id}</option>)}
          </select>}
        </section>
      )}
      {c.offer?.state === 'Declined' && c.stage === 'Offer' && manage && (
        <button
          type="button"
          onClick={() => run('Declined', (n) => declineToPool(n, c.id, c.offer.reason))}
        >
          {t('Đóng và đưa về Talent Pool', 'Close and keep in Talent Pool')}
        </button>
      )}
      {c.stage === 'Hired' && (
        <section className="afterHire">
          <h3>{t('Bàn giao sau khi nhận việc', 'Handover after hire')}</h3>
          {c.onboarding?.status==='Completed' && d.access.can('onboard') && <label>{t('Kết quả thử việc','Probation outcome')}
            <select value={c.onboarding.probation||''} disabled={!!c.onboarding.probation} onChange={e=>{
              const value=e.target.value;
              run('Probation',n=>{
                const x=n.candidates.find(r=>r.id===c.id);
                if(x.onboarding.probation || !['Passed','Exit','Failed'].includes(value))throw Error('Access denied.');
                Object.assign(x.onboarding,{probation:value,probationAt:date(),probationBy:d.access.identity});
                x.events.unshift('Probation / '+value);
              });
            }}>
            <option value="" disabled>{t('Chờ đánh giá','Pending')}</option>
            <option value="Passed">{t('Đạt','Passed')}</option><option value="Failed">{t('Không đạt','Failed')}</option><option value="Exit">{t('Nghỉ thử việc','Probation exit')}</option></select></label>}
          <dl className="jobFacts factGrid">
            {handoffSteps.map((k) => (
              <div key={k}>
                <dt>{steps[k][0].toUpperCase() + steps[k].slice(1)}</dt>
                <dd>{done(c.handoff?.[k])}</dd>
              </div>
            ))}
          </dl>
          {nextStep && (mine.length || (step==='finance' && d.access.can('commercial'))) &&
            <label>{step==='pm'?t('Ngày bắt đầu thực tế','Actual start'):t('Ngày bắt đầu tính phí','Billing start')}
              <input type="date" min={c.onboarding?.start} value={effective} onChange={e=>setEffective(e.target.value)}/>
            </label>}
          {step==='finance' && d.access.can('commercial') && <div className="row">
            <input value={reason} placeholder={t('Lý do','Reason')} onChange={e=>setReason(e.target.value)}/>
            <button type="button" onClick={()=>run('CPO',db=>commercialDate(db,c.id,d.access,effective,reason))}>{t('Xác nhận ngày điều chỉnh','Confirm new billing date')}</button>
          </div>}
          {(c.handoff ? nextStep : true) &&
            (mine.length && step!=='hr' ? (
              <button
                type="button"
                className="primary"
                onClick={() => run(steps[step], (n) => completeHandoff(n, c.id, step, mine,d.access.identity,effective))}
              >
                {t('Xác nhận', 'Confirm')} {steps[step]}
              </button>
            ) : (
              <p className="handoffWait">
                {t('Đang chờ ', 'Waiting for ') + owners[step] + t(' xác nhận.', ' to confirm.')}
              </p>
            ))}
        </section>
      )}
    </>
  );
}

const order = [
  'Attached',
  'Screening',
  'Interview V1',
  'Interview V2',
  'Interview V3',
  'Offer',
  'Hired',
  'Paused',
  ...outcomes,
];
// All applications on one job as a table, filtered by status.
export function JobPipeline({ d, j, actions }) {
  const t = useT(),
    { tr, fmt } = useLanguage(),
    [status, setStatus] = useState('');
  const apps = d.candidates.filter((c) => c.job === j.id && !c.pool);
  const statuses = [...new Set([...order, ...apps.map(stageKey)])];
  const rows = apps
    .filter((c) => (status === 'all' || (status ? stageKey(c) === status : !outcomes.includes(c.stage))))
    .sort((a, b) => statuses.indexOf(stageKey(a)) - statuses.indexOf(stageKey(b)));
  const count = (k) => apps.filter((c) => stageKey(c) === k).length;
  const active = apps.filter((c) => !outcomes.includes(c.stage)).length;
  return (
    <section className="jobPipeline">
      <div className="tools">
        <select
          className="filterSelect"
          aria-label={tr('Status')}
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">
            {t('Đang xử lý', 'In progress')} ({active})
          </option>
          <option value="all">{t('Tất cả', 'All')} ({apps.length})</option>
          {statuses.map((k) => (
            <option key={k} value={k} disabled={!count(k)}>
              {tr(k)} ({count(k)})
            </option>
          ))}
        </select>
        {actions}
      </div>
      {!rows.length ? <p className="empty">{apps.length
        ? t('Không có ứng viên ở trạng thái này.', 'No candidates with this status.')
        : t('Vị trí này chưa có ứng viên.', 'No candidates for this position yet.')}</p> :
      <div className="pipelineScroll"><table className="fitTable pipelineTable">
        <thead>
          <tr>
            <th>{t('Ứng viên', 'Candidate')}</th>
            <th>{t('Nguồn', 'Source')}</th>
            <th>{t('Điểm phù hợp', 'Match score')} / 100</th>
            <th>{t('Trạng thái', 'Status')}</th>
            <th>{t('Ở bước từ', 'In stage since')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((c) => {
            const fit = profileFit(c, j);
            return (
              <tr key={c.id}>
                <td>
                  <button
                    type="button"
                    className="link"
                    onClick={() => d.nav('candidates', { modal: 'candidate', id: c.id })}
                  >
                    {c.name}
                  </button>
                </td>
                <td>{tr(c.origin || c.source)}</td>
                <td className="nowrap">
                  <FitScore fit={fit} />
                </td>
                <td className="nowrap">
                  <span className={`tag ${c.stage.toLowerCase()}`}>{tr(stageKey(c))}</span>
                </td>
                <td className="nowrap">{c.since ? fmt(c.since) : '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table></div>}
    </section>
  );
}
