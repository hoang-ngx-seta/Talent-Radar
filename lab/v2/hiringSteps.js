import { date, gap, readyForOffer } from './model.js';
import { permitted, offerNeedsCEO, recordPay } from './candidateFlow.js';
export const deadlineFor = (j) => j.targetDate || j.due;
export function nextRound(c, j) {
  return (j?.rounds || ['Technical']).find(
    (round) =>
      ![...(c.previousMeetings || []), c].some(
        (m) => m.round === round && m.status === 'Completed' && m.result === 'pass',
      ),
  );
}
export function nextStep(c, j) {
  const o = c.offer;
  if (['Rejected', 'Withdrawn', 'OfferDeclined'].includes(c.stage)) return 'View history';
  if(c.standby) return 'Standby';
  if(c.reconfirm) return 'Confirm continued interest';
  if (c.stage === 'Paused') return 'Paused for another offer';
  if (c.pool) return 'Review fit';
  if (c.stage === 'Hired')
    return c.onboarding?.status === 'Completed' ? 'View hire' : 'Review onboarding';
  // Only the offer and the hire depend on the position being approved and open.
  if (['Offer', 'Hired'].includes(c.stage) && (!j || j.gate !== 'Approved' || gap(j) < 1))
    return 'Recruitment on hold';
  if (c.stage === 'Attached') return 'Review CV';
  if (c.stage === 'Screening') {
    if (c.screen?.decision === 'Proceed') return 'Arrange interview';
    if (c.screen?.follow && c.screen.follow <= date()) return 'Screening follow-up due';
    return 'Assess skills';
  }
  if (c.stage === 'Interview') {
    if (readyForOffer(c, j)) return 'Prepare offer';
    if (!c.meeting || ['Cancelled', 'NoShow'].includes(c.status)) return 'Check schedule';
    if (c.status === 'Completed') {
      if (!c.panel?.length || c.panel.some((p) => !c.cards?.[p.user_id]))
        return 'Collect scorecards';
      if (c.result === 'pass' && nextRound(c, j)) return 'Arrange next round';
      return 'Review feedback';
    }
    return Date.parse(c.meeting) + (c.duration || 60) * 60000 < Date.now()
      ? 'Record interview outcome'
      : 'View schedule';
  }
  if (c.stage === 'Offer') {
    if (['Draft', 'Sent', 'Approved'].includes(o?.state) && o.expires < date())
      return 'Offer expired';
    return (
      {
        Proposed: 'Review proposed offer',
        Draft: offerNeedsCEO(o)
          ? 'Awaiting CEO approval'
          : o?.route === 'cpo'
            ? 'Awaiting CPO approval'
            : 'Awaiting CPO or CEO approval',
        Returned: 'Revise offer',
        Expired: 'Offer expired',
        Approved: 'Send approved offer',
        Sent: 'Follow up on offer',
        Counter: 'Review counteroffer',
        Declined: 'Close or revise offer',
        Accepted: 'Checks pending',
      }[o?.state] || 'Prepare offer'
    );
  }
  return 'View profile';
}
export function canDraftOffer(d,c) {
  return !!(d.manage && d.allowed('offers') && (d.access.can('ta') || (d.rec && !c?.offer)) && d.access.field('offer') === 2);
}

export function visibleNextStep(d, c, j) {
  const step = nextStep(c, j);
  if (step==='Review proposed offer' && !d.access.can('ta')) return 'Waiting for TA Manager';
  if (['Prepare offer', 'Revise offer', 'Review counteroffer', 'Offer expired'].includes(step) &&
      !canDraftOffer(d,c)) return 'Waiting for TA Manager';
  return step;
}
export function acknowledge(db, id, owner) {
  const j = db.jobs.find((x) => x.id === id);
  if (!j || j.gate !== 'Approved' || gap(j) < 1 || j.owner !== owner || j.receivedBy === owner)
    throw Error('Access denied.');
  j.receivedBy = owner;
  j.receivedAt = Date.now();
}
export function shortlisted(c) {
  return !!c.job && !c.pool && !c.standby && !c.reconfirm && !c.suspended && !c.blacklist &&
    ['Attached', 'Screening'].includes(c.stage) && c.screen?.decision === 'Proceed' && (!c.screen.job || c.screen.job === c.job) && permitted(c);
}

export function saveScreen(db, id, v, actor) {
  const c = db.candidates.find((x) => x.id === id);
  const j = db.jobs.find((x) => x.id === c?.job);
  if (!c || c.pool || !permitted(c) || c.standby || c.reconfirm || !['Attached', 'Screening'].includes(c.stage))
    throw Error('This application is no longer open.');
  if (!v.summary?.trim() || !['Proceed', 'Verify', 'Hold'].includes(v.decision))
    throw Error('Reason required');
  const skills = (j?.skills || c.skills || []).filter((s, i) => v['verified' + i]);
  c.screen = {
    job: c.job || null,
    decision: v.decision,
    skills,
    summary: v.summary.trim(),
    available: v.available || '',
    follow: v.follow || '',
    actor,
    at: date(),
  };
  if (v.expected !== undefined) c.expected = String(v.expected).trim();
  recordPay(db, c, j, String(c.expected || '').replace(/[^\d.]/g, ''), 'screening', actor);
  c.events.unshift('Screening saved');
}
