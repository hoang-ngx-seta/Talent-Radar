import { RadarTable } from './RadarTable.jsx';
import {hiringBlocked} from './requestControls.js';
import {RequestActions,requestOptions} from './RequestActions.jsx';

import {remindersFor} from './reminders.js';
import {ProfileDecisions} from './ProfileDecisions.jsx';
import {decisionOwner,projectJob,confirmRequest} from './projectScope.js';
import {needsJoining,completionSummary} from './joining.js';
import {hiringLimit,groupLabel} from './hiringLimits.js';
import {hiringGroups} from './hiringGroups.js';
import {holdDeadline} from './capacity.js';
import {reminder} from './poPolicy.js';

import {verifySkills} from './evidence.js';
import {extendHold,decideExtension} from './workflow.js';
import { permitted,cvWeights,setWeights } from './candidateFlow.js';
import {List as ListIcon, Kanban, FilePenLine, SlidersHorizontal} from 'lucide-react';
import { DecisionBar } from './requests/DecisionParts.jsx';
import { usd } from './money.js';
import { Notifications } from './Notifications.jsx';
import { visibleNextStep } from './hiringSteps.js';
import { timing } from './ta.js';
import { alerts } from './recruiting.js';
import { proposeEdit,submitContent,reviewContent } from './amendments.js';
import { sourceCapacity } from './decision.js';
import React from 'react';
import { RecordFields, RecruitmentPlan } from './Intake.jsx';
import { FIT_THRESHOLD, offerNeedsCEO, STUCK_RECRUITER, STUCK_TA, suggestJobs } from './candidateFlow.js';
import { useLanguage } from './i18n.js';
import { days, metrics } from './insights.js';
import {
  applyMove,decideInterview,waiveCard,
  closed,
  openStages,
  outcomes,
  finalizeCancellation,
  date,
  gap,
  moveCapacity,
  matchedSkills,
  pendingMove,
  reviewMove,
  samePerson,
  scoreRound,
  split,
  submitRound,
} from './model.js';
import { Action, Field } from './Planning.jsx';

const stay = () => {};
export function Mobility({ d }) {
  const { tr, fmt, lang } = useLanguage();
  const { db, member, role, write, hm } = d;
  const me = db.people.find((p) => p.id === d.access.person);
  if (member && !me) return <p>{tr('Not linked')}</p>;
  const matches = (j) => (me ? matchedSkills(me, j).length : 0);
  const openings = (d.access.openings || db.jobs)
    .filter(
      (j) =>
        (!j.plans?.vi || ['PUBLIC', 'INTERNAL'].includes(j.plans.vi.visibility)) &&
        j.gate === 'Approved' && !hiringBlocked(j) &&
        gap(j) >= 1 &&
        d.search(j.title, j.client, j.skills),
    )
    .sort((a, b) => matches(b) / b.skills.length - matches(a) / a.skills.length);
  const moves = [...(d.access.moveReviews || []), ...db.moves].filter((m) =>
    member
      ? m.pid === me.id
      : hm
        ? ['Release review', 'Receiving review'].includes(m.state)
        : d.jobs.some((j) => j.id === m.job),
  );
  // What this manager already decided, kept as a record.
  const done = db.moves.filter(
    (m) => !pendingMove(m) && m.history.some((h) => h.role === 'Hiring Manager'),
  );
  return (
    <>
      {moves.length > 0 && (
        <section className="panel flow">
          <h2>{tr('Internal applications')}</h2>
          {moves.map((m) => {
            const j = m.position || db.jobs.find((j) => j.id === m.job),
              p = m.worker || db.people.find((x) => x.id === m.pid);
            const step = {'Release review':'release','Member confirmation':'confirm','Receiving review':'receive','Policy review':'policy'}[m.state];
            const can = step==='confirm'?member:step==='policy'?d.access.can('budget'):pendingMove(m) && d.access.can('endorse') && d.access.identity===(step==='release'?m.releaseManagers?.[0]:m.receiver||'hiring_manager');
            const act = (op, v = {}) =>
              write(
                'Internal mobility',
                (n) =>
                  reviewMove(
                    n,
                    m.id,
                    member?'Member':step==='policy'?'CPO':'Hiring Manager',
                    op,
                    v.reason,
                    false,
                    member?d.access.person:d.access.identity,
                  ),
                stay,
              );
            const period = m.worker ? { free: m.free } : moveCapacity(db, p, j),
              over = period.free < (j.requiredPct??100);
            return (
              <article key={m.id} className="moveCard">
                <div className="row moveHead">
                  <strong>{p.name}</strong>
                  <span className="tag">{tr(m.state)}</span>
                </div>
                <dl className="jobFacts factGrid candidateFacts">
                  {[
                    [tr('Position'), `${j.title} (${j.client})`],
                    [
                      lang === 'vi' ? 'Dự án hiện tại' : 'Current project',
                      p.project || tr('No active assignment'),
                    ],
                    [tr('Spare capacity'), !member && period.free + '%'],
                    [tr('Motivation'), m.note],
                  ]
                    .filter(([, value]) => value)
                    .map(([label, value]) => (
                      <div key={label}>
                        <dt>{label}</dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                </dl>
                {m.history.length > 0 && (
                  <table className="decTable logTable">
                    <thead>
                      <tr>
                        {[
                          lang === 'vi' ? 'Ngày' : 'Date',
                          lang === 'vi' ? 'Người làm' : 'By',
                          lang === 'vi' ? 'Việc đã làm' : 'Action',
                          tr('Reason'),
                        ].map((x) => (
                          <th key={x}>{x}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {m.history.map((h, i) => (
                        <tr key={i}>
                          <td>
                            <time>{fmt(h.at)}</time>
                          </td>
                          <td>{tr(h.role)}</td>
                          <td>
                            {tr(
                              {
                                Applied: 'Application submitted',
                                confirm: 'Confirm',
                                policy: 'Confirm',
                                resolve: 'Request new handover dates',
                                declineDispute: 'Declined',
                                release: 'Endorse release',
                                receive: 'Endorse receipt',
                                reject: 'Declined',
                                withdraw: 'Withdraw application',
                              }[h.action] || h.action,
                            )}
                          </td>
                          <td>{h.reason || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                <div className="row">
                  {d.canBook && pendingMove(m) && j.gate === 'Approved' && gap(j) >= 1 && (
                    <button type="button" onClick={() => d.open('schedule', m.id)}>
                      {tr('Schedule interview')}
                    </button>
                  )}
                  {member && pendingMove(m) && (
                    <button type="button" onClick={() => act('withdraw')}>
                      {tr('Withdraw application')}
                    </button>
                  )}
                </div>
                {d.access.can('delivery') && (m.state==='Delivery review' || (m.state==='Release review' && m.responseBy<=Date.now())) &&
                  <DecisionBar approveLabel={tr('Request new handover dates')} rejectLabel={lang==='vi'?'Dừng điều chuyển':'Decline transfer'}
                    reason="required" reasonLabel={tr('Reason')}
                    approve={reason=>write('Delivery review',db=>reviewMove(db,m.id,'CEO','resolve',reason,false,d.access.identity),stay)}
                    reject={reason=>write('Delivery review',db=>reviewMove(db,m.id,'CEO','declineDispute',reason,false,d.access.identity),stay)} />}
                {can && over && <p role="alert">{tr('Capacity exceeds 100%.')}</p>}
                {can && (
                  // Agree or decline side by side; declining always asks why.
                  <DecisionBar
                    approveLabel={
                      step==='policy'||step==='confirm' ? tr('Confirm')
                        : tr(step === 'release' ? 'Endorse release' : 'Endorse receipt')
                    }
                    approve={(text) =>
                      act(step, { reason: text })
                    }
                    rejectLabel={lang === 'vi' ? 'Từ chối' : 'Decline'}
                    reject={(text) => act('reject', { reason: text })}
                    reason='optional'
                    reasonLabel={tr('Decision note')}
                  />
                )}
              </article>
            );
          })}
        </section>
      )}
      {member ? (
        <section className="panel flow">
          <h2>{tr('Open roles')}</h2>
          {d.query('Find a position or account')}
          {openings.map((j) => {
            const follow = db.following.includes(j.id),
              listing = j.plans?.[lang] || j.plans?.vi || j;
            return (
              <article key={j.id}>
                <div className="row">
                  <strong>
                    {j.title} ({j.client})
                  </strong>
                  <button
                    type="button"
                    onClick={() =>
                      write(
                        'Following',
                        (n) => {
                          n.following = follow
                            ? n.following.filter((k) => k !== j.id)
                            : [...n.following, j.id];
                        },
                        stay,
                      )
                    }
                  >
                    {tr(follow ? 'Following' : 'Follow')}
                  </button>
                </div>
                {me && j.skills.length > 0 && (
                  <dl className="jobFacts factGrid candidateFacts">
                    <div>
                      <dt>{lang === 'vi' ? 'Kỹ năng yêu cầu' : 'Required skills'}</dt>
                      <dd>{j.skills.join(', ')}</dd>
                    </div>
                    <div>
                      <dt>{lang === 'vi' ? 'Bạn đã có' : 'You already have'}</dt>
                      <dd>
                        {matchedSkills(me, j).join(', ') ||
                          (lang === 'vi' ? 'Chưa có kỹ năng nào' : 'None yet')}
                      </dd>
                    </div>
                  </dl>
                )}
                {listing.description && <p>{listing.description}</p>}
                <RecordFields
                  data={listing}
                  labels={{
                    requirements: 'Requirements',
                    benefits: 'Benefits',
                    schedule: 'Work schedule',
                    location: 'Work location',
                    ...(listing.publicSalary ? { salary: 'Monthly salary (USD)' } : {}),
                  }}
                />
                {!moves.some(
                  (m) => m.job === j.id && (pendingMove(m) || m.state === 'Approved'),
                ) && (
                  <Action
                    label="Apply internally"
                    run={(v) => write('Applied', (n) => applyMove(n, j.id, me.id, v.note), stay)}
                  >
                    <Field name="note" label="Motivation" />
                  </Action>
                )}
              </article>
            );
          })}
        </section>
      ) : (
        !moves.length && <p className="empty">{tr('No applications awaiting review.')}</p>
      )}
      {hm && done.length > 0 && (
        <section className="panel tablepanel">
          <h2 className="panelHead">{lang === 'vi' ? 'Đã xử lý' : 'Handled'}</h2>
          <div className="scroll">
            <table className="dataTable">
              <thead>
                <tr>
                  {[
                    lang === 'vi' ? 'Nhân viên' : 'Employee',
                    tr('Position'),
                    lang === 'vi' ? 'Kết quả' : 'Result',
                    lang === 'vi' ? 'Ngày' : 'Date',
                    tr('Reason'),
                  ].map((x) => (
                    <th key={x}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {done.map((m) => {
                  const j = db.jobs.find((x) => x.id === m.job),
                    p = db.people.find((x) => x.id === m.pid),
                    last = m.history.at(-1);
                  return (
                    <tr key={m.id}>
                      <td>{p?.name}</td>
                      <td>
                        {j?.title} ({j?.client})
                      </td>
                      <td>{tr(m.state)}</td>
                      <td>{last ? fmt(last.at) : '—'}</td>
                      <td>{last?.reason || '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
export function Cards({ d, m }) {
  const { tr, lang } = useLanguage();
  const vi = lang === 'vi';
  const grades = vi
    ? ['Yếu', 'Dưới yêu cầu', 'Đạt yêu cầu', 'Tốt', 'Xuất sắc']
    : ['Poor', 'Below the bar', 'Meets the bar', 'Strong', 'Outstanding'];
  const hundred = d.route?.roundAction === 'score';
  const mark = n => hundred ? n * 20 + '/100' : n + '/5';
  const open = !m.status || m.status === 'Scheduled';
  const future = Date.parse(m.meeting) > Date.now();
  const save = (label, fn) =>
    d.edit(
      d.candidate,
      label,
      (c) => fn(m.app ? c.previousMeetings.find((x) => x.id === m.id) : c),
      d.returnToRounds ? () => d.returnToRounds() : stay,
    );
  const job=d.jobs.find(j=>j.id===d.candidate?.job);
  const owner=job && (projectJob(job)?d.hm:d.access.has('cpo')||!!job.decisionOwner) && d.access.identity===decisionOwner(job);
  const missing = m.panel?.filter((p) => !m.cards?.[p.user_id] && !m.waivers?.[p.user_id]) || [];
  return (
    <section className="flow">
      <h2>
        {tr('Scorecards')}
      </h2>
      {m.provider === 'onsite' && <strong>{m.location}</strong>}
      {m.panel?.map((p) => {
        const card = m.cards?.[p.user_id];
        const mine = open && !future && d.access.can('feedback') && (d.manage || p.user_id === d.access.person);
        const scale = (name, label, value) => (
          <label>
            {tr(label)}
            <select name={name} required defaultValue={value ?? ''}>
              <option value="" disabled>
                {hundred ? (vi ? 'Chọn điểm' : 'Select score') : vi ? 'Chọn điểm 1 đến 5' : 'Pick 1 to 5'}
              </option>
              {grades.map((text, i) => (
                <option key={i} value={i + 1}>
                  {(hundred ? (i+1)*20 : i+1) + ' – ' + text}
                </option>
              ))}
            </select>
          </label>
        );
        const choice = (name, label, options, value) => (
          <label>
            {tr(label)}
            <select name={name} required defaultValue={value ?? ''}>
              <option value="" disabled>
                {vi ? 'Chọn' : 'Choose'}
              </option>
              {options.map((x) => (
                <option key={x} value={x}>
                  {tr(x)}
                </option>
              ))}
            </select>
          </label>
        );
        const form = (
          <Action
            label={card ? 'Save scorecard' : 'Submit scorecard'}
            run={(v) =>
              save('Scorecard submitted', (target) =>
                scoreRound(target, p.user_id, {
                  rating: +v.rating,
                  result: v.verdict,
                  recommendation: v.recommendation,
                  transcript: v.transcript,
                  scores: m.criteria.map((criterion, i) => ({
                    criterion,
                    rating: +v[`mark${i}`],
                    evidence: v[`proof${i}`],
                  })),
                }),
              )
            }
          >
            {m.criteria.map((k, i) => (
              <div className="workpair" key={k}>
                {scale(`mark${i}`, k, card?.scores[i]?.rating)}
                <Field name={`proof${i}`} label="Evidence" defaultValue={card?.scores[i]?.evidence} />
              </div>
            ))}
            <div className="workpair">
              {scale('rating', 'Overall rating', card?.rating)}
              {choice('verdict', 'Result', ['pass', 'hold', 'fail'], card?.result)}
            </div>
            {choice('recommendation', 'Recommendation', ['Hire', 'Next round', 'No hire'], card?.recommendation)}
            <label>
              {tr('Transcript')}
              <textarea name="transcript" defaultValue={card?.transcript} />
            </label>
          </Action>
        );
        return (
          <details key={p.user_id} open={mine && !card ? true : undefined}>
            <summary>
              {p.display_name}{' '}
              <span className="metaValue">{card ? tr(card.result) : tr('Pending')}</span>
            </summary>
            {card ? (
              <>
                <p>
                  {tr(card.recommendation)} ({mark(card.rating)})
                </p>
                {card.scores.map((s) => (
                  <p key={s.criterion}>
                    <strong>
                      {s.criterion} {mark(s.rating)}
                    </strong>
                    <br />
                    {s.evidence}
                  </p>
                ))}
                <p>{card.transcript}</p>
                {mine && (
                  <details>
                    <summary>{vi ? 'Sửa phiếu' : 'Edit scorecard'}</summary>
                    {form}
                  </details>
                )}
              </>
            ) : (
              mine && form
            )}
          </details>
        );
      })}
      {owner && missing.filter(p=>p.optional).map(p=><Action key={p.user_id} label={vi?'Miễn phiếu quá hạn':'Waive overdue card'} run={v=>save('Waiver',x=>waiveCard(x,job,d.access.identity,p.user_id,v.reason))}>
        <strong>{p.display_name}</strong><Field name="reason" label="Reason"/>
      </Action>)}
      {owner && m.status==='Completed' && <Action label={vi?'Chốt kết quả':'Decide round'} run={v=>save('Decision',x=>{
          decideInterview(x,job,d.access.identity,v.decision,v.reason);
          if(job.customerApprovalRequired)x.customerApproval=v.customerEvidence?.trim()?{reference:v.customerEvidence.trim(),by:d.access.identity}:null;
        })}>
        {job.customerApprovalRequired && <Field name="customerEvidence" label={vi?'Xác nhận của khách hàng':'Customer approval reference'}/>}
        <select name="decision" defaultValue={m.recommendation}>{['Hire','Next round','No hire'].map(item=><option key={item} value={item}>{tr(item)}</option>)}</select>
        <Field name="reason" label="Reason"/>
      </Action>}
      {open && future && <small>{tr('Scoring opens at the interview start time.')}</small>}
      {open && d.manage && !missing.length && m.panel?.length > 0 && (
        <button type="button" onClick={() => save('Round completed', submitRound)}>
          {tr('Complete round')}
        </button>
      )}
    </section>
  );
}
export function Layout({ d }) {
  const { tr } = useLanguage();
  return (
    <div className="switcher viewMode">
      {['List', 'Board'].map((label) => (
        <button
          title={tr(label)} aria-label={tr(label)} key={label}
          type="button"
          aria-pressed={(d.route.layout === 'board') === (label === 'Board')}
          onClick={() => d.filt('layout', label === 'Board' ? 'board' : null)}
        >
          {label==='List'?<ListIcon size={16}/>:<Kanban size={16}/>}<span>{tr(label)}</span>
        </button>
      ))}
    </div>
  );
}
export function Board({ d, rows, positions = false, groupBy }) {
  const { tr, fmt } = useLanguage();
  const phase = (r) => {
    if (groupBy) return groupBy(r);
    if (!positions) return r.stage;
    if (r.gate !== 'Approved') return r.gate;
    if (!gap(r)) return 'Filled';
    return (
      ['Offer', 'Interview', 'Screening'].find((k) =>
        d.candidates.some((c) => c.job === r.id && c.stage === k),
      ) || 'Sourcing'
    );
  };
  const groups = [
    ...new Set([
      ...(groupBy ? [] : positions
        ? ['Sourcing', 'Screening', 'Interview', 'Offer']
        : ['Attached', 'Screening', 'Interview', 'Offer', 'Hired']),
      ...rows.map(phase),
    ]),
  ];
  const { lang } = useLanguage();
  const key = ['board',d.access.identity,d.page,d.route.sample || '',lang].join(':');
  const [placements,setPlacements] = React.useState(()=>{
    try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; }
  });
  const [hover,over] = React.useState(null);
  const column = r => placements[r.id]?.from===phase(r) && groups.includes(placements[r.id].to)
    ? placements[r.id].to : phase(r);
  function place(id,to){
    const row=rows.find(r=>r.id===id);
    if(!row || !groups.includes(to)) return;
    const next={...placements};
    if(to===phase(row)) delete next[id];
    else next[id]={from:phase(row),to};
    localStorage.setItem(key,JSON.stringify(next));
    setPlacements(next);
    over(null);
  }
  return (<>
    <div className="boardHelp">
      {lang==='vi'?'Kéo thẻ hoặc dùng Alt + ← → để xếp bảng cá nhân. Trạng thái tuyển dụng vẫn giữ nguyên.':'Drag cards or use Alt + ← → to arrange your board. Hiring status stays unchanged.'}
      {Object.keys(placements).length>0 && <button type="button" className="link" onClick={()=>{localStorage.removeItem(key);setPlacements({});}}>{lang==='vi'?'Xếp lại theo trạng thái':'Reset to actual stages'}</button>}
    </div>
    <div className="pipeline">
      {groups.map((k) => {
        const items = rows.filter((x) => column(x) === k);
        return (
          <section key={k} data-over={hover===k}
            onDragOver={e=>{e.preventDefault();over(k);}}
            onDrop={e=>{e.preventDefault();place(e.dataTransfer.getData('application/x-radar-card'),k);}}>
            <strong>
              {tr(k)} ({items.length})
            </strong>
            {items.map((r) => (
              <button
                key={r.id} draggable
                onDragStart={e=>{e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('application/x-radar-card',r.id);}}
                onDragEnd={()=>over(null)}
                onKeyDown={e=>{
                  if(e.altKey && ['ArrowRight','ArrowLeft'].includes(e.key)){
                    e.preventDefault();
                    place(r.id,groups[groups.indexOf(k)+(e.key==='ArrowRight'?1:-1)]);
                  }
                }}
                type="button"
                onClick={() => d.open(positions ? 'job' : 'candidate', r.id)}
              >
                {phase(r)!==k && <small>{lang==='vi'?'Thực tế':'Actual'} — {tr(phase(r))}</small>}
                <b>{positions ? r.title : r.name}</b>
                <small>{positions ? r.client : d.position(r).title}</small>
                <small>
                  {positions ? fmt(r.due) : fmt(r.applied)}
                  <br />
                  {positions ? `${gap(r)} ${tr('positions open')}` : tr(r.source)}
                </small>
              </button>
            ))}
          </section>
        );
      })}
    </div></>
  );
}
export function Profile({ d, c }) {
  const { tr, locale, day } = useLanguage();
  const privateView = d.access.field('contact') || d.access.field('expected');
  if (!privateView) return <small>{tr('Restricted contact and compensation')}</small>;
  const targets = d.active
    .filter(
      (j) =>
        j.gate === 'Approved' &&
        sourceCapacity(j) &&
        j.id !== c.job &&
        gap(j) >= 1 &&
        !d.candidates.some((x) => x.job === j.id && (samePerson(c, x) || x.name === c.name)),
    )
    .sort((a, b) => matchedSkills(c, b).length - matchedSkills(c, a).length);
  return (
    <section className="flow">
      <ProfileDecisions d={d} c={c}/>
      <RecordFields
        data={c}
        labels={{
          email: 'Email',
          phone: 'Phone',
          birthday: 'Date of birth',
          gender: 'Gender',
          seniority: 'Seniority',
          position: 'Applied position',
          city: 'Province or city',
          region: 'Region',
          years: 'Years of experience',
          languages: 'Languages',
          finder: 'Sourced by',
          referrer: 'Referred by',
          expected: 'Expected salary',
          available: 'Available from',
          extraNote: 'Additional notes',
          retainUntil: 'Retention deadline',
        }}
      />
      {c.contacts?.map((item) => (
        <p key={item.method + item.value}>
          <strong>{item.method}</strong> {item.value}
        </p>
      ))}
      {c.receipt && (
        <details>
          <summary>{tr('Sample acknowledgement prepared')}</summary>
          <p>{c.email}</p>
          <p>
            {c.name}, {tr('we received your application for')} {c.position}.
          </p>
        </details>
      )}
      {c.consentLog && (
        <small>
          {tr(c.consentLog.source)}{' '}
          <time>
            {day(c.consentLog.at)}
          </time>
        </small>
      )}
      {c.cv && (
        <a href={c.cv.data} download={c.cv.name}>
          CV ({c.cv.name})
        </a>
      )}
      {c.cvVersions?.map((v,i)=><a key={i} href={v.data} download={v.name}>CV {i+1} — {v.name}</a>)}
      {c.tags && <small>{c.tags.join(', ')}</small>}
      {/* An open application changes position from the stage bar; this reopens a closed one. */}
      {d.manage && permitted(c,'future') && targets.length > 0 && !c.pool && outcomes.includes(c.stage) && (
        <details>
          <summary>
            {tr(outcomes.includes(c.stage) ? 'Re-match to another role' : 'Transfer application')}
          </summary>
          <Action
            label="Create application"
            run={(v) => {
              const id = crypto.randomUUID();
              d.write(
                'Transfer application',
                (db) => {
                  const old = db.candidates.find((x) => x.id === c.id);
                  if (!outcomes.includes(old.stage)) {
                    if (old.stage === 'Paused') old.stage = old.pausedFrom;
                    old.rejectedAt = old.stage;
                    old.stage = 'Rejected';
                    old.rejection = 'Transferred';
                    old.events.unshift('Transferred');
                    for (const m of [old, ...(old.previousMeetings || [])])
                      if (m.meeting && (!m.status || m.status === 'Scheduled'))
                        m.status = 'Cancelled';
                  }
                  db.candidates.push({
                    id,
                    job: v.job,
                    ...Object.fromEntries(
                      [
                        'city',
                        'region',
                        'contacts',
                        'gender',
                        'languages',
                        'years',
                        'finder',
                        'referrer',
                        'expected',
                        'available',
                        'retainUntil',
                        'consentLog','rights',
                        'extraNote',
                      ].map((k) => [k, c[k]]),
                    ),
                    position: targets.find((j) => j.id === v.job)?.title,
                    owner: targets.find((j) => j.id === v.job)?.owner,
                    person: c.person || c.id,
                    name: c.name,
                    email: c.email,
                    birthday: c.birthday,
                    phone: c.phone,
                    cv: c.cv,
                    skills: c.skills,
                    seniority: c.seniority,
                    consent: c.consent,
                    source: c.source,
                    stage: 'Attached',
                    rating: null,
                    applied: date(),
                    since: date(),
                    notes: [],
                    events: ['Transferred'],
                  });
                },
                () => d.nav('candidates', { modal: 'candidate', id }),
              );
            }}
          >
            <label>
              {tr('Position')}
              <select name="job">
                {targets.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title} ({j.client}), {matchedSkills(c, j).length}/{j.skills.length}
                  </option>
                ))}
              </select>
            </label>
          </Action>
        </details>
      )}
    </section>
  );
}
export function HiringQuantities({job,db}) {
  const {lang}=useLanguage();
  const vi=lang==='vi';
  const {remaining,sendable,groups,sending,committed}=hiringLimit(db,job);
  const pending=db.candidates.filter(c=>c.job===job.id && c.onboarding?.status==='Pending').length+
    (db.moves||[]).filter(m=>m.job===job.id && m.state==='Approved' && !m.joined).length;
  return <div className="offerCapacity">
    <div><span>{vi?'Còn cần tuyển':'Still needed'}</span> <strong>{remaining+pending}</strong></div>
    <div><span>{vi?'Đã cam kết':'Commitments'}</span> <strong>{committed+pending}</strong></div>
    {!!sending && <div><span>{vi?'Đang gửi':'Sending'}</span> <strong>{sending}</strong></div>}
    <div><span>{vi?'Có thể gửi thêm Offer':'Additional offers allowed'}</span> <strong>{sendable}</strong></div>
    {groups.length>1 && <ul>{groups.map(g=><li key={g.members[0]}>{groupLabel(g,vi)}</li>)}</ul>}
  </div>;
}

export function jobOptions(d, j) {
  const ta = d.access.has('ta_manager');
  const hold = j.holdUntil > Date.now();
  const request = requestOptions(d, j);
  const options = {
    linked: j.linkedRequest && d.jobs.some(x => x.id === j.linkedRequest),
    confirm: j.gate === 'TA Manager' && j.submittedBy && !j.hmConfirmed && projectJob(j) && j.requesterId === d.access.identity,
    weights: ta && ['TA Manager', 'Approved'].includes(j.gate),
    review: !!j.contentReview,
    question: d.role !== 'CEO' && j.ceoMessage?.action === 'question',
    decideHold: d.access.forJob(j).has('cpo') && j.holdExtension && !j.holdExtension.decision && hold,
    extend: ta && hold && !j.holdExtension,
    finalize: !j.cancelRequest && d.access.can('budget') && j.gate === 'Cancellation Pending',
    edit: d.plan && !j.cancelRequest && ['Approved', 'Paused'].includes(j.gate),
    listing: d.plan && d.access.field('offer') === 2 && j.gate === 'Approved' && gap(j) >= 1,
    assign: d.canAllocate && j.gate === 'Approved' && gap(j) > 0,
    changeState: !j.amendment && !j.changeSource &&
      (d.access.can('ta') || (d.hm && (!j.requesterId || j.requesterId === d.access.identity))) &&
      ['Approved', 'Paused', 'Declined'].includes(j.gate),
  };
  const actions = Object.values(options).filter(Boolean).length;
  const extra = d.connected || Object.values(request).some(Boolean);
  if (!extra && !actions) return null;
  return { ...options, request, editOnly: !extra && actions === 1 && options.edit };
}

export function JobPlan({ d, j, options }) {
  const { tr, lang } = useLanguage();
  const owns=d.hm && d.access.identity===(j.requesterId||'hiring_manager');
  return (
    <section className="flow jobChanges">
      {options.linked &&
        <button onClick={()=>d.open('job',j.linkedRequest)}>{tr('Original request')} · {j.linkedRequest}</button>}
      {options.confirm &&
        <button type="button" onClick={()=>d.write('Confirm hiring request',db=>confirmRequest(db,d.access,j.id))}>{tr('Confirm hiring request')}</button>}
      {options.listing && <RecruitmentPlan d={d} j={j} />}
      {options.weights && <details>
        <summary><SlidersHorizontal size={18}/>{lang==='vi'?'Điều chỉnh cách chấm CV':'CV score weights'}</summary>
        <Action label={lang==='vi'?'Lưu trọng số':'Save weights'} run={v=>d.write('CV weights',db=>setWeights(db,d.access,j.id,v))}>
          {Object.entries(cvWeights).map(([key,n],i)=><Field key={key} name={key} type="number" min={0} max={100} step="0.01"
            label={(lang==='vi'?['Kỹ năng','Kinh nghiệm','Cấp độ','Lĩnh vực','Ngoại ngữ'][i]:key)+' (%)'} defaultValue={j.cvWeights?.[key]??n}/>)}
          <Field name="reason" label={lang==='vi'?'Lý do đổi trọng số':'Reason for changing weights'}/>
        </Action>
      </details>}
      {options.review && <details open><summary>JD · {tr(j.contentReview.gate)}</summary>
        {Object.entries(j.contentReview.changes).map(([key,value])=><p key={key}>{tr(key)} · {String(value)}</p>)}
        {(j.contentReview.gate==='Hiring Manager'?owns:d.access.can('ta')) &&
          <Action label="Approve changes" run={v=>d.write('JD',db=>reviewContent(db,db.jobs.find(x=>x.id===j.id),d.access,v.reason,!v.reject))}>
            <Field label="Reason" name="reason"/><label><input type="checkbox" name="reject"/>{tr('Decline')}</label>
          </Action>}
      </details>}
      {options.question && <p className="notice">CEO · {j.ceoMessage.reason}</p>}
      {options.decideHold &&
        <details open><summary>{tr('Extend hold')} · {j.holdExtension.reason}</summary>
        <DecisionBar approveLabel={tr('Approve')} rejectLabel={tr('Decline')} reason="required" reasonLabel={tr('Reason')}
          approve={reason=>d.write('Extend hold',db=>decideExtension(db.jobs.find(x=>x.id===j.id),d.access,true,reason))}
          reject={reason=>d.write('Decline',db=>decideExtension(db.jobs.find(x=>x.id===j.id),d.access,false,reason))}/>
        </details>}
      {options.extend &&
        <Action label="Extend hold" run={v=>d.write('Extend hold',db=>extendHold(db,db.jobs.find(x=>x.id===j.id),+v.days,d.access,v.reason))}>
          <Field name="days" label="Working days" type="number" min="1" max="2"/><Field name="reason" label="Reason"/>
        </Action>}
      <RequestActions d={d} j={j} options={options.request}/>
      {options.finalize && <Action label="Confirm cancellation" run={v=>d.write('Cancelled',n=>finalizeCancellation(n,j.id,'CPO',v.end))}>
        <p>{j.reason} · {j.cancellation.offers.length} Offer · {j.cancellation.allocations.length} Allocation</p><Field label="Billing end" type="date" name="end"/>
      </Action>}
      {options.edit && (
          <details open={options.editOnly} className={options.editOnly ? "singleEdit" : undefined}>
            <summary><FilePenLine size={18}/><span>
              {lang === 'vi' ? 'Sửa JD và các vòng phỏng vấn' : tr('Edit role and interview plan')}
              <small>{[j.grade, j.rounds?.length && j.rounds.length + (lang === 'vi' ? ' vòng phỏng vấn' : ' interview rounds')].filter(Boolean).join(', ')}</small>
            </span></summary>
            <Action
              label={j.workflow ? 'Request changes' : 'Save changes'}
              run={(v) => {
                const rounds = [...new Set(split(v.rounds))],
                  criteria = [...new Set(split(v.criteria))];
                if (!rounds.length || !criteria.length) throw Error('Incomplete scorecard');
                d.write(
                  'Edit role and interview plan',
                  (db) => {
                    const job = db.jobs.find((x) => x.id === j.id);
                    const fields = {
                      description: v.description,
                      grade: v.grade,
                      responsibilities: v.responsibilities,
                      requirements: v.requirements,
                      preferred: v.preferred,
                      benefits: v.benefits,
                      criteria,
                      rounds,
                      cardVersion: j.cardVersion + 1,
                      due: v.due,
                    };
                    const changes=Object.fromEntries(Object.entries(fields).filter(([k,val])=>k!=='cardVersion' && JSON.stringify(val??'')!==JSON.stringify(job[k]??'')));
                    if(v.copyOnly || Object.keys(changes).every(k=>k!=='benefits')) submitContent(job,changes,d.access.identity,!!v.copyOnly);
                    else if (job.workflow) proposeEdit(job, fields, d.role);
                    else Object.assign(job, fields);
                  },
                  stay,
                );
              }}
            >
              <label>
                {tr('Job description')}
                <textarea name="description" defaultValue={j.description} />
              </label>
              <label><input type="checkbox" name="copyOnly"/>{tr('Correct a typo only')}</label>
              <Field name="grade" label="Grade" required={false} defaultValue={j.grade} />
              {Object.entries({
                responsibilities: 'Responsibilities',
                requirements: 'Requirements',
                preferred: 'Nice to have',
                benefits: 'Benefits',
              }).map(([key, label]) => (
                <label key={key}>
                  {tr(label)}
                  <textarea name={key} defaultValue={j[key]} />
                </label>
              ))}
              <Field name="due" label="Required by" type="date" defaultValue={j.due} />
              <Field name="rounds" label="Interview rounds" defaultValue={j.rounds.join(', ')} />
              <Field
                name="criteria"
                label="Scoring criteria"
                defaultValue={j.criteria.join(', ')}
              />
            </Action>
          </details>
      )}
    </section>
  );
}
const inboxKey = (d) => `seta-inbox-v2-${d.access.identity}`;
const inbox = (d) => JSON.parse(localStorage.getItem(inboxKey(d)) || '{"read":[]}');
export function attention(d) {
  const a = [];
  const state = inbox(d);
  const add = (label, name, page, opts, stamp = '', task = true) => {
    if (!d.allowed(page) || (!task && state.muted)) return;
    const id = JSON.stringify([label, name, page, opts, stamp]);
    a.push({ label, name, page, opts, id, task, read: state.read.includes(id) });
  };
  if(d.role==='CEO' && d.allowed('approvals')) for(const e of d.db.decisions||[]){
    const id='decision-'+e.id;
    a.push({id,decision:e,label:e.gate,name:[e.title,e.project].filter(Boolean).join(' — '),
      page:'approvals',opts:{section:'decisions',event:e.id},task:false,read:state.read.includes(id)});
  }
  // CPO and CEO work from one inbox, so their notifications select the item there.
  const finance = ['CPO', 'CEO'].includes(d.role);
  const at = (id) => (finance ? { item: id } : { modal: 'job', id });
  for (const c of d.offersPending || [])
    add('Offer to approve', c.name, 'approvals', { item: c.id }, c.offer?.version);
  if (d.rec || d.access.can('ta'))
    for (const alert of alerts(d)) add(alert.label, alert.name, alert.page, alert.opts);
  for(const m of [...(d.access.moveReviews||[]),...(d.db.moves||[])]){
    if(m.state!=='Release review'||!m.requestedAt)continue;
    const days=m.releaseManagers?.[0]===d.access.identity?1:
      d.access.can('ta')||m.receiver===d.access.identity?2:null;
    const due=days ? holdDeadline(d.db.rules?.holidays,m.requestedAt,days):
      d.access.can('budget') ? m.responseBy:null;
    if(due && Date.now()>=due)
      add('Handover response due',m.position?.title||d.jobs.find(j=>j.id===m.job)?.title,'mobility',{},m.id+due);
  }
  for (const r of d.db.releases || []) {
    if (r.manager === d.access.identity && r.state === 'pending' && d.hm)
      add('Confirm transfer', r.person + ' → ' + r.destination, 'demand', {}, r.key);
    if (r.state !== 'pending' && d.canReview('TA Manager') && d.jobs.some((j) => j.id === r.job))
      add(
        r.state === 'approved' ? 'Transfer confirmed' : 'Transfer declined',
        r.person,
        'approvals',
        { modal: 'job', id: r.job },
        r.key,
      );
  }
  for (const j of d.jobs) {
    if(j.returnedTo===d.access.identity)add('Returned for revision',j.title,'demand',{modal:'job',id:j.id,tab:'manage'},j.requestHistory?.at(-1)?.at);
    const request=j.revisionRequest||j.cancelRequest;
    if(request?.by===d.access.identity&&request.status==='clarify')add('Clarification requested',j.title,'demand',{modal:'job',id:j.id,tab:'manage'},request.at);
    const last=j.history?.at(-1);
    if(last?.role==='Recruiter' && (d.canReview('TA Manager') || (d.hm && j.requesterId===d.access.identity)))
      add(last.kind==='clarify'?'Clarification requested':'Returned to HM',j.title,'demand',{modal:'job',id:j.id},last.time);
    if(j.demandType==='Strategic' && j.reviewDate && j.reviewDate<=date(7) &&
      (d.canReview('CPO') || (d.hm && j.requesterId===d.access.identity)))
      add('Investment review due',j.title,'demand',{modal:'job',id:j.id},j.reviewDate);
    if (j.ceoMessage && ((d.hm && j.requesterId===d.access.identity) || d.canReview('CPO'))) add('CEO',j.title,'demand',{modal:'job',id:j.id},j.ceoMessage.time);
    if(j.gate==='Approved' && gap(j)>0){
      const grant=d.access.forJob(j);
      for(const group of hiringGroups(j)){
        if(group.closed||group.members.every(n=>j.taken?.includes(n)))continue;
        const due=group.until, targets=reminder(due,date());
        if(targets.length && (grant.can('ta') || (grant.can('endorse')&&j.requesterId===d.access.identity) ||
          (targets.includes('CPO')&&grant.can('budget'))))
          add(due<date()?'Hiring approval expired':'Hiring approval expires soon',j.title+' / '+due,'positions',{modal:'job',id:j.id},due);
      }
    }
    if(j.holdUntil && j.holdUntil-Date.now()<=86400000 && (d.access.has('ta_manager') || d.canReview(j.gate))) add(j.holdUntil<=Date.now()?'Hold expired':'Hold expires soon',j.title,'positions',{modal:'job',id:j.id},j.holdUntil);
    if (j.rateChange && d.canReview('CPO'))
      add('Selling rate changed', j.title, 'approvals', { modal: 'job', id: j.id }, j.rateChange.at);
    if (d.canReview('TA Manager') && timing(j, d.db.rules).late)
      add(
        j.taAccepted || ['CPO', 'CEO'].includes(j.history?.findLast((e) => !e.assignment)?.role)
          ? 'Proposal overdue'
          : 'Acceptance overdue',
        j.title,
        'approvals',
        { modal: 'job', id: j.id },
        j.history?.length,
      );
    if (
      j.gate === 'Approved' &&
      j.workflow &&
      d.access.has('recruiter') &&
      gap(j) >= 1 &&
      (j.followUp?.length || (sourceCapacity(j) && !j.receivedAt))
    )
      add(
        j.followUp?.length ? 'Contact shortlisted candidates' : 'Start recruitment',
        j.title,
        'demand',
        { modal: 'job', id: j.id },
        j.history?.length,
      );
    if(j.cancelRequest?.status==='pending' && d.access.has(j.cancelRequest.reviewer)) add('Cancel position',j.title,'demand',{modal:'job',id:j.id},j.cancelRequest.at);
    if ((j.gate==='Hiring Manager' || (j.gate==='TA Manager' && j.submittedBy && !j.hmConfirmed && projectJob(j))) && j.requesterId===d.access.identity)
      add(
        j.submittedBy && !j.hmConfirmed && !j.reason ? 'Confirm hiring request' : 'Revise request',
        j.title,
        'demand',
        { modal: 'job', id: j.id },
        j.history?.length,
      );
    else if (j.amendment && d.canReview(j.amendment.gate))
      add(
        Object.hasOwn(j.amendment.changes || {}, 'monthly') ? 'Rate change' : 'Request change',
        j.title,
        'approvals',
        at(j.id),
        j.history?.length,
      );
    else if (j.changeSource && d.canReview(j.changeSource.gate))
      add(
        'Source change',
        j.title,
        'approvals',
        at(j.id),
        j.history.length,
      );
    else if (j.delegate?.id === d.access.identity && d.canReview(j.gate))
      add('Assigned review', j.title, 'approvals', { modal: 'job', id: j.id }, j.history?.length);
    else if (d.canReview(j.gate))
      add(
        j.gate === 'TA Manager'
          ? 'Review staffing request'
          : j.gate === 'CPO'
            ? 'Review budget'
            : 'Review exception',
        j.title,
        'approvals',
        at(j.id),
        j.history?.length,
      );
    else if (
      j.workflow &&
      j.history?.length &&
      ((j.requesterId ? j.requesterId === d.access.identity : j.requestedBy === d.role) ||
        d.access.can('ta'))
    )
      add(
        j.gate === 'Approved'
          ? 'Position approved'
          : j.gate === 'Declined'
            ? 'Request declined'
            : 'Request updated',
        j.title,
        'demand',
        { modal: 'job', id: j.id },
        j.history.length,
        false,
      );
  }
  for (const j of d.jobs)
    if (!d.member && j.gate === 'Approved' && gap(j) && j.due && j.due < date())
      add('Overdue', j.title, 'demand', { modal: 'job', id: j.id });
  if (d.access.can('verify'))
    for (const p of d.people)
      if (p.proposal && d.access.canAssess(p)) add('Verify skills', p.name, 'skills', { modal: 'worker', id: p.id });
  if (d.role === 'CPO')
    for (const [client, state] of Object.entries(d.db.grants))
      if (state === 'Requested') add('Request access', client, 'demand', { modal: 'access' });
  for (const c of d.candidates) {
    if(!d.live && d.manage) {
      const opts={modal:'candidate',id:c.id};
      const label=(vi,en)=>d.lang==='vi'?vi:en;
      if(c.profileRequest && d.access.can('ta')) add(label('Duyệt đề nghị hồ sơ','Review profile request'),c.name,'candidates',opts,c.profileRequest.at);
      const labels={
        follow:label('Liên hệ lại','Follow up'),blacklist:label('Rà soát Blacklist','Review blacklist'),
        offer:label('Offer sắp hết hạn','Offer expiring'),joining:label('Sắp nhận việc','Upcoming arrival'),
        feedback:label('Chờ phản hồi phỏng vấn','Interview feedback due'),
      };
      for(const event of remindersFor(c,d)) add(labels[event.type],c.name,'candidates',opts,event.at);
    }
    if(!d.live && c.offer?.recall && d.access.has(c.offer.approver==='CEO'?'ceo':'cpo'))
      add(d.lang==='vi'?'Duyệt thu hồi Offer':'Review recall',c.name,'offers',{modal:'candidate',id:c.id},c.offer.recall.at);
    if (!d.live && needsJoining(d.access,d.position(c),c))
      add(
        'Review onboarding',
        c.name,
        'onboarding',
        { modal: 'onboard', id: c.id },
        c.onboarding.start,
      );
    if (
      c.stage === 'Offer' &&
      d.manage &&
      d.access.field('offer') &&
      ['Returned', 'Counter', 'Approved', 'Declined', 'Accepted'].includes(c.offer?.state) &&
      d.jobBy(c.job)?.gate === 'Approved' &&
      (c.offer.state !== 'Accepted' || d.access.can('ta'))
    )
      add(
        visibleNextStep(d, c, d.jobBy(c.job)),
        c.name,
        'offers',
        { modal: 'candidate', id: c.id },
        c.offer.version,
      );
    if (
      c.stage === 'Offer' &&
      c.offer?.state === 'Draft' &&
      c.offer.authorId !== d.access.identity &&
      (offerNeedsCEO(c.offer) === d.access.has('ceo')) &&
      d.access.can('approveOffer') &&
      d.allowed('approvals') &&
      d.access.field('offer') > 0
    )
      add('Approve offer', c.name, 'offers', { modal: 'candidate', id: c.id });
    if (d.manage && c.stage==='Offer' && c.offer?.state==='Approved' && c.softHold?.followUp<=date() && d.position(c)?.commercialStatus!=='Signed')
      add(c.softHold.until<date()?'Priority expired':'Follow up on pending contract',c.name,'offers',{modal:'candidate',id:c.id},c.softHold.until);
    if (c.stage === 'Offer' && c.offer?.state === 'Expired' && d.manage)
      add('Offer expired', c.name, 'offers', { modal: 'candidate', id: c.id });
    // Idle applications: the recruiter after 5 days, the TA Manager after 10.
    if (
      openStages.includes(c.stage) &&
      !c.standby && !(c.screen?.follow>date() || c.meeting?.slice(0,10)>date()) &&
      ((d.rec && days(c.since) > (d.db.rules?.recruitment?.stage??STUCK_RECRUITER)) || (d.access.can('ta') && days(c.since) > (d.db.rules?.recruitment?.escalation??STUCK_TA)))
    )
      add('Stage overdue', c.name, 'candidates', { modal: 'candidate', id: c.id });
    // A CV kept without a JD: tell recruiting when an open JD now matches at 70% or more.
    if (c.pool && !c.job && (d.rec || d.access.can('ta'))) {
      const best = suggestJobs(c, d.active || d.jobs, 1)[0];
      if (best && best.fit.score >= FIT_THRESHOLD)
        add('New JD match', c.name, 'talent', { modal: 'candidate', id: c.id }, best.j.id);
    }
  }
  for (const m of d.meetings) {
    const delta = (Date.parse(m.meeting) - Date.now()) / 3600000;
    if (delta >= 0 && delta <= (m.reminder ?? 24) && (!m.status || m.status === 'Scheduled'))
      add(
        'Upcoming',
        m.name,
        'interviews',
        {
          modal: 'interview',
          appointment: m.id,
          id: m.app || m.id,
        },
        m.meeting,
        false,
      );
  }
  for (const m of d.db.moves)
    if (
      (d.access.can('endorse') && ['Release review', 'Receiving review'].includes(m.state)) ||
      (d.access.can('delivery') && (m.state==='Delivery review' || (m.state==='Release review' && m.responseBy<=Date.now()))) ||
      (d.access.can('budget') && m.state==='Policy review') ||
      (d.member && m.pid === d.access.person)
    )
      add(m.state, d.db.jobs.find((j) => j.id === m.job)?.title, 'mobility', { move: m.id });
  return a;
}
export function Attention({ d, access = false }) {
  const { tr } = useLanguage();
  const state = inbox(d);
  const list = attention(d);
  const save = (patch) => {
    localStorage.setItem(inboxKey(d), JSON.stringify({ ...state, ...patch }));
    d.notifyUpdate();
  };
  const mark = (items) =>
    save({ read: [...new Set([...state.read, ...items.map((n) => n.id)])] });
  if (!access) return <Notifications {...{ d, list, state, save, mark }} />;
  return (
    <section className="panel flow">
      {(d.hm || d.role === 'CPO') && (
        <>
          <h2>{tr('Account access')}</h2>
          {[...new Set(d.db.jobs.map((j) => j.client))]
            .filter((k) => k !== 'Aeris')
            .map((k) => {
              const state = d.db.grants[k];
              const next = d.hm
                ? state === 'Granted' || state === 'Requested'
                  ? null
                  : 'Requested'
                : state === 'Granted'
                  ? 'Revoked'
                  : state === 'Requested'
                    ? 'Granted'
                    : null;
              return (
                <div className="option" key={k}>
                  <span>
                    {k} <small>{tr(state || 'Restricted')}</small>
                  </span>
                  {next && (
                    <button
                      type="button"
                      onClick={() =>
                        d.write(
                          [k, next],
                          (n) => {
                            n.grants[k] = next;
                          },
                          stay,
                        )
                      }
                    >
                      {tr(
                        next === 'Granted'
                          ? 'Grant access'
                          : next === 'Revoked'
                            ? 'Revoke access'
                            : 'Request access',
                      )}
                    </button>
                  )}
                </div>
              );
            })}
        </>
      )}
    </section>
  );
}

export function Analytics({ d, apps, Table }) {
  const { tr, fmt, locale, lang } = useLanguage();
  const applicationsLabel = lang==='vi' ? 'Đơn ứng tuyển' : 'Applications';
  const report = metrics(apps, d.jobs);
  const pct = (a, b) => (b ? `${Math.round((a * 100) / b)}%` : '—');
  const duration = (n) => (n == null ? '—' : `${n} ${tr(n === 1 ? 'day' : 'days')}`);
  const slow = report.funnel
    .slice(0, 4)
    .filter((x) => x.age != null)
    .sort((a, b) => b.age - a.age)[0];
  const drop = report.funnel.filter((x) => x.lost > 0).sort((a, b) => b.lost - a.lost)[0];
  const open = d.jobs
    .filter((j) => j.gate === 'Approved' && gap(j))
    .sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
  const active = apps.filter((c) => !closed(c));
  return (
    <>
      {!d.live && d.access.can('ta') && <section className="panel tablepanel">
        <h2>{lang==='vi'?'Thực nhận theo Job':'Joined by job'}</h2>
        <div className="radarScroll"><RadarTable>
          <thead><tr>{(lang==='vi'?['Job','Trạng thái','Theo HC gốc','Theo HC hiệu lực','Đã hủy','Còn thiếu']:
            ['Job','Status','Original plan','Effective plan','Cancelled','Remaining']).map(k=><th key={k}>{k}</th>)}</tr></thead>
          <tbody>{d.jobs.filter(j=>['Approved','Filled','Cancellation Pending','Cancelled'].includes(j.gate)).map(j=>{
            const r=completionSummary(d.db,j);
            const ratio=n=>n?r.joined+'/'+n+' ('+pct(r.joined,n)+')':lang==='vi'?'Không áp dụng':'Not applicable';
            const labels=lang==='vi'?{partial:'Dừng một phần',cancelled:'Hủy toàn bộ',filled:'Đã đủ người'}:
              {partial:'Partially stopped',cancelled:'Fully cancelled',filled:'Filled'};
            return <tr key={j.id}><td>{j.title}</td><td>{labels[r.state]||tr(j.gate)}</td>
              <td>{ratio(r.original)}</td><td>{ratio(r.effective)}</td><td>{r.closed}</td><td>{r.remaining}</td></tr>
          })}</tbody>
        </RadarTable></div>
      </section>}
      <section className="panel tablepanel">
        <div className="title">
          <h2>{tr('Hiring funnel')}</h2>
          <span>
            {tr('Candidates')} {report.people} / {applicationsLabel} {report.applications} / {tr('In progress')} {active.length}
          </span>
        </div>
        <div className="reportIntro">
          <div className="resultFlow">
            <span>
              {tr('Time to hire')} {duration(report.time)}
            </span>
            <span>
              {tr('Offer acceptance')} {pct(report.accepted, report.issued)}
            </span>
            {report.issued > 0 && (
              <progress
                aria-label={tr('Offer acceptance')}
                value={report.accepted}
                max={report.issued}
              />
            )}
          </div>
          {slow && (
            <p>
              {tr('Longest average wait')}{' '}
              <strong>
                {tr(slow.stage)} ({duration(slow.age)})
              </strong>
            </p>
          )}
          {drop && (
            <p>
              {tr('Most exits')}{' '}
              <strong>
                {tr(drop.stage)} ({drop.lost})
              </strong>
            </p>
          )}
          <details className="metricHelp">
            <summary>{tr('How stages are counted')}</summary>
            <p>{tr('Stage entry estimates include prior steps for older applications. Wait is measured for current applications.')}</p>
          </details>
        </div>
        <Table
          head={['Stage', 'Reached stage', 'Current', 'Average wait', 'Exits']}
          rows={report.funnel.map((r) => [
            r.stage,
            tr(r.stage),
            r.entered,
            r.current,
            r.stage === 'Hired' ? '—' : duration(r.age),
            r.lost,
          ])}
          open={(stage) =>
            d.nav('candidates', {
              stage,
              fromReport: 'hiring',
              period: d.route.period,
              filter: 'includingRejected',
            })
          }
        />
      </section>
      <section className="panel tablepanel">
        <div className="title">
          <h2>{tr('Demand and deadlines')}</h2>
          <span>
            {tr('All open positions')} ({open.length})
          </span>
        </div>
        <Table
          head={['Position', 'Due date', 'Staffed', 'Still needed', 'Status']}
          rows={open.map((j) => [
            j.id,
            j.title,
            fmt(j.due),
            j.filled,
            gap(j),
            tr(
              !j.due
                ? 'No date'
                : j.due < date()
                  ? 'Overdue'
                  : j.due <= date(14)
                    ? 'Due soon'
                    : 'On track',
            ),
          ])}
          open={(id) => d.open('job', id)}
        />
      </section>
      {[
        [report.owners, 'Recruiter'],
        ...(report.finders.length ? [[report.finders, 'Sourced by']] : []),
        [report.sources, 'Source'],
      ].map(([items, title]) => (
        <section key={title} className="panel tablepanel">
          <div className="title">
            <h2>{tr(title)}</h2>
          </div>
          <Table
            region={tr(title)}
            head={[
              title,
              'Candidates',
              applicationsLabel,
              'Hired',
              'Hire rate',
              'Time to hire',
              'On time',
              ...(title === 'Source' && d.access.field('margin') > 0 ? ['Source spend'] : []),
            ]}
            rows={items.map((r) => [
              r.name,
              tr(r.name),
              r.people,
              r.applications,
              r.hires,
              pct(r.hires, r.applications),
              duration(r.time),
              pct(r.onTime, r.hires),
              ...(title === 'Source' && d.access.field('margin') > 0 ? [r.spend ? usd(r.spend) : '—'] : []),
            ])}
          />
        </section>
      ))}
      <section className="panel flow">
        <h2>{tr('Insights from closed roles')}</h2>
        {report.rounds.map((r) => (
          <p key={r.name}>
            <strong>{tr(r.name)}</strong> {r.pass}/{r.total} ({pct(r.pass, r.total)})
          </p>
        ))}
        {report.wins.length > 0 && (
          <p>
            <strong>{tr('Skills among hires')}</strong>
            <br />{' '}
            {report.wins
              .slice(0, 5)
              .map(([k, n]) => `${k} (${n})`)
              .join(', ')}
          </p>
        )}
        {report.reasons.length > 0 && (
          <>
            <p>
              <strong>{tr('Rejection tags')}</strong>
              <br /> {report.reasons.map(([k, n]) => `${k} (${n})`).join(', ')}
            </p>
            <strong>
              {tr('Review screening criteria for')} {report.reasons[0][0]}
            </strong>
          </>
        )}
        {!report.wins.length && !report.reasons.length && !report.rounds.length && (
          <p>{tr('No completed rounds or outcomes from closed positions yet.')}</p>
        )}
      </section>
    </>
  );
}
export function CapacityPlan({ d, list }) {
  const { tr, fmt, locale } = useLanguage();
  const [horizon, set] = React.useState(30),
    [rate, price] = React.useState('');
  const free = list.filter((p) => p.free && p.free <= date(horizon));
  const idle = free.reduce(
    (sum, p) => sum + days(p.free > date() ? p.free : date(), date(horizon)),
    0,
  );
  return (
    <details className="costPlan">
      <summary>
        {tr('Bench forecast')}{' '}
        <span className="metaValue">
          {free.length} {tr(free.length === 1 ? 'person' : 'people')} ({horizon} {tr('days')})
        </span>
      </summary>
      <div className="row">
        <select
          value={horizon}
          aria-label={tr('Forecast horizon')}
          onChange={(e) => set(+e.target.value)}
        >
          {[14, 30, 60, 90].map((n) => (
            <option value={n} key={n}>
              {n} {tr('days')}
            </option>
          ))}
        </select>
        <label>
          {tr('Daily cost per person (USD)')}{' '}
          <input
            type="number"
            min="0"
            value={rate}
            onChange={(e) => price(Math.max(0, +e.target.value))}
          />
        </label>
      </div>
      <p>
        {idle} {tr('Unassigned person-days')}
        <br />{' '}
        {rate ? usd(idle * rate) : '—'}
      </p>
      {free.map((p) => (
        <button className="pick" key={p.id} type="button" onClick={() => d.open('worker', p.id)}>
          <span>
            {p.name}
            <small>{fmt(p.free)}</small>
          </span>
          <span>
            {d.active
              .filter(
                (j) =>
                  j.gate === 'Approved' &&
                  gap(j) >= 1 &&
                  j.due >= p.free &&
                  matchedSkills(p, j).length === j.skills.length,
              )
              .map((j) => j.title)
              .join(', ') || tr('No exact matches yet.')}
          </span>
        </button>
      ))}
    </details>
  );
}

export function Verification({ d, p }) {
  const { tr, fmt } = useLanguage();
  const gaps = d.active.filter(
    (j) => j.gate === 'Approved' && gap(j) > 0 && matchedSkills(p, j).length > 0,
  );
  return (
    <section className="flow">
      {p.proposal && (
        <>
          <h2>
            {tr('Proposed skill levels')}{' '}
            <span className="tag wait">{tr('Awaiting verification')}</span>
          </h2>
          <table className="decTable logTable">
            <thead>
              <tr>
                <th>{tr('Skill')}</th>
                <th>{tr('Current level')}</th>
                <th>{tr('Proposed level')}</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(p.proposal.levels).map(([k, n]) => (
                <tr key={k}>
                  <td>{k}</td>
                  <td>{p.levels?.[k] ? p.levels[k] + '/5' : '—'}</td>
                  <td>{n ? n + '/5' : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <dl className="jobFacts returnNote">
            <div>
              <dt>{tr('Evidence')}</dt>
              <dd>{p.proposal.evidence || '—'}</dd>
            </div>
          </dl>
          {d.access.canAssess(p) && (
            <div className="row">
              {['Verify skills', 'Return for revision'].map((op) => (
                <button
                  key={op}
                  type="button"
                  onClick={() =>
                    d.write(
                      op,
                      (db) => {
                        const person = db.people.find((x) => x.id === p.id);
                        if (!person.proposal)
                          throw Error('Record changed or unavailable. Refresh and review.');
                        if(op==='Verify skills') verifySkills(person,person.proposal,d.access,date());
                        if (op === 'Verify skills')
                          Object.assign(person, {
                            skills: Object.keys(person.proposal.levels),
                            levels: person.proposal.levels,
                            evidence: person.proposal.evidence,
                            assessed: person.proposal.assessed,
                            verified: d.role,
                          });
                        person.assessments ??= [];
                        person.assessments.unshift({
                          ...person.proposal,
                          op,
                          role: d.role,
                          at: date(),
                        });
                        person.proposal = null;
                      },
                      stay,
                    )
                  }
                >
                  {tr(op)}
                </button>
              ))}
            </div>
          )}
        </>
      )}
      {p.assessments?.map((a) => (
        <small key={a.id}>
          <time>{fmt(a.at)}</time> {tr(a.role)} ({tr(a.op)})<br />{' '}
          {Object.entries(a.levels)
            .map(([k, n]) => `${k} ${n || '—'}`)
            .join(', ')}{' '}
          <br />
          {a.evidence}
        </small>
      ))}
      {p.movements?.map((m) => (
        <p key={m.move}>
          {m.from} → {m.to} ({fmt(m.start)})
        </p>
      ))}
      {gaps.length > 0 && (
        <details>
          <summary>{tr('Skills to develop')}</summary>
          {gaps.map((j) => (
            <p key={j.id}>
              <strong>{j.title}</strong>
              <br />
              {j.skills
                .filter((s) => !matchedSkills(p, j).includes(s))
                .map((s) => `${s} ≥ ${j.minimum[s] || 1}`)
                .join(', ') || tr('Matched')}
            </p>
          ))}
        </details>
      )}
    </section>
  );
}
