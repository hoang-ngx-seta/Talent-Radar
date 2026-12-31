import { date, expiry } from './seatDates.js';
import { committedOffer, sendingOffer } from './hiringGroups.js';
import { terms } from './seats.js';
import { projectJob } from './projectScope.js';

export const lockedRequest = (j) =>
  !!(
    j?.allocationLock ||
    j?.cancelRequest ||
    j?.amendment ||
    j?.contentReview ||
    j?.revisionRequest
  );
export const hiringBlocked = (j) => lockedRequest(j) || j?.recruitmentOpen === false;
export const requestOwner = (j) =>
  j.createdBy || j.submittedBy || j.requesterId || 'hiring_manager';
const roles = {
  'Hiring Manager': 'hiring_manager',
  'TA Manager': 'ta_manager',
  CPO: 'cpo',
  CEO: 'ceo',
};
export function reviewerFor(j, a) {
  let role = roles[j.gate] || roles[j.finalDecision?.role] || 'cpo';
  if (!projectJob(j) && j.gate === 'Approved' && j.recruitmentOpen !== false) role = 'ceo';
  if (role === 'hiring_manager' && j.requesterId === a.identity) role = 'ta_manager';
  if (role === 'ta_manager' && a.has(role)) role = 'cpo';
  if (role === 'cpo' && a.has(role)) role = 'ceo';
  return role;
}
export const canReview = (a, j, r) => {
  const g = a.forJob(j);
  return (
    g.has(r) &&
    (r === 'hiring_manager'
      ? g.can('endorse') && j.requesterId === a.identity
      : g.can('approvals') && g.can({ ta_manager: 'ta', cpo: 'budget', ceo: 'exception' }[r]))
  );
};
export function allocationTotals(jobs) {
  const total = { hc: 0, budget: 0, approvedHC: 0, approvedBudget: 0 };
  for (const j of jobs) {
    const budget = j.salaryLimit ?? 0,
      cap = j.approvalRecord?.budget ?? budget,
      count = j.approvalRecord?.count;
    if (
      !Number.isSafeInteger(j.qty) ||
      j.qty < 1 ||
      !Number.isSafeInteger(count) ||
      count < 1 ||
      !Number.isFinite(budget) ||
      budget < 0 ||
      !Number.isFinite(cap) ||
      cap < 0
    )
      throw Error('Check the budget.');
    total.hc += j.qty;
    total.approvedHC += count;
    total.budget += budget;
    total.approvedBudget += cap;
  }
  if (total.hc > total.approvedHC) throw Error('Vượt chỉ tiêu ' + (total.hc - total.approvedHC));
  if (total.budget > total.approvedBudget)
    throw Error('Vượt ngân sách tháng ' + (total.budget - total.approvedBudget));
  if (
    jobs.some(
      (j) =>
        j.qty > (j.allocation?.count ?? j.approvalRecord.count) ||
        j.salaryLimit > (j.allocation?.budget ?? j.approvalRecord.budget),
    )
  )
    throw Error('Review pending.');
  return total;
}
function releasePlan(db, j, qty) {
  const id = j.id;
  const remove = j.qty - qty;
  const available = Object.keys(j.sources || {})
    .map(Number)
    .filter(
      (n) =>
        j.sources[n] === 'open' &&
        !j.taken?.includes(n) &&
        !j.closedSeats?.includes(n) &&
        !db.candidates.some(
          (c) =>
            c.job === id &&
            c.seat === n &&
            !['Rejected', 'OfferDeclined', 'Withdrawn'].includes(c.stage),
        ) &&
        !db.moves?.some(
          (m) => m.job === id && m.seat === n && !['Declined', 'Cancelled'].includes(m.state),
        ),
    )
    .sort((a, b) => b - a)
    .slice(0, remove);
  const held = db.candidates.filter(
    (c) => c.job === id && c.stage === 'Offer' && (committedOffer(c) || sendingOffer(c)),
  ).length;
  if (
    qty < (j.filled || 0) + held ||
    available.length !== remove ||
    qty < Math.max(j.minPeople || 1, j.filled || 0) ||
    j.approvedSources?.open < remove
  )
    return null;
  return available;
}
export function requestControl(
  db,
  a,
  { id, action, note = '', due, qty, target, at = Date.now() },
) {
  const j = db.jobs.find((x) => x.id === id),
    by = a.identity;
  const denied = () => {
    throw Error('Access denied.');
  };
  if (!j || j.allocationLock || !a.includesJob(j) || !Number.isSafeInteger(at)) denied();
  const g = a.forJob(j),
    event = { id, action, note: note.trim(), due, qty, target, at, by };
  const owner = requestOwner(j);
  const revision = j.revisionRequest;
  if (action === 'open') {
    if (
      !g.has('ta_manager') ||
      !g.can('ta') ||
      j.gate !== 'Approved' ||
      j.recruitmentOpen !== false ||
      lockedRequest(j)
    )
      denied();
    const group = db.jobs.filter(
      (x) =>
        x.id === id ||
        (j.requestGroup &&
          j.requestGroup === x.requestGroup &&
          !x.parent &&
          !['Declined', 'Cancelled'].includes(x.gate)),
    );
    if (
      group.some(
        (x) =>
          !a.includesJob(x) ||
          !['Approved', 'Filled', 'Paused'].includes(x.gate) ||
          lockedRequest(x),
      )
    )
      throw Error('Review pending.');
    allocationTotals(group);
    if (!j.criteria?.some((x) => String(x).trim()) || !j.rounds?.length)
      throw Error('Missing assessment criteria.');
    if (j.approvalUntil < date()) throw Error('Approval expired');
    j.recruitmentOpen = true;
    j.requestStatus = 'S09';
  } else {
    if (!event.note || j.cancelRequest || j.amendment || j.contentReview || j.changeSource)
      denied();
    if (action === 'returnCreator') {
      if (
        revision ||
        j.gate !== 'Hiring Manager' ||
        !projectJob(j) ||
        !g.can('endorse') ||
        j.requesterId !== by ||
        owner === by ||
        j.returnedTo
      )
        denied();
      j.returnedTo = owner;
      j.hmConfirmed = false;
      j.reason = event.note;
    } else if (action === 'resubmit') {
      if (
        revision ||
        j.returnedTo !== by ||
        owner !== by ||
        j.gate !== 'Hiring Manager' ||
        !g.can('create')
      )
        denied();
      j.description = event.note;
      j.specVersion = (j.specVersion || 1) + 1;
      delete j.returnedTo;
      delete j.reason;
      j.hmConfirmed = false;
    } else if (action === 'change') {
      const recruiter =
        g.has('recruiter') &&
        g.can('manage') &&
        j.owner === (a.user?.name || (by === 'recruiter' ? 'Linh Pham' : null));
      if (
        revision ||
        j.returnedTo ||
        (!roles[j.gate] && j.gate !== 'Approved') ||
        !(by === owner || by === j.requesterId || recruiter || (g.has('ta_manager') && g.can('ta')))
      )
        denied();
      if (
        !/^\d{4}-\d\d-\d\d$/.test(due) ||
        due < date() ||
        !Number.isFinite(Date.parse(due)) ||
        new Date(due).toISOString().slice(0, 10) !== due ||
        !Number.isSafeInteger(qty) ||
        qty < 1 ||
        qty > j.qty ||
        (due === j.due && qty === j.qty)
      )
        throw Error('Check remaining positions.');
      if (qty !== j.qty && j.gate !== 'Approved') throw Error('Review pending.');
      const reviewer = reviewerFor(j, a);
      if (target) {
        const dest = db.jobs.find((x) => x.id === target);
        if (
          !g.can('ta') ||
          !g.has('ta_manager') ||
          !j.requestGroup ||
          j.parent ||
          !dest ||
          !a.includesJob(dest) ||
          dest === j ||
          dest.parent ||
          dest.requestGroup !== j.requestGroup ||
          dest.gate !== 'Approved' ||
          !a.forJob(dest).can('ta') ||
          lockedRequest(dest) ||
          dest.changeSource ||
          qty >= j.qty
        )
          denied();
        dest.allocationLock = j.id;
      }
      const destination = target && db.jobs.find((x) => x.id === target);
      const route = destination && reviewerFor(destination, a) === 'ceo' ? 'ceo' : reviewer;
      j.revisionRequest = {
        ...event,
        reviewer: route,
        oldQty: j.qty,
        oldDue: j.due,
        gate: j.gate,
        status:
          route === 'ceo' && a.has('ceo')
            ? 'blocked'
            : qty < j.qty && !releasePlan(db, j, qty)
              ? 'resolving'
              : 'pending',
      };
    } else if (action === 'submit') {
      if (revision?.status !== 'resolving' || revision.by !== by) denied();
      if (!releasePlan(db, j, revision.qty)) throw Error('Review outstanding commitments.');
      revision.status = 'pending';
    } else if (action === 'clarify' || action === 'supplement') {
      if (!revision) denied();
      if (action === 'clarify') {
        if (
          revision.status !== 'pending' ||
          by === revision.by ||
          !canReview(a, j, revision.reviewer)
        )
          denied();
        revision.status = 'clarify';
        revision.clarification = event.note;
      } else {
        if (revision.status !== 'clarify' || by !== revision.by) denied();
        revision.status =
          revision.qty < j.qty && !releasePlan(db, j, revision.qty) ? 'resolving' : 'pending';
        revision.note = event.note;
        delete revision.clarification;
      }
    } else {
      if (
        !revision ||
        revision.gate !== j.gate ||
        revision.oldQty !== j.qty ||
        revision.oldDue !== j.due
      )
        denied();
      const destination = revision.target && db.jobs.find((x) => x.id === revision.target);
      if (
        revision.target &&
        (!destination || destination.allocationLock !== j.id || !a.includesJob(destination))
      )
        denied();
      if (action !== 'withdraw' && revision.status !== 'pending') denied();
      if (action === 'withdraw') {
        if (revision.by !== by) denied();
      } else if (
        !['approve', 'reject'].includes(action) ||
        revision.by === by ||
        !canReview(a, j, revision.reviewer)
      )
        denied();
      if (action === 'approve') {
        if (revision.due < date()) throw Error('Review pending.');
        if (revision.qty < j.qty) {
          const remove = j.qty - revision.qty;
          const available = releasePlan(db, j, revision.qty);
          if (!available) throw Error('Review outstanding commitments.');
          const freed = available.reduce((sum, n) => sum + Number(terms(j, n).high || 0), 0);
          if (!Number.isFinite(j.salaryLimit) || !Number.isFinite(freed) || freed > j.salaryLimit)
            throw Error('Check the budget.');
          if (destination) {
            if (
              !canReview(a, destination, revision.reviewer) ||
              destination.gate !== 'Approved' ||
              destination.requestGroup !== j.requestGroup ||
              destination.approvalUntil < date() ||
              available.some((n) => expiry(j, n) < date())
            )
              denied();
            const cap = Number(destination.budget);
            if (
              !(cap > 0) ||
              !Number.isFinite(cap) ||
              !destination.sources ||
              !destination.approvedSources ||
              !Number.isFinite(destination.salaryLimit) ||
              !Number.isInteger(destination.funded) ||
              cap * remove > freed
            )
              throw Error('Check the budget.');
            const from = structuredClone(j),
              to = structuredClone(destination);
            from.qty = revision.qty;
            from.salaryLimit -= freed;
            to.qty += remove;
            to.salaryLimit += cap * remove;
            for (const row of [from, to])
              row.allocation = { count: row.qty, budget: row.salaryLimit, by, at };
            allocationTotals([
              from,
              to,
              ...db.jobs.filter(
                (x) =>
                  x !== j &&
                  x !== destination &&
                  x.requestGroup === j.requestGroup &&
                  !x.parent &&
                  x.approvalRecord,
              ),
            ]);
            j.allocation = from.allocation;
            destination.allocation = to.allocation;
            destination.originalQty ??= destination.qty;
            destination.salaryLimit = to.salaryLimit;
            destination.qty = to.qty;
            destination.approvedSources.open += remove;
            for (const n of available) {
              const k = ++destination.funded;
              destination.sources[k] = 'open';
              const until = [expiry(j, n), destination.approvalUntil].filter(Boolean).sort()[0];
              if (until) (destination.seatExpiry ??= {})[k] = until;
              if (destination.seatPlan)
                destination.seatPlan[k - 1] = {
                  id: destination.id + '-' + k,
                  kind: destination.kind,
                  until,
                };
              if (destination.costRows)
                destination.costRows[k - 1] = { high: cap, cost: destination.cost };
            }
            destination.specVersion = (destination.specVersion || 1) + 1;
            (destination.requestHistory ??= []).push({ ...event, from: id, qty: remove });
          }
          j.originalQty ??= j.qty;
          (j.closedSeats ??= []).push(...available);
          j.qty = revision.qty;
          // Keep funded as the upper bound of stable seat IDs, including closed ones.
          if (j.approvedSources) j.approvedSources.open -= remove;
          j.salaryLimit -= freed;
        }
        j.due = revision.due;
        j.specVersion = (j.specVersion || 1) + 1;
      }
      if (destination) delete destination.allocationLock;
      delete j.revisionRequest;
    }
  }
  (j.requestHistory ??= []).push(event);
  db.controlEvent = event;
}
