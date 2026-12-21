import { MD_PER_MM, term, fitProfile } from './requests/matching.js';
// Unknown evidence is shown explicitly. It never boosts a shortlist score.
export const rank = fitProfile;
export function ranked(list, j) {
  return list
    .map((p) => ({ ...p, fit: rank(p, j) }))
    .filter((p) => !p.fit.missing.length)
    .sort((a, b) => b.fit.score - a.fit.score || String(a.free || '').localeCompare(b.free || ''));
}
export function normalizedRate(v) {
  if (!+v.monthly) return null;
  const amount =
    (Number(v.monthly) * (v.unit === 'Day' ? +v.daysPerMonth || MD_PER_MM : 1)) /
    (v.currency === 'VND' ? +v.fx : 1);
  if (!Number.isFinite(amount) || amount <= 0) throw Error('Check the budget.');
  return Math.round(amount * 100) / 100;
}
export function financials(j, f) {
  const duration = term(j.billingStart, j.billingEnd) ?? +j.months;
  const costDuration = term(j.due, j.endDate) ?? (+j.allocationMonths || duration);
  const profit = f.profit;
  const revenue = j.contractValue>0 && ['Fixed Price','Dedicated Team','Hybrid'].includes(j.pricingModel) ? +j.contractValue : duration > 0 && f.revenue > 0 ? duration * f.revenue : null;
  const total = costDuration > 0 && f.total > 0 ? costDuration * (f.total + Number(j.projectCost || 0)) + Number(j.oneTimeCost || 0) : null;
  const unit = total && duration > 0 && f.count > 0 ? total / (duration * f.count) : null;
  const up = (value) => Math.ceil(Number((value * 100).toFixed(8))) / 100;
  return {
    duration,
    costDuration,
    total,
    revenue,
    margin: revenue && total ? ((revenue - total) * 100) / revenue : null,
    breakEven: unit ? up(unit) : null,
    target: unit ? up(unit / 0.7) : null,
    result:
      duration && profit != null
        ? duration * profit - (costDuration - duration) * (f.total || 0)
        : null,
    delay:
      f.revenue && +j.delayDays > 0
        ? Math.min(revenue ?? Infinity, (f.revenue * +j.delayDays) / (+j.daysPerMonth || MD_PER_MM))
        : null,
    savings: j.internalCost && j.cost ? (j.cost - j.internalCost) * f.internal : null,
    alternative: j.cost ? j.cost * f.count : null,
  };
}
export function different(j, selected, ids) {
  const differs = (a, b) => a.length !== b.length || a.some((x) => !b.includes(x));
  return (
    !!(j.external || j.hmInternal?.length || j.hmTalent?.length) &&
    (differs(j.hmInternal || [], selected) || differs(j.hmTalent || [], ids))
  );
}
export function historyEntry(before, after, role, actor, reason) {
  const fields = [
    'title',
    'client',
    'skills',
    'grade',
    'qty','requiredPct','minPeople','originalQty',
    'due',
    'months',
    'projectStart',
    'projectEnd',
    'billingStart',
    'billingEnd',
    'endDate',
    'purpose',
    'hmInternal',
    'hmTalent',
    'selected',
    'talentIds',
    'owner',
    'support',
    'low',
    'high',
    'monthly',
    'cost',
    'internalCost',
    'costRows',
    'funded',
    'budget',
    'approvedLow',
    'status',
    'cpoNote',
    'fallback',
    'description',
    'requirements',
    'responsibilities',
    'preferred',
    'benefits',
    'criteria',
    'rounds',
  ];
  const changes = fields
    .filter((k) => JSON.stringify(before[k]) !== JSON.stringify(after[k]))
    .map((key) => ({ key, from: before[key], to: after[key] }));
  const entry={ role, actor, reason,job:before.id,delegatedBy:before.delegate?.by, time: Date.now(), gate: after.gate, changes };
  if(role==='CPO'&&['CEO','Approved'].includes(after.gate))entry.financeNote=after.cpoNote;
  if(role==='TA Manager'&&after.gate==='CPO')entry.reason=after.benchReason;
  return entry;
}
export function progress(db, j, today) {
  const rows = db.candidates.filter((c) => c.job === j.id);
  const assignments = db.people.flatMap((p) => p.assignments || []).filter((a) => a.job === j.id);
  return {
    'Accepted offers': rows.filter((c) => c.stage === 'Offer' && c.offer?.state === 'Accepted')
      .length,
    'Awaiting onboarding': rows.filter(
      (c) => c.stage === 'Hired' && c.onboarding?.status === 'Pending',
    ).length,
    Onboarded: rows.filter((c) => c.onboarding?.status === 'Completed').length,
    'Scheduled allocations': assignments.filter((a) => a.start > today).length,
    'Active allocations': assignments.filter((a) => a.actual!==false && a.start <= today && a.end >= today).length,
    'Confirmed billable': assignments.filter(
      (a) => a.actual!==false && a.start <= today && a.end >= today && (a.billable || a.billing?.start<=today),
    ).length,
  };
}
