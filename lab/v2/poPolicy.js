// C02, C09. Proposals block new commitments but do not overwrite a confirmed decision.
export const contractStates = [
  'Unconfirmed',
  'Negotiating',
  'Pending Signature',
  'Signed',
  'Paused',
  'Lost',
  'Not applicable',
];
export function contractDecision(j, grant, actor, value, confirm = false, reference = '') {
  const pending = j.contractProposal;
  if (
    !actor ||
    !contractStates.includes(value) ||
    (value === 'Not applicable' && !['Internal', 'Strategic'].includes(j.demandType))
  )
    throw Error('Check contract status.');
  if (confirm) {
    if (!(grant.has('cpo') || grant.has('ceo')) || pending?.value !== value || pending.by === actor)
      throw Error('Access denied.');
    const evidence = reference.trim() || pending.reference || j.contractRef?.trim();
    if (['Signed', 'Not applicable'].includes(value) && !evidence)
      throw Error('Contract reference required.');
    if (value === 'Signed') j.contractRef = evidence;
    j.commercialStatus = value;
    j.contractDecision = { ...pending, reference: evidence, confirmedBy: actor, at: Date.now() };
    delete j.contractProposal;
  } else {
    if (!(grant.has('cpo') || grant.has('hiring_manager'))) throw Error('Access denied.');
    j.contractProposal = { value, reference: reference.trim(), by: actor, proposedAt: Date.now() };
  }
  (j.history ??= []).push({
    role: grant.has('cpo') ? 'CPO' : confirm ? 'CEO' : 'Hiring Manager',
    actor,
    time: Date.now(),
    reason: (confirm ? 'Confirmed ' : 'Proposed ') + value,
    gate: j.gate,
  });
}

// C11. Resolve each property independently, keeping the approval snapshot immutable.
export function policyFor(db, j) {
  const r = db.rules || {},
    p = r.policies || {};
  const result = { targetGM: r.margin, targetDM: r.targetDM, minimumGM: r.minimumGM, minimumDM: r.minimumDM, overhead: r.overhead, version: r.version };
  for (const layer of [
    p.company,
    p.business?.[j.pricingModel],
    p.clients?.[j.client],
    p.projects?.[j.project],
    p.exceptions?.[j.id],
  ]) {
    if (!layer || (layer === p.exceptions?.[j.id] && !layer.ceoApproval)) continue;
    for (const key of ['targetGM', 'targetDM', 'minimumGM', 'minimumDM', 'overhead', 'version']) {
      if (layer[key] == null) continue;
      if (typeof layer[key] !== 'number' && (typeof layer[key] !== 'string' || !layer[key].trim()))
        throw Error('Check policy approval.');
      const n = Number(layer[key]);
      if (
        !Number.isFinite(n) ||
        (key !== 'version' && n < result[key] && key !== 'overhead' && !layer.ceoApproval)
      )
        throw Error('Check policy approval.');
      result[key] = n;
    }
  }
  return result;
}
export const hasOverhead = policy => Number.isFinite(policy.overhead) && policy.overhead >= 0;

export function hasFinancialPolicy(policy) {
  return hasOverhead(policy) && ['targetGM','targetDM','minimumGM','minimumDM'].every(k =>
    Number.isFinite(policy[k]) && policy[k] >= 0 && policy[k] < 100) &&
    policy.minimumGM <= policy.targetGM && policy.minimumDM <= policy.targetDM;
}
export function marginStatus(policy, gm, dm) {
  if (!hasFinancialPolicy(policy)) return 'unknown';
  if (!Number.isFinite(gm) || !Number.isFinite(dm)) return 'unknown';
  const metrics = [
    ['GM', gm],
    ['DM', dm],
  ];
  if (metrics.some(([k, n]) => Number.isFinite(n) && n < policy['minimum' + k])) return 'exception';
  return metrics.some(([k, n]) => n < policy['target' + k]) ? 'explain' : 'target';
}
// Each flow supplies its own costs. Missing inputs never qualify for approval.
export function approvalRoute(policy, gm, dm, exception = false) {
  const status = marginStatus(policy, gm, dm);
  if (status === 'unknown') return 'blocked';
  return status === 'target' && !exception ? 'cpo' : 'ceo';
}
export function expiryDays(db, j) {
  const key =
    j.urgent || j.priority === 'Urgent'
      ? 'urgent'
      : j.demandType === 'Backfill' || j.kind === 'backfill'
        ? 'backfill'
        : j.demandType === 'Strategic'
          ? 'strategic'
          : j.commercialStatus === 'Signed'
            ? 'signed'
            : 'pending';
  const days =
    db.rules?.expiryDays?.[key];
  if (!Number.isInteger(days) || days < 1) throw Error('Check approval expiry.');
  return days;
}
export function reminder(until, today) {
  const days = (Date.parse(until) - Date.parse(today)) / 86400000;
  return !Number.isFinite(days) || days > 7 ? [] : days > 3 ? ['HM', 'TAM'] : ['HM', 'TAM', 'CPO'];
}

// C13.2. An exception applies only to the named allocation and confirmed interval.
export function capacityException(db, p, j, start, end, pct, peak) {
  const overlaps = p.assignments.filter((x) => x.start <= end && x.end >= start);
  if (
    overlaps.length &&
    (j?.exclusive ||
      overlaps.some((x) => x.exclusive || db.jobs.find((y) => y.id === x.job)?.exclusive))
  )
    throw Error('Exclusive assignment.');
  if (peak + pct <= 100) return null;
  const managers = [
    j?.requesterId,
    ...overlaps.map((x) => x.managerId || db.jobs.find((y) => y.id === x.job)?.requesterId),
  ];
  const permit = db.capacityApprovals?.find(
    (x) =>
      x.pid === p.id &&
      j &&
      x.job === j.id &&
      x.start <= start &&
      x.until >= end &&
      x.maxPct >= peak + pct &&
      x.reason?.trim() &&
      managers.every((id) => id && id !== x.by && x.confirmed?.includes(id)) &&
      db.directory?.some(
        (u) =>
          u.id === x.by &&
          !u.disabled &&
          (u.roles?.includes('ceo') ||
            (u.roles?.includes('cpo') &&
              j.delegation?.by &&
              j.delegation.until >= end &&
              j.delegation.maxPct >= peak + pct)),
      ),
  );
  if (!permit) throw Error('Capacity exceeds 100%.');
  return permit;
}

export const expenseKeys = ['allowance', 'earlyStart', 'relocation', 'referral', 'agency'];
export function offerExpenses(data) {
  const charges = Object.fromEntries(expenseKeys.map((k) => [k, Number(data[k] || 0)]));
  if (!Object.values(charges).every((x) => Number.isFinite(x) && x >= 0))
    throw Error('Check the budget.');
  return charges;
}
