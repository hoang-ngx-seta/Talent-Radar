// Candidate flow rules: simulated AI CV-vs-JD scoring, offer routing, rejection
// destinations, stuck alerts and internal transfers. Pure functions on the sandbox db.
import { date, gap, samePerson, split, openStages } from './model.js';
import { terms } from './seats.js';

export const candidateSources = ['Internal', 'Talent Pool', 'Contacted', 'New candidate'];
export const rejectDestinations = ['Talent Pool', 'Contacted', 'Erase data'];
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
export function scoreFit(c, j) {
  const skills = list(c.skills),
    cv = c.cvText || [c.skills && `Skills: ${skills.join(', ')}`, c.seniority && `Level: ${c.seniority}`, c.years && `Experience: ${c.years} years`, c.languages && `Languages: ${c.languages}`].filter(Boolean).join('\n');
  const required = list(j.skills), preferred = list(j.bonus?.length ? j.bonus : j.preferred || j.niceToHave);
  const items = [];
  const state = r => r >= 1 ? 'match' : r > 0 ? 'partial' : 'missing';
  function skillGroup(key, names, weight) {
    if (!names.length) return [];
    const rows = names.map(skill => {
      const found = skills.find(x => lower(x) === lower(skill));
      const min = Number(key === 'required' ? j.minimum?.[skill] : j.bonusCriteria?.[skill]?.level) || null;
      const level = found && Number(c.levels?.[found]) || null;
      const ratio = !found ? 0 : !min ? 1 : Math.min(1, (level || 0) / min);
      return { skill, min, level, found:!!found, ratio, quote:found ? quote(c.cvText,[skill]) : '' };
    });
    const ratio = rows.reduce((n,x)=>n+x.ratio,0) / rows.length;
    items.push({ key, weight, ratio, state:state(ratio), quote:quote(cv,names), rows,
      detail:rows.filter(x=>x.ratio<1).map(x=>x.skill) });
    return rows;
  }
  const mandatory = skillGroup('required',required,45);
  const extras = skillGroup('preferred',preferred,15);
  const want = levels.indexOf(j.grade || j.seniority),
    got = levels.indexOf(c.seniority);
  if (want >= 0) {
    const r = got < 0 ? 0 : got >= want ? 1 : got === want - 1 ? 0.5 : 0;
    items.push({ key: 'level', confirmed: got >= 0, weight: 20, ratio: r, state: got < 0 ? 'missing' : state(r), quote: quote(cv, [c.seniority, 'level', 'years']), detail: [] });
  }
  if (list(j.languages).length) {
    const langs = list(c.languages);
    const ok = list(j.languages).filter((l) => has(langs, l)).length / list(j.languages).length;
    items.push({ key: 'language', weight: 10, ratio: ok, state: state(ok), quote: quote(cv, list(j.languages)), detail: [] });
  }
  const start = j.startDate || j.due;
  if (start) {
    const r = !c.available ? 0 : c.available <= start ? 1 : days(start, c.available) <= 14 ? 0.5 : 0;
    items.push({ key: 'availability', confirmed: !!c.available, weight: 10, ratio: r, state: c.available ? state(r) : 'missing', quote: c.available ? `${c.available}` : '', detail: [] });
  }
  const total = items.reduce((s, i) => s + i.weight, 0);
  const score = total ? Math.round(items.reduce((s, i) => s + i.weight * i.ratio, 0) * (100 / total)) : 0;
  const matched = mandatory.filter(x=>x.ratio===1).map(x=>x.skill);
  const missing = mandatory.filter(x=>!x.found).map(x=>x.skill);
  const below = [...mandatory,...extras].filter(x=>x.found && x.ratio<1);
  const strengths = [
    ...matched.map((s) => ({ vi: `Có ${s}`, en: `Has ${s}` })),
    ...(got >= want && want >= 0 ? [{ vi: `Cấp bậc ${c.seniority} đạt yêu cầu`, en: `${c.seniority} level meets the request` }] : []),
    ...extras.filter(x=>x.ratio===1).map(({skill:s}) => ({ vi: `Có thêm ${s}`, en: `Also has ${s}` })),
  ].slice(0, 3);
  const gaps = [
    ...below.map(x=>({vi:x.level ? `${x.skill} cần nâng từ mức ${x.level} lên ${x.min}` : `Cần xác minh cấp độ ${x.skill}`,
      en:x.level ? `Improve ${x.skill} from level ${x.level} to ${x.min}` : `Verify ${x.skill} level`})),
    ...(missing.length ? [{ vi: `Cần xác minh — ${missing.join(', ')}`, en: `Verify — ${missing.join(', ')}` }] : []),
    ...(got >= 0 && want >= 0 && got < want ? [{ vi: `Cấp bậc thấp hơn ${j.grade || j.seniority}`, en: `Below ${j.grade || j.seniority}` }] : []),
    ...(start && !c.available ? [{ vi: 'Chưa rõ ngày có thể đi làm', en: 'Start date unknown' }] : []),
  ].slice(0, 3);
  const questions = [
    ...below.map(x=>({vi:`Bạn đã tự xử lý việc gì với ${x.skill}?`,en:`What have you delivered independently using ${x.skill}?`})),
    ...missing.map((s) => ({ vi: `Kể một dự án bạn đã dùng ${s}.`, en: `Describe a project where you used ${s}.` })),
    ...(want >= 0 && got < want ? [{ vi: 'Bạn đã tự dẫn dắt phần việc nào?', en: 'Which work have you led on your own?' }] : []),
    ...(start && !c.available ? [{ vi: 'Khi nào bạn có thể bắt đầu?', en: 'When can you start?' }] : []),
  ].slice(0, 3);
  return { version:2, job: j.id, score, low: score < FIT_THRESHOLD, items, strengths, gaps, questions, at: date() };
}

// Highest salary the CPO approved for this job; offers above it need approval.
export const salaryCeiling = (j) => (Number(j.budget || j.high) > 0 ? Number(j.budget || j.high) : null);
const amount = (v) => Number(String(v ?? '').replace(/[^\d.]/g, '')) || null;
export function salaryCheck(c, j) {
  const want = amount(c.expected),
    cap = salaryCeiling(j);
  return want && cap && want > cap ? { over: true, want, cap } : { over: false, want, cap };
}

export function marginAt(db, j, salary) {
  const rate = Number(j.monthly);
  if (!(rate > 0) || !(salary > 0)) return null;
  const overhead = Number(db.rules?.overhead ?? 20);
  return Math.round(((rate - salary * (1 + overhead / 100)) / rate) * 1000) / 10;
}

// Who must approve an offer: within the approved salary the recruiter sends it,
// above it CPO approves while margin stays at or above 30%, below that CEO approves.
export function offerRoute(db, j, salary, cap = salaryCeiling(j)) {
  const margin = marginAt(db, j, salary);
  if (cap && salary <= cap) return { route: 'recruiter', margin, cap };
  if (margin == null) return { route: 'blocked', margin, cap };
  return { route: margin >= MARGIN_FLOOR ? 'cpo' : 'ceo', margin, cap };
}

// CPO decides an offer above the approved salary while margin holds; otherwise the CEO does.
export const offerNeedsCEO = (o) => (o?.route ? ['ceo', 'blocked'].includes(o.route) : !!o?.overLimit);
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
    if (next.score !== c.fit.score) next.previous = c.fit.score;
    c.fit = next;
  }
}

export function suggestJobs(c, jobs, n = 3) {
  return jobs
    .filter((j) => !['Closed', 'Cancelled', 'Filled'].includes(j.status))
    .map((j) => ({ j, fit: scoreFit(c, j) }))
    .sort((a, b) => b.fit.score - a.fit.score)
    .slice(0, n);
}

export const duplicateOf = (db, v) =>
  (v.email || v.phone) && db.candidates.find((c) => samePerson(c, { ...v, birthday: undefined, name: v.name || '' }));

// Reject with a mandatory reason and destination. Erase drops the personal data.
// outcome: Rejected (company decision), Withdrawn (candidate pulled out) or OfferDeclined.
export function rejectTo(db, id, reason, destination, outcome = 'Rejected') {
  const c = db.candidates.find((x) => x.id === id);
  if (!c) throw Error('This application is no longer open.');
  if (!reason?.trim()) throw Error('Enter a reason.');
  if (!rejectDestinations.includes(destination)) throw Error('Choose where the profile goes.');
  c.rejectedAt = c.stage;
  for (const m of [c, ...(c.previousMeetings || [])])
    if (m.meeting && (!m.status || m.status === 'Scheduled')) m.status = 'Cancelled';
  if (c.stage === 'Paused') c.rejectedAt = c.pausedFrom;
  c.stage = ['Withdrawn', 'OfferDeclined'].includes(outcome) ? outcome : 'Rejected';
  c.rejection = reason.trim();
  c.destination = destination;
  c.since = date();
  c.events.unshift(c.stage);
  if (destination === 'Erase data') {
    for (const k of ['email', 'phone', 'birthday', 'cv', 'cvText', 'contacts', 'expected', 'gender', 'city'])
      delete c[k];
    c.name = '—';
    c.erased = date();
    c.events = ['Data erased'];
    return;
  }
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
    consent: 'Granted',
    pool: true,
    applied: date(),
    since: date(),
    retainUntil: destination === 'Contacted' ? date(183) : c.retainUntil,
    notes: [],
    events: [destination === 'Contacted' ? 'Kept as contacted' : 'Kept in Talent Pool'],
  };
  if (!db.candidates.some((x) => x.pool && personKey(x) === kept.person)) db.candidates.push(kept);
}

// An offer on one job pauses the person's other open applications.
export function pauseSiblings(db, id) {
  const c = db.candidates.find((x) => x.id === id);
  for (const x of applicationsOf(db, c))
    if (x !== c && ['Attached', 'Screening', 'Interview'].includes(x.stage)) {
      x.pausedFrom = x.stage;
      x.pausedBy = c.job;
      x.stage = 'Paused';
      x.events.unshift('Paused for another offer');
    }
}
export function resumeSiblings(db, id) {
  const c = db.candidates.find((x) => x.id === id);
  for (const x of applicationsOf(db, c))
    if (x.stage === 'Paused' && x.pausedBy === c.job) {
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
  if (!c || c.stage !== 'Offer') throw Error('This application is no longer open.');
  resumeSiblings(db, id);
  c.versions ??= [];
  if (c.offer) c.versions.push({ ...c.offer, state: 'Declined', reason: reason || c.offer.reason });
  delete c.offer;
  c.declined = true;
  c.detached = { title: j?.title || c.position, reason: reason || 'Declined offer', at: date(), declined: true };
  for (const k of ['job', 'seat', 'position', 'fit']) delete c[k];
  c.history ??= [{ stage: 'Offer', at: c.since }];
  c.history.push({ stage: 'Interview', at: date(), reason: reason || 'Declined offer' });
  c.stage = 'Interview';
  c.since = date();
  c.events.unshift('Offer declined');
}

// Internal transfer needs both the receiving and releasing PM.
export function confirmTransfer(db, id, side) {
  const c = db.candidates.find((x) => x.id === id),
    j = db.jobs.find((x) => x.id === c?.job);
  if (!c || c.origin !== 'Internal' || !j || j.gate !== 'Approved' || gap(j) < 1)
    throw Error('This application is no longer open.');
  if (!['receiving', 'releasing'].includes(side)) throw Error('Access denied.');
  c.transfer = { ...(c.transfer || {}), [side]: date() };
  c.events.unshift(side === 'receiving' ? 'Receiving PM confirmed' : 'Releasing PM confirmed');
  if (c.transfer.receiving && c.transfer.releasing) {
    j.filled += 1;
    c.stage = 'Hired';
    c.since = date();
    c.onboarding = { start: date(), status: 'Pending' };
    c.handoff = { hr: null, pm: null, finance: null };
    c.events.unshift('Transfer completed');
  }
}

// After hire: HR onboarding, then PM allocation, then Finance billing, in order.
export const handoffSteps = ['hr', 'pm', 'finance'];
// Who signs each step off: recruiting does onboarding, the receiving manager confirms the
// allocation, and the CPO starts billing.
export const handoffOwners = {
  hr: ['ta_manager', 'recruiter'],
  pm: ['hiring_manager'],
  finance: ['cpo'],
};
export function completeHandoff(db, id, step, roles) {
  const c = db.candidates.find((x) => x.id === id);
  if (roles && !handoffOwners[step]?.some((r) => roles.includes(r))) throw Error('Access denied.');
  if (c?.stage !== 'Hired') throw Error('This application is no longer open.');
  c.handoff ??= { hr: null, pm: null, finance: null };
  const i = handoffSteps.indexOf(step);
  if (i < 0 || c.handoff[step] || handoffSteps.slice(0, i).some((k) => !c.handoff[k]))
    throw Error('Finish the previous step first.');
  c.handoff[step] = date();
}

// Applications standing still: recruiter after 5 days, TA Manager after 10.
export function stuck(db, today = date()) {
  return db.candidates
    .filter((c) => openStages.includes(c.stage) && c.since)
    .map((c) => ({ c, days: days(c.since, today) }))
    .filter((x) => x.days > STUCK_RECRUITER)
    .map((x) => ({ ...x, to: x.days > STUCK_TA ? 'TA Manager' : 'Recruiter' }));
}

export const roundNames = (n) => Array.from({ length: Math.min(3, Math.max(1, Number(n) || 1)) }, (_, i) => `Round ${i + 1}`);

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
  if (margin < MARGIN_FLOOR) return 'Over';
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
  const overhead = Number(db.rules?.overhead ?? 20);
  const max = Math.floor((Number(j.monthly) * (1 - MARGIN_FLOOR / 100)) / (1 + overhead / 100));
  j.salaryCeiling = max;
  if (Number(j.budget) > max) j.budget = max;
  if (j.approvedLow && Number(j.approvedLow) > Number(j.budget)) j.approvedLow = j.budget;
  j.rateChange = { at: Date.now(), by: by || '' };
  for (const c of db.candidates.filter((x) => x.job === j.id && x.offer)) {
    const o = c.offer;
    if (!['Draft', 'Returned', 'Approved'].includes(o.state)) continue;
    const { route, margin } = offerRoute(db, j, o.salary, terms(j, c.seat).high || undefined);
    o.margin = margin;
    if (route === 'recruiter') Object.assign(o, { route, state: 'Approved', approver: 'Within approved salary' });
    else {
      o.route = route;
      if (o.state === 'Approved' && o.approver === 'Within approved salary') {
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
