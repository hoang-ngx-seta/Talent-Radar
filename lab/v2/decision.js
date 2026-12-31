import {hiringBlocked} from './requestControls.js';
import {restoreHiringPlan} from './hiringLimits.js';
import {projectJob} from './projectScope.js';
import {forecast} from './forecast.js';
import {fallbackAllowed,portfolio,approvedPayroll} from './commitments.js';
import { matchable } from './candidateFlow.js';
import { internalProfiles } from './internalMatch.js';
import { assign, roster } from './recruiting.js';
import { approvalRoute, policyFor } from './poPolicy.js';
import { limits, targetGM } from './approvalFinance.js';
import { rank, ranked } from './evaluation.js';
import { freeSources, terms } from './seats.js';
import { checkOtherOffers, closed, date, samePerson } from './model.js';
// Monthly amounts in USD. Missing inputs are unknown, never zero revenue.
export const talent = (db, j) =>
  ranked(
    db.candidates.filter(
      (c) =>
        c.pool &&
        matchable(c) &&
        j.skills.length &&
        j.skills.every((s) => c.skills?.some((x) => x.toLowerCase() === s.toLowerCase())),
    ),
    j,
  );
// Pool profiles that cover only part of the required skills: shown for review, never picked.
export const nearTalent = (db, j) =>
  db.candidates
    .filter(
      (c) =>
        c.pool &&
        matchable(c) &&
        j.skills.some((s) => c.skills?.some((x) => x.toLowerCase() === s.toLowerCase())) &&
        rank(c, j).missing.length > 0,
    )
    .map((c) => ({ ...c, fit: rank(c, j), partial: true }));
// Everyone worth reading for a request: full matches, people free too late, and people or
// pool profiles that cover only part of the skills. TAM picks from it; approvers read it.
export function shortlist(db, j, staff, pool) {
  const near = internalProfiles(db,j)
    .filter(p => p.match.band !== 'ready' && p.match.required.some(x => x.levelFit > 0))
    .filter(p => p.match.missing.length || p.match.free < p.match.requiredPct)
    .map(p => ({ ...p, partial:true, late: !!p.free && p.free > j.due && p.match.free === 0 }));
  const nearPool = nearTalent(db, j).filter((c) => !pool.some((x) => x.id === c.id));
  return { staff: [...staff, ...near], pool: [...pool, ...nearPool] };
}
export function scenario(j) {
  const count = Number(j.sources ? j.qty : j.funded || j.qty),
    internal = j.selected?.length || 0;
  const outside = Math.max(0, count - internal),
    pool = Math.min(outside, j.talentIds?.length || 0);
  const rate = Number(j.monthly)*(j.requiredPct??100)/100,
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
        : margin >= (j.targetGM??30)
          ? 'Meets target'
          : 'Below target',
  };
}
export function requestApproval(db, j, opposed = false) {
  const f = scenario(j);
  const term = limits(db, j, f);
  const policy = policyFor(db, j);
  const gm = term.margin ?? f.margin;
  // Direct cost covers allocation months. Project and one-off costs are in GM.
  const dm = term.revenue > 0 && term.costDuration > 0 && f.total > 0
    ? 100 * (term.revenue - f.total * term.costDuration) / term.revenue
    : f.margin;
  const exception = (!projectJob(j) && !f.revenue && !j.contractValue) || opposed || j.status !== 'Budgeted' || j.escalate ||
    db.rules?.types?.includes(j.demandType) ||
    (f.revenue > 0 && j.costRows?.slice(0, f.count).some(r => r.cost > f.revenue / f.count));
  return forecast(db,j,policy,exception) ?? { gm, dm, route: approvalRoute(policy, gm, dm, exception) };
}
export function reasons(db, j) {
  const f = scenario(j),
    { outside } = f,
    flags = [];
  const projection = limits(db, j, f);
  // Without a term the monthly margin decides; a missing end date alone never needs the CEO.
  const margin = projection.margin ?? f.margin;
  if ((outside || j.costRows) && margin == null) flags.push('Incomplete term data');
  if (j.status === 'Unbudgeted') flags.push('Unbudgeted');
  if (db.rules?.types?.includes(j.demandType)) flags.push('Demand type');
  if (margin != null && margin < projection.targetGM)
    flags.push('Below margin target');
  if(j.costRows?.slice(0,f.count).some(row=>row.cost>f.revenue/f.count) && f.revenue) flags.push('Negative individual margin');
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
    targetGM:targetGM({rules}),
    cost: Number(high) * (1 + Number(rules?.overhead ?? 20) / 100),
  }).verdict;
export function validPool(db, j, ids) {
  if (new Set(ids).size !== ids.length || ids.some((id) => !talent(db, j).some((c) => c.id === id)))
    throw Error('Review the Talent Pool shortlist.');
}

export function sourceCapacity(j) {
  if (j.quantityPlan) {
    const restored=structuredClone(j);
    restoreHiringPlan(restored);
    return sourceCapacity(restored);
  }
  if (!j.workflow || !j.approvedSources) return true;
  if (j.sources) return freeSources(j, 'open').length > 0;
  return j.approvedSources.open > 0 && j.filled < j.qty && !j.talentIds?.length;
}
// Monthly cost of the replacement hire, and whether its margin is outside CPO authority.
export const sourceCost = (db, change) =>
  Math.round(change.high * (100 + Number(db.rules?.overhead ?? 20))) / 100;
export function sourceDecision(db,j,change,cost){
  const seat=change.seat;
  const plan={...j,escalate:false,sourceChanges:[{...change,cost},...(j.sourceChanges||[])]};
  const result=requestApproval(db,plan,change.opposed);
  if (!Number.isFinite(cost) || cost<=0) return 'blocked';
  const cap=change.alternate ? j.contingency?.remaining : terms(j,seat).high;
  if(result.route==='blocked') return 'blocked';
  return !cap || +change.high>cap ? 'ceo' : result.route;
}
export function sourceNeedsCEO(db, j, cost) {
  const rate = Number(j.monthly)*(j.requiredPct??100)/100;
  const margin = rate > 0 ? (100 * (rate - cost)) / rate : null;
  return margin == null || margin < targetGM(db) || j.status !== 'Budgeted';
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
          !closed(c),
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
    const { margin } = scenario(j);
    const covered =
      fromPool &&
      j.fallback &&
      j.monthly > 0 &&
      (100 * (j.monthly - j.cost)) / j.monthly >= targetGM(db) &&
      +v.high <= j.budget &&
      +v.low >= j.approvedLow &&
      margin != null &&
      margin >= targetGM(db) &&
      j.status === 'Budgeted';
    const alternate=fallbackAllowed(j,{...v,seat},date());
    if(alternate && j.contingency.mode==='conditional'){
      const {free}=portfolio(db,date());
      if(free==null || free<+v.high) throw Error('Check the budget.');
    }
    j.changeSource = {
      seat,
      from: v.from,
      low: +v.low,
      high: +v.high,
      owner: v.owner,
      reason: v.reason.trim(),
      gate: (covered || alternate) && sourceDecision(db,j,{...v,seat,alternate},sourceCost(db,v))==='cpo' ? 'Approved' : 'CPO',alternate,
    };
  } else {
    if (!request || request.gate !== role || !['CPO', 'CEO'].includes(role))
      throw Error('Access denied.');
    if (v.reject && role==='CEO') {
      if (!v.note?.trim()) throw Error('Reason required');
      request.gate = 'Declined';
    } else if (role === 'CPO') {
      const cost = v.cost ? +v.cost : sourceCost(db, request);
      if (!(cost >= request.high && Number.isFinite(cost))) throw Error('Check the budget.');
      request.cost = cost;
      request.note = v.note?.trim() || '';
      request.opposed=!!v.reject;
      const route=sourceDecision(db,j,request,cost);
      if(route==='blocked')throw Error('Check financial policy.');
      request.gate=route==='ceo'?'CEO':'Approved';
      if (request.gate === 'CEO' && !request.note) throw Error('Reason required');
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
      ...(role === 'TA Manager' ? {} : { financeNote: v.note?.trim() || '' }),
    },
  ];
  if (current.gate === 'Approved') {
    if (current.from === 'internal') {
      if (!plan.released) throw Error('Outside funded headcount.');
      plan.released--;
      if(current.alternate){j.contingency.remaining-=current.high;j.contingency.slots--;}
    } else {
      if (!j.talentIds.includes(current.from)) throw Error('Review the Talent Pool shortlist.');
      j.talentIds = j.talentIds.filter((x) => x !== current.from);
    }
    j.sources[seat] = 'open';
    current.seat = seat;
    current.approvedAt = Date.now();
    plan.open++;
    assign(db, j, current.owner, role);
    j.sourceChanges = [...(j.sourceChanges || []), current];
    j.salaryLimit=approvedPayroll(j);
  }
  if (['Approved', 'Declined'].includes(current.gate)) delete j.changeSource;
}

export function startPool(db, id, origin) {
  const j = db.jobs.find((x) => x.id === id),
    c = db.candidates.find((x) => x.id === origin);
  if (
    j?.gate !== 'Approved' || hiringBlocked(j) ||
    j.filled >= j.qty ||
    !c?.pool ||
    !matchable(c)
  )
    throw Error('Review the Talent Pool shortlist.');
  checkOtherOffers(db,c);
  const seat = freeSources(j, j.talentIds?.includes(origin) ? origin : 'open')[0];
  if (j.changeSource?.from === origin || (j.sources && !seat))
    throw Error('Outside funded headcount.');
  if (
    db.candidates.some(
      (x) =>
        x.job === id &&
        !x.pool && !['Rejected', 'Withdrawn', 'OfferDeclined'].includes(x.stage) &&
        (x.poolOrigin === origin || samePerson(x, c)),
    )
  )
    throw Error('Application already exists.');
  const candidate = {
    id: crypto.randomUUID(),
    job: id,
    seat,
    poolOrigin: origin,
    person:c.person || c.id,
    stage: 'Attached',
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
    'consentLog', 'rights',
    'retainUntil',
  ])
    if (c[key] != null) candidate[key] = structuredClone(c[key]);
  db.candidates.push(candidate);
  return candidate.id;
}
