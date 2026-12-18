import { recordPay, rescoreJob } from './candidateFlow.js';
import { price, limits } from './approvalFinance.js';
import { transfers } from './ta.js';
import { roster } from './recruiting.js';
import { ranked, different, historyEntry } from './evaluation.js';
import { initSeats } from './seats.js';
import { proposal, reasons, scenario, validPool, band } from './decision.js';
import { allocate, date, eligible } from './model.js';
export const demandTypes = ['Confirmed', 'Pipeline', 'Strategic', 'Internal', 'Backfill'];
export const finance = (role) => ['CPO', 'CEO'].includes(role);
export const policy = (db) => ({
  types: [],
  unbudgeted: true,
  over: true,
  margin: null,
  fx: null,
  days: 22,
  holidays: [],
  ...db.rules,
});
export const matches = (db, j) =>
  ranked(
    db.people
      .filter((p) => eligible(p, j, db.jobs))
      .map((p) => (j.due && (!p.free || p.free > j.due) ? { ...p, free: j.due } : p)),
    j,
  );
export const marginOf = (j) => scenario(j).margin;
export const exceptions = reasons;
export function transition(db, id, role, v) {
  const j = db.jobs.find((x) => x.id === id);
  if (!j?.workflow || j.gate !== role || !['TA Manager', 'CEO', 'CPO'].includes(role))
    throw Error('Access denied.');
  const update = { ...j, delegate: null };
  const pool = matches(db, j);
  if (v.decision === 'returnHM') {
    if (!['CPO', 'TA Manager'].includes(role) || !v.reason?.trim()) throw Error('Reason required');
    if (!j.requesterId) throw Error('Missing requester');
    update.gate = 'Hiring Manager';
    update.reason = v.reason.trim();
  } else if (v.decision === 'return' || v.decision === 'decline') {
    if (!v.reason?.trim()) throw Error('Reason required');
    update.reason = v.reason.trim();
    update.gate = v.decision === 'decline' ? 'Declined' : role === 'CEO' ? 'CPO' : 'TA Manager';
  } else if (role === 'TA Manager') {
    // TAM answers the option an approver asked for by submitting again.
    update.askedOption = null;
    const selected = [...new Set(v.selected || [])];
    if (
      !v.reviewed ||
      selected.length > j.qty ||
      selected.some((pid) => !pool.some((p) => p.id === pid))
    )
      throw Error('Check the internal shortlist.');
    if (selected.length < j.qty && pool.length > selected.length && !v.reason?.trim())
      throw Error('Explain why internal matches were skipped.');
    const external = j.qty > selected.length;
    const talentIds = v.talentIds || [];
    validPool(db, j, talentIds);
    if (transfers(db, j, selected).some((r) => r.state !== 'approved'))
      throw Error('Manager confirmation required.');
    const poolPay = Object.fromEntries(
      talentIds
        .filter((id) => v.poolPay?.[id] !== undefined && v.poolPay[id] !== '')
        .map((id) => [id, +v.poolPay[id]]),
    );
    if (
      Object.values(poolPay).some((n) => !Number.isFinite(n) || n <= 0 || n > +v.high || n < +v.low)
    )
      throw Error('Check the salary range.');
    if (
      external &&
      v.targetDate &&
      (v.targetDate > j.due || (v.targetDate < date() && v.targetDate !== j.due))
    )
      throw Error('Check the target date.');
    update.poolPay = poolPay;
    update.targetDate = external ? v.targetDate || j.due : null;
    update.targetEnd = v.targetEnd || j.endDate || null;
    update.scout = external ? v.scout?.trim() || '' : '';
    if (different(j, selected, talentIds) && !v.reason?.trim()) throw Error('Reason required');
    if (v.support) throw Error('Choose another recruiter.');
    if (talentIds.length + selected.length > j.qty) throw Error('Outside funded headcount.');
    if (!roster(db, j).includes(v.owner)) throw Error('Choose a recruiter.');
    if (external && band(j, v.high, db.rules) === 'Below target' && !v.reason?.trim())
      throw Error('Reason required');
    if (!(+v.low >= 1 && +v.high >= +v.low && Number.isFinite(+v.high)))
      throw Error('Check the salary range.');
    Object.assign(update, {
      gate: 'CPO',
      costRows: undefined,
      targetGM: undefined,
      overhead: undefined,
      talentIds,
      owner: v.owner,

      internalCost: null,
      envelope: null,
      delayDays: 0,
      budget: null,
      approvedLow: null,
      cost: null,
      cpoNote: '',
      escalate: false,
      funded: 0,
      checked: pool.map((p) => p.id),
      selected,
      benchReason: v.reason?.trim(),
      low: +v.low,
      high: +v.high,
      reason: null,
      exceptions: [],
    });
  } else {
    if (
      j.selected.some((pid) => !pool.some((p) => p.id === pid)) ||
      (j.qty > j.selected.length && pool.some((p) => !j.checked.includes(p.id)))
    )
      throw Error('Internal availability changed. Return to TA.');
    if (role === 'CPO') {
      if (
        !Number.isInteger(+v.funded) ||
        +v.funded < Math.max(1, j.selected.length) ||
        +v.funded > j.qty
      )
        throw Error('Outside funded headcount.');
      if (v.costRows) {
        v = { ...v, ...price(db, j, v) };
        if (
          !v.costRows.every(
            (row, i) =>
              Number.isFinite(row.cost) &&
              row.cost > 0 &&
              (i < j.selected.length ||
                (Number.isFinite(row.high) &&
                  row.high >= Number(v.approvedLow) &&
                  row.cost >= row.high)),
          )
        )
          throw Error('Check the budget.');
      }
      Object.assign(update, proposal(j, v), { reason: null, fallback: !!v.fallback });
      const f = scenario(update);
      if (!(update.monthly > 0) || (f.outside && !(update.budget > 0)))
        throw Error('Enter the client rate and salary before approving.');
      if (
        !['Budgeted', 'Unbudgeted'].includes(v.status) ||
        (f.outside &&
          !(
            update.approvedLow > 0 &&
            update.budget >= update.approvedLow &&
            Number.isFinite(update.budget)
          )) ||
        !(
          update.cost > 0 &&
          Number.isFinite(update.cost) &&
          (!f.outside || update.cost >= update.budget)
        ) ||
        (update.monthly != null && !(Number.isFinite(update.monthly) && update.monthly > 0))
      )
        throw Error('Check the budget.');
      if (
        [update.internalCost, update.delayDays].some(
          (x) => x != null && (!Number.isFinite(x) || x < 0),
        )
      )
        throw Error('Check the budget.');
      const term = limits(db, update, f);
      const margin = (v.costRows ? term.margin : null) ?? f.margin;
      if ((margin == null || margin + 1e-9 < term.targetGM || v.escalate) && !update.cpoNote)
        throw Error('Reason required');
      update.exceptions = exceptions(db, update);
    } else if (v.funded !== undefined) {
      if (
        !Number.isInteger(+v.funded) ||
        +v.funded < Math.max(1, j.selected.length) ||
        +v.funded > j.funded
      )
        throw Error('Outside funded headcount.');
      update.funded = +v.funded;
    }
    if (role === 'CEO' && j.rejectedPlans?.[update.funded])
      throw Error('Outside funded headcount.');
    validPool(db, j, (j.talentIds || []).slice(0, scenario(update).pool));
    update.gate = role === 'CPO' && update.exceptions.length ? 'CEO' : 'Approved';
  }
  if (role === 'CPO' || update.gate === 'Approved') update.rejectedPlans = undefined;
  if (role === 'TA Manager' || update.gate === 'TA Manager') {
    update.taDraft = undefined;
    update.taAccepted = undefined;
    if (db.releases) db.releases = db.releases.filter((r) => r.job !== id);
  }
  update.holdUntil =
    ['CPO', 'CEO'].includes(update.gate) && update.selected?.length
      ? Date.now() + 3600000 * (db.rules?.sla || 48)
      : null;
  if (role === 'TA Manager' && update.gate === 'CPO')
    recordPay(db, update, { ...update, gate: 'TA Manager' }, update.high, 'range', v.actor);
  update.history = [...(j.history || []), historyEntry(j, update, role, v.actor, update.reason)];
  if (update.gate === 'Approved') {
    update.approvedAt = Date.now();
    const remaining = update.qty - update.funded;
    if (update.costRows) update.costRows = update.costRows.slice(0, update.funded);
    if (!scenario(update).outside) {
      update.cost = update.internalCost || update.cost;
      update.budget = null;
      update.approvedLow = null;
    }
    const remainderTalent = (update.talentIds || []).slice(scenario(update).pool);
    update.talentIds = (update.talentIds || []).slice(0, scenario(update).pool);
    if (remaining) {
      const internal = new Set(update.selected);
      const primary = (update.hmInternal || []).filter((x) => internal.has(x));
      const primaryTalent = (update.hmTalent || [])
        .filter((x) => update.talentIds.includes(x))
        .slice(0, update.funded - primary.length);
      const rest = (update.hmInternal || []).filter((x) => !internal.has(x)).slice(0, remaining);
      const restTalent = (update.hmTalent || [])
        .filter((x) => !primaryTalent.includes(x))
        .slice(0, remaining - rest.length);
      update.hmInternal = primary;
      update.hmTalent = primaryTalent;
      update.splitChoices = { hmInternal: rest, hmTalent: restTalent };
    }
    update.qty = update.funded;
    update.approvedSources = {
      internal: update.selected.length,
      open: scenario(update).open,
      released: 0,
    };
    initSeats(update, db);
    const splitChoices = update.splitChoices;
    delete update.splitChoices;
    update.history[update.history.length - 1] = historyEntry(
      j,
      update,
      role,
      v.actor,
      update.reason,
    );
    const trial = structuredClone(db);
    Object.assign(
      trial.jobs.find((x) => x.id === id),
      update,
    );
    for (const pid of update.selected) allocate(trial, id, pid);
    Object.assign(
      j,
      trial.jobs.find((x) => x.id === id),
    );
    for (const pid of update.selected)
      Object.assign(
        db.people.find((x) => x.id === pid),
        trial.people.find((x) => x.id === pid),
      );
    db.candidates = trial.candidates;
    db.moves = trial.moves;
    if (remaining)
      db.jobs.push({
        ...update,
        id: crypto.randomUUID(),
        parent: j.id,
        // What was already approved, so the remainder explains itself.
        partial: { approved: update.funded, asked: update.qty, at: Date.now() },
        approvedAt: null,
        holdUntil: null,
        sources: null,
        costRows: undefined,
        targetGM: undefined,
        overhead: undefined,
        taken: [],
        closedSeats: [],
        sourceChanges: [],
        ...splitChoices,
        qty: remaining,
        filled: 0,
        funded: 0,
        approvedSources: null,
        fallback: false,
        selected: [],
        talentIds: remainderTalent,
        approvedLow: null,
        internalCost: null,
        envelope: null,
        delayDays: 0,
        cost: null,
        cpoNote: '',
        escalate: false,
        gate: 'CPO',
        budget: null,
        status: null,
        exceptions: [],
        history: [
          {
            role,
            gate: 'CPO',
            time: Date.now() + 1,
            reason: 'Remaining seats after partial approval',
          },
        ],
      });
  } else Object.assign(j, update);
  // Approval can change the final JD; refresh the AI scores of attached CVs.
  if (j.gate === 'Approved') rescoreJob(db, j.id);
  return j.gate;
}

// Names the result of a review step from where the request went.
export function outcome(before, after) {
  const order = ['Hiring Manager', 'TA Manager', 'CPO', 'CEO'];
  if (!after) return 'Review saved';
  if (after.gate === 'Approved')
    return after.funded < after.qty || after.remainderOf ? 'Request partly approved' : 'Request approved';
  if (after.gate === 'Declined') return 'Request declined';
  const from = order.indexOf(before.gate),
    to = order.indexOf(after.gate);
  if (to < 0 || from < 0 || to === from) return 'Review saved';
  return (to < from ? 'Returned to ' : 'Sent to ') + after.gate;
}

// One set of position statuses for every screen. A status says what is being waited for,
// never just the name of a role.
// Who sent the request back to TAM, if the last step was a return from an approver.
export const returnedBy = (j) => {
  const last = j.history?.findLast((e) => !e.assignment);
  return j.gate === 'TA Manager' && ['CPO', 'CEO'].includes(last?.role) ? last.role : null;
};
// A returned request was already accepted once; TAM revises it without accepting again.
export const accepted = (j) => !!j.taAccepted || !!returnedBy(j);
export const gateLabel = (j) =>
  ({
    'Hiring Manager':
      j.submittedBy && !j.hmConfirmed && !j.reason
        ? 'Awaiting HM confirmation'
        : j.history?.length
          ? 'Returned to HM'
          : 'Draft with HM',
    'TA Manager': returnedBy(j)
      ? 'Returned by ' + returnedBy(j)
      : j.taAccepted
        ? 'TAM preparing proposal'
        : 'TA review',
    CPO: 'Awaiting CPO approval',
    CEO: 'Awaiting CEO approval',
  })[j.gate] || j.gate;
