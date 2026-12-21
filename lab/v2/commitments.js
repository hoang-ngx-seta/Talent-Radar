import { terms } from './seats.js';
import { plus } from './capacity.js';

export function expiry(j, seat) {
  return j.seatPlan?.[seat - 1]?.until || j.approvalUntil;
}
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
  const total = { base: 0, reserved: 0, conditional: 0, committed: 0, bonus: 0 };
  for (const j of db.jobs) {
    if (!['Approved', 'Paused', 'Cancellation Pending'].includes(j.gate)) continue;
    const live = new Map();
    for (const c of db.candidates) {
      if (c.job !== j.id || c.onboarding?.status === 'Withdrawn') continue;
      const o = c.offer;
      if (!o || !(o.state === 'Accepted' || (o.state === 'Sent' && o.expires >= today))) continue;
      live.set(c.seat || c.id, o.salary);
      total.committed += +o.salary;
      total.bonus += Number(o.bonus || 0);
    }
    for (const k of Object.keys(j.sources || {}).map(Number)) {
      if (j.sources[k] === 'internal' || j.closedSeats?.includes(k) || expiry(j, k) < today)
        continue;
      total.base += Math.max(0, (+terms(j, k).high || 0) - (live.get(k) || 0));
    }
    const back = j.contingency;
    if (back && back.until >= today) total[back.mode] += back.remaining;
  }
  total.used = total.committed + total.base + total.reserved;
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
