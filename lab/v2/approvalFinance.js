import {policyFor} from './poPolicy.js';
import { financials } from './evaluation.js';

export const targetGM = (db) => Number(db.rules?.margin ?? 30);
const cents = (n) => Math.round(n * 100) / 100;
export function limits(db, j, f) {
  const term = financials(j, f);
  const target = j.policySnapshot?.targetGM ?? j.targetGM ?? policyFor(db,j).targetGM;
  const cap = term.revenue != null && Number.isFinite(target) ? term.revenue * (1 - target / 100) : null;
  const max = cap != null && term.costDuration > 0 ? cap / term.costDuration : null;
  const rate =
    term.total && term.duration > 0 && Number.isFinite(target) && target < 100
      ? term.total / (term.duration * f.count * (1 - target / 100))
      : null;
  return {
    ...term,
    targetGM: target,
    cap,
    max,
    rate: rate == null ? null : Math.ceil(rate * 100 - 1e-7) / 100,
  };
}
// Stable order for partial approvals: committed internal staff, pool, then new hires.
export function lines(j, count) {
  const internal = j.selected || [],
    pool = j.talentIds || [];
  return Array.from({ length: count }, (_, i) =>
    i < internal.length
      ? { type: 'internal', id: internal[i] }
      : i < internal.length + pool.length
        ? { type: 'pool', id: pool[i - internal.length] }
        : { type: 'external', id: String(1 + i - internal.length - pool.length) },
  );
}
export function price(db, j, v) {
  const count = Number(v.funded);
  if (!Number.isInteger(count) || count < 1 || count > j.qty) return {};
  const overhead = Number(policyFor(db,j).overhead);
  const costs = lines(j, count).map(({ id, type }, i) => {
    const entry = v.costRows?.[i];
    const internal = type === 'internal';
    const high = internal
      ? null
      : Number(entry?.high ?? ((type === 'pool' && j.poolPay?.[id]) || v.budget));
    const actual = internal ? db.people.find((p) => p.id === id)?.monthlyCost : null;
    const cost = internal
      ? Number(entry?.cost ?? actual ?? v.internalCost)*(j.requiredPct??100)/100
      : cents(high * (1 + overhead / 100));
    return { cost, high };
  });
  const outside = costs.slice(j.selected?.length || 0);
  const highest = outside.length ? Math.max(...outside.map((x) => x.high)) : null;
  const top = Math.max(...(outside.length ? outside : costs).map((x) => x.cost));
  return {
    costRows: costs,
    overhead,
    targetGM: policyFor(db,j).targetGM,
    budget: highest,
    cost: top,
    internalCost: j.selected?.length ? costs[0].cost : null,
  };
}
