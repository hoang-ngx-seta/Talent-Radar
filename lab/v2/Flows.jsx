import { Notifications } from './Notifications.jsx';
import { nextStep } from './hiringSteps.js';
import { timing } from './ta.js';
import { alerts } from './recruiting.js';
import { proposeEdit } from './amendments.js';
import { sourceCapacity } from './decision.js';
import React from 'react';
import { RecordFields, RecruitmentPlan } from './Intake.jsx';
import { useLanguage } from './i18n.js';
import { days, metrics } from './insights.js';
import {
  applyMove,
  closeJob,
  date,
  gap,
  moveCapacity,
  matchedSkills,
  openSeats,
  pendingMove,
  resizeOpenings,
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
        j.gate === 'Approved' &&
        gap(j) >= 1 &&
        d.search(j.title, j.client, j.skills),
    )
    .sort((a, b) => matches(b) / b.skills.length - matches(a) / a.skills.length);
  const moves = db.moves.filter((m) =>
    member
      ? m.pid === me.id
      : hm
        ? ['Release review', 'Receiving review'].includes(m.state)
        : d.jobs.some((j) => j.id === m.job),
  );
  return (
    <>
      {moves.length > 0 && (
        <section className="panel flow">
          <h2>{tr('Internal applications')}</h2>
          {moves.map((m) => {
            const j = db.jobs.find((j) => j.id === m.job),
              p = db.people.find((x) => x.id === m.pid);
            const step =
              m.state === 'Release review'
                ? 'release'
                : m.state === 'Receiving review'
                  ? 'receive'
                  : 'approve';
            const can = pendingMove(m) && d.access.can(step === 'approve' ? 'transfer' : 'endorse');
            const act = (op, v = {}) =>
              write(
                'Internal mobility',
                (n) =>
                  reviewMove(
                    n,
                    m.id,
                    op === 'withdraw' ? role : step === 'approve' ? 'CPO' : 'Hiring Manager',
                    op,
                    v.reason,
                    Boolean(v.override),
                    d.access.person,
                  ),
                stay,
              );
            const period = moveCapacity(db, p, j),
              over = period.peak > 0;
            return (
              <article key={m.id}>
                <div className="row">
                  <strong>
                    {p.name}
                    <small>
                      {j.title} ({j.client})
                    </small>
                  </strong>
                  <b>{tr(m.state)}</b>
                </div>
                <p>{m.note}</p>
                <small>
                  {p.project || tr('Bench')} → {j.client}{' '}
                  <span className="metaValue">
                    {tr('Required by')} {fmt(j.due)}
                  </span>
                  <br />
                  {matchedSkills(p, j).length}/{j.skills.length} {tr('Skills')}
                </small>
                {m.history.map((h) => (
                  <small key={h.action}>
                    <time>{fmt(h.at)}</time> <strong>{tr(h.role)}</strong> {tr(h.action)} {h.reason}{' '}
                    {h.available != null && (
                      <>
                        <br />
                        {tr('Spare capacity')} {h.available}%
                      </>
                    )}
                  </small>
                ))}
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
                {can && (
                  <div className="flow">
                    <Action
                      label={
                        step === 'approve'
                          ? 'Commit allocation'
                          : step === 'release'
                            ? 'Endorse release'
                            : 'Endorse receipt'
                      }
                      run={(v) => act(step, v)}
                    >
                      {step !== 'approve' && (
                        <small>
                          {tr('Spare capacity')} {period.free}%
                        </small>
                      )}
                      {over && step === 'approve' && (
                        <label className="row">
                          <input required name="override" type="checkbox" />
                          {tr('Allow capacity above 100%')}
                        </label>
                      )}
                      <Field
                        name="reason"
                        label="Decision note"
                        required={over && step === 'approve'}
                      />
                    </Action>
                    <details>
                      <summary>{tr('Reject')}</summary>
                      <Action danger label="Confirm decline" run={(v) => act('reject', v)}>
                        <Field name="reason" label="Reason" />
                      </Action>
                    </details>
                  </div>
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
                <p>
                  {tr('Required by')} {fmt(j.due)}
                  <br />
                  {tr('Matches')} {matches(j)}/{j.skills.length} ({j.skills.join(', ')})
                </p>
                <p>{listing.description}</p>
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
    </>
  );
}
export function Cards({ d, m }) {
  const { tr } = useLanguage();
  const open = !m.status || m.status === 'scheduled';
  const future = Date.parse(m.meeting) > Date.now();
  const save = (label, fn) =>
    d.edit(
      d.candidate,
      label,
      (c) => fn(m.app ? c.previousMeetings.find((x) => x.id === m.id) : c),
      stay,
    );
  const missing = m.panel?.filter((p) => !m.cards?.[p.user_id]) || [];
  return (
    <section className="flow">
      <h2>
        {tr('Scorecards')}{' '}
        <small>
          {tr(m.round)} (v{m.cardVersion || 1})
        </small>
      </h2>
      {m.provider === 'onsite' && <strong>{m.location}</strong>}
      {m.panel?.map((p) => {
        const card = m.cards?.[p.user_id];
        return (
          <details key={p.user_id}>
            <summary>
              {p.display_name}{' '}
              <span className="metaValue">{card ? tr(card.result) : tr('Pending')}</span>
            </summary>
            {card ? (
              <>
                <p>
                  {tr(card.recommendation)} ({card.rating}/5)
                </p>
                {card.scores.map((s) => (
                  <p key={s.criterion}>
                    <strong>
                      {s.criterion} {s.rating}/5
                    </strong>
                    <br />
                    {s.evidence}
                  </p>
                ))}
                <p>{card.transcript}</p>
              </>
            ) : (
              open &&
              !future &&
              d.access.can('feedback') &&
              (d.manage || p.user_id === d.access.person) && (
                <Action
                  label="Submit scorecard"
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
                      <Field name={`mark${i}`} label={k} type="number" min={1} max={5} />
                      <Field name={`proof${i}`} label="Evidence" />
                    </div>
                  ))}
                  <Field label="Overall rating" type="number" min={1} max={5} name="rating" />
                  <label>
                    {tr('Result')}
                    <select name="verdict">
                      {['hold', 'pass', 'fail'].map((x) => (
                        <option key={x} value={x}>
                          {tr(x)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {tr('Recommendation')}
                    <select name="recommendation">
                      {['Next round', 'Hire', 'No hire'].map((x) => (
                        <option key={x} value={x}>
                          {tr(x)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {tr('Transcript')}
                    <textarea name="transcript" />
                  </label>
                </Action>
              )
            )}
          </details>
        );
      })}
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
    <div className="switcher">
      {['List', 'Board'].map((label) => (
        <button
          key={label}
          type="button"
          aria-pressed={(d.route.layout === 'board') === (label === 'Board')}
          onClick={() => d.filt('layout', label === 'Board' ? 'board' : null)}
        >
          {tr(label)}
        </button>
      ))}
    </div>
  );
}
export function Board({ d, rows, positions = false }) {
  const { tr, fmt } = useLanguage();
  const phase = (r) => {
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
      ...(positions
        ? ['Sourcing', 'Screening', 'Interview', 'Offer']
        : ['New', 'Screening', 'Interview', 'Offer', 'Hired']),
      ...rows.map(phase),
    ]),
  ];
  return (
    <div className="pipeline">
      {groups.map((k) => {
        const items = rows.filter((x) => phase(x) === k);
        return (
          <section key={k}>
            <strong>
              {tr(k)} ({items.length})
            </strong>
            {items.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => d.open(positions ? 'job' : 'candidate', r.id)}
              >
                <b>{positions ? r.title : r.name}</b>
                <small>{positions ? r.client : d.position(r).title}</small>
                <small>
                  {positions ? fmt(r.due) : fmt(r.applied)}
                  <br />
                  {positions ? `${gap(r)} ${tr('seats open')}` : tr(r.source)}
                </small>
              </button>
            ))}
          </section>
        );
      })}
    </div>
  );
}
export function Profile({ d, c }) {
  const { tr, locale } = useLanguage();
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
          owner: 'Assigned recruiter',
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
            {new Date(c.consentLog.at).toLocaleDateString(locale, { dateStyle: 'medium' })}
          </time>{' '}
          ({c.consentLog.policy})
        </small>
      )}
      {c.cv && (
        <a href={c.cv.data} download={c.cv.name}>
          CV ({c.cv.name})
        </a>
      )}
      {c.tags && <small>{c.tags.join(', ')}</small>}
      {d.manage && targets.length > 0 && !['Hired', 'Pool', 'Offer'].includes(c.stage) && (
        <details>
          <summary>
            {tr(c.stage === 'Rejected' ? 'Re-match to another role' : 'Transfer application')}
          </summary>
          <Action
            label="Create application"
            run={(v) => {
              const id = crypto.randomUUID();
              d.write(
                'Transfer application',
                (db) => {
                  const old = db.candidates.find((x) => x.id === c.id);
                  if (old.stage !== 'Rejected') {
                    old.rejectedAt = old.stage;
                    old.stage = 'Rejected';
                    old.rejection = 'Transferred';
                    old.events.unshift('Transferred');
                    for (const m of [old, ...(old.previousMeetings || [])])
                      if (m.meeting && (!m.status || m.status === 'scheduled'))
                        m.status = 'cancelled';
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
                        'consentLog',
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
                    stage: 'New',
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
export function JobPlan({ d, j }) {
  const { tr } = useLanguage();
  const can = d.plan;
  return (
    <section className="flow">
      <RecordFields
        data={j}
        labels={{
          am: 'Account manager',
          city: 'Work location',
          region: 'Region',
          priority: 'Priority',
          contract: 'Contract type',
          benefits: 'Benefits',
          ...(j.publicSalary || can || d.role === 'CEO' ? { salary: 'Monthly salary (USD)' } : {}),
        }}
      />
      <RecruitmentPlan d={d} j={j} />
      {j.kind && (
        <small>
          {tr(j.kind === 'backfill' ? 'Backfill' : 'New headcount')} {j.vacancy} {j.grade}
        </small>
      )}
      {j.description && <p>{j.description}</p>}
      {Object.entries({
        responsibilities: 'Responsibilities',
        requirements: 'Requirements',
        preferred: 'Nice to have',
      }).map(
        ([key, label]) =>
          j[key] && (
            <p key={key}>
              <strong>{tr(label)}</strong>
              <br />
              {j[key]}
            </p>
          ),
      )}
      <small>
        {tr('Funded seats')}{' '}
        {j.workflow && j.gate !== 'Approved' && j.gate !== 'Paused' ? tr('Pending') : j.funded}
        <br />
        {tr('Round')} {j.rounds.map(tr).join(' → ')} (v{j.cardVersion})
      </small>
      {d.db.moves
        .filter((m) => m.job === j.id)
        .map((m) => (
          <p key={m.id}>
            {d.db.people.find((x) => x.id === m.pid)?.name}{' '}
            <span className="metaValue">{tr(m.state)}</span>
          </p>
        ))}
      {can && ['Approved', 'Paused'].includes(j.gate) && (
        <>
          <details>
            <summary>{tr('Edit role and interview plan')}</summary>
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
                    if (job.workflow) proposeEdit(job, fields, d.role);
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
          <details>
            <summary>{tr('Manage openings')}</summary>
            <Action
              label="Save openings"
              run={(v) => {
                if (+v.qty > j.funded || +v.qty < j.filled)
                  throw Error('Outside funded headcount.');
                d.write(
                  'Manage openings',
                  (db) => {
                    resizeOpenings(db, j.id, +v.qty);
                  },
                  stay,
                );
              }}
            >
              <Field
                key={j.qty}
                name="qty"
                label="Seats needed"
                type="number"
                min={Math.max(1, Math.ceil(j.filled))}
                max={j.funded}
                defaultValue={j.qty}
              />
            </Action>
            {gap(j) >= 1 && j.qty > 1 && (
              <Action
                danger
                label="Close opening"
                run={(v) =>
                  d.write(
                    'Close opening',
                    (db) => resizeOpenings(db, j.id, j.qty - 1, +v.seat, v.reason),
                    stay,
                  )
                }
              >
                <label>
                  {tr('Opening')}
                  <select required name="seat">
                    {openSeats(j).map((k) => (
                      <option key={k} value={k}>
                        #{k}{' '}
                        {[
                          ...d.candidates
                            .filter(
                              (c) =>
                                c.job === j.id &&
                                c.seat === k &&
                                !['Hired', 'Rejected', 'Pool'].includes(c.stage),
                            )
                            .map((c) => c.name),
                          ...d.db.moves
                            .filter((m) => m.job === j.id && m.seat === k && pendingMove(m))
                            .map((m) => d.db.people.find((x) => x.id === m.pid)?.name),
                        ].join(', ') || tr('Open')}
                      </option>
                    ))}
                  </select>
                </label>
                <small>
                  {tr('Closing this opening cancels its active applications and interviews.')}
                </small>
                <Field label="Reason" name="reason" />
              </Action>
            )}
          </details>
          <details>
            <summary>{tr('Cancel position')}</summary>
            <Action
              label="Cancel position"
              danger
              run={(v) => d.write('Cancelled', (db) => closeJob(db, j.id, 'Cancelled', v.reason))}
            >
              <Field label="Reason" name="reason" />
            </Action>
          </details>
        </>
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
  if (d.rec || d.access.can('ta'))
    for (const alert of alerts(d)) add(alert.label, alert.name, alert.page, alert.opts);
  for (const r of d.db.releases || []) {
    if (r.manager === d.access.identity && r.state === 'pending' && d.hm)
      add('Confirm transfer', r.person + ' / ' + r.destination, 'demand', {}, r.key);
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
    if (d.canReview('TA Manager') && timing(j, d.db.rules).late)
      add(
        j.taAccepted ? 'Proposal overdue' : 'Acceptance overdue',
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
    if (j.gate === 'Hiring Manager' && j.requesterId === d.access.identity)
      add(
        j.submittedBy && !j.hmConfirmed ? 'Confirm hiring request' : 'Revise request',
        j.title,
        'demand',
        { modal: 'job', id: j.id },
        j.history?.length,
      );
    else if (j.amendment && d.canReview(j.amendment.gate))
      add('Request changes', j.title, 'approvals', { modal: 'job', id: j.id }, j.history?.length);
    else if (j.changeSource && d.canReview(j.changeSource.gate))
      add(
        'Switch to external sourcing',
        j.title,
        'approvals',
        { modal: 'job', id: j.id },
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
        { modal: 'job', id: j.id },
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
      if (p.proposal) add('Verify skills', p.name, 'skills', { modal: 'worker', id: p.id });
  if (d.role === 'CPO')
    for (const [client, state] of Object.entries(d.db.grants))
      if (state === 'Requested') add('Request access', client, 'demand', { modal: 'access' });
  for (const c of d.candidates) {
    if (c.stage === 'Hired' && c.onboarding?.status === 'Pending' && d.access.can('onboard'))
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
        nextStep(c, d.jobBy(c.job)),
        c.name,
        'offers',
        { modal: 'candidate', id: c.id },
        c.offer.version,
      );
    if (
      c.stage === 'Offer' &&
      c.offer?.state === 'Draft' &&
      c.offer.authorId !== d.access.identity &&
      (!c.offer.overLimit || d.access.has('ceo')) &&
      d.access.can('approveOffer') &&
      d.allowed('approvals') &&
      d.access.field('offer') > 0
    )
      add('Approve offer', c.name, 'offers', { modal: 'candidate', id: c.id });
    if (c.stage === 'Offer' && c.offer?.state === 'Expired' && d.manage)
      add('Offer expired', c.name, 'offers', { modal: 'candidate', id: c.id });
    if (
      !d.member &&
      !d.rec &&
      !d.access.can('ta') &&
      days(c.since) > ({ New: 2, Screening: 5, Interview: 7, Offer: 5 }[c.stage] ?? Infinity)
    )
      add('Stage overdue', c.name, 'candidates', { modal: 'candidate', id: c.id });
  }
  for (const m of d.meetings) {
    const delta = (Date.parse(m.meeting) - Date.now()) / 3600000;
    if (delta >= 0 && delta <= (m.reminder ?? 24) && (!m.status || m.status === 'scheduled'))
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
      (d.access.can('transfer') && m.state === 'PMO review') ||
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
    save({ read: [...new Set([...state.read, ...items.map((n) => n.id)])].slice(-500) });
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
  const { tr, fmt, locale } = useLanguage();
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
  const active = apps.filter((c) => !['Hired', 'Rejected'].includes(c.stage));
  return (
    <>
      <section className="panel tablepanel">
        <div className="title">
          <h2>{tr('Hiring funnel')}</h2>
          <span>
            {tr('In progress')} {active.length}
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
          <small>
            {tr(
              'Stage entry estimates include prior steps for older applications. Wait is measured for current applications.',
            )}
          </small>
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
            head={[
              title,
              'Applications',
              'Hired',
              'Hire rate',
              'Time to hire',
              'On time',
              ...(title === 'Source' ? ['Source spend (USD)'] : []),
            ]}
            rows={items.map((r) => [
              r.name,
              tr(r.name),
              r.applications,
              r.hires,
              pct(r.hires, r.applications),
              duration(r.time),
              pct(r.onTime, r.hires),
              ...(title === 'Source' ? [r.spend ? r.spend.toLocaleString(locale) : '—'] : []),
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
        {rate
          ? Number(idle * rate).toLocaleString(locale, { style: 'currency', currency: 'USD' })
          : '—'}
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

export function Shortfall({ d }) {
  const { tr, fmt } = useLanguage();
  const [draft, set] = React.useState(null);
  return (
    <details className="costPlan">
      <summary>{tr('Project shortfall')}</summary>
      <p>
        {tr('Enter the required and assigned headcounts to draft a request for the shortfall. Positions open only after approval.')}
      </p>
      <div hidden={Boolean(draft)}>
        <Action
          label="Preview requisition"
          run={(v) => {
            const skills = split(v.skills),
              reference = v.reference.trim();
            if (!reference || !skills.length || !v.title.trim() || +v.need <= +v.assigned)
              throw Error('Check demand and staffed seats.');
            if (d.db.jobs.some((j) => j.reference === reference))
              throw Error('Demand already linked.');
            const j = {
              id: crypto.randomUUID(),
              title: v.title.trim(),
              client: v.client,
              reference,
              skills,
              qty: +v.need - Number(v.assigned),
              filled: 0,
              due: v.due,
              gate: 'TA Manager',
              workflow: true,
              funded: 0,
              demandType: 'Pipeline',
              requestedBy: d.role,
              owner: null,
              description: v.description,
              minimum: {},
              chance: 75,
              monthly: null,
            };
            const options = d.people
              .filter(
                (p) => p.free && p.free <= v.due && matchedSkills(p, j).length === skills.length,
              )
              .slice(0, j.qty);
            set({ job: j, options });
          }}
        >
          <Field label="Demand reference" name="reference" />
          <label>
            {tr('Client or project')}
            <select name="client">
              {[...new Set(d.jobs.map((j) => j.client))].map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <Field label="Position title" name="title" />
          <Field label="Required skills, separated by commas" name="skills" />
          <Field
            label="Seats needed"
            name="need"
            type="number"
            defaultValue={1}
            min={1}
            max={100}
          />
          <Field label="Staffed" name="assigned" type="number" min={0} defaultValue={0} />
          <Field label="Required by" name="due" type="date" min={date()} defaultValue={date(14)} />
          <label>
            {tr('Job description')}
            <textarea name="description" />
          </label>
        </Action>
      </div>
      {draft && (
        <div className="flow">
          <strong>
            {draft.job.title} ({draft.job.client})
            <small>
              {draft.job.reference}{' '}
              <span className="metaValue">
                {tr('Required by')} {fmt(draft.job.due)}
              </span>
            </small>
          </strong>
          <p>
            {tr('Seats needed')} {draft.job.qty}
            <br />
            {tr('Internal matches')} {draft.options.length}
            <br /> {tr('Still needed')} {draft.job.qty - draft.options.length}
          </p>
          <p>
            {draft.job.skills.join(', ')}
            <br /> {draft.options.map((p) => p.name).join(', ')}
          </p>
          <div className="row">
            <button type="button" onClick={() => set(null)}>
              {tr('Edit')}
            </button>
            <button
              type="button"
              className="primary"
              onClick={() =>
                d.write(
                  'Project shortfall',
                  (db) => {
                    if (db.jobs.some((j) => j.reference === draft.job.reference))
                      throw Error('Demand already linked.');
                    db.jobs.push(draft.job);
                  },
                  () => {
                    set(null);
                    d.nav('demand', { modal: 'job', id: draft.job.id });
                  },
                )
              }
            >
              {tr('Confirm and submit')}
            </button>
          </div>
        </div>
      )}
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
          <h2>{tr('Proposed skill levels')}</h2>
          <p>
            {Object.entries(p.proposal.levels)
              .map(([k, n]) => `${k} ${n || '—'}`)
              .join(', ')}
          </p>
          <p>{p.proposal.evidence}</p>
          {d.access.can('verify') && (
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
