import {committedOffer,hiringGroups} from './hiringGroups.js';
import { terms } from './seats.js';
import { plus } from './capacity.js';

import { expiry } from './seatDates.js';
export { expiry };
export function approvedPayroll(j) {
  return Object.keys(j.sources || {}).reduce(
    (n, k) =>
      j.sources[k] === 'internal' || j.closedSeats?.includes(+k)
        ? n
        : n + (+terms(j, +k).high || 0),
    0,
  );
}
export function portfolio(db, today) {
  const total = {
    base: 0,
    reserved: 0,
    conditional: 0,
    committed: 0,
    held: 0,
    bonusHeld: 0,
    bonus: 0,
  };
  for (const j of db.jobs) {
    if (!['Approved', 'Paused', 'Cancellation Pending'].includes(j.gate)) continue;
    const live = new Map();
    for (const c of db.candidates) {
      if (c.job !== j.id || c.onboarding?.status === 'Withdrawn') continue;
      const o = c.offer;
      if (
        !o ||
        !(
          o.state === 'Accepted' ||
          (['Sent', 'Approved', 'Counter'].includes(o.state) && o.expires >= today)
        )
      )
        continue;
      const key = c.seat || c.id;
      const accepted = o.state === 'Accepted';
      const amount = Number(accepted ? o.salary : (o.authority?.high ?? o.salary));
      const prior = live.get(key);
      if (prior?.accepted || (!accepted && prior && prior.amount >= amount)) continue;
      live.set(key, {
        accepted,
        amount,
        bonus: Number(accepted ? o.bonus || 0 : (o.authority?.bonus ?? o.bonus ?? 0)),
      });
    }
    for (const x of live.values()) {
      total[x.accepted ? 'committed' : 'held'] += x.amount;
      total[x.accepted ? 'bonus' : 'bonusHeld'] += x.bonus;
    }
    for (const k of Object.keys(j.sources || {}).map(Number)) {
      if (j.sources[k] === 'internal' || j.closedSeats?.includes(k) || expiry(j, k) < today)
        continue;
      total.base += Math.max(0, (+terms(j, k).high || 0) - (live.get(k)?.amount || 0));
    }
    const back = j.contingency;
    if (back && back.until >= today) total[back.mode] += back.remaining;
  }
  total.used = total.committed + total.held + total.base + total.reserved;
  total.free = db.rules?.payrollLimit > 0 ? db.rules.payrollLimit - total.used : null;
  return total;
}
export function contingency(j, form, today) {
  if (!form.reserveMode) return null;
  const mode = form.reserveMode,
    amount = +form.reserveAmount,
    slots = +form.reserveSeats;
  if (
    !['reserved', 'conditional'].includes(mode) ||
    !(amount > 0 && Number.isFinite(amount)) ||
    !Number.isInteger(slots) ||
    slots < 1 ||
    slots > j.selected.length
  )
    throw Error('Check the budget.');
  return {
    mode,
    amount,
    slots,
    remaining: amount,
    until: plus(today, mode === 'reserved' ? 30 : 60),
  };
}
export function fallbackAllowed(j, request, today) {
  const x = j.contingency;
  return (
    !!x &&
    x.slots > 0 &&
    x.remaining >= +request.high &&
    today <= x.until &&
    !(expiry(j, request.seat) < today) &&
    !!request.reason?.trim() &&
    request.from === 'internal' &&
    j.approvedSources.released > 0
  );
}

// C12. Only the reconciled recurring saving of a filled seat may fund another seat.
export function moveSaving(db, access, input, today) {
  const { from, to, reference, reason } = input;
  const source = db.jobs.find((j) => j.id === from.job),
    target = db.jobs.find((j) => j.id === to.job);
  const amount = Number(input.amount);
  if (
    !source ||
    !target ||
    ![source, target].every((j) => j.gate === 'Approved' && access.includesJob(j)) ||
    !reason?.trim() ||
    !reference?.trim() ||
    !Number.isFinite(amount) ||
    amount <= 0
  )
    throw Error('Check the budget.');
  const exec = [source, target].every((j) => access.forJob(j).has('ceo'));
  const mandate = source.delegation;
  if (
    !exec &&
    !(
      [source, target].every((j) => access.forJob(j).has('cpo')) &&
      mandate?.by &&
      mandate.until >= today &&
      mandate.targets?.includes(target.id) &&
      amount + (source.savingsUsed || 0) <= mandate.limit
    )
  )
    throw Error('CEO approval required');
  const c = db.candidates.find(
    (c) =>
      c.job === source.id &&
      c.seat === from.seat &&
      c.offer?.state === 'Accepted' &&
      c.onboarding?.status === 'Completed' &&
      c.handoff?.pm,
  );
  const evidence = db.actuals?.find(
    (r) => r.job === source.id && r.reference === reference && r.day >= c?.onboarding?.completed,
  );
  const current = terms(source, from.seat).high;
  const next = Number(terms(target, to.seat).high) + amount;
  const check = target.financialEvidence?.[to.seat];
  if (
    !c ||
    !evidence ||
    !Number.isFinite(current) ||
    current - amount < c.offer.salary ||
    !Number.isFinite(next) ||
    !target.sources?.[to.seat] ||
    target.sources[to.seat] === 'internal' ||
    target.taken?.includes(to.seat) ||
    target.closedSeats?.includes(to.seat) ||
    expiry(target, to.seat) < today ||
    (source === target && from.seat === to.seat) ||
    db.candidates.some(
      (x) =>
        x.job === target.id && x.seat === to.seat && committedOffer(x,today),
    ) ||
    !check?.reference ||
    check.high !== next ||
    !check.gmPassed ||
    !check.dmPassed ||
    check.version == null ||
    check.version !== target.policySnapshot?.version
  )
    throw Error('Check the budget.');
  (source.raisedCaps ??= {})[from.seat] = current - amount;
  (target.raisedCaps ??= {})[to.seat] = next;
  if (source !== target) {
    if (source.salaryLimit != null) source.salaryLimit -= amount;
    if (target.salaryLimit != null) target.salaryLimit += amount;
  }
  source.savingsUsed = (source.savingsUsed || 0) + amount;
  const event = {
    from,
    to,
    reference,
    amount,
    reason,
    by: access.identity,
    day: today,
    notify: 'CEO',
    assessment: check.reference,
  };
  for (const j of new Set([source, target])) (j.transfers ??= []).push(structuredClone(event));
  return event;
}
export function extendSeat(j, access, seat, until, reason, today) {
  const grant = access.forJob(j);
  const previous = expiry(j, seat);
  if (
    j.gate !== 'Approved' ||
    !access.includesJob(j) ||
    !j.sources?.[seat] ||
    j.taken?.includes(seat) ||
    j.closedSeats?.includes(seat) ||
    !reason?.trim() ||
    !(until > today && until > previous) ||
    !/^\d{4}-\d\d-\d\d$/.test(until) ||
    new Date(until).toISOString().slice(0, 10) !== until ||
    !(
      grant.has('ceo') ||
      (grant.has('cpo') &&
        j.delegation?.by &&
        j.delegation.until >= today &&
        j.delegation.extendUntil >= until)
    )
  )
    throw Error('Check approval expiry.');
  (j.extensions ??= []).push({ by: access.identity, seat, until, previous, reason, day: today });
  (j.seatExpiry ??= {})[seat] = until;
}

// Apply an extension to the remaining quantity under identical terms only.
export function extendApproval(job,access,groupIndex,until,reason,today) {
  const group=hiringGroups(job)[groupIndex];
  const remaining=group?.members.filter(n=>!job.taken?.includes(n));
  if (!remaining?.length || group.closed) throw Error('Check approval expiry.');
  const draft=structuredClone(job);
  for(const n of remaining) extendSeat(draft,access,n,until,reason,today);
  job.extensions=draft.extensions;
  job.seatExpiry=draft.seatExpiry;
}
