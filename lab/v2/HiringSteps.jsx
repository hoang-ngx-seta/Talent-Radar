import {hiringLimit,groupLabel} from './hiringLimits.js';
import {ExpenseFields} from './Planning.jsx';
import React, { useState } from 'react';
import { useLanguage } from './i18n.js';
import { Action, Field } from './Planning.jsx';
import {
  date,
  gap,
  onboardingTasks,
  openStages,
  readyForOffer,
  advance,
  attachJob, addApplication, samePerson, closed,
  startOffer,
  canOffer,
} from './model.js';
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

// The stage bar is also where the application moves: the neighbouring steps are buttons, and
// choosing a position, stepping back and rejecting open right under it.
export function Journey({ d, c, j, rejectForm }) {
  const { tr, fmt, fullDate, lang } = useLanguage();
  const t = (vi, en) => (lang === 'vi' ? vi : en);
  const steps = ['Attached', 'Screening', 'Interview', 'Offer', 'Hired'];
  const real = d.jobs.find((x) => x.id === c.job);
  const next = nextStep(c, real),
    screen = c.screen;
  const [panel, setPanel] = useState(null),
    [error, setError] = useState(''),
    [typed, setTyped] = useState(''),
    [offerJob, setOfferJob] = useState(c.job || '');
  const toggle = (k) => {
    setError('');
    setPanel(panel === k ? null : k);
  };
  const pending = c.onboarding?.status === 'Pending';
  const open = ['Attached', 'Screening'].includes(c.stage);
  const at = steps.indexOf(c.stage),
    canMove = d.manage && !c.reconfirm && !c.standby && openStages.includes(c.stage),
    forward = canMove && at < 3 ? steps[at + 1] : null,
    back =
      canMove && at > 0 && !['Sent', 'Accepted'].includes(c.offer?.state) ? steps[at - 1] : null,
    ready = readyForOffer(c, real),
    needConsent = c.consent !== 'Granted' && c.origin !== 'Internal';
  const siblings=d.candidates.filter(x=>x.id!==c.id && samePerson(c,x) && !closed(x));
  const availableJobs=d.jobs.filter(g=>g.id!==c.job && g.gate==='Approved' && gap(g)>0 && sourceCapacity(g) &&
    !siblings.some(x=>x.job===g.id));
  const offerJobs = d.jobs.filter((g) => (!c.job || c.job===g.id) && canOffer(d.db, g, c.id)),
    attachJobs = d.jobs.filter(
      (g) => g.id !== c.job && !siblings.some(x=>x.job===g.id) && ['Approved', 'TA Manager', 'CPO', 'CEO'].includes(g.gate),
    );
  const chosenJob=offerJobs.find(g=>g.id===offerJob);
  const choices=chosenJob ? hiringLimit(d.db,chosenJob,c.id).groups.filter(g=>
    g.available.length && g.source===(chosenJob.talentIds?.includes(c.poolOrigin)?c.poolOrigin:'open')) : [];
  const actor = d.rec ? 'Recruiter' : 'TA Manager';
  const run = (label, fn, after) => {
    setError('');
    try {
      d.write(label, fn, () => {
        setPanel(null);
        after?.();
      });
    } catch (e) {
      setError(e.message);
    }
  };
  const go = (k) => {
    if (k === 'Offer') return toggle('offer');
    if (k === back) return toggle('back');
    if (needConsent) return setError('Consent required before screening.');
    run(`${c.name} moved to ${k}`, (db) => advance(db, c.id, k));
  };
  const viewMeeting =
    d.allowed('interviews') &&
    ['View schedule', 'Record interview outcome', 'Collect scorecards', 'Review feedback'].includes(
      next,
    ) &&
    d.meetings.find((m) => (m.app || m.id) === c.id && m.meeting === c.meeting);
  return (
    <section className="handoff journey" key={c.id}>
      <ol className="stepTrack">
        {steps.map((k) => {
          const entry =
            c.history?.findLast((e) => e.stage === k)?.at ||
            (k === c.stage ? c.since : k === 'Attached' ? c.applied : null);
          const move = k === forward || k === back;
          const body = (
            <>
              {tr(k)}
              <small>
                {k === forward
                  ? t('Chuyển sang', 'Move here') + ' →'
                  : k === back
                    ? '← ' + t('Lùi về', 'Step back')
                    : entry
                      ? fmt(entry)
                      : '—'}
              </small>
            </>
          );
          return (
            <li
              key={k}
              data-recorded={!!entry}
              data-move={move ? (k === forward ? 'next' : 'back') : undefined}
              aria-current={c.stage === k ? 'step' : undefined}
            >
              {move ? (
                <button
                  type="button"
                  aria-expanded={
                    k === 'Offer' || k === back
                      ? panel === (k === back ? 'back' : 'offer')
                      : undefined
                  }
                  aria-label={
                    (k === forward ? tr('Move to ') : t('Lùi về ', 'Step back to ')) + tr(k)
                  }
                  onClick={() => go(k)}
                >
                  {body}
                </button>
              ) : (
                body
              )}
            </li>
          );
        })}
      </ol>
      <div className="handoffLine journeyBar">
        <span className="journeyJob">
          {real ? (
            <>
              {tr('Position')}:{' '}
              <button type="button" className="link" onClick={() => d.open('job', real.id)}>
                {[real.title, real.client].filter(Boolean).join(', ')}
              </button>
            </>
          ) : (
            t('Chưa chọn vị trí', 'No position chosen')
          )}
        </span>
        {canMove && (
          <span className="journeyActions">
            {c.stage !== 'Offer' && attachJobs.length > 0 && (
              <button type="button" aria-expanded={panel === 'job'} onClick={() => toggle('job')}>
                {real ? t('Đổi vị trí', 'Change position') : t('Chọn vị trí', 'Choose position')}
              </button>
            )}
            {real && c.stage !== 'Offer' && availableJobs.length > 0 && !d.live && (
              <button
                type="button"
                aria-expanded={panel === 'addJob'}
                onClick={() => toggle('addJob')}
              >
                {t('Thêm JD', 'Add JD')}
              </button>
            )}
            {rejectForm && (
              <button
                type="button"
                className="dangerText"
                aria-expanded={panel === 'reject'}
                onClick={() => toggle('reject')}
              >
                {tr('Reject')}
              </button>
            )}
          </span>
        )}
      </div>
      {c.detached && !real && (
        <p className="notice warn">
          {t(
            `Vị trí ${c.detached.title} không còn nhận người (${tr(c.detached.reason)}). Hồ sơ giữ nguyên bước, hãy chọn vị trí khác.`,
            `${c.detached.title} is no longer hiring (${tr(c.detached.reason)}). The application keeps its stage; choose another position.`,
          )}
        </p>
      )}
      {error && (
        <p className="notice warn" role="alert">
          {tr(error)}
        </p>
      )}
      {panel === 'addJob' && (
        <Action
          label={t('Gắn thêm JD', 'Attach another JD')}
          run={(_, form) => {
            const ids = form.getAll('job');
            if (!ids.length) throw Error('Choose a position.');
            return d.write(
              ['Position chosen', c.name],
              (db) => {
                for (const id of ids) addApplication(db, c.id, id);
              },
              () => setPanel(null),
            );
          }}
        >
          <fieldset className="applicationPicker">
            <legend>{t('Chọn một hoặc nhiều vị trí', 'Choose one or more positions')}</legend>
            {availableJobs.map((g) => (
              <label key={g.id}>
                <input type="checkbox" name="job" value={g.id} />
                {g.title} · {g.client}
              </label>
            ))}
          </fieldset>
        </Action>
      )}
      {c.requiresJobDecision && <p className="notice" role="status">
        {t('Đã đổi JD. HM của vị trí mới cần xem lại phiếu và chốt kết quả tuyển trước khi lập Offer.',
           'Position changed. The new hiring manager must review the scorecards and confirm Hire before an offer.')}
      </p>}
      {panel === 'job' && (
        <Action
          label={real ? 'Change position' : 'Choose position'}
          run={(v) =>
            d.write(
              ['Position chosen', c.name],
              (db) => attachJob(db, c.id, v.job || null),
              () => { setOfferJob(v.job || ''); setPanel(null); },
            )
          }
        >
          <label>
            {tr('Position')}
            <select name="job" defaultValue="" required={!real}>
              <option value="">{real ? t('Bỏ chọn vị trí', 'Remove the position') : '—'}</option>
              {attachJobs.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title} ({g.client})
                  {g.gate !== 'Approved' ? ', ' + t('chưa duyệt', 'not approved yet') : ''}
                </option>
              ))}
            </select>
          </label>
        </Action>
      )}
      {panel === 'back' && (
        <Action
          label="Step back"
          run={(v) =>
            d.write(
              `${c.name} moved back to ${back}`,
              (db) => advance(db, c.id, back, { reason: v.reason }),
              () => setPanel(null),
            )
          }
        >
          <Field label="Reason" name="reason" />
        </Action>
      )}
      {panel === 'reject' && rejectForm}
      {panel === 'offer' &&
        (!ready ? (
          <p className="notice">
            {tr('Pass every round with complete scorecards and a final hire recommendation.')}
          </p>
        ) : !d.access.can('ta') || d.access.field('offer') !== 2 ? (
          <p className="notice">
            {t('Bạn không có quyền soạn offer.', 'You cannot draft offers.')}
          </p>
        ) : !offerJobs.length ? (
          <p className="notice">
            {t(
              'Chưa có vị trí nào đã duyệt và còn chỗ trống để offer.',
              'No approved position has available headcount for an offer.',
            )}
          </p>
        ) : (
          <Action
            label="Submit offer for approval"
            run={(v) =>
              d.write(
                `${c.name} moved to Offer`,
                (db) => {
                  startOffer(db, c.id, { ...v, actor: d.access.identity }, 'TA Manager');
                  db.candidates.find((x) => x.id === c.id).offer.authorId = d.access.identity;
                },
                () => setPanel(null),
              )
            }
          >
            {siblings.length > 0 && (
              <label>
                <input type="checkbox" required name="confirmPause" />
                {t('Xác nhận tạm dừng các đơn khác', 'Confirm pausing other applications')} ·{' '}
                {siblings.map((x) => d.position(x).title).join(', ')}
              </label>
            )}
            <label>
              <span>
                {tr('Position')}
                <span className="req" aria-hidden="true" />
              </span>
              <select
                name="job"
                required
                value={offerJobs.some((g) => g.id === offerJob) ? offerJob : ''}
                onChange={(e) => setOfferJob(e.target.value)}
              >
                <option value="" disabled>
                  —
                </option>
                {offerJobs.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title} ({g.client})
                  </option>
                ))}
              </select>
            </label>
            {choices.length > 1 && (
              <label>
                {t('Điều kiện đã duyệt', 'Approved terms')}
                <select name="approvalGroup" key={offerJob} required defaultValue="">
                  <option value="" disabled>
                    —
                  </option>
                  {choices.map((g) => (
                    <option key={g.members[0]} value={g.members[0]}>
                      {groupLabel({ ...g, quantity: g.available.length }, lang === 'vi')}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <ExpenseFields />
            <div className="payInput">
              <Field
                name="salary"
                label="Proposed salary / month (USD)"
                type="number"
                min="1"
                onChange={(e) => setTyped(e.target.value)}
              />
              <span role="status">
                {d.payLevelOf?.(offerJob, typed) && (
                  <PayLevel level={d.payLevelOf(offerJob, typed)} />
                )}
              </span>
            </div>
            <div className="workpair">
              <Field
                name="high"
                required={false}
                label={t('Trần thương lượng (USD)', 'Negotiation ceiling (USD)')}
                type="number"
                min="1"
              />
              <Field
                name="bonus"
                label="Signing bonus (USD)"
                type="number"
                min="0"
                defaultValue="0"
              />
              <Field
                name="expires"
                label="Valid until"
                type="date"
                min={date()}
                defaultValue={date(3)}
              />
              <Field
                name="start"
                label="Start date"
                type="date"
                min={date()}
                defaultValue={date(7)}
              />
            </div>
            <label className="tick">
              <input type="checkbox" name="checks" />
              {tr('Require reference check')}
            </label>
          </Action>
        ))}
      <div className="handoffLine candidateNext">
        <div>
          <strong>{tr(next)}</strong>
          {c.stage === 'Interview' && real?.rounds?.length > 0 && (
            <small>{real.rounds.map((r) => tr(r)).join(', ')}</small>
          )}
        </div>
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
                <dd className={screen.follow <= date() ? 'riskText' : ''}>
                  {fullDate(screen.follow)}
                </dd>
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
              {(real?.skills || c.skills || []).map((s, i) => (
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
