import { assign, roster } from './recruiting.js';
import { limits } from './approvalFinance.js';
import { ranked } from './evaluation.js';
import { freeSources, terms } from './seats.js';
import { date, samePerson } from './model.js';
// Monthly amounts in USD. Missing inputs are unknown, never zero revenue.
export const talent = (db, j) =>
  ranked(
    db.candidates.filter(
      (c) =>
        c.stage === 'Pool' &&
        c.consent === 'Granted' &&
        (!c.retainUntil || c.retainUntil >= date()) &&
        j.skills.length &&
        j.skills.every((s) => c.skills?.some((x) => x.toLowerCase() === s.toLowerCase())),
    ),
    j,
  );
export function scenario(j) {
  const count = Number(j.sources ? j.qty : j.funded || j.qty),
    internal = j.selected?.length || 0;
  const outside = Math.max(0, count - internal),
    pool = Math.min(outside, j.talentIds?.length || 0);
  const rate = Number(j.monthly),
    upper = Number(j.budget || j.high),
    lower = Number(j.approvedLow || j.low);
  const active = Object.keys(j.sources || {})
    .map(Number)
    .filter((k) => !j.closedSeats?.includes(k));
  const total = active.length
    ? active.reduce((sum, k) => sum + Number(terms(j, k).cost), 0) || null
    : j.costRows
      ? j.costRows.length >= count && j.costRows.slice(0, count).every((r) => r.cost > 0)
        ? j.costRows.slice(0, count).reduce((s, r) => s + r.cost, 0)
        : null
      : +j.cost > 0
        ? +j.cost * outside + Number(j.internalCost || j.cost) * internal
        : null;
  const cost = total / (active.length || count);
  const revenue = rate > 0 ? rate * count : null;
  const profit = total && revenue ? revenue - total : null;
  const margin = profit == null ? null : (100 * (rate - cost)) / rate;
  return {
    count,
    internal,
    outside,
    pool,
    open: outside - pool,
    lower,
    upper,
    cost,
    total,
    revenue,
    profit,
    margin,
    verdict:
      margin == null
        ? 'Not assessed'
        : margin >= 35
          ? 'Meets target'
          : margin >= 25
            ? 'Review needed'
            : 'Below target',
  };
}
export function reasons(db, j) {
  const f = scenario(j),
    { outside } = f,
    flags = [];
  const projection = limits(db, j, f);
  const margin = projection.margin;
  if ((outside || j.costRows) && margin == null) flags.push('Incomplete term data');
  if (j.envelope > 0 && scenario(j).total > j.envelope) flags.push('Monthly budget exceeded');
  if (j.status === 'Unbudgeted') flags.push('Unbudgeted');
  if (db.rules?.types?.includes(j.demandType)) flags.push('Demand type');
  if (
    (margin != null && margin + 1e-9 < projection.targetGM) ||
    (margin == null &&
      !outside &&
      !j.costRows &&
      f.margin != null &&
      f.margin < Math.max(25, db.rules?.margin || 0))
  )
    flags.push('Below margin target');
  if (j.escalate) flags.push('Requested by CPO');
  return flags;
}
export function proposal(j, v) {
  const funded = Number(v.funded),
    outside = funded > (j.selected?.length || 0);
  return {
    ...j,
    funded,
    costRows: v.costRows,
    targetGM: v.targetGM,
    overhead: v.overhead,
    status: v.status,
    monthly: v.monthly === undefined ? j.monthly : +v.monthly || null,
    approvedLow: outside ? Number(v.approvedLow || j.low) : null,
    budget: outside ? Number(v.budget || j.high) : null,
    cost: +v.cost || null,
    internalCost: outside && j.selected?.length ? +v.internalCost || null : null,
    envelope: +v.envelope || null,
    delayDays: +v.delayDays || 0,
    escalate: !!v.escalate,
    cpoNote: v.cpoNote?.trim() || '',
  };
}
export const band = (j, high, rules) =>
  scenario({
    ...j,
    selected: [],
    internalCost: null,
    high,
    budget: null,
    cost: Number(high) * (1 + Number(rules?.overhead ?? 20) / 100),
  }).verdict;
export function validPool(db, j, ids) {
  if (new Set(ids).size !== ids.length || ids.some((id) => !talent(db, j).some((c) => c.id === id)))
    throw Error('Review the Talent Pool shortlist.');
}

export function sourceCapacity(j) {
  if (!j.workflow || !j.approvedSources) return true;
  if (j.sources) return freeSources(j, 'open').length > 0;
  return j.approvedSources.open > 0 && j.filled < j.qty && !j.talentIds?.length;
}
export function changeSource(db, id, role, v) {
  const j = db.jobs.find((j) => j.id === id);
  if (j?.gate !== 'Approved' || j.amendment || !j.approvedSources || j.qty - j.filled < 1)
    throw Error('Outside funded headcount.');
  const plan = j.approvedSources;
  const request = j.changeSource;
  const from = request?.from || v.from;
  const seat = request?.seat || freeSources(j, from)[0];
  if (
    !v.reject &&
    (!seat ||
      !freeSources(j, from).includes(seat) ||
      db.candidates.some(
        (c) =>
          c.job === id &&
          c.poolOrigin === from &&
          c.seat === seat &&
          !['Pool', 'Rejected', 'Hired'].includes(c.stage),
      ))
  )
    throw Error('Transfer active applications first.');
  if (role === 'TA Manager') {
    if (
      request ||
      !v.reason?.trim() ||
      !(+v.low > 0 && +v.high >= +v.low && Number.isFinite(+v.high)) ||
      !roster(db, j).includes(v.owner)
    )
      throw Error('Check the salary range.');
    const fromPool = j.talentIds?.includes(v.from);
    if (!fromPool && !(v.from === 'internal' && plan.released > 0))
      throw Error('Outside funded headcount.');
    const { margin, total } = scenario(j);
    const covered =
      fromPool &&
      j.fallback &&
      (!j.envelope || total <= j.envelope) &&
      j.monthly > 0 &&
      (100 * (j.monthly - j.cost)) / j.monthly >= Math.max(25, db.rules?.margin || 0) &&
      +v.high <= j.budget &&
      +v.low >= j.approvedLow &&
      margin != null &&
      margin >= Math.max(25, db.rules?.margin || 0) &&
      j.status === 'Budgeted';
    j.changeSource = {
      seat,
      from: v.from,
      low: +v.low,
      high: +v.high,
      owner: v.owner,
      reason: v.reason.trim(),
      gate: covered ? 'Approved' : 'CPO',
    };
  } else {
    if (!request || request.gate !== role || !['CPO', 'CEO'].includes(role))
      throw Error('Access denied.');
    if (v.reject) {
      if (!v.note?.trim()) throw Error('Reason required');
      request.gate = 'Declined';
    } else if (role === 'CPO') {
      if (!(+v.cost >= request.high && Number.isFinite(+v.cost)) || !v.note?.trim())
        throw Error('Check the budget.');
      request.cost = +v.cost;
      request.note = v.note;
      request.gate = 'CEO';
    } else request.gate = 'Approved';
  }
  const current = j.changeSource;
  j.history = [
    ...(j.history || []),
    {
      role,
      gate: current.gate,
      time: Date.now(),
      reason: role === 'TA Manager' ? current.reason : null,
    },
  ];
  if (current.gate === 'Approved') {
    if (current.from === 'internal') {
      if (!plan.released) throw Error('Outside funded headcount.');
      plan.released--;
    } else {
      if (!j.talentIds.includes(current.from)) throw Error('Review the Talent Pool shortlist.');
      j.talentIds = j.talentIds.filter((x) => x !== current.from);
    }
    j.sources[seat] = 'open';
    current.seat = seat;
    plan.open++;
    assign(db, j, current.owner, role);
    j.sourceChanges = [...(j.sourceChanges || []), current];
  }
  if (['Approved', 'Declined'].includes(current.gate)) delete j.changeSource;
}

export function startPool(db, id, origin) {
  const j = db.jobs.find((x) => x.id === id),
    c = db.candidates.find((x) => x.id === origin);
  if (
    j?.gate !== 'Approved' ||
    j.filled >= j.qty ||
    c?.stage !== 'Pool' ||
    c.consent !== 'Granted' ||
    (c.retainUntil && c.retainUntil < date())
  )
    throw Error('Review the Talent Pool shortlist.');
  const seat = freeSources(j, j.talentIds?.includes(origin) ? origin : 'open')[0];
  if (j.changeSource?.from === origin || (j.sources && !seat))
    throw Error('Outside funded headcount.');
  if (
    db.candidates.some(
      (x) =>
        x.job === id &&
        !['Rejected', 'Pool'].includes(x.stage) &&
        (x.poolOrigin === origin || samePerson(x, c)),
    )
  )
    throw Error('Application already exists.');
  const candidate = {
    id: crypto.randomUUID(),
    job: id,
    seat,
    poolOrigin: origin,
    stage: 'New',
    source: 'Talent Pool',
    position: j.title,
    owner: j.owner,
    applied: date(),
    since: date(),
    notes: [],
    events: ['Applied from talent pool'],
  };
  for (const key of [
    'name',
    'skills',
    'levels',
    'email',
    'phone',
    'cv',
    'person',
    'consent',
    'consentLog',
    'retainUntil',
  ])
    if (c[key] != null) candidate[key] = structuredClone(c[key]);
  db.candidates.push(candidate);
  return candidate.id;
}
