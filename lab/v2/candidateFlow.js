import {hiringBlocked} from './requestControls.js';
import {forecast} from './forecast.js';
import {hasOverhead,marginStatus,policyFor,approvalRoute} from './poPolicy.js';
// Candidate flow rules: simulated AI CV-vs-JD scoring, offer routing, rejection
// destinations, stuck alerts and internal transfers. Pure functions on the sandbox db.
import { applyMove, date, samePerson, split, openStages } from './model.js';
import { financials } from './evaluation.js';
import { targetGM } from './approvalFinance.js';
import { terms } from './seats.js';

export const candidateSources = ['Internal', 'Talent Pool', 'Contacted', 'New candidate'];
export const rejectDestinations = ['Talent Pool', 'Contacted', 'Close application'];
export const FIT_THRESHOLD = 70;
export const MARGIN_FLOOR = 30;
export const STUCK_RECRUITER = 5;
export const STUCK_TA = 10;
const levels = ['Intern', 'Fresher', 'Junior', 'Middle', 'Senior', 'Lead', 'Expert'];
const lower = (s) => String(s || '').toLowerCase();
const list = (v) => (Array.isArray(v) ? v : split(String(v || '')));
const has = (skills, s) => skills.some((x) => lower(x) === lower(s));
const days = (from, to = date()) =>
  Math.floor((Date.parse(`${to}T12:00`) - Date.parse(`${from}T12:00`)) / 86400000);

// Quote the CV line that supports a criterion so a reviewer can check the AI.
function quote(cv, words) {
  const lines = String(cv || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  return lines.find((l) => words.some((w) => w && lower(l).includes(lower(w)))) || '';
}

// Simulated AI review of one CV against one JD. Advisory only: it never blocks a move.
// Salary is excluded from the score and reported separately.
export function permitted(c, purpose = 'application') {
  if (!c || c.blacklist || c.suspended || c.erasureReview?.status==='approved' || c.erased || c.consent !== 'Granted' || (c.retainUntil && c.retainUntil < date()))
    return false;
  if (purpose === 'future' && c.origin === 'Contacted') return false;
  if (c.rights) return c.rights[purpose] === true && (purpose === 'application' || !!c.retainUntil);
  return purpose === 'application' || (purpose === 'future' && c.pool && !!c.retainUntil);
}
export const matchable = (c) => c?.rights?.ai!==false && permitted(c, c.pool ? 'future' : 'application');
export const cvWeights=Object.freeze({skills:40,experience:25,level:15,domain:10,language:10});
export function setWeights(db,a,id,input){
  const j=db.jobs.find(j=>j.id===id);
  const values=Object.keys(cvWeights).map(k=>[k,Number(input[k])]);
  if(!j || !a.includesJob(j) || !a.forJob(j).has('ta_manager') || !a.forJob(j).can('ta') ||
     !['TA Manager','Approved'].includes(j.gate) || j.amendment || j.revisionRequest || j.cancelRequest || j.allocationLock || !input.reason?.trim() ||
     values.some(([,n])=>!Number.isFinite(n)||n<0||n>100) ||
     Math.abs(values.reduce((sum,[,n])=>sum+n,0)-100)>1e-8) throw Error('Check weights and permissions.');
  (j.weightHistory??=[]).push({version:j.weightVersion||1,weights:j.cvWeights||{...cvWeights},reason:j.weightReason,by:j.weightOwner});
  j.weightVersion=(j.weightVersion||1)+1;
  j.cvWeights=Object.fromEntries(values);
  j.weightOwner=a.identity;
  j.weightReason=input.reason.trim();
  rescoreJob(db,id);
}

// List, detail and JD picker must use the same current profile and job criteria.
export function profileFit(c, j) {
  const fit = scoreFit(c, j);
  if (!fit || !fit.items.length) return null;
  const prior = c.fit;
  if (j.id && prior?.job === j.id && prior.version === fit.version)
    fit.previous = prior.score !== fit.score ? prior.score : prior.previous;
  return fit;
}

export function scoreFit(c, j) {
  if (!matchable(c)) return null;
  const skills = list(c.skills),
    cv =
      c.cvText ||
      [
        c.skills && `Skills: ${skills.join(', ')}`,
        c.seniority && `Level: ${c.seniority}`,
        c.years && `Experience: ${c.years} years`,
        c.languages && `Languages: ${c.languages}`,
      ]
        .filter(Boolean)
        .join('\n');
  const required = list(j.skills),
    preferred = list(j.bonus?.length ? j.bonus : j.preferred || j.niceToHave);
  const items = [];
  const state = (r) => (r >= 1 ? 'match' : r > 0 ? 'partial' : 'missing');
  function skillGroup(key, names, weight) {
    if (!names.length) return [];
    const rows = names.map((skill) => {
      const found = skills.find((x) => lower(x) === lower(skill));
      const min =
        Number(key === 'required' ? j.minimum?.[skill] : j.bonusCriteria?.[skill]?.level) || null;
      const level = (found && Number(c.levels?.[found])) || null;
      const evidence = c.skillEvidence?.[skill] ?? c.skillEvidence?.[found];
      const ratio = evidence==='Not Met'?0:!found || (min && level == null) ? null : !min ? 1 : Math.min(1, level / min);
      return {
        skill,
        min,
        level,
        failed: evidence === 'Not Met',
        found: !!found,
        ratio,
        quote: found ? quote(c.cvText, [skill]) : '',
      };
    });
    const rated = rows.filter((x) => x.ratio !== null);
    const ratio = rated.length ? rated.reduce((n, x) => n + x.ratio, 0) / rated.length : 0;
    items.push({
      key,
      weight,
      ratio,
      state: rated.length === rows.length ? state(ratio) : 'unverified',
      coverage: rated.length / rows.length,
      quote: quote(cv, names),
      rows,
      detail: rows.filter((x) => x.ratio < 1).map((x) => x.skill),
    });
    return rows;
  }
  const mandatory = skillGroup('required', required, 2);
  const extras = skillGroup('preferred', preferred, 1);
  const want = levels.indexOf(j.grade || j.seniority),
    got = levels.indexOf(c.seniority);
  if (want >= 0) {
    const r = got < 0 ? 0 : got >= want ? 1 : got === want - 1 ? 0.5 : 0;
    items.push({
      key: 'level',
      confirmed: got >= 0,
      weight: 15,
      ratio: r,
      state: got < 0 ? 'missing' : state(r),
      quote: quote(cv, [c.seniority, 'level', 'years']),
      detail: [],
    });
  }
  if (list(j.languages).length) {
    const langs = list(c.languages);
    const ok = list(j.languages).filter((l) => has(langs, l)).length / list(j.languages).length;
    items.push({
      key: 'language',
      weight: 10,
      confirmed:langs.length>0,
      ratio: ok,
      state: state(ok),
      quote: quote(cv, list(j.languages)),
      detail: [],
    });
  }
  const start = j.startDate || j.due;
  const weights={...cvWeights,...j.cvWeights};
  const skillParts=items.filter(i=>i.rows && i.rows.some(r=>r.ratio!=null));
  const parts=skillParts.reduce((sum,i)=>sum+i.weight,0);
  for(const i of items) {
    if(i.rows) i.weight=skillParts.includes(i)?weights.skills*i.weight/parts:0;
    else i.weight=i.confirmed?weights[i.key]:0;
    if(i.confirmed===false) i.ratio=null;
  }
  const years=Number(j.minYears??j.years);
  if(years>0) {
    const confirmed=c.years!=null && c.years!=='' && Number.isFinite(+c.years) && +c.years>=0;
    const ratio=confirmed?Math.min(+c.years/years,1):null;
    items.push({key:'experience',confirmed,weight:confirmed?weights.experience:0,ratio,
      state:confirmed?state(ratio):'unverified',quote:quote(cv,['years']),target:years,actual:c.years});
  }
  if(j.domain) {
    const confirmed=!!c.domain;
    const ratio=confirmed?Number(lower(j.domain)===lower(c.domain)):null;
    items.push({key:'domain',confirmed,weight:confirmed?weights.domain:0,ratio,
      state:confirmed?state(ratio):'unverified',quote:quote(cv,[j.domain]),target:j.domain,actual:c.domain});
  }
  const criteria=items.flatMap(i=>i.rows||[i]);
  const coverage=criteria.length?Math.round(10000*criteria.filter(r=>r.ratio!=null).length/criteria.length)/100:null;
  const total=items.reduce((sum,i)=>sum+i.weight,0);
  const score=total?Math.round(10000*items.reduce((sum,i)=>sum+i.weight*i.ratio,0)/total)/100:null;
  const matched = mandatory.filter((x) => x.ratio === 1).map((x) => x.skill);
  const missing = mandatory.filter((x) => !x.found && !x.failed).map((x) => x.skill);
  const below = [...mandatory, ...extras].filter((x) => x.failed || (x.found && x.ratio < 1));
  const strengths = [
    ...matched.map((s) => ({ vi: `Có ${s}`, en: `Has ${s}` })),
    ...(got >= want && want >= 0
      ? [{ vi: `Cấp bậc ${c.seniority} đạt yêu cầu`, en: `${c.seniority} level meets the request` }]
      : []),
    ...extras
      .filter((x) => x.ratio === 1)
      .map(({ skill: s }) => ({ vi: `Có thêm ${s}`, en: `Also has ${s}` })),
  ].slice(0, 3);
  const gaps = [
    ...below.map((x) => ({
      vi: x.failed ? `Chưa đạt ${x.skill}` : x.level
        ? `${x.skill} cần nâng từ mức ${x.level} lên ${x.min}`
        : `Cần xác minh cấp độ ${x.skill}`,
      en: x.failed ? `Not met: ${x.skill}` : x.level
        ? `Improve ${x.skill} from level ${x.level} to ${x.min}`
        : `Verify ${x.skill} level`,
    })),
    ...(missing.length
      ? [{ vi: `Cần xác minh — ${missing.join(', ')}`, en: `Verify — ${missing.join(', ')}` }]
      : []),
    ...(got >= 0 && want >= 0 && got < want
      ? [
          {
            vi: `Cấp bậc thấp hơn ${j.grade || j.seniority}`,
            en: `Below ${j.grade || j.seniority}`,
          },
        ]
      : []),
    ...(start && !c.available
      ? [{ vi: 'Chưa rõ ngày có thể đi làm', en: 'Start date unknown' }]
      : []),
  ].slice(0, 3);
  const questions = [
    ...below.map((x) => ({
      vi: `Bạn đã tự xử lý việc gì với ${x.skill}?`,
      en: `What have you delivered independently using ${x.skill}?`,
    })),
    ...missing.map((s) => ({
      vi: `Kể một dự án bạn đã dùng ${s}.`,
      en: `Describe a project where you used ${s}.`,
    })),
    ...(want >= 0 && got < want
      ? [{ vi: 'Bạn đã tự dẫn dắt phần việc nào?', en: 'Which work have you led on your own?' }]
      : []),
    ...(start && !c.available
      ? [{ vi: 'Khi nào bạn có thể bắt đầu?', en: 'When can you start?' }]
      : []),
  ].slice(0, 3);
  return {
    version: 3,
    weightVersion:j.weightVersion||1,weights,coverage,
    job: j.id,
    score,
    low: score!=null && score < FIT_THRESHOLD,
    items,
    strengths,
    gaps,
    questions,
    at: date(),
  };
}

// The approved salary ceiling is specific to each seat.
export const salaryCeiling = (j) =>
  Number(j.budget || j.high) > 0 ? Number(j.budget || j.high) : null;
const amount = (v) => Number(String(v ?? '').replace(/[^\d.]/g, '')) || null;
export function salaryCheck(c, j) {
  const want = amount(c.expected),
    cap = salaryCeiling(j);
  return want && cap && want > cap ? { over: true, want, cap } : { over: false, want, cap };
}

export function marginAt(db, j, salary) {
  const rate = (Number(j.monthly) * (j.requiredPct ?? 100)) / 100;
  if (!(rate > 0) || !(salary > 0)) return null;
  const policy = j.policySnapshot || policyFor(db,j);
  if (!hasOverhead(policy)) return null;
  const { overhead } = policy;
  const cost = salary * (1 + overhead / 100);
  const term = financials(j, { count: 1, total: cost, revenue: rate });
  return term.margin ?? (100 * (rate - cost)) / rate;
}

// Uncovered changes require a recommendation before the final decision.
export function offerRoute(db, j, salary, cap = salaryCeiling(j), bonus = 0,charges={},seat=1) {
  const policy=j.policySnapshot || policyFor(db,j);
  if (!hasOverhead(policy))
    return { route: 'blocked', status: 'unknown', margin: null, dm: null, cap };
  const months = financials(j, {}).costDuration || 1;
  const extra=Object.entries(charges).reduce((s,[k,v])=>s+(k==='allowance'?0:v),0);
  // Employer overhead applies to base salary only, as in the project forecast.
  const gross = +salary + ((charges.allowance||0) + (bonus+extra) / months) / (1 + Number(policy.overhead) / 100);
  const margin = marginAt(db, j, gross);
  const rate=Number(j.monthly)*(j.requiredPct??100)/100;
  const directCost=+salary*(1+policy.overhead/100)+(charges.allowance||0);
  const period=financials(j,{count:1,total:directCost,revenue:rate});
  const revenue=period.revenue || rate;
  const direct=directCost*months+bonus+(charges.earlyStart||0)+(charges.relocation||0);
  const dm=revenue>0?100*(revenue-direct)/revenue:null;
  const status=marginStatus(policy,margin,dm);
  const outsideBudget = j.status === 'Unbudgeted' || !cap || salary > cap || bonus > Number(j.bonusLimit || 0) ||
    Object.entries(charges).some(([k,v]) => v > (j.chargeLimits?.[k] ?? 0));
  const plan=forecast(db,j,policy,outsideBudget,{seat,salary,bonus,charges});
  if(plan) return {route:plan.route==='blocked'?'blocked':'cpo',exception:plan.route==='ceo',
    margin:plan.gm,dm:plan.dm,cap,status:plan.route==='blocked'?'unknown':
      plan.gm==null?'budget':marginStatus(policy,plan.gm,plan.dm)};
  const decision = approvalRoute(policy, margin, dm, outsideBudget);
  const exception = decision === 'ceo';
  if (decision === 'blocked') return { route: 'blocked', status, margin, dm, cap, exception };
  if (margin == null && !(j.investmentBudget > 0 || j.contractValue > 0))
    return { route: 'blocked', margin, cap };
  return {
    route: 'cpo', exception, status, dm,
    margin,
    cap,
  };
}

// 05.2. Search whole USD within all approved limits, including one-off costs.
export function permittedCeiling(db,j,c){
  const cap=terms(j,c.seat).high;
  if(!Number.isFinite(+cap) || !(cap>0) || !Number.isSafeInteger(Math.floor(cap)))return null;
  let low=0, high=Math.floor(cap);
  while(low<high){
    const n=low+Math.ceil((high-low)/2);
    const x=offerRoute(db,j,n,cap,c.offer.bonus||0,c.offer.charges,c.seat);
    if(x.route==='cpo' && !x.exception)low=n;
    else high=n-1;
  }
  return low;
}
export function offerReview(db, j, c) {
  const o = c.offer;
  if (!j || o?.state !== 'Draft' || o.route === 'blocked') return o;
  const current = offerRoute(db, j, o.requestedHigh ?? o.salary, terms(j, c.seat).high, o.bonus, o.charges,c.seat);
  return { ...o, ...current };
}

export const offerNeedsCEO = (o) => !!o?.recommendation;
export function approvedUnsigned(j) {
  return j?.gate==='Approved' && !j.contractProposal && !j.pendingAddendum && !j.amendment &&
    ['Pending Signature','Negotiating','Pipeline'].includes(j.commercialStatus) &&
    (!!j.allowUnsigned || (j.approvalRecord?.count>0 && j.salaryLimit>0));
}
export function hasContractEvidence(j) {
  if(approvedUnsigned(j)) return true;
  const proof = j?.contractDecision;
  return !!(proof?.reference?.trim() && proof.value === j.commercialStatus && proof.by &&
    proof.confirmedBy && proof.by !== proof.confirmedBy &&
    ((proof.value === 'Signed' && proof.reference === j.contractRef?.trim()) ||
      (proof.value === 'Not applicable' && ['Internal','Strategic'].includes(j.demandType))));
}
export const pendingContract = (j) =>
  !approvedUnsigned(j) && (!!j?.contractProposal || !['Signed','Not applicable'].includes(j?.commercialStatus));
// Derive the operational status without losing the signed-off offer terms.
export function offerStatus(j, o) {
  if (o?.state !== 'Approved') return o?.state;
  if (j?.commercialStatus === 'Lost') return 'Contract lost';
  if(j.contractProposal || !j.commercialStatus || j.commercialStatus==='Unconfirmed')return 'Pending verification';
  if (pendingContract(j)) return 'Pending contract';
  return hasContractEvidence(j) ? o.state : 'Pending verification';
}
export const rateChangePending = (j) =>
  !!(j?.amendment && (j.amendment.rate || Object.hasOwn(j.amendment.changes || {}, 'monthly')));

export const personKey = (c) => c.person || c.id;
export const applicationsOf = (db, c) =>
  db.candidates.filter((x) => x.id === c.id || personKey(x) === personKey(c) || samePerson(x, c));

// Recompute the AI score for every application on a job and keep the previous value.
export function rescoreJob(db, jobId) {
  const j = db.jobs.find((x) => x.id === jobId);
  if (!j) return;
  for (const c of db.candidates.filter((x) => x.job === jobId && x.fit)) {
    const next = scoreFit(c, j);
    if (!next) {
      delete c.fit;
      continue;
    }
    (c.scoreHistory??=[]).push(c.fit);
    if (next.score !== c.fit.score) next.previous = c.fit.score;
    c.fit = next;
  }
}

export function suggestJobs(c, jobs, n = 3) {
  if (!matchable(c) || c.origin === 'Contacted') return [];
  return jobs
    .filter(
      (j) =>
        (!j.gate || j.gate === 'Approved') && !hiringBlocked(j) && !['Closed', 'Cancelled', 'Filled'].includes(j.status),
    )
    .map((j) => ({ j, fit: scoreFit(c, j) }))
    .sort((a, b) => b.fit.score - a.fit.score)
    .slice(0, n);
}

export const duplicateOf = (db, v) =>
  (v.email || v.phone) &&
  db.candidates.find((c) => samePerson(c, { ...v, birthday: undefined, name: v.name || '' }));

// Reject with a mandatory reason and destination. Deletion is a separate Super Admin review.
// outcome: Rejected (company decision), Withdrawn (candidate pulled out) or OfferDeclined.
export function rejectTo(db, id, reason, destination, outcome = 'Rejected') {
  const c = db.candidates.find((x) => x.id === id);
  if (!c) throw Error('This application is no longer open.');
  if (!reason?.trim()) throw Error('Enter a reason.');
  if (!rejectDestinations.includes(destination)) throw Error('Choose where the profile goes.');
  if (
    destination !== 'Close application' &&
    !permitted(c, destination === 'Contacted' ? 'contact' : 'future')
  )
    throw Error('Consent required for this purpose.');
  if (c.pool || c.offer?.delivery || c.offer?.priorExpires || c.offer?.state==='Counter' || c.stage === 'Hired' || ['Sent', 'Accepted'].includes(c.offer?.state))
    throw Error('Close the offer first.');
  resumeSiblings(db, id);
  c.rejectedAt = c.stage;
  for (const m of [c, ...(c.previousMeetings || [])])
    if (m.meeting && (!m.status || m.status === 'Scheduled')) m.status = 'Cancelled';
  if (c.stage === 'Paused') c.rejectedAt = c.pausedFrom;
  c.stage = ['Withdrawn', 'OfferDeclined'].includes(outcome) ? outcome : 'Rejected';
  c.rejection = reason.trim();
  c.destination = destination;
  c.since = date();
  c.events.unshift(c.stage);
  if (destination === 'Close application') return;
  const kept = {
    id: crypto.randomUUID(),
    person: personKey(c),
    name: c.name,
    email: c.email,
    phone: c.phone,
    skills: c.skills,
    seniority: c.seniority,
    years: c.years,
    languages: c.languages,
    expected: c.expected,
    cv: c.cv,
    source: c.source,
    origin: destination,
    firstContact: c.firstContact,
    consent: c.consent,
    rights: structuredClone(c.rights),
    consentLog: structuredClone(c.consentLog),
    pool: true,
    applied: date(),
    since: date(),
    retainUntil: [date(destination === 'Contacted' ? 183 : 365), c.retainUntil]
      .filter(Boolean)
      .sort()[0],
    notes: [],
    events: [destination === 'Contacted' ? 'Kept as contacted' : 'Kept in Talent Pool'],
  };
  if (!db.candidates.some((x) => x.pool && personKey(x) === kept.person)) db.candidates.push(kept);
}

// An offer on one job pauses the person's other open applications.
export function pauseSiblings(db, id) {
  const c = db.candidates.find((x) => x.id === id);
  for (const x of applicationsOf(db, c))
    if (x !== c && !x.pool && (['Attached', 'Screening', 'Interview'].includes(x.stage) || (x.stage==='Offer' && !x.offer))) {
      x.pausedFrom = x.stage;
      x.pausedBy = c.job;
      x.pauseOffer = c.id;
      x.reviewBy = date(7);
      x.stage = 'Paused';
      x.events.unshift('Paused for another offer');
    }
}
export function resumeSiblings(db, id) {
  const c = db.candidates.find((x) => x.id === id);
  for (const x of applicationsOf(db, c))
    if (x.stage === 'Paused' && x.pausedBy === c.job && (!x.pauseOffer || x.pauseOffer === id)) {
      delete x.pauseOffer;
      delete x.reviewBy;
      x.reconfirm = true;
      x.stage = x.pausedFrom;
      delete x.pausedFrom;
      delete x.pausedBy;
      x.events.unshift('Resumed');
    }
}

// Declined offer: the person goes back to the passed interview stage without a position,
// so another position can make an offer without interviewing again.
export function declineToPool(db, id, reason) {
  const c = db.candidates.find((x) => x.id === id),
    j = db.jobs.find((x) => x.id === c?.job);
  if (!c || c.stage !== 'Offer' || ['Sent', 'Accepted'].includes(c.offer?.state))
    throw Error('This application is no longer open.');
  resumeSiblings(db, id);
  c.versions ??= [];
  if (c.offer) c.versions.push({ ...c.offer, state: 'Declined', reason: reason || c.offer.reason });
  delete c.offer;
  c.declined = true;
  c.detached = {
    job: c.job,
    title: j?.title || c.position,
    reason: reason || 'Declined offer',
    at: date(),
    declined: true,
  };
  for (const k of ['job', 'seat', 'position', 'fit']) delete c[k];
  c.history ??= [{ stage: 'Offer', at: c.since }];
  c.history.push({ stage: 'Interview', at: date(), reason: reason || 'Declined offer' });
  c.stage = 'Interview';
  c.since = date();
  c.events.unshift('Offer declined');
}

// A legacy internal application links to the employee mobility workflow.
export function confirmTransfer(db, id, pid) {
  const c = db.candidates.find((x) => x.id === id);
  if (c?.origin !== 'Internal' || !pid || c.moveId || (c.employeeId && c.employeeId !== pid))
    throw Error('Choose an employee.');
  const employee = db.people.find((p) => p.id === pid);
  if (
    !employee ||
    (c.email &&
      employee.email &&
      employee.email.trim().toLowerCase() !== c.email.trim().toLowerCase())
  )
    throw Error('Choose an employee.');
  const move = applyMove(db, c.job, pid, 'Internal application');
  c.employeeId = pid;
  c.moveId = move.id;
  return move;
}

export const handoffSteps = ['hr', 'pm', 'finance'];
export const handoffOwners = {
  hr: ['ta_manager'],
  pm: ['hiring_manager'],
  finance: ['cpo'],
};
export function commercialDate(db, id, access, day, reason) {
  const c = db.candidates.find((c) => c.id === id);
  const j = db.jobs.find((j) => j.id === c?.job);
  const a = db.people
    .find((p) => p.id === c?.workerId)
    ?.assignments.find((a) => a.job === j?.id && a.seat === c.seat);
  if (
    !access.can('commercial') ||
    !a?.actual ||
    a.billing ||
    !access.includesJob(j) ||
    !reason?.trim() ||
    !(day >= a.actualStart && day <= a.end)
  )
    throw Error('Access denied.');
  a.commercialApproval = { date: day, actor: access.identity, reason, at: Date.now() };
}
export function completeHandoff(db, id, step, roles, actor, day = date()) {
  const c = db.candidates.find((x) => x.id === id);
  const j = db.jobs.find((x) => x.id === c?.job);
  const a = db.people
    .find((p) => p.id === c?.workerId)
    ?.assignments.find((a) => a.job === j?.id && a.seat === c.seat);
  if (
    !a ||
    c.onboarding?.status !== 'Completed' ||
    !actor ||
    !handoffOwners[step]?.some((r) => roles?.includes(r)) ||
    c.handoff?.[step] ||
    !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
    !Number.isFinite(Date.parse(day)) || new Date(day).toISOString().slice(0,10) !== day ||
    day < a.start ||
    day > date() ||
    day > a.end
  )
    throw Error('Access denied.');
  if (step === 'pm' && actor === (j.requesterId || 'hiring_manager')) {
    a.actual = true;
    a.actualStart = day;
    a.confirmedBy = actor;
    a.confirmedPct = a.pct;
  } else if (
    step === 'finance' &&
    a.actual &&
    day >= a.actualStart &&
    (!j.billingStart || day === j.billingStart || a.commercialApproval?.date === day)
  ) {
    a.billing = { start: day, by: actor, reconciled: date() };
  } else throw Error('Check allocation and billing dates.');
  c.handoff[step] = day;
}

// Applications standing still: recruiter after 5 days, TA Manager after 10.
export function stuck(db, today = date()) {
  return db.candidates
    .filter(
      (c) =>
        openStages.includes(c.stage) &&
        c.since &&
        !c.standby &&
        !(c.screen?.follow > today || c.meeting?.slice(0, 10) > today),
    )
    .map((c) => ({ c, days: days(c.since, today) }))
    .filter((x) => x.days > (db.rules?.recruitment?.stage ?? STUCK_RECRUITER))
    .map((x) => ({
      ...x,
      to: x.days > (db.rules?.recruitment?.escalation ?? STUCK_TA) ? 'TA Manager' : 'Recruiter',
    }));
}

export const roundNames = (n) =>
  Array.from({ length: Math.min(3, Math.max(1, Number(n) || 1)) }, (_, i) => `Round ${i + 1}`);

// Three-level pay assessment. TAM and Recruiter see only the level, never the ceiling,
// rate or margin behind it. Within: at or under the approved ceiling. Review: above it
// with margin still at or above 30% (CPO). Over: margin below 30% (CEO).
export const payLevels = ['Within', 'Review', 'Over'];
export const payLevelText = {
  Within: { vi: 'Đạt', en: 'Within limit', tone: 'approved' },
  Review: { vi: 'Cần xem xét', en: 'Needs review', tone: 'pending' },
  Over: { vi: 'Không đạt', en: 'Over limit', tone: 'failed' },
};
export function payLevel(db, j, salary) {
  const pay = Number(salary);
  if (!j || !(pay > 0)) return null;
  const cap = j.gate === 'Approved' ? salaryCeiling(j) : null;
  if (cap && pay <= cap) return 'Within';
  const margin = marginAt(db, j, pay);
  if (margin == null) return null;
  if (margin < targetGM(db)) return 'Over';
  return cap ? 'Review' : 'Within';
}
// The offer form shows the level while the salary is typed; what gets logged (who, when,
// level) is the value that was saved.
export function recordPay(db, target, j, salary, kind, by) {
  const level = payLevel(db, j, salary);
  if (!level) {
    delete target.payCheck?.[kind];
    return null;
  }
  const entry = { kind, level, by: by || '', at: Date.now() };
  target.payCheck = { ...(target.payCheck || {}), [kind]: entry };
  target.payLog = [entry, ...(target.payLog || [])].slice(0, 50);
  return level;
}

// Client rate changed on an approved job: recompute the salary ceiling, re-route offers
// that are not sent yet, and flag the change for the CPO. Sent and accepted offers stay.
export function applyRateChange(db, j, previous, by) {
  if (j.gate !== 'Approved' || !(Number(j.monthly) > 0) || Number(previous) === Number(j.monthly))
    return;
  const policy = j.policySnapshot || policyFor(db,j);
  if (!hasOverhead(policy)) throw Error('Check financial policy.');
  const { overhead } = policy;
  const max = Math.floor((Number(j.monthly) * (1 - targetGM(db) / 100)) / (1 + overhead / 100));
  j.salaryCeiling = max;
  if (Number(j.budget) > max) j.budget = max;
  if (j.approvedLow && Number(j.approvedLow) > Number(j.budget)) j.approvedLow = j.budget;
  j.rateChange = { at: Date.now(), by: by || '' };
  for (const c of db.candidates.filter((x) => x.job === j.id && x.offer)) {
    const o = c.offer;
    if (!['Draft', 'Returned', 'Approved'].includes(o.state)) continue;
    const { route, margin, exception, dm, status } = offerRoute(
      db,
      j,
      o.authority?.high ?? o.requestedHigh ?? o.salary,
      terms(j, c.seat).high || undefined,
      o.bonus || 0,o.charges,c.seat,
    );
    Object.assign(o,{margin,dm,status});
    if (!(o.state==='Approved' && o.authority && route==='cpo' && !exception)) {
      delete o.authority;
      o.exception=exception;
      o.route = route;
      delete o.recommendation;
      if (o.state === 'Approved') {
        o.state = 'Draft';
        // Shown to the approver, so the returning offer explains itself.
        o.recheck = 'rate';
        delete o.approver;
      }
    }
    recordPay(db, c, j, o.salary, 'offer', 'System');
    c.events.unshift('Offer re-checked for new selling rate');
  }
}
