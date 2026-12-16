import { fitProfile } from './requests/matching.js';
// Unknown evidence is shown explicitly. It never boosts a shortlist score.
export function rank(p, j) {
  if (j.matchingVersion === 2) return fitProfile(p, j);
  const skills = new Map(p.skills.map((s) => [s.toLowerCase(), s]));
  const required = j.skills.map((s) => [s, skills.get(s.toLowerCase())]);
  const missing = required
    .filter(([s, k]) => !k || (p.levels?.[k] != null && p.levels[k] < (j.minimum?.[s] || 1)))
    .map(([s]) => s);
  const experience = (s) => Number(j['years' + j.skills.indexOf(s)] || 0);
  const verify = required
    .filter(
      ([s, k]) => k && (p.levels?.[k] == null || (experience(s) > 0 && p.experience?.[k] == null)),
    )
    .map(([s]) => s);
  for (const [s, k] of required)
    if (k && p.experience?.[k] != null && +p.experience[k] < experience(s) && !missing.includes(s))
      missing.push(s);
  const bonus = (j.bonus || []).filter((s) => skills.has(s.toLowerCase()));
  const weight = j.bonus?.length ? 80 : 100;
  const score = Math.round(
    (weight * (required.length - new Set([...missing, ...verify]).size)) /
      Math.max(1, required.length) +
      ((100 - weight) * bonus.length) / Math.max(1, j.bonus?.length || 0),
  );
  return { missing, verify, bonus, score };
}
export function ranked(list, j) {
  return list
    .map((p) => ({ ...p, fit: rank(p, j) }))
    .filter((p) => !p.fit.missing.length)
    .sort((a, b) => b.fit.score - a.fit.score || String(a.free || '').localeCompare(b.free || ''));
}
export function normalizedRate(v) {
  if (!+v.monthly) return null;
  const amount =
    (Number(v.monthly) * (v.unit === 'Day' ? +v.daysPerMonth : 1)) /
    (v.currency === 'VND' ? +v.fx : 1);
  if (!Number.isFinite(amount) || amount <= 0) throw Error('Check the budget.');
  return Math.round(amount * 100) / 100;
}
export function financials(j, f) {
  const duration = +j.months;
  const costDuration = +j.allocationMonths || duration;
  const profit = f.profit;
  const revenue = duration > 0 && f.revenue > 0 ? duration * f.revenue : null;
  const total = costDuration > 0 && f.total > 0 ? costDuration * f.total : null;
  const unit = total && duration > 0 && f.count > 0 ? total / (duration * f.count) : null;
  const up = (value) => Math.ceil(Number((value * 100).toFixed(8))) / 100;
  return {
    total,
    revenue,
    margin: revenue && total ? ((revenue - total) * 100) / revenue : null,
    breakEven: unit ? up(unit) : null,
    target: unit ? up(unit / 0.65) : null,
    result:
      duration && profit != null
        ? duration * profit - (costDuration - duration) * (f.total || 0)
        : null,
    balance: +j.envelope > 0 && f.total ? j.envelope - f.total : null,
    delay:
      f.revenue && +j.delayDays > 0
        ? Math.min(revenue ?? Infinity, (f.revenue * +j.delayDays) / (+j.daysPerMonth || 22))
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
    'qty',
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
    'envelope',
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
  return { role, actor, reason, time: Date.now(), gate: after.gate, changes };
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
    'Active allocations': assignments.filter((a) => a.start <= today && a.end >= today).length,
    'Confirmed billable': assignments.filter(
      (a) => a.start <= today && a.end >= today && a.billable,
    ).length,
  };
}
