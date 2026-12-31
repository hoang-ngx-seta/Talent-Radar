import {endorsed} from './staffingReview.js';
import {policyFor,expiryDays,hasFinancialPolicy} from './poPolicy.js';
import { approvedPayroll, portfolio } from './commitments.js';
import { holdDeadline } from './capacity.js';
import { recordPay, rescoreJob } from './candidateFlow.js';
import { price, limits } from './approvalFinance.js';
import { transfers } from './ta.js';
import { roster } from './recruiting.js';
import { internalProfiles } from './internalMatch.js';
import { different, historyEntry } from './evaluation.js';
import { initSeats } from './seats.js';
import { requestApproval, proposal, reasons, scenario, validPool, band } from './decision.js';
import { allocate, date } from './model.js';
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
export const matches = (db, j) => internalProfiles(db, j).filter((p) => p.match.band === 'ready');
export const profileKey = (p, j) =>
  JSON.stringify([
    p.match.free,
    p.match.start,
    j.due,
    j.endDate,
    j.skills.map((s) => [s, p.levels?.[s], j.minimum?.[s]]),
  ]);
export function pendingInternal(db, j) {
  if (!j.internalAudit || j.gate !== 'Approved') return [];
  return matches(db, j).filter(
    (p) => !j.selected?.includes(p.id) && j.internalAudit[p.id] !== profileKey(p, j),
  );
}
export function answerQuestion(j, id, access, text) {
  const q = j.questions?.find((q) => q.id === id);
  if (
    !q ||
    q.answer ||
    !text?.trim() ||
    !access.includesJob(j) ||
    !access.forJob(j).can({ HM: 'endorse', TAM: 'ta', CPO: 'budget' }[q.recipient]) ||
    (q.recipient === 'HM' && j.requesterId !== access.identity)
  )
    throw Error('Access denied.');
  q.answer = { by: access.identity, at: Date.now(), text: text.trim() };
}
export const marginOf = (j) => scenario(j).margin;
export const exceptions = reasons;
export function seatOrder(j, ids) {
  if (!ids) return j;
  const plan = j.seatPlan || [],
    chosen = new Set(ids);
  if (
    !ids.length ||
    ids.length !== chosen.size ||
    plan.length !== j.qty ||
    ids.some((id) => !plan.some((s) => s.id === id))
  )
    throw Error('Check remaining positions.');
  // Named assignments cannot silently become anonymous positions.
  if (
    plan
      .slice(0, j.selected.length + (j.talentIds?.length || 0))
      .some((s, i) => chosen.has(s.id) !== i < ids.length)
  )
    throw Error('Check the internal shortlist.');
  const index = plan
    .map((s, i) => i)
    .sort((a, b) => Number(chosen.has(plan[b].id)) - Number(chosen.has(plan[a].id)));
  return {
    ...j,
    seatPlan: index.map((i) => plan[i]),
    costRows: j.costRows && index.map((i) => j.costRows[i]),
  };
}
function seatInfo(seats) {
  if (!seats) return {};
  const vacancies = seats.map((s) => s.vacancy).filter(Boolean);
  return {
    seatPlan: seats,
    kind: vacancies.length ? 'backfill' : 'new',
    vacancy: vacancies.join(', '),
    backfillCount: vacancies.length,
  };
}
export function confirmDelivery(db, id, identity, reason) {
  const j = db.jobs.find((r) => r.id === id),
    saved = j?.conditionalApproval;
  if (!saved || j.gate !== 'Hiring Manager' || j.requesterId !== identity || !reason?.trim())
    throw Error('Access denied.');
  const copy = structuredClone(db),
    x = copy.jobs.find((r) => r.id === id);
  x.deliveryConfirmed = { decisionAt:saved.decision.at, by: identity, reason: reason.trim(), at: Date.now() };
  x.history.push({
    role: 'Hiring Manager',
    actor: identity,
    reason: reason.trim(),
    gate: 'Approved',
    time: Date.now(),
  });
  const approver = saved.decision.role || 'CEO';
  x.gate = approver;
  delete x.conditionalApproval;
  delete x.proposedCount;
  transition(copy, id, approver, {
    ...(approver === 'CPO' ? {
      status: x.status, cost: x.cost, budget: x.budget, approvedLow: x.approvedLow,
      internalCost: x.internalCost, costRows: x.costRows, cpoNote: x.cpoNote,
      identity: x.recommendation?.by, fallback: x.fallback, delayDays: x.delayDays,
    } : {}),
    funded: saved.decision.count,
    actor: saved.decision.actor,
    partialReason: saved.reason,
    remainder: saved.destination,
    deferUntil: saved.until,
    seatIds: saved.seatIds,
  });
  if (x.gate !== 'Approved') throw Error('Check financial policy.');
  x.history = x.history.slice(0, -1);
  x.finalDecision = saved.decision;
  Object.assign(db, copy);
}
export function transition(db, id, role, v) {
  const j = db.jobs.find((x) => x.id === id);
  if (j?.cancelRequest || j?.revisionRequest || j?.returnedTo) throw Error("Review pending.");
  if (!j?.workflow || j.gate !== role || !['TA Manager', 'CEO', 'CPO'].includes(role))
    throw Error('Access denied.');
  if (['CPO','CEO'].includes(role) && [v.identity, v.actor].some(actor => actor &&
    [j.requesterId, j.submittedBy, role === 'CEO' ? j.recommendation?.by : null].includes(actor))) throw Error('Access denied.');
  if(role==='TA Manager' && j.submittedBy && j.requesterId!==j.submittedBy && j.hmConfirmed===false &&
    !['returnHM','return'].includes(v.decision)) throw Error('Awaiting HM confirmation');
  const update = { ...j, delegate: null };
  if (
    !(
      Number.isInteger(j.qty) &&
      j.qty > 0 &&
      (j.requiredPct ?? 100) > 0 &&
      (j.requiredPct ?? 100) <= 100
    )
  )
    throw Error('Check approved effort.');
  if (role === 'TA Manager' && v.decision === 'reshape') {
    if (
      !j.requesterId ||
      !v.reason?.trim() ||
      !Number.isInteger(+v.count) ||
      +v.count < 1 ||
      !(+v.pct > 0 && +v.pct <= 100) ||
      +v.count * +v.pct !== j.qty * (j.requiredPct ?? 100)
    )
      throw Error('Check effort and minimum headcount.');
    update.alternative = { qty: +v.count, requiredPct: +v.pct, reason: v.reason.trim() };
    v = { ...v, decision: 'returnHM' };
  }
  const pool = matches(db, j);
  if (role === 'TA Manager' && j.dispute?.trim() && ['returnHM', 'return'].includes(v.decision))
    throw Error('Submit the disagreement to CPO.');
  if (role !== 'CEO' && v.decision === 'decline') throw Error('Access denied.');
  if (v.decision === 'returnHM') {
    if (!v.reason?.trim()) throw Error('Reason required');
    if (!j.requesterId) throw Error('Missing requester');
    if(v.identity===j.requesterId || v.actor===j.requesterId)throw Error('Access denied.');
    update.gate = 'Hiring Manager';
    update.hmConfirmed=false;
    update.reason = v.reason.trim();
  } else if (v.decision === 'returnTA' && role === 'CEO') {
    if (!v.reason?.trim()) throw Error('Reason required');
    update.gate = 'TA Manager';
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
    delete update.alternative;
    delete update.proposedCount;
    if (selected.length < j.qty && pool.length > selected.length && !v.reason?.trim())
      throw Error('Explain why internal matches were skipped.');
    const external = j.qty > selected.length;
    const talentIds = v.talentIds || [];
    validPool(db, j, talentIds);
    if (transfers(db,j,selected).some(r=>!r.manager)) throw Error('Missing source manager.');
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
      shortlistRound: (j.shortlistRound||0)+1,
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
      internalAudit: Object.fromEntries(pool.map((p) => [p.id, profileKey(p, j)])),
      selected,
      benchReason: v.reason?.trim(),
      low: +v.low,
      high: +v.high,
      reason: null,
      exceptions: [],
    });
  } else {
    if (
      !(j.holdUntil && j.holdUntil <= Date.now()) &&
      (j.selected.some((pid) => !pool.some((p) => p.id === pid)) ||
        (j.qty > j.selected.length && pool.some((p) => !j.checked.includes(p.id))))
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
                  row.high >= Number(v.approvedLow || j.low) &&
                  row.cost >= row.high)),
          )
        )
          throw Error('Check the budget.');
      }
      Object.assign(update, proposal(j, v), { reason: null, fallback: !!v.fallback });
      const f = scenario(update);
      if (
        !(update.monthly > 0 || update.contractValue > 0 || update.investmentBudget > 0) ||
        (f.outside && !(update.budget > 0))
      )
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
      const route = requestApproval(db, update, v.oppose).route;
      if (route === 'blocked') throw Error('Check financial policy.');
      if (
        (route === 'ceo' ||
          (f.revenue &&
            v.costRows?.some(
              (row) => row.cost > (f.revenue / f.count) * (1 - term.targetGM / 100),
            )) ||
          v.escalate ||
          v.oppose) &&
        !update.cpoNote
      )
        throw Error('Reason required');
      update.exceptions = exceptions(db, update);
      update.recommendation = {
        count: update.funded,
        opposed: !!v.oppose,
        by: v.identity || v.actor || 'cpo',
        reason: update.cpoNote,
        actor: v.actor,
        at: Date.now(),
      };
      if (v.costRows && update.funded < j.qty) {
        const all = price(db, j, { ...v, funded: j.qty, budget: v.budget || j.high });
        update.costRows = [...v.costRows, ...all.costRows.slice(v.costRows.length)];
      }
      if (update.funded < j.qty)
        Object.assign(update, {
          remainder: v.remainder,
          deferUntil: v.deferUntil,
          partialReason: v.partialReason,
        });
    } else if (v.funded !== undefined) {
      if (
        !Number.isInteger(+v.funded) ||
        +v.funded < Math.max(1, j.selected.length) ||
        +v.funded > j.qty
      )
        throw Error('Outside funded headcount.');
      update.funded = +v.funded;
    }
    if (role === 'CEO' && j.rejectedPlans?.[update.funded])
      throw Error('Outside funded headcount.');
    validPool(db, j, (j.talentIds || []).slice(0, scenario(update).pool));
    const decision = requestApproval(db, update, v.oppose);
    if (decision.route === 'blocked') throw Error('Check financial policy.');
    update.gate = role === 'CPO' && decision.route === 'ceo' ? 'CEO' : 'Approved';
    if (update.selected.some(pid=>!endorsed(update,pid)))
      throw Error('HM confirmation required for each internal candidate.');
    if (update.gate === 'Approved') {
      if (
        update.costRows &&
        (update.costRows.length < update.funded ||
          update.costRows.slice(0, update.funded).some((r) => !(r.cost > 0)))
      )
        throw Error('Check the budget.');
      if (update.funded > j.selected.length && !update.budget) {
        if (!(j.high > 0 && update.costRows?.[update.funded - 1]?.high > 0))
          throw Error('Check the budget.');
        update.budget = j.high;
        update.approvedLow = j.low;
      }
      if (v.seatIds) {
        if (v.seatIds.length !== update.funded) throw Error('Check remaining positions.');
        Object.assign(update, seatOrder(update, v.seatIds));
      }
      const f = scenario(update);
      const gm = decision.gm;
      const override = role === 'CEO' && (j.recommendation?.opposed ||
        update.funded > (j.recommendation?.count ?? j.funded) ||
        j.status === 'Unbudgeted' || decision.route === 'ceo');
      // The CPO recommendation and the CEO decision have distinct authors.
      update.reason = role === 'CEO' ? '' : update.cpoNote || v.reason?.trim() || v.partialReason?.trim() || '';
      update.finalDecision = {
        count: update.funded,
        actor: v.actor,
        at: Date.now(),
        gm, dm: decision.dm, role,
        override: !!override,
        reason: update.reason,
      };
    }
  }
  if (role === 'CPO' || update.gate === 'Approved') update.rejectedPlans = undefined;
  if (role === 'TA Manager' || update.gate === 'TA Manager') {
    update.holdExtension = undefined;
    update.taDraft = undefined;
    update.taAccepted = undefined;
    if (db.releases) db.releases = db.releases.filter((r) => r.job !== id);
  }
  update.holdUntil =
    ['CPO', 'CEO'].includes(update.gate) && update.selected?.length
      ? role === 'TA Manager'
        ? holdDeadline(db.rules?.holidays, Date.now(), db.rules?.holdDays || 3)
        : j.holdUntil
      : null;
  if (role === 'TA Manager' && update.gate === 'CPO')
    recordPay(db, update, { ...update, gate: 'TA Manager' }, update.high, 'range', v.actor);
  update.history = [...(j.history || []), historyEntry(j, update, role, v.actor, update.reason)];
  if (update.gate === 'Approved') {
    const asked = j.qty;
    const reason = role === 'CEO' ? '' : v.partialReason?.trim() || v.reason?.trim() || j.partialReason || update.cpoNote;
    const destination = v.remainder || j.remainder || 'TA Manager';
    const until = v.deferUntil || j.deferUntil;
    if (update.funded < asked) {
      if (role !== 'CEO' && !reason) throw Error('Reason required');
      if (
        !['Declined', 'Deferred', 'TA Manager', 'Hiring Manager'].includes(destination) ||
        (destination === 'Deferred' && !(until > date()))
      )
        throw Error('Check remaining positions.');
      if (update.funded < (j.minPeople || 1) && !j.deliveryConfirmed) {
        Object.assign(j, role === 'CPO' ? update : {}, {
          finalDecision: undefined,
          gate: 'Hiring Manager',
          reason,
          proposedCount: update.funded,
          conditionalApproval: {
            seatIds: v.seatIds,
            decision: update.finalDecision,
            destination,
            until,
            reason,
            respondBy: holdDeadline(db.rules?.holidays, Date.now(), 2),
          },
          holdUntil: null,
          history: [
            ...(j.history || []),
            { role, actor: v.actor, gate: 'Hiring Manager', time: Date.now(), reason },
          ],
        });
        return j.gate;
      }
      update.originalQty = asked;
    }
    if (j.selected?.length && j.holdUntil && j.holdUntil <= Date.now()) {
      Object.assign(j, {
        gate: 'TA Manager',
        budgetReview: { by: role, at: Date.now(), funded: update.funded },
        reason: 'Hold expired',
        holdUntil: null,
      });
      return j.gate;
    }
    update.policySnapshot = {...policyFor(db,update), floor:limits(db,update,scenario(update)).targetGM,fx:db.rules?.fx};
    update.approvedAt = Date.now();
    update.approvalUntil = date(expiryDays(db,update));
    if (!hasFinancialPolicy(update.policySnapshot)) throw Error('Check financial policy.');
    update.approvalRecord = { at:j.conditionalApproval?.decision?.at || j.deliveryConfirmed?.decisionAt || update.finalDecision?.at || update.approvedAt,
      count:update.funded, kinds:Array.from({length:update.funded},(_,i)=>update.seatPlan?.[i]?.kind ||
        (update.kind==='backfill' && i >= (update.backfillCount ?? update.qty)?'new':update.kind)) };
    update.marketSnapshot = j.marketReference || null;
    // Existing reservations remain on the original request. Never create one here.
    const remaining = update.qty - update.funded;
    const restSeats = update.seatPlan?.slice(update.funded);
    Object.assign(update, seatInfo(update.seatPlan?.slice(0, update.funded)));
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
    if (update.seatPlan)
      update.seatPlan = update.seatPlan.map((s) => ({
        ...s,
        until: date(expiryDays(db,{...update,kind:s.kind})),
      }));
    update.salaryLimit = approvedPayroll(update);
    update.approvalRecord.budget=update.salaryLimit;
    if(j.requestGroup && !j.parent && db.jobs.some(x=>x!==j && !x.parent && x.requestGroup===j.requestGroup))
      update.recruitmentOpen=false;
    if (
      db.rules?.payrollLimit &&
      portfolio({ ...db, jobs: db.jobs.map((row) => (row.id === id ? update : row)) }, date())
        .free < 0
    )
      throw Error('Check the budget.');
    const splitChoices = update.splitChoices;
    delete update.splitChoices;
    update.history[update.history.length - 1] = historyEntry(
      j,
      update,
      role,
      v.actor,
      update.reason,
    );
    if (remaining) update.history.at(-1).partialReason = reason;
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
        policySnapshot: undefined, approvalRecord:undefined,seatExpiry:undefined,extensions:undefined,
        approvalUntil: null,
        finalDecision: null,
        recommendation: null,
        partialReason: undefined,
        remainder: undefined,
        parent: j.id,
        // What was already approved, so the remainder explains itself.
        partial: { approved: update.funded, asked, reason, at: Date.now() },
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
        ...seatInfo(restSeats),
        salaryLimit: null,
        contingency: null,
        deliveryConfirmed: null,
        marketSnapshot: null,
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
        gate: destination,
        deferUntil: destination === 'Deferred' ? until : null,
        originalQty: undefined,
        low: null,
        high: null,
        poolPay: {},
        reason,
        budget: null,
        status: null,
        exceptions: [],
        history: [
          {
            role,
            gate: destination,
            actor: v.actor,
            time: Date.now() + 1,
            reason,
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
    return after.originalQty > after.qty || after.funded < after.qty || after.remainderOf
      ? 'Request partly approved'
      : 'Request approved';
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

export function executiveReview(db, id, action, reason, access, recipient = 'HM') {
  const j = db.jobs.find((x) => x.id === id);
  if (
    !j ||
    !access.can('exception') ||
    !access.includesJob(j) ||
    !access.forJob(j).can('exception') ||
    action !== 'question' ||
    !['HM', 'TAM', 'CPO'].includes(recipient)
  )
    throw Error('Access denied.');
  if (!reason?.trim()) throw Error('Reason required');
  const event = {
    role: 'CEO',
    actor: access.identity,
    gate: j.gate,
    reason: reason.trim(),
    time: Date.now(),
    action,
  };
  event.recipient = recipient;
  event.id = crypto.randomUUID();
  j.history = [...(j.history || []), event];
  j.questions = [...(j.questions || []), { ...event }];
  j.ceoMessage = event;
}

export function extendHold(db, j, days, access, reason) {
  if (
    !access.has('ta_manager') ||
    !access.includesJob(j) ||
    !reason?.trim() ||
    j.holdExtension ||
    !(j.holdUntil > Date.now()) ||
    ![1, 2].includes(days)
  )
    throw Error('Access denied.');
  const until = holdDeadline(db.rules?.holidays, j.holdUntil, days);
  j.holdExtension = { by: access.identity, from: j.holdUntil, until, reason, at: Date.now() };
}
export function decideExtension(j,access,approve,reason,at=Date.now()){
  const pending=j.holdExtension;
  if(!pending || pending.decision || pending.by===access.identity || pending.from!==j.holdUntil ||
    j.holdUntil<=at || !access.includesJob(j) || !access.forJob(j).has('cpo') ||
    !access.forJob(j).can('budget') || !reason?.trim() || typeof approve!=='boolean')
    throw Error('Access denied.');
  pending.decision={approve,reason,at,by:access.identity};
  if(approve) j.holdUntil=pending.until;
  (j.history??=[]).push({role:'CPO',actor:access.identity,gate:j.gate,reason,time:at,action:'hold',approve});
}
