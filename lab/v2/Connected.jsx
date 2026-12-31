import { moveMeeting } from './Schedule.jsx';
import React, { useState } from 'react';
import { useLanguage } from './i18n.js';
import { date, gap, stages } from './model.js';
import { fromStaffingPlan, mutate, request } from './operations.js';
import { Action, Field } from './Planning.jsx';

function SkillPick({ d, seed = [] }) {
  const { tr } = useLanguage();
  const [chosen, set] = useState(() => seed.map((s) => s.skill_id));
  return (
    <>
      <label>
        {tr('Skills')}
        <select value="" onChange={(e) => set([...chosen, e.target.value])}>
          <option value="" disabled>
            {tr('Add skill')}
          </option>
          {d.server.catalog
            .filter((s) => !chosen.includes(s.id))
            .map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
        </select>
      </label>
      {chosen.map((id) => (
        <div className="workpair" key={id}>
          <Field
            label={d.server.catalog.find((s) => s.id === id).name}
            type="number"
            name={`level-${id}`}
            min={1}
            max={5}
            defaultValue={seed.find((s) => s.skill_id === id)?.min_level || 3}
          />
          <button type="button" onClick={() => set(chosen.filter((k) => k !== id))}>
            {tr('Remove')}
          </button>
        </div>
      ))}
    </>
  );
}
function skillPayload(d, v, key) {
  return d.server.catalog
    .filter((s) => v[`level-${s.id}`])
    .map((s) => ({ skill_id: s.id, skill_name: s.name, [key]: Number(v[`level-${s.id}`]) }));
}
export function NewRequest({ d }) {
  const { tr } = useLanguage();
  const [projectId, pick] = useState(''),
    [lines, load] = useState([]),
    [draft, set] = useState(null),
    [error, fail] = useState('');
  const mayRead = d.permit('pm.project.read');
  React.useEffect(() => {
    let active = true;
    load([]);
    fail('');
    if (projectId && mayRead)
      request(`/pm/v1/projects/${projectId}/staffing-plan`)
        .then((r) => {
          if (active) load(r.lines);
        })
        .catch(() => {
          if (active) fail('Staffing plan unavailable.');
        });
    return () => {
      active = false;
    };
  }, [projectId, mayRead]);
  return (
    <Action
      label="Save draft"
      run={async (v) => {
        const project = d.server.projects.find((p) => p.project_id === v.project);
        const result = await mutate('/hiring/v1/requisitions', {
          title: v.title,
          note: draft?.reference,
          jd_sections: ['about', 'responsibilities', 'requirements', 'nice_to_have']
            .filter((k) => v[k]?.trim())
            .map((section) => ({ variant: 'external', section, body: v[section].trim() })),
          kind: 'new',
          headcount: +v.qty,
          due_date: v.due,
          project_id: project?.project_id,
          account_id: project?.account_id,
          proposed_salary: +v.salary,
          salary_currency: v.currency,
          skills: skillPayload(d, v, 'min_level'),
        });
        d.saved('demand', { modal: 'job', id: result.requisition_id });
      }}
    >
      <label>
        {tr('Project')}
        <select
          name="project"
          value={projectId}
          onChange={(e) => {
            pick(e.target.value);
            set(null);
            load([]);
          }}
        >
          <option value="">{tr('Internal')}</option>
          {d.server.projects.map((p) => (
            <option key={p.project_id} value={p.project_id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      {lines.length > 0 && (
        <label>
          {tr('Project shortfall')}
          <select
            value={draft?.reference || ''}
            onChange={(e) => {
              const line = lines.find((r) => `PM/${r.line_id}/v${r.version}` === e.target.value);
              set(null);
              fail('');
              if (line)
                try {
                  set(fromStaffingPlan(line, d.jobs, d.server.catalog));
                } catch (err) {
                  fail(err.message);
                }
            }}
          >
            <option value="">{tr('Manual entry')}</option>
            {lines.map((line) => (
              <option key={line.line_id} value={`PM/${line.line_id}/v${line.version}`}>
                {line.role} ({line.effort_mm || '—'} {tr('person-months')})
              </option>
            ))}
          </select>
        </label>
      )}
      {error && <p role="alert">{tr(error)}</p>}
      {draft && <small>{tr('Confirm headcount separately. Person-months measure effort.')}</small>}
      <Field
        label="Position title"
        name="title"
        maxLength={100}
        defaultValue={draft?.title || ''}
        key={draft?.reference || 'title'}
      />
      {Object.entries({
        about: 'About the role',
        responsibilities: 'Responsibilities',
        requirements: 'Requirements',
        nice_to_have: 'Nice to have',
      }).map(([k, label]) => (
        <label key={k}>
          {tr(label)}
          <textarea name={k} />
        </label>
      ))}
      <div className="workpair">
        <Field label="People needed" name="qty" type="number" min={1} max={9} defaultValue={1} />
        <Field label="Required by" name="due" type="date" min={date()} defaultValue={date(14)} />
      </div>
      <div className="workpair">
        <Field label="Proposed monthly salary" name="salary" type="number" min="1" />
        <label>
          {tr('Currency')}
          <select name="currency">
            <option>VND</option>
            <option>USD</option>
          </select>
        </label>
      </div>
      <SkillPick key={draft?.reference || 'skills'} d={d} seed={draft?.skills} />
    </Action>
  );
}
export function NewApplicant({ d }) {
  const { tr } = useLanguage();
  return (
    <Action
      label="Add to pipeline"
      run={async (v) => {
        if (!v.email && !v.phone.trim()) throw Error('Enter email or phone.');
        const res = await mutate('/hiring/v1/candidates', {
          name: v.name,
          requisition_id: v.job,
          personal_email: v.email || undefined,
          dob: v.dob || undefined,
          gender: v.gender || undefined,
          seniority: v.seniority || undefined,
          segment: v.segment || undefined,
          note: v.note || undefined,
          phone: v.phone,
          source: v.source,
          skills: skillPayload(d, v, 'level'),
        });
        d.saved('candidates', { modal: 'candidate', id: res.application_id });
      }}
    >
      <Field label="Candidate name" name="name" />
      <label>
        {tr('Position')}
        <select name="job" required defaultValue={d.route.id}>
          {d.jobs
            .filter((j) => j.gate === 'Approved' && gap(j))
            .map((j) => (
              <option key={j.id} value={j.id}>
                {j.title} ({j.client})
              </option>
            ))}
        </select>
      </label>
      <small>{tr('Enter email or phone.')}</small>
      <Field label="Email" name="email" type="email" required={false} />
      <div className="workpair">
        <Field label="Date of birth" name="dob" type="date" required={false} max={date()} />
        <label>
          {tr('Gender')}
          <select name="gender">
            <option value="">—</option>
            <option value="male">{tr('Male')}</option>
            <option value="female">{tr('Female')}</option>
            <option value="prefer_not_to_say">{tr('Prefer not to say')}</option>
          </select>
        </label>
      </div>
      <div className="workpair">
        <Field label="Seniority" name="seniority" required={false} />
        <Field label="Segment" name="segment" required={false} />
      </div>
      <label>
        {tr('Additional notes')}
        <textarea name="note" />
      </label>
      <Field label="Phone" name="phone" type="tel" required={false} />
      <Field label="Source" name="source" />
      <SkillPick d={d} />
    </Action>
  );
}
export function RequestActions({ d, j }) {
  const { tr } = useLanguage();
  const [detail, set] = useState(null);
  const base = `/hiring/v1/requisitions/${j.id}`;
  React.useEffect(() => {
    let keep = true;
    request(base)
      .then((data) => {
        if (keep) set({ ...data.requisition, openings: data.openings });
      })
      .catch(() => {
        if (keep) set(false);
      });
    return () => {
      keep = false;
    };
  }, [base]);
  const approve =
    j.gate === 'HRM'
      ? d.permit('hiring.requisition.approve_hrm')
      : j.gate === 'CEO' && d.permit('hiring.requisition.approve_ceo');
  const send = async (op, body = {}) => {
    await mutate(`${base}/${op}`, { expected_version: j.version, ...body });
    d.saved();
  };
  return (
    <section>
      {detail?.proposed_salary && (
        <p>
          <strong>{tr('Proposed monthly salary')}</strong> {detail.proposed_salary}{' '}
          {detail.salary_currency}
          <br />
          <strong>{tr('Budget')}</strong> {detail.budgeted_salary || '—'} {detail.salary_currency}
        </p>
      )}
      {detail === false && <p role="alert">{tr('Unavailable')}</p>}
      {j.gate === 'Draft' && d.permit('hiring.requisition.open') && (
        <Action label="Submit for review" run={() => send('submit')} />
      )}
      {approve && detail && (
        <>
          <Action
            label={j.gate === 'HRM' ? 'Send to CEO' : 'Approve position'}
            run={(v) =>
              send('approve', { input: j.gate === 'HRM' ? { budgeted_salary: +v.budget } : {} })
            }
          >
            {j.gate === 'HRM' && (
              <Field
                type="number"
                min={1}
                name="budget"
                label="Budget"
                defaultValue={detail.proposed_salary}
              />
            )}
          </Action>
          <Action
            danger
            label="Decline"
            run={(v) => send('reject', { input: { reason: v.reason } })}
          >
            <Field label="Reason" name="reason" />
          </Action>
        </>
      )}
      {d.permit('hiring.requisition.manage') && ['Approved', 'on_hold'].includes(j.gate) && (
        <Action
          danger
          label={j.gate === 'Approved' ? 'Pause hiring' : 'Resume hiring'}
          run={() => send(j.gate === 'Approved' ? 'hold' : 'resume')}
        />
      )}
      {j.gate === 'Approved' &&
        d.permit('hiring.requisition.manage') &&
        detail?.openings?.some((x) => x.status === 'open') && (
          <details>
            <summary>{tr('Reconcile internal placement')}</summary>
            <Action
              danger
              label="Close one opening"
              run={async (v) => {
                const a = detail.openings.find((x) => x.id === v.opening && x.status === 'open');
                if (!a) throw Error('Unavailable');
                await mutate(`/hiring/v1/openings/${a.id}/close`, {
                  status: 'closed',
                  expected_version: a.version,
                });
                d.saved('demand');
              }}
            >
              <label>
                {tr('Opening')}
                <select name="opening" required>
                  {detail.openings
                    .filter((x) => x.status === 'open')
                    .map((a, i) => (
                      <option key={a.id} value={a.id}>
                        #{i + 1} ({a.id.slice(0, 8)})
                      </option>
                    ))}
                </select>
              </label>
              <label className="row">
                <input type="checkbox" required />
                {tr('I verified full coverage in PM. This removes one external opening.')}
              </label>
            </Action>
          </details>
        )}
      {j.gate === 'Approved' && d.permit('hiring.candidate.create') && (
        <button type="button" onClick={() => d.open('live-add', j.id)}>
          {tr('Add candidate')}
        </button>
      )}
    </section>
  );
}
export function ApplicantActions({ d, c }) {
  const { tr } = useLanguage();
  if (!c.transferable) return null;
  const locked = c.person && d.candidates.some(other => other.id !== c.id &&
    other.person === c.person && (other.stage === 'Hired' || (other.stage === 'Offer' && other.transferable)));
  if (locked) return <p className="notice">{tr('Paused for another offer.')}</p>;
  const send = async (op, body = {}) => {
    await mutate(`/hiring/v1/applications/${c.id}/${op}`, {
      expected_version: c.version,
      ...body,
    });
    d.saved(op === 'hire' ? 'onboarding' : undefined);
  };
  const next = stages[stages.indexOf(c.stage) + 1];
  return (
    <>
      {c.active && d.permit('hiring.candidate.manage') && (
        <>
          {next === 'Hired' ? (
            <Action label="Mark hired" run={() => send('hire')}>
              <label className="row">
                <input type="checkbox" required />
                {tr('Offer accepted and hiring approved')}
              </label>
            </Action>
          ) : (
            next && (
              <Action
                label={tr('Move to ') + tr(next)}
                run={() => send('stage', { to: next.toLowerCase() })}
              />
            )
          )}
          <Action label="Save rating" run={(v) => send('rating', { rating: +v.rating })}>
            <Field
              label="Rating out of 5"
              name="rating"
              type="number"
              min="0"
              max="5"
              defaultValue={c.rating ?? ''}
            />
          </Action>
          <button type="button" onClick={() => d.open('schedule', c.id)}>
            {tr('Schedule interview')}
          </button>
        </>
      )}
      {d.permit('hiring.candidate.transfer') && (
        <Action
          danger
          label="Transfer"
          run={(v) => send('transfer', { input: { target_requisition_id: v.target } })}
        >
          <label>
            {tr('Position')}
            <select name="target" required>
              <option value="">—</option>
              {d.active
                .filter((j) => j.id !== c.job && gap(j) && j.gate === 'Approved')
                .map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title} ({j.client})
                  </option>
                ))}
            </select>
          </label>
        </Action>
      )}
      {c.active && d.permit('hiring.candidate.reject') && (
        <Action danger label="Reject" run={(v) => send('reject', { input: { reason: v.reason } })}>
          <Field label="Reason" name="reason" />
        </Action>
      )}
    </>
  );
}
export function InterviewActions({ d, m }) {
  const { tr } = useLanguage();
  const [op, set] = useState(() => {
    const requested = d.route.roundAction;
    return ['reschedule','cancel','no-show'].includes(requested) ? requested :
      d.live ? 'complete' : 'reschedule';
  });
  if (
    (m.status && m.status !== 'Scheduled') ||
    !(d.live ? d.permit('hiring.candidate.manage') : d.manage)
  )
    return null;
  const dt = new Date(m.meeting);
  const local = new Date(+dt - dt.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  return (
    <Action
      label="Save outcome"
      run={async (v) => {
        const scheduled = op === 'reschedule';
        if (scheduled && !d.live) {
          let roomId;
          return d.write('Interview rescheduled', db => {
            roomId = moveMeeting(db, m, v.start, Number(v.duration));
          }, () => d.returnToRounds ? d.returnToRounds() : d.nav('interviews', {
            day: v.start.slice(0, 10), booked: roomId, updated: 'yes',
            span: d.route.span === 'work' ? 'week' : d.route.span,
          }));
        }
        if (scheduled) {
          if (!(Date.parse(v.start) > Date.now())) throw Error('Choose a future time.');
          if (
            d.meetings.some(
              (x) =>
                x.id !== m.id &&
                ((x.app || x.id) === (m.app || m.id) ||
                  (m.invitation?.reserve &&
                    x.invitation?.reserve &&
                    m.location?.trim().toLowerCase() === x.location?.trim().toLowerCase()) ||
                  (m.internal && (x.pid === m.pid || x.panel?.some((p) => p.user_id === m.pid))) ||
                  (x.internal && m.panel?.some((p) => p.user_id === x.pid)) ||
                  x.panel?.some((a) => m.panel?.some((b) => a.user_id === b.user_id))) &&
                (!x.status || x.status === 'Scheduled') &&
                Date.parse(v.start) < Date.parse(x.meeting) + (x.duration || 60) * 60000 &&
                Date.parse(v.start) + Number(v.duration) * 60000 > Date.parse(x.meeting),
            )
          )
            throw Error('An attendee has an overlapping interview.');
        }
        if (!d.live) {
          return d.edit(d.candidate, 'Outcome recorded', c => {
            const target = m.app ? c.previousMeetings.find(i => i.id === m.id) : c;
            if (!target || target.meeting !== m.meeting || (target.status && target.status !== 'Scheduled'))
              throw Error('Record changed or unavailable. Refresh and review.');
            target.status = op === 'cancel' ? 'Cancelled' : 'NoShow';
            target.reason = v.note;
            if (op === 'cancel' && target.invitation)
              target.invitation.sequence = (target.invitation.sequence || 0) + 1;
          }, d.returnToRounds ? () => d.returnToRounds() :
            op === 'cancel' && m.invitation?.subject && m.roomId
              ? () => d.nav('interviews', { booked: m.roomId, view: d.route.view, day: d.route.day })
              : undefined);
        }
        const input = scheduled
          ? {
              scheduled_at: new Date(v.start).toISOString(),
              duration_minutes: Number(v.duration),
              mode: m.mode,
              meeting_link: m.link || undefined,
              panel: m.panel,
              note: m.note || undefined,
            }
          : op === 'complete'
            ? { result: v.result, feedback_note: v.note }
            : { outcome_reason: v.note };
        await mutate(`/hiring/v1/interviews/${m.id}/${op}`, {
          expected_version: m.version,
          ...(scheduled ? { workforce: true } : {}),
          input,
        });
        if (d.returnToRounds) return d.saved();
        d.saved('interviews', {
          view: d.route.view,
          day: scheduled ? v.start.slice(0, 10) : d.route.day,
          updated: scheduled ? 'yes' : null,
          booked: scheduled ? m.id : null,
          span: d.route.span === 'work' ? 'week' : d.route.span,
        });
      }}
    >
      <label>
        {tr('Outcome')}
        <select value={op} onChange={(e) => set(e.target.value)}>
          {(d.live
            ? ['complete', 'reschedule', 'cancel', 'no-show']
            : ['reschedule', 'cancel', 'no-show']
          ).map((s) => (
            <option key={s} value={s}>
              {tr(s)}
            </option>
          ))}
        </select>
      </label>
      {op === 'complete' && (
        <label>
          {tr('Result')}
          <select name="result">
            {['pass', 'hold', 'fail'].map((s) => (
              <option key={s} value={s}>
                {tr(s)}
              </option>
            ))}
          </select>
        </label>
      )}
      {op === 'reschedule' ? (
        <>
          <Field name="start" type="datetime-local" label="Local time" defaultValue={local} />
          <Field
            type="number"
            min="15"
            max="240"
            label="Duration in minutes"
            name="duration"
            defaultValue={m.duration || 60}
          />
        </>
      ) : (
        <Field
          name="note"
          label={op === 'complete' ? 'Panel feedback' : 'Reason'}
          defaultValue={op === 'complete' ? m.feedback || '' : ''}
        />
      )}
      {d.live && op !== 'complete' && (
        <small>{tr('Updates Hiring only. External invitations and rooms stay unchanged.')}</small>
      )}
    </Action>
  );
}
