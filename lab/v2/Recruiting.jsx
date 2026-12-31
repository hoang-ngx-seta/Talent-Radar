import { RadarTable } from './RadarTable.jsx';
import {resolveIdentity} from './identityReview.js';
import {needsJoining} from './joining.js';
import { gateLabel } from './workflow.js';
import { usd } from './money.js';
import { deadlineFor, visibleNextStep } from './hiringSteps.js';
import React, { useState } from 'react';
import { useLanguage } from './i18n.js';
import { date, dueLabel } from './model.js';
import {
  transferApplications,
  identity,
  roster,
  monthStats,
  targetLabels,
  defaultTargets,
  alerts,
  openJob,
  assign,
  current,
} from './recruiting.js';
import { Action, Field } from './Planning.jsx';

import { dayOf } from './Schedule.jsx';
import { CalendarDays, ArrowUpRight, ChevronRight } from 'lucide-react';
import './recruiting.css';

function Queue({ title, items, action }) {
  const { tr } = useLanguage();
  const [all, expand] = useState(false);
  return (
    <section className="panel hiringQueue">
      <div className="title">
        <h2>
          {tr(title)} <span>{items.length}</span>
        </h2>
        {action}
      </div>
      {!items.length && <p>{tr('Nothing pending')}</p>}
      {items.slice(0, all ? items.length : 5).map(({ label, run, time, note }, i) => (
        <button type="button" className="workItem" onClick={run} key={i}>
          {time && <time>{time}</time>}
          <span>
            <b>{label}</b>
          </span>
          {note && <span className="workNote">{note}</span>}
          <ChevronRight size={15} />
        </button>
      ))}
      {items.length > 5 && (
        <button type="button" className="link" onClick={() => expand(!all)}>
          {tr(all ? 'Show less' : 'Show all')}
        </button>
      )}
    </section>
  );
}

function Performance({ d, people, team, apps, jobs }) {
  const { tr } = useLanguage();
  const [month, setMonth] = useState(date().slice(0, 7));
  const [person, pick] = useState(null);
  const targets = (name) => ({ ...defaultTargets, ...d.db.targets?.[month]?.[name] });
  const fields = Object.keys(defaultTargets);
  return (
    <section className="panel hiringGrid">
      <div className="title">
        <h2>{tr(team ? 'Team workload and targets' : 'My monthly targets')}</h2>
        <input
          type="month"
          aria-label={tr('KPI month')}
          value={month}
          onChange={(e) => {
            if (e.target.value) setMonth(e.target.value);
          }}
        />
      </div>
      <div className="hireScroll">
        <RadarTable>
          <thead>
            <tr>
              {[
                'Recruiter',
                'Open roles',
                'Active CVs',
                'Interviews this month',
                ...Object.values(targetLabels),
                ...(team ? ['Targets'] : []),
              ].map((k) => (
                <th key={k}>{tr(k)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {people.map((name) => {
              const own = apps.filter((c) => (c.owner || d.jobBy(c.job)?.owner) === name);
              const actual = monthStats(own, month),
                goal = targets(name);
              return (
                <tr key={name}>
                  <td>{tr(name)}</td>
                  <td>{jobs.filter((j) => j.owner === name).length}</td>
                  <td>{own.filter(current).length}</td>
                  <td>
                    {d.allowed('interviews')
                      ? own
                          .flatMap((c) => [c, ...(c.previousMeetings || [])])
                          .filter((m) => m.meeting?.startsWith(month) && m.status === 'Completed')
                          .length
                      : '—'}
                  </td>
                  {fields.map((k) => (
                    <td key={k}>
                      <strong
                        className={
                          actual[k] != null &&
                          (k === 'time' ? actual[k] <= goal[k] : actual[k] >= goal[k])
                            ? 'met'
                            : ''
                        }
                      >
                        {actual[k] ?? '—'}
                      </strong>{' '}
                      / {goal[k]}
                    </td>
                  ))}
                  {team && (
                    <td>
                      <button
                        type="button"
                        className="link"
                        onClick={() => pick(person === name ? null : name)}
                      >
                        {tr('Set targets')}
                      </button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </RadarTable>
      </div>
      {team && person && (
        <div className="targetForm">
          <h3>
            {tr(person)} / {month}
          </h3>
          <Action
            key={person + month}
            label="Save targets"
            run={(v) =>
              d.write(
                'Targets saved',
                (db) => {
                  db.targets ??= {};
                  db.targets[month] ??= {};
                  db.targets[month][person] = Object.fromEntries(fields.map((k) => [k, +v[k]]));
                },
                () => pick(null),
              )
            }
          >
            {fields.map((k) => (
              <Field
                key={k}
                name={k}
                type="number"
                label={targetLabels[k]}
                min={1}
                max={k === 'acceptance' ? 100 : 9999}
                defaultValue={targets(person)[k]}
              />
            ))}
          </Action>
        </div>
      )}
    </section>
  );
}

export function Pipeline({ d, apps, mine }) {
  const { tr } = useLanguage();
  const keys = ['Attached', 'Screening', 'Interview', 'Offer', 'Hired'];
  const counts = keys.map((k) => apps.filter((c) => c.stage === k).length);
  return (
    <div className="workPipeline">
      {keys.map((k, i) => (
        <button
          key={k}
          onClick={() => d.nav('candidates', { stage: k, ...(!d.rec && mine ? { mine } : {}) })}
        >
          <span>{tr(k)}</span>
          <progress aria-label={tr(k)} max={Math.max(...counts, 1)} value={counts[i]} />
          <b>{counts[i]}</b>
        </button>
      ))}
    </div>
  );
}
function Positions({ d, jobs, team, people, apps, risks, scope }) {
  const { tr, fmt, lang, day } = useLanguage();
  const [filter, set] = useState('');
  const [editing, edit] = useState(null);
  const visible = jobs.filter((j) => !filter || j.owner === filter);
  const approved = scope.filter((j) => j.gate === 'Approved' && (!filter || j.owner === filter));
  const filled = approved.reduce((n, j) => n + j.filled, 0),
    total = approved.reduce((n, j) => n + j.qty, 0);
  const atRisk = new Set(risks.filter((r) => visible.some((j) => j.id === r.job)).map((r) => r.job))
    .size;
  return (
    <section className="panel hiringGrid">
      <div className="title">
        <h2>{tr(team ? 'Recruitment progress' : 'My positions')}</h2>
        {team && (
          <select
            aria-label={tr('Filter by recruiter')}
            value={filter}
            onChange={(e) => set(e.target.value)}
          >
            <option value="">{tr('All recruiters')}</option>
            {people.map((p) => (
              <option key={p} value={p}>
                {tr(p)}
              </option>
            ))}
          </select>
        )}
      </div>
      {team ? (
        total > 0 && (
          <div className="workProgress">
            <span>
              {tr('Progress')}{' '}
              <b>
                {filled}/{total}
              </b>
            </span>
            <progress value={filled} max={total} aria-label={tr('Progress')} />
            <span>
              {tr('Still needed')} <b>{total - filled}</b>
            </span>
            <span>
              {tr('Roles at risk')} <b>{atRisk}</b>
            </span>
          </div>
        )
      ) : (
        <Pipeline d={d} apps={apps} mine={identity(d)} />
      )}
      {!visible.length ? (
        <p>{tr('No open positions.')}</p>
      ) : (
        <div className="hireScroll">
          <RadarTable>
            <thead>
              <tr>
                {[
                  'Position',
                  'Required by',
                  'Progress',
                  'Active CVs',
                  'Interview',
                  'Offer',
                  // Salary bands exist only in finance roles' data; recruiters see no column.
                  ...(team ? ['Recruiter'] : visible.some((j) => j.offerBands?.length) ? ['Approved range / offer limit'] : []),
                ].map((k) => (
                  <th key={k}>{tr(k)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((j) => {
                const list = apps.filter((c) => c.job === j.id && current(c));
                const count = risks.filter((a) => a.job === j.id).length;
                const ranges = [
                  ...new Set(
                    (j.offerBands || [])
                      .filter((b) => !j.taken?.includes(b.seat) && b.high)
                      .map((b) => usd(b.low) + ' – ' + usd(b.high)),
                  ),
                ];
                return (
                  <tr key={j.id}>
                    <td>
                      <button
                        type="button"
                        className="link"
                        onClick={() => d.nav('positions', { modal: 'job', id: j.id })}
                      >
                        {j.title}
                        <ArrowUpRight size={15} />
                      </button>
                    </td>
                    <td>
                      {day(j.due)}
                      {j.targetDate && j.targetDate !== j.due && (
                        <small>
                          {tr('Recruitment deadline')} {day(j.targetDate)}
                        </small>
                      )}
                      {count > 0 && (
                        <small className="riskText">
                          {count} {tr('alerts')}
                        </small>
                      )}
                    </td>
                    <td>
                      {j.filled} / {j.qty}
                      <progress value={j.filled} max={j.qty} />
                    </td>
                    <td>{list.length}</td>
                    {['Interview', 'Offer'].map((stage) => (
                      <td key={stage}>{list.filter((c) => c.stage === stage).length}</td>
                    ))}
                    {(team || visible.some((x) => x.offerBands?.length)) && <td>
                      {!team ? (
                        ranges.join(', ') || '—'
                      ) : editing !== j.id ? (
                        <button
                          type="button"
                          className="link"
                          aria-label={tr('Assign recruiter') + ' / ' + j.title}
                          onClick={() => edit(j.id)}
                        >
                          {tr(j.owner || 'Assign recruiter')}
                        </button>
                      ) : (
                        <form
                          className="row assignRow"
                          onSubmit={(e) => {
                            e.preventDefault();
                            const data=new FormData(e.currentTarget), owner=data.get('owner');
                            d.write(
                              'Recruiter assigned',
                              (db) =>
                                assign(
                                  db,
                                  db.jobs.find((x) => x.id === j.id),
                                  owner,'TA Manager',data.getAll('support'),
                                ),
                              () => edit(null),
                            );
                          }}
                        >
                          <select name="owner" aria-label={tr('Recruiter')} defaultValue={j.owner}>
                            {roster(d.db, j).map((n) => (
                              <option key={n} value={n}>
                                {tr(n)}
                              </option>
                            ))}
                          </select>
                          <select name="support" multiple aria-label={lang==='vi'?'Người hỗ trợ':'Supporting recruiters'} defaultValue={j.support||[]}>
                            {roster(d.db,j).map(name=><option key={name}>{name}</option>)}
                          </select>
                          <button type="submit" className="primary">
                            {lang === 'vi' ? 'Lưu' : 'Save'}
                          </button>
                          <button type="button" onClick={() => edit(null)}>
                            {tr('Cancel')}
                          </button>
                        </form>
                      )}
                    </td>}
                  </tr>
                );
              })}
            </tbody>
          </RadarTable>
        </div>
      )}
    </section>
  );
}
export function Recruiting({ d, team }) {
  const { tr, lang } = useLanguage();
  const me = identity(d);
  const people = team ? roster(d.db) : [me];
  const scope = d.jobs.filter((j) => team || j.owner === me || j.support?.includes(me) || d.candidates.some(c=>c.job===j.id && c.owner===me));
  const jobs = scope
    .filter(openJob)
    .sort((a, b) => (deadlineFor(a) || '9999').localeCompare(deadlineFor(b) || '9999'));
  const apps = d.candidates.filter((c) => !c.pool && scope.some((j) => j.id === c.job));
  const active = apps.filter((c) => current(c) && jobs.some((j) => j.id === c.job));
  const meetings = d.allowed('interviews')
    ? d.meetings.filter(
        (m) => apps.some((c) => c.id === (m.app || m.id)) && m.status !== 'Cancelled',
      )
    : [];
  const interview = (m) => () =>
    d.nav('interviews', { modal: 'interview', appointment: m.id, id: m.app || m.id });
  const job =
    (j, page = 'positions') =>
    () =>
      d.nav(page, { modal: 'job', id: j.id });
  const risks = alerts(d)
    .filter((a) => jobs.some((j) => j.id === a.job))
    .map((a) => ({
      ...a,
      label: tr(a.label),
      note: a.name,
      run: () => d.nav(a.page, a.opts),
    }));
  const today = meetings
    .filter((m) => dayOf(m.meeting) === date())
    .sort((a, b) => a.meeting.localeCompare(b.meeting))
    .map((m) => ({
      label: m.name,
      note: d.jobBy(m.job)?.title,
      time: m.meeting.slice(11, 16),
      run: interview(m),
    }));
  const review = team
    ? d.pending.map((j) => ({
        label: j.title,
        note: [tr(gateLabel(j)), j.due && dueLabel(j.due)].filter(Boolean).join(', '),
        run: job(j, 'approvals'),
      }))
    : [];
  const waiting = scope
    .filter((j) => ['CPO', 'CEO'].includes(j.gate) && !d.pending.some(p => p.id === j.id))
    .map((j) => ({
      label: j.title,
      note: [tr(gateLabel(j)), j.due && dueLabel(j.due)].filter(Boolean).join(', '),
      run: job(j, 'demand'),
    }));
  const follow = jobs.flatMap((j) =>
    (j.followUp || []).map((c) => ({
      label: c.name,
      note: tr('Contact shortlisted candidates'),
      deadline: deadlineFor(j),
      run: job(j),
    })),
  );
  const tasks = [
    ...follow,
    ...jobs
      .filter((j) => !j.receivedAt && j.owner === me && d.allowed('positions'))
      .map((j) => ({
        label: j.title,
        note: tr('Start recruitment'),
        deadline: deadlineFor(j),
        run: job(j),
      })),
    ...active.map((c) => {
      const j = d.jobBy(c.job),
        step = visibleNextStep(d, c, j);
      const followDate = ['Attached', 'Screening'].includes(c.stage) && c.screen?.follow;
      const deadline =
        followDate ||
        (c.stage === 'Interview' && c.status !== 'Completed' && c.meeting?.slice(0, 10)) ||
        (c.offer?.state === 'Accepted' ? c.offer.start : c.offer?.expires) ||
        deadlineFor(j);
      const meeting = meetings.find((m) => (m.app || m.id) === c.id && m.meeting === c.meeting);
      return {
        label: c.name,
        note: step && tr(step),
        deadline,
        run:
          meeting && ['Record interview outcome', 'Collect scorecards'].includes(step)
            ? interview(meeting)
            : () => d.nav('candidates', { modal: 'candidate', id: c.id }),
      };
    }),
    ...apps
      .filter(
        (c) => !d.live && needsJoining(d.access,d.position(c),c),
      )
      .map((c) => ({
        label: c.name,
        deadline: c.onboarding.start,
        run: () => d.nav('onboarding', { modal: 'onboard', id: c.id }),
      })),
  ].sort((a, b) => (a.deadline || '9999').localeCompare(b.deadline || '9999'));
  return (
    <div className="recruiting">
      {team&&d.access.can('ta')&&scope.filter(j=>j.recruitmentOpen===false&&j.gate==='Approved').map(j=>
        <button type="button" key={j.id} onClick={()=>d.nav('demand',{modal:'job',id:j.id,tab:'manage'})}>
          {lang==='vi'?'Chưa mở tuyển':'Not yet open'} / {j.title} / {j.qty} HC</button>)}
      {team && d.identityQueue?.map(row=><details key={row.id} className="panel">
        <summary>{tr('CV')} / {lang==='vi'?'Xác minh thông tin trùng':'Review conflicting contacts'}</summary>
        {row.matches.map(x=><button type="button" key={x.id} onClick={()=>d.open('candidate',x.id)}>{x.name} — {x.fields.join(', ')}</button>)}
        <Action label={lang==='vi'?'Ghi kết quả xác minh':'Record verification'} run={v=>d.write('Identity checked',db=>resolveIdentity(db,d.access,{id:row.id,action:'resolve',note:v.note}))}>
          <Field name="note" label={lang==='vi'?'Kết quả đối chiếu':'Verification result'}/>
        </Action>
      </details>)}

      {team ? (
        <div className="hirePair">
          <Queue
            title="Needs review"
            items={[
              ...review,
              ...jobs
                .filter((j) => !j.owner)
                .map((j) => ({ label: j.title, note: lang === 'vi' ? 'Phân công chuyên viên' : 'Assign recruiter', run: job(j) })),
            ]}
          />
          <Queue title="Recruitment alerts" items={risks} />
          {waiting.length > 0 && d.allowed('demand') && (
            <Queue title={lang === 'vi' ? 'Đang theo dõi' : 'Tracking approvals'} items={waiting} />
          )}
        </div>
      ) : (
        <>
          <div className="row">
            {d.canBook && (
              <button type="button" onClick={() => d.nav('interviews', { modal: 'schedule' })}>
                <CalendarDays />
                {tr('Schedule interview')}
              </button>
            )}
            <button type="button" onClick={() => d.nav('candidates', d.rec ? {} : { mine: me })}>
              {tr('Find candidates')}
            </button>
            {d.allowed('talent') && (
              <button type="button" onClick={() => d.nav('talent')}>
                {tr('Talent Pool')}
              </button>
            )}
          </div>
          <div className="hirePair">
            <Queue title="My next actions" items={tasks} />
            {d.allowed('interviews') && (
              <Queue
                title="Today’s interviews"
                items={today}
                action={
                  <button
                    type="button"
                    className="link"
                    onClick={() => d.nav('interviews', { view: 'calendar' })}
                  >
                    {tr('Calendar')}
                  </button>
                }
              />
            )}
          </div>
          {risks.length > 0 && <Queue title="Recruitment alerts" items={risks} />}
        </>
      )}
      {!team && !d.allowed('positions') && <Pipeline d={d} apps={apps} mine={me} />}
      {d.allowed('positions') && <Positions {...{ d, team, jobs, people, apps, risks, scope }} />}
      <Performance {...{ d, team, people, apps, jobs }} />
      {!d.live && (d.access.can('ta') || d.rec) && <Handover d={d} apps={apps.filter(current)}/>}
      {team &&
        d.allowed('demand') &&
        d.jobs.some((j) => j.changeSource || j.approvedSources?.released || j.amendment) && (
          <Queue
            title="Sourcing changes"
            items={d.jobs
              .filter(
                (j) =>
                  j.gate === 'Approved' &&
                  (j.changeSource || j.approvedSources?.released || j.amendment),
              )
              .map((j) => ({
                label: j.title,
                run: job(j, 'demand'),
              }))}
          />
        )}
    </div>
  );
}

function Handover({d,apps}) {
  const {lang}=useLanguage();
  const t=(vi,en)=>lang==='vi'?vi:en;
  const manager=d.access.can('ta');
  const [result,report]=useState(null);
  const [recipient,filterRecipient]=useState('');
  const [owners,set]=useState({});
  const submit=(changes,action,note)=>{
    let skipped;
    d.write('Transfer applications',db=>{
      skipped=transferApplications(db,d.access,{changes,action,note});
    },()=>{
      report({count:changes.length,skipped});
      set({});
      filterRecipient('');
    });
  };
  const [job,filterJob]=useState('');
  const [stage,filterStage]=useState('');
  const selected=apps.filter(c=>owners[c.id]);
  const jobs=[...new Set(apps.map(c=>c.job))];
  return <details className="panel">
    <summary>{t('Bàn giao đơn ứng tuyển','Transfer applications')}</summary>
    {result && <div role="status">
      <p>{t('Đã xử lý','Processed')} {result.count-result.skipped.length}/{result.count} — {t('Chưa xử lý','Skipped')} {result.skipped.length}</p>
      {result.skipped.map(x=><p key={x.id}>{x.id} — {x.reason==='owner'?t('Người phụ trách đã đổi','Owner changed'):t('Đơn hoặc người nhận không còn hợp lệ','Application or recipient no longer eligible')}</p>)}
    </div>}
    {apps.filter(c=>c.transferRequest).map(c=>{
      const r=c.transferRequest;
      return <section key={c.id}>
        <strong>{c.name} — {d.jobBy(c.job)?.title} — {r.from} → {r.owner}</strong>
        <p>{t('Chờ TAM duyệt','Awaiting TA manager review')} — {r.note}</p>
        {manager && ['approve','reject'].map(action=><Action key={action}
          label={action==='approve'?t('Duyệt bàn giao','Approve transfer'):t('Từ chối bàn giao','Reject transfer')}
          run={v=>submit([{id:c.id,owner:r.owner,from:r.from,requestAt:r.at}],action,v.note)}>
          <Field name="note" label={t('Lý do quyết định','Decision reason')}/>
        </Action>)}
      </section>
    })}
    <select aria-label={t('Lọc người nhận','Filter recipient')} value={recipient} onChange={e=>filterRecipient(e.target.value)}>
      <option value="">{t('Tất cả người nhận','All recipients')}</option>
      {[...new Set(selected.map(c=>owners[c.id].owner))].map(name=><option key={name}>{name}</option>)}
    </select>
    <select aria-label={t('Lọc Job','Filter job')} onChange={e=>filterJob(e.target.value)}>
      <option value="">{t('Tất cả Job','All jobs')}</option>
      {jobs.map(id=><option key={id} value={id}>{d.jobBy(id)?.title}</option>)}
    </select>
    <select aria-label={t('Lọc trạng thái','Filter stage')} onChange={e=>filterStage(e.target.value)}>
      <option value="">{t('Tất cả trạng thái','All stages')}</option>
      {[...new Set(apps.map(c=>c.stage))].map(x=><option key={x}>{x}</option>)}
    </select>
    <Action label={manager?t('Xác nhận bàn giao','Confirm transfer'):t('Đề nghị bàn giao','Request transfer')} disabled={!selected.length} run={v=>
      submit(selected.map(c=>({id:c.id,...owners[c.id]})),manager?'assign':'propose',v.note)}>
      {apps.filter(c=>(manager||!c.transferRequest)&&(!recipient||owners[c.id]?.owner===recipient)&&(!job||c.job===job)&&(!stage||c.stage===stage)).map(c=>{
        const j=d.jobBy(c.job);
        return <label key={c.id}>{c.name} — {j.title} — {c.owner||j.owner}
          <select value={owners[c.id]?.owner||''} onChange={e=>{
            filterRecipient('');
            set({...owners,[c.id]:e.target.value?{owner:e.target.value,from:c.owner||j.owner}:null});
          }}>
            <option value="">{t('Giữ nguyên','Unchanged')}</option>
            {roster(d.db,j).filter(x=>x!==(c.owner||j.owner)&&x!=='TA Manager').map(x=><option key={x}>{x}</option>)}
          </select>
        </label>
      })}
      <strong>{t('Tổng số đơn','Total applications')} {selected.length} — {selected.filter(c=>c.meeting && c.status==='Scheduled').length} {t('lịch','appointments')} — {selected.filter(c=>c.offer).length} Offer</strong>
      {[...new Set(selected.map(c=>owners[c.id].owner))].map(name=>{
        const rows=selected.filter(c=>owners[c.id].owner===name);
        return <p key={name}>{name} — {rows.length} {t('đơn','applications')}, {rows.filter(c=>c.meeting && c.status==='Scheduled').length} {t('lịch','appointments')}, {rows.filter(c=>c.offer).length} Offer</p>
      })}
      <button type="button" onClick={()=>{set({});filterRecipient('')}}>{t('Bỏ lựa chọn','Clear selection')}</button>
      <Field name="note" label={t('Lý do bàn giao','Transfer reason')}/>
    </Action>
  </details>
}
