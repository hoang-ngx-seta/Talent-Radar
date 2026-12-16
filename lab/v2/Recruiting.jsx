import { deadlineFor, nextStep } from './hiringSteps.js';
import React, { useState } from 'react';
import { useLanguage } from './i18n.js';
import { date } from './model.js';
import {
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
      {items.slice(0, all ? items.length : 5).map(({ label, detail, run, time }, i) => (
        <button type="button" className="workItem" onClick={run} key={i}>
          {time && <time>{time}</time>}
          <span>
            <b>{label}</b>
            <small>{detail}</small>
          </span>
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
        <table>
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
                          .filter((m) => m.meeting?.startsWith(month) && m.status === 'completed')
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
        </table>
      </div>
      <small>
        {tr('Actual / monthly target. Fewer days is better. A dash means no recorded outcome.')}
      </small>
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
  const keys = ['New', 'Screening', 'Interview', 'Offer', 'Hired'];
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
  const { tr, fmt } = useLanguage();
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
              {tr('Filled / approved')}{' '}
              <b>
                {filled}/{total}
              </b>
            </span>
            <progress value={filled} max={total} aria-label={tr('Filled / approved')} />
            <span>
              {tr('Seats open')} <b>{total - filled}</b>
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
          <table>
            <thead>
              <tr>
                {[
                  'Position',
                  'Required by',
                  'Filled / approved',
                  'Active CVs',
                  'Interview',
                  'Offer',
                  team ? 'Recruiter' : 'Approved range / offer limit',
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
                      .map((b) => b.low + '–' + b.high + ' USD'),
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
                      <small>
                        {j.client}
                        {j.priority ? ' / ' + tr(j.priority) : ''}
                        {team && j.owner && (
                          <small>
                            {tr(j.receivedAt ? 'Assignment received' : 'Awaiting pickup')}
                          </small>
                        )}
                      </small>
                    </td>
                    <td>
                      {fmt(j.due)}
                      {j.targetDate && j.targetDate !== j.due && (
                        <small>
                          {tr('Recruitment deadline')} {fmt(j.targetDate)}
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
                    <td>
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
                          className="row"
                          onSubmit={(e) => {
                            e.preventDefault();
                            const owner = new FormData(e.currentTarget).get('owner');
                            d.write(
                              'Recruiter assigned',
                              (db) =>
                                assign(
                                  db,
                                  db.jobs.find((x) => x.id === j.id),
                                  owner,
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
                          <button type="submit">{tr('Save')}</button>
                          <button type="button" onClick={() => edit(null)}>
                            {tr('Cancel')}
                          </button>
                        </form>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
export function Recruiting({ d, team }) {
  const { tr, fmt } = useLanguage();
  const me = identity(d);
  const people = team ? roster(d.db) : [me];
  const scope = d.jobs.filter((j) => team || j.owner === me);
  const jobs = scope
    .filter(openJob)
    .sort((a, b) => (deadlineFor(a) || '9999').localeCompare(deadlineFor(b) || '9999'));
  const apps = d.candidates.filter((c) => c.stage !== 'Pool' && scope.some((j) => j.id === c.job));
  const active = apps.filter((c) => current(c) && jobs.some((j) => j.id === c.job));
  const meetings = d.allowed('interviews')
    ? d.meetings.filter(
        (m) => apps.some((c) => c.id === (m.app || m.id)) && m.status !== 'cancelled',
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
      detail: [a.name, d.jobBy(a.job)?.client].join(' / '),
      run: () => d.nav(a.page, a.opts),
    }));
  const today = meetings
    .filter((m) => dayOf(m.meeting) === date())
    .sort((a, b) => a.meeting.localeCompare(b.meeting))
    .map((m) => ({
      label: m.name,
      detail: [
        d.jobBy(m.job)?.title,
        tr(m.round),
        m.panel?.map((p) => p.display_name).join(', '),
        m.provider === 'teams' ? 'Teams' : m.provider === 'meet' ? 'Google Meet' : m.location,
        tr(m.status || 'scheduled'),
      ]
        .filter(Boolean)
        .join(' / '),
      time: m.meeting.slice(11, 16),
      run: interview(m),
    }));
  const review = team
    ? d.pending.map((j) => ({
        label: j.title,
        detail: [
          j.client,
          j.reason ||
            tr(j.history?.at(-1)?.role === 'CPO' ? 'Returned by CPO' : 'Review staffing request'),
          fmt(j.due),
        ].join(' / '),
        run: job(j, 'approvals'),
      }))
    : [];
  const waiting = scope
    .filter((j) => ['CPO', 'CEO'].includes(j.gate))
    .map((j) => ({
      label: j.title,
      detail: [j.client, tr('Awaiting approval') + ' ' + tr(j.gate), fmt(j.due)].join(' / '),
      run: job(j, 'demand'),
    }));
  const follow = jobs.flatMap((j) =>
    (j.followUp || []).map((c) => ({
      label: c.name,
      deadline: deadlineFor(j),
      detail: 'Talent Pool / ' + j.title,
      run: job(j),
    })),
  );
  const tasks = [
    ...follow,
    ...jobs
      .filter((j) => !j.receivedAt && j.owner === me && d.allowed('positions'))
      .map((j) => ({
        label: j.title,
        deadline: deadlineFor(j),
        detail: [tr('Accept assignment'), j.client, fmt(deadlineFor(j))].join(' / '),
        run: job(j),
      })),
    ...active.map((c) => {
      const j = d.jobBy(c.job),
        step = nextStep(c, j);
      const followDate = ['New', 'Screening'].includes(c.stage) && c.screen?.follow;
      const deadline =
        followDate ||
        (c.stage === 'Interview' && c.status !== 'completed' && c.meeting?.slice(0, 10)) ||
        (c.offer?.state === 'Accepted' ? c.offer.start : c.offer?.expires) ||
        deadlineFor(j);
      const urgent = c.offer?.state === 'Sent' && c.offer.expires <= date(2);
      const meeting = meetings.find((m) => (m.app || m.id) === c.id && m.meeting === c.meeting);
      return {
        label: c.name,
        deadline,
        detail: [tr(urgent ? 'Offer expires soon' : step), j.title, deadline && fmt(deadline)]
          .filter(Boolean)
          .join(' / '),
        run:
          meeting && ['Record interview outcome', 'Collect scorecards'].includes(step)
            ? interview(meeting)
            : () => d.nav('candidates', { modal: 'candidate', id: c.id }),
      };
    }),
    ...apps
      .filter(
        (c) => c.stage === 'Hired' && c.onboarding?.status === 'Pending' && d.allowed('onboarding'),
      )
      .map((c) => ({
        label: c.name,
        deadline: c.onboarding.start,
        detail: tr('Awaiting onboarding') + ' / ' + fmt(c.onboarding.start),
        run: () => d.nav('onboarding', { modal: 'onboard', id: c.id }),
      })),
  ].sort((a, b) => (a.deadline || '9999').localeCompare(b.deadline || '9999'));
  return (
    <div className="recruiting">
      {team ? (
        <div className="hirePair">
          <Queue
            title="Needs review"
            items={[
              ...review,
              ...jobs
                .filter((j) => !j.owner)
                .map((j) => ({ label: j.title, detail: tr('Assign recruiter'), run: job(j) })),
              ...(d.allowed('demand') ? waiting : []),
            ]}
          />
          <Queue title="Recruitment alerts" items={risks} />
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
                detail: [
                  j.client,
                  j.changeSource?.gate || j.amendment?.gate || tr('Switch to external sourcing'),
                ].join(' / '),
                run: job(j, 'demand'),
              }))}
          />
        )}
    </div>
  );
}
