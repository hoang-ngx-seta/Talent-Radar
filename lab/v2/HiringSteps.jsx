import React from 'react';
import { useLanguage } from './i18n.js';
import { Action, Field } from './Planning.jsx';
import { date, gap, onboardingTasks } from './model.js';
import { identity } from './recruiting.js';
import { acknowledge, saveScreen, deadlineFor, nextStep } from './hiringSteps.js';
import { PayLevel } from './CandidateReview.jsx';
import { sourceCapacity } from './decision.js';

export function Handoff({ d, j }) {
  const { tr, fullDate } = useLanguage();
  const owner = identity(d);
  const apps = d.candidates.filter((c) => c.job === j.id && !c.pool);
  const accepted = j.receivedBy === owner && !!j.receivedAt;
  if (j.owner !== owner || !d.manage || !d.allowed('candidates') || j.gate !== 'Approved')
    return null;
  return (
    <section className="handoff">
      <div className="handoffLine">
        <h3>{tr('Recruitment handoff')}</h3>
        {accepted ? (
          <small>
            {tr('Received on')} {fullDate(new Date(j.receivedAt).toLocaleDateString('sv-SE'))}
          </small>
        ) : (
          gap(j) >= 1 && (
            <button
              type="button"
              className="primary"
              onClick={() =>
                d.write(
                  ['Assignment received', j.title],
                  (db) => acknowledge(db, j.id, owner),
                  () => {},
                )
              }
            >
              {tr('Accept assignment')}
            </button>
          )
        )}
      </div>
      <dl className="jobFacts">
        <div>
          <dt>{tr('Recruitment deadline')}</dt>
          <dd>{fullDate(deadlineFor(j))}</dd>
        </div>
        <div>
          <dt>{tr('Recruiter')}</dt>
          <dd>{j.owner}</dd>
        </div>
        <div>
          <dt>{tr('Interview rounds')}</dt>
          <dd>{j.rounds?.map(tr).join(' → ') || '—'}</dd>
        </div>
      </dl>
      {j.scout && (
        <p className="handoffNotes">
          <strong>{tr('Sourcing notes')}</strong>
          {'\n'}
          {j.scout}
        </p>
      )}
      {j.followUp?.length > 0 && (
        <p>
          {tr('Contact shortlisted candidates')} ({j.followUp.length})
        </p>
      )}
      <div className="stepTrack">
        {['Attached', 'Screening', 'Interview', 'Offer', 'Hired'].map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => d.nav('candidates', { job: j.id, stage: k })}
          >
            {tr(k)}
            <b>{apps.filter((c) => c.stage === k).length}</b>
          </button>
        ))}
      </div>
      {gap(j) >= 1 && !sourceCapacity(j) && (
        <small>
          {tr(
            'No openings remain for new candidates. Use the approved shortlist or ask TA to change the source.',
          )}
        </small>
      )}
      {apps
        .filter((c) => !['Hired', 'Rejected', 'Withdrawn', 'OfferDeclined'].includes(c.stage))
        .map((c) => (
          <button
            className="handoffLine"
            key={c.id}
            type="button"
            onClick={() => d.nav('candidates', { modal: 'candidate', id: c.id, job: j.id })}
          >
            <span>{c.name}</span>
            <span>{tr(nextStep(c, j))} →</span>
          </button>
        ))}
    </section>
  );
}

export function Journey({ d, c, j }) {
  const { tr, fmt, fullDate } = useLanguage();
  const steps = ['Attached', 'Screening', 'Interview', 'Offer', 'Hired'];
  const next = nextStep(c, j),
    screen = c.screen;
  const pending = c.onboarding?.status === 'Pending';
  const open = ['Attached', 'Screening'].includes(c.stage) && j.gate === 'Approved' && gap(j) >= 1;
  const viewMeeting =
    d.allowed('interviews') &&
    ['View schedule', 'Record interview outcome', 'Collect scorecards', 'Review feedback'].includes(
      next,
    ) &&
    d.meetings.find((m) => (m.app || m.id) === c.id && m.meeting === c.meeting);
  return (
    <section className="handoff" key={c.id}>
      <ol className="stepTrack">
        {steps.map((k) => {
          const entry =
            c.history?.findLast((e) => e.stage === k)?.at ||
            (k === c.stage ? c.since : k === 'Attached' ? c.applied : null);
          return (
            <li key={k} data-recorded={!!entry} aria-current={c.stage === k ? 'step' : undefined}>
              {tr(k)}
              <small>{entry ? fmt(entry) : '—'}</small>
            </li>
          );
        })}
      </ol>
      <div className="handoffLine">
        <strong>{tr(next)}</strong>
        {viewMeeting && (
          <button
            type="button"
            className="link"
            onClick={() =>
              d.nav('interviews', { modal: 'interview', appointment: viewMeeting.id, id: c.id })
            }
          >
            {tr('Open appointment')} <span aria-hidden="true">→</span>
          </button>
        )}
        {pending && d.allowed('onboarding') && (
          <button type="button" onClick={() => d.nav('onboarding', { modal: 'onboard', id: c.id })}>
            {tr('Onboarding')} ({Object.keys(onboardingTasks).filter((k) => c.onboarding[k]).length}
            /{Object.keys(onboardingTasks).length})
          </button>
        )}
        {['Check schedule', 'Arrange next round', 'Arrange interview'].includes(next) &&
          d.canBook && (
            <button
              type="button"
              onClick={() => d.nav('interviews', { modal: 'schedule', id: c.id })}
            >
              {tr('Book a slot')}
            </button>
          )}
      </div>
      {c.stage === 'Interview' && (
        <div>
          {j.rounds?.map((round) => {
            return (
              <div className="handoffLine" key={round}>
                <span>{tr(round)}</span>
              </div>
            );
          })}
        </div>
      )}
      {screen && (
        <div>
          <b>{tr(screen.decision)}</b>
          <p className="handoffNotes">{screen.summary}</p>
          <dl className="labelGrid">
            {screen.skills.length > 0 && (
              <div>
                <dt>{tr('Verified in screening')}</dt>
                <dd>{screen.skills.join(', ')}</dd>
              </div>
            )}
            {screen.available && (
              <div>
                <dt>{tr('Available from')}</dt>
                <dd>{fullDate(screen.available)}</dd>
              </div>
            )}
            {screen.follow && open && (
              <div>
                <dt>{tr('Follow-up date')}</dt>
                <dd className={screen.follow <= date() ? 'riskText' : ''}>{fullDate(screen.follow)}</dd>
              </div>
            )}
            {c.payCheck?.screening && (
              <div>
                <dt>{tr('Expected salary')}</dt>
                <dd>
                  <PayLevel level={c.payCheck.screening.level} />
                </dd>
              </div>
            )}
          </dl>
        </div>
      )}
      {open && (
        <details>
          <summary>{tr(screen ? 'Edit screening' : 'Screening notes')}</summary>
          <Action
            label="Save screening"
            run={(v) =>
              d.write(
                ['Screening saved', c.name],
                (db) => saveScreen(db, c.id, v, identity(d)),
                () => {},
              )
            }
          >
            <div className="verifySkills">
              {j.skills.map((s, i) => (
                <label key={s}>
                  <input
                    type="checkbox"
                    name={'verified' + i}
                    defaultChecked={screen?.skills.includes(s)}
                  />
                  {s}
                </label>
              ))}
            </div>
            <label>
              {tr('Screening recommendation')}
              <select name="decision" defaultValue={screen?.decision || 'Verify'}>
                {['Proceed', 'Verify', 'Hold'].map((x) => (
                  <option key={x} value={x}>
                    {tr(x)}
                  </option>
                ))}
              </select>
            </label>
            <Field
              name="expected"
              label="Expected salary"
              required={false}
              defaultValue={c.expected || ''}
            />
            <div className="workpair">
              <Field
                name="available"
                type="date"
                label="Available from"
                required={false}
                defaultValue={screen?.available}
              />
              <Field
                name="follow"
                label="Follow-up date"
                type="date"
                required={false}
                defaultValue={screen?.follow}
              />
            </div>
            <label>
              {tr('Screening assessment')}
              <textarea
                name="summary"
                rows="3"
                required
                maxLength={1500}
                defaultValue={screen?.summary}
              />
            </label>
            <small>{tr('Saving does not change the pipeline stage.')}</small>
          </Action>
        </details>
      )}
    </section>
  );
}
