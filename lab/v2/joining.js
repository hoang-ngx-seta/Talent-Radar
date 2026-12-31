import {hiringBlocked} from './requestControls.js';
import { date, samePerson, withdrawHire, closed } from './model.js';
import { committedOffer, sendingOffer } from './hiringGroups.js';

import { projectJob } from './projectScope.js';
export { projectJob };

export function joiningRights(a, j, c) {
  if (!j || !a.includesJob(j) || !a.can('onboarding')) return {};
  const g = a.forJob(j);
  const name = a.user?.name || (a.identity === 'recruiter' ? 'Linh Pham' : null);
  const recruiter =
    !!name &&
    g.has('recruiter') &&
    g.can('manage') &&
    (c.owner && c.owner !== 'Recruiter' ? c.owner === name : j.owner === name);
  const manager = g.has('ta_manager') && g.can('ta');
  const hm =
    g.has('hiring_manager') &&
    g.can('endorse') &&
    a.identity === (j.receivingHmId || j.requesterId || 'hiring_manager');
  return { recruiter, manager, join: projectJob(j) ? hm : recruiter };
}

function validDay(day) {
  return (
    /^\d{4}-\d\d-\d\d$/.test(day) &&
    Number.isFinite(Date.parse(day)) &&
    new Date(day).toISOString().slice(0, 10) === day
  );
}

export function jobCounts(db, j) {
  const rows = db.candidates.filter((c) => c.job === j.id);
  const moves = (db.moves || []).filter((m) => m.job === j.id && m.state === 'Approved');
  const joined =
    rows.filter((c) => c.onboarding?.status === 'Completed').length +
    moves.filter((m) => m.joined).length;
  const commitments =
    rows.filter((c) => c.onboarding?.status === 'Pending' || committedOffer(c)).length +
    moves.filter((m) => !m.joined).length;
  const scheduled = rows.some((c) =>
    [c, ...(c.previousMeetings || [])].some(
      (m) =>
        m.meeting && (!m.status || ['Scheduled', 'Confirmed', 'Rescheduled'].includes(m.status)),
    ),
  );
  return {
    joined,
    commitments,
    scheduled,
    ready:
      j.gate === 'Approved' &&
      j.qty > 0 &&
      joined === j.qty &&
      !rows.some(sendingOffer) &&
      !commitments &&
      !scheduled &&
      !hiringBlocked(j),
  };
}

function closeFilled(db, j, a) {
  if (!joiningRights(a, j, {}).manager || !jobCounts(db, j).ready)
    throw Error('Review outstanding commitments.');
  for (const c of db.candidates) {
    if (c.job !== j.id || closed(c)) continue;
    c.rejectedAt = c.stage;
    c.stage = 'Rejected';
    c.since = date();
    c.rejection = 'Position Filled';
    delete c.standby;
    (c.history ??= []).push({ stage: c.stage, at: c.since, reason: c.rejection });
    c.events.unshift(c.rejection);
    if (c.offer) c.offer.state = 'Cancelled';
  }
  j.gate = 'Filled';
  j.closedBy = a.identity;
  j.closedAt = date();
  const groupId = j.requestGroup || j.requestId;
  const group = groupId ? db.jobs.filter((x) => (x.requestGroup || x.requestId) === groupId) : [j];
  if (group.every((x) => x.gate === 'Filled')) for (const x of group) x.requestStatus = 'S10';
}

// Replay one command against the original snapshot in assertWrite, including its side effects.
export function applyJoining(db, a, { id, action, day = '', note = '', at = Date.now() }) {
  const c = db.candidates.find((x) => x.id === id);
  const move = action === 'internal' && db.moves.find((m) => m.id === id);
  const j = db.jobs.find((x) => x.id === (action === 'close' ? id : move?.job || c?.job));
  const o = c?.onboarding;
  const rights = joiningRights(a, j, c || {});
  const reason = note.trim();
  const deny = () => {
    throw Error('Access denied.');
  };
  if (!j || !Number.isSafeInteger(at) || Math.abs(at - Date.now()) > 60000) deny();
  if (action === 'internal') {
    if (
      !move ||
      !rights.join ||
      !projectJob(j) ||
      move.receiver !== a.identity ||
      move.state !== 'Approved' ||
      move.joined ||
      !validDay(day) ||
      day > date() ||
      !reason ||
      (j.endDate && day > j.endDate)
    )
      deny();
    move.joined = {
      day,
      by: a.identity,
      at,
      reason,
      period: day.slice(0, 7),
      type: 'Internal Placement',
      workVerity: { workerId: move.pid, status: 'Pending' },
    };
  } else if (action === 'close') closeFilled(db, j, a);
  else {
    if (
      !a.data.candidates.some((x) => x.id === id) ||
      c.stage !== 'Hired' ||
      o?.status !== 'Pending' ||
      c.resolution?.withdrawal ||
      !reason ||
      !['Approved', 'Paused', 'Cancellation Pending'].includes(j.gate)
    )
      deny();
    const issue = o.incident;
    const by = a.identity;
    switch (action) {
      case 'join': {
        if (
          !rights.join ||
          issue ||
          o.noShow ||
          !validDay(day) ||
          day > date() ||
          (j.endDate && day > j.endDate)
        )
          deny();
        const internal = c.origin === 'Internal';
        const duplicate = !internal && db.people.some((p) => samePerson(c, p));
        Object.assign(o, {
          planned: o.start,
          start: day,
          status: 'Completed',
          completed: day,
          receivedBy: by,
          receivedAt: at,
          arrival: { by, start: day, reference: reason },
          placement: {
            type: internal ? 'Internal Placement' : 'Successful Hire',
            period: day.slice(0, 7),
            owner: c.owner || j.owner,
          },
          workVerity: {
            status: duplicate ? 'Verify identity' : 'Pending',
            destination: projectJob(j) ? 'Project' : 'Pool',
            ...(internal && c.workerId ? { workerId: c.workerId } : {}),
          },
        });
        break;
      }
      case 'absent':
      case 'withdraw':
        if (!rights.recruiter || issue || (action === 'absent' && o.start > date())) deny();
        o.incident = { type: action, by, reason, at, status: 'verify' };
        break;
      case 'resume':
        if (!rights.recruiter || (issue?.status !== 'verify' && !o.noShow)) deny();
        (o.previousIncidents ??= []).push(issue || o.noShow);
        delete o.incident;
        delete o.noShow;
        break;
      case 'delay':
        if (
          !rights.recruiter ||
          issue?.status !== 'verify' ||
          issue.type !== 'absent' ||
          !validDay(day) ||
          day <= o.start ||
          day < date() ||
          (j.endDate && day > j.endDate)
        )
          deny();
        Object.assign(issue, { status: 'delay', old: o.start, proposed: day, reason, by });
        break;
      case 'approve':
      case 'reject':
        if (
          !rights.manager ||
          issue?.status !== 'delay' ||
          issue.by === by ||
          issue.old !== o.start
        )
          deny();
        if (action === 'approve') {
          o.start = issue.proposed;
          (o.previousIncidents ??= []).push({ ...issue, approvedBy: by });
          delete o.incident;
        } else issue.status = 'verify';
        break;
      case 'verified':
        if (!rights.recruiter || issue?.status !== 'verify') deny();
        Object.assign(issue, { status: 'release', evidence: reason, verifiedBy: by });
        break;
      case 'release':
        if (
          !rights.manager ||
          issue?.status !== 'release' ||
          issue.verifiedBy === by ||
          !issue.evidence
        )
          deny();
        withdrawHire(db, id, reason, true);
        issue.status = 'closed';
        issue.closedBy = by;
        if (c.offer) c.offer.state = 'Cancelled';
        break;
      default:
        deny();
    }
    (o.audit ??= []).push({ action, at, by, reason, day });
    c.events.unshift('Joined / ' + action);
  }
  db.joiningEvent = { id, action, day, note: reason, at, by: a.identity };
}

export function needsJoining(a, j, c) {
  const o = c.onboarding;
  if (c.stage !== 'Hired' || o?.status !== 'Pending') return false;
  const r = joiningRights(a, j, c);
  if (o.incident) return o.incident.status === 'verify' ? r.recruiter : r.manager;
  return o.noShow ? r.recruiter : r.join;
}

export function completionSummary(db, j) {
  const { joined } = jobCounts(db, j);
  const original = j.originalQty ?? j.approvalRecord?.count ?? j.qty;
  const cancelled = j.gate === 'Cancelled';
  const effective = cancelled ? joined : j.qty;
  return {
    original,
    effective,
    joined,
    closed: Math.max(0, original - effective),
    remaining: Math.max(0, effective - joined),
    state: cancelled ? (joined ? 'partial' : 'cancelled') : j.gate === 'Filled' ? 'filled' : 'open',
  };
}
