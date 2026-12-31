import { reviewerFor, canReview } from './requestControls.js';
import { date } from './seatDates.js';
import { committedOffer, sendingOffer } from './hiringGroups.js';

const group = (db, j) =>
  j.requestGroup ? db.jobs.filter((x) => x.requestGroup === j.requestGroup) : [j];
const pending = (db, j) =>
  db.candidates.some(
    (c) =>
      c.job === j.id &&
      (c.onboarding?.status === 'Pending' || committedOffer(c) || sendingOffer(c)),
  ) || db.moves.some((m) => m.job === j.id && m.state === 'Approved' && !m.joined);

export function finishCancellations(db) {
  for (const j of db.jobs) {
    if (j.cancelRequest?.status !== 'approved') continue;
    const jobs = group(db, j).filter((x) => x.cancelRequest?.status === 'approved');
    if (jobs.some((x) => pending(db, x))) continue;
    for (const x of jobs) {
      x.gate = 'Cancelled';
      x.requestStatus = 'S11';
      x.cancelRequest.status = 'completed';
      x.cancelRequest.completed = date();
      for (const c of db.candidates.filter(
        (c) =>
          c.job === x.id &&
          !c.pool &&
          !['Hired', 'Withdrawn', 'Rejected', 'OfferDeclined'].includes(c.stage),
      )) {
        c.rejectedAt = c.stage;
        c.stage = 'Rejected';
        c.rejection = 'Request cancelled';
        c.since = date();
        if (c.offer) c.offer.state = 'Cancelled';
        c.events.unshift(c.rejection);
      }
    }
  }
}

export function cancellation(db, a, { id, action, note, at = Date.now() }) {
  const j = db.jobs.find((x) => x.id === id);
  const by = a.identity;
  const deny = () => {
    throw Error('Access denied.');
  };
  if (!j || !note?.trim() || !a.includesJob(j)) deny();
  const jobs = group(db, j).filter((x) => !['Filled', 'Cancelled'].includes(x.gate));
  if (!jobs.includes(j) || jobs.some((x) => !a.includesJob(x))) deny();
  const event = { id, action, note: note.trim(), by, at };
  if (action === 'request') {
    const creator = j.createdBy || j.submittedBy || j.requesterId || 'hiring_manager';
    const disabled = db.directory?.some((u) => u.id === creator && u.disabled);
    if (
      (disabled ? j.handoverOwner !== by : creator !== by) ||
      jobs.some(
        (x) =>
          x.cancelRequest ||
          x.amendment ||
          x.allocationLock ||
          x.revisionRequest ||
          x.contentReview ||
          x.changeSource ||
          !['Approved', 'Paused', 'Hiring Manager', 'TA Manager', 'CPO', 'CEO'].includes(x.gate),
      )
    )
      deny();
    const reviewer = jobs
      .map((x) => reviewerFor(x, a))
      .sort((x, y) => {
        const order = ['hiring_manager', 'ta_manager', 'cpo', 'ceo'];
        return order.indexOf(y) - order.indexOf(x);
      })[0];
    for (const x of jobs)
      x.cancelRequest = {
        ...event,
        status: reviewer === 'ceo' && a.has('ceo') ? 'blocked' : 'pending',
        reviewer,
      };
  } else {
    const request = j.cancelRequest;
    if (!request || !['pending', 'clarify', 'blocked'].includes(request.status)) deny();
    if (action === 'resubmit' || action === 'clarify') {
      if (
        action === 'resubmit'
          ? request.status !== 'clarify' || request.by !== by
          : request.status !== 'pending' ||
            request.by === by ||
            !jobs.every((x) => canReview(a, x, request.reviewer))
      )
        deny();
      for (const x of jobs) {
        if (action === 'resubmit')
          Object.assign(x.cancelRequest, {
            note: event.note,
            status: 'pending',
            clarification: null,
          });
        else Object.assign(x.cancelRequest, { clarification: event.note, status: 'clarify' });
        (x.cancelHistory ??= []).push(event);
      }
      db.cancelEvent = event;
      return;
    }
    if (request.status !== 'pending' && action !== 'withdraw') deny();
    if (action === 'withdraw') {
      if (request.by !== by) deny();
    } else if (
      !['reject', 'approve'].includes(action) ||
      request.by === by ||
      !jobs.every((x) => canReview(a, x, request.reviewer))
    )
      deny();
    for (const x of jobs) {
      if (action !== 'approve') delete x.cancelRequest;
      else {
        x.cancelRequest = { ...x.cancelRequest, status: 'approved', decision: event };
        x.gate = 'Cancellation Pending';
        x.holdUntil = null;
        delete x.conditionalApproval;
        x.reason = request.note;
        const offers = [];
        for (const c of db.candidates.filter((c) => c.job === x.id)) {
          for (const m of [c, ...(c.previousMeetings || [])])
            if (
              m.meeting &&
              (!m.status || ['Scheduled', 'Confirmed', 'Rescheduled'].includes(m.status))
            )
              m.status = 'Cancelled';
          if (c.onboarding?.status === 'Pending' || committedOffer(c) || sendingOffer(c)) {
            offers.push(c.id);
            if (c.stage === 'Offer') c.resolution ??= { owner: 'TA Manager', due: date(1) };
          } else if (c.stage === 'Offer' && c.offer) c.offer.state = 'Cancelled';
        }
        x.cancellation = { offers, allocations: [], reason: request.note, at: date() };
      }
    }
  }
  for (const x of jobs) (x.cancelHistory ??= []).push(event);
  db.cancelEvent = event;
  finishCancellations(db);
}
