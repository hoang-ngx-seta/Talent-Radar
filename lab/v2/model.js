import {hiringBlocked,lockedRequest} from './requestControls.js';
import {finishCancellations} from './cancellation.js';
import {credited} from './roundCredit.js';
import {projectJob,decisionOwner} from './projectScope.js';
import {hiringLimit, selectApprovedTerms, restoreHiringPlan} from './hiringLimits.js';
import {committedOffer,sendingOffer} from './hiringGroups.js';
import {capacityException,offerExpenses,expenseKeys} from './poPolicy.js';
import { expiry, portfolio } from './commitments.js';
import { pendingInternal } from './workflow.js';
import { workdays } from './requests/matching.js';
import { holdDeadline, capacityWindow, holdsFor, overlaps } from './capacity.js';
import {
  permitted,
  offerNeedsCEO,
  pendingContract,
  hasContractEvidence,
  offerRoute,
  rateChangePending,
  pauseSiblings,
  resumeSiblings,
  recordPay,
  scoreFit,
} from './candidateFlow.js';
import { initSeats, applicationSeats, checkSeat, terms, freeSources } from './seats.js';
export const roles = [
  'CEO',
  'CPO',
  'TA Manager',
  'Recruiter',
  'Hiring Manager',
  'Super Admin',
  'Member',
];
// Pipeline order, then terminal outcomes. Talent Pool is storage (c.pool), not a stage.
export const stages = ['Attached', 'Screening', 'Interview', 'Offer', 'Hired'];
export const outcomes = ['Rejected', 'Withdrawn', 'OfferDeclined'];
export const allStages = [...stages, 'Paused', ...outcomes];
export const openStages = ['Attached', 'Screening', 'Interview', 'Offer'];
export const closed = (c) => !!c.pool || ['Hired', ...outcomes].includes(c.stage);
export const interviewRound = (c) => Math.min(3, (c.previousMeetings?.length || 0) + 1);
// Display key for a stage, with the visible interview round (V1..V3).
export const stageKey = (c) =>
  c.pool ? 'Talent Pool' : c.stage === 'Interview' ? `Interview V${interviewRound(c)}` : c.stage;
import { date } from './seatDates.js';
export { date };
export const fmt = (d) =>
  d
    ? new Date(`${d.slice(0, 10)}T12:00`).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
      })
    : 'No date';
export const dueLabel = (d) => {
  if (!d) return '—';
  const [y, m, day] = d.slice(0, 10).split('-');
  return y === String(new Date().getFullYear()) ? `${day}/${m}` : `${day}/${m}/${y.slice(2)}`;
};
// "Go, go" is one skill: the first spelling typed is the one kept.
export const split = (s) => {
  const seen = new Set();
  return s
    .split(',')
    .map((v) => v.trim())
    .filter((v) => v && !seen.has(v.toLowerCase()) && seen.add(v.toLowerCase()));
};
export function seed() {
  const jobs = [
    ['Aeris', 'Platform Engineer', 'AWS, Kubernetes, Go', 5, 3, 2],
    ['AVIA', 'Product Designer', 'Figma, Research', 3, 5, 1],
    ['Commerce Canal', 'Frontend Engineer', 'React, TypeScript', 6, 9, 3],
    ['Motion Global', 'Data Engineer', 'Python, SQL, AWS', 4, 12, 1],
    ['GridBeyond', 'QA Engineer', 'Playwright, TypeScript', 3, 15, 2],
    ['Iota', 'Delivery Lead', 'Agile, Delivery', 2, 18, 1],
    ['Aeris', 'Backend Engineer', 'Java, Spring', 3, 23, 0, 'CPO'],
    ['AVIA', 'Business Analyst', 'SQL, Research', 2, 27, 0, 'CEO'],
    ['Iota', 'Cloud Architect', 'Azure, Terraform', 2, 30, 1],
    ['Commerce Canal', 'Mobile Engineer', 'Swift, iOS', 2, 39, 1],
  ].map(([client, title, skills, qty, due, filled, gate], i) => ({
    id: `j${i}`,
    createdAt: date(-7 - i * 4),
    client,
    title,
    skills: split(skills),
    qty,
    due: date(due),
    filled,
    gate: gate || 'Approved',
    monthly: 4000,
    ...(gate
      ? {}
      : {
          approvedLow: 1400 + 100 * (i % 4),
          budget: 2000 + 100 * (i % 4),
          approvedAt: Date.now() - 72 * 3600000,
        }),
    owner: i === 8 ? 'TA Manager' : i % 2 ? 'Mai Tran' : 'Linh Pham',
  }));
  const people = [
    ['Quang Le', 'Platform Engineer', 'AWS, Go, Kubernetes'],
    ['Tuan Vu', 'DevOps Engineer', 'AWS, Terraform'],
    ['My Nguyen', 'Product Designer', 'Figma, Research'],
    ['Sofia Chen', 'Frontend Engineer', 'React, TypeScript'],
    ['Minh Do', 'Data Engineer', 'SQL, Python'],
    ['Khoa Phan', 'QA Engineer', 'Playwright, TypeScript'],
    ['Ivy Tran', 'Scrum Master', 'Agile, Delivery'],
    ['Liam Pham', 'Backend Engineer', 'Java, Spring', 'Senior'],
    ['Khanh Ho', 'Cloud Engineer', 'Azure, Terraform'],
    ['Anna Le', 'Developer', 'Swift, iOS'],
    ['Van Bui', 'Product Designer', 'Figma'],
    ['Robin Ha', 'Data Analyst', 'SQL, Research'],
  ].map(([name, title, skills, grade], i) => ({
    id: `p${i}`,
    name,
    title,
    skills: split(skills),
    grade: grade || ['Senior', 'Middle', 'Lead', 'Junior'][i % 4],
    // Sample monthly cost by grade, so an internal pick arrives with its cost filled in.
    assessed: date(-90),
    ...(i === 0 ? { managerId: 'hiring_manager' } : {}),
    monthlyCost: [2900, 2100, 3600, 1400][i % 4],
    experience: Object.fromEntries(split(skills).map((s, k) => [s, Math.max(1, 6 - (i % 4) - k)])),
    load: 0,
    project: '',
    free: date(i < 5 ? 0 : i - 4),
  }));
  for (const j of jobs)
    for (let n = 0; n < j.filled; n++) {
      const i = people.length;
      people.push({
        id: `p${i}`,
        name: [
          'Duy Tran',
          'Chau Vo',
          'Linh Dang',
          'Alex Ho',
          'Huy Lam',
          'Bao Nguyen',
          'Chi Le',
          'Son Tran',
          'Jenny Dao',
          'Viet Ly',
          'Dylan Huynh',
          'Mai Truong',
        ][i - 12],
        title: j.title,
        skills: j.skills,
        load: 100,
        project: j.client,
        job: j.id,
        free: null,
      });
    }
  const names = [
    'Alex Le',
    'Hana Phan',
    'Ben Vu',
    'Elena Tran',
    'Jamie Ho',
    'Linh Vu',
    'Kai Nguyen',
    'Anna Duong',
    'Julio Vandervort',
    'An Nguyen',
    'Chloe Lin',
    'Chris Le',
    'Hai Dang',
    'Emily Do',
    'Tim Vu',
    'Minh Hoang',
    'Dan Tran',
    'Ha Nguyen',
    'Sam Pham',
    'Nhi Phan',
  ];
  const candidates = names.map((name, i) => {
    const job = jobs[[0, 1, 2, 3, 4, 5, 0, 2, 1, 3, 4, 1, 2, 0, 5, 8, 9, 3, 1, 2][i]];
    const stage = [...stages, 'Rejected', 'Pool'][
      [2, 1, 3, 2, 0, 1, 0, 2, 2, 1, 2, 3, 0, 1, 5, 1, 0, 6, 6, 5][i]
    ];
    return {
      id: `c${i}`,
      name,
      ...(i === 17
        ? {
            seniority: 'Middle',
            years: 4,
            levels: { Python: 4, SQL: 3, AWS: 2 },
            experience: { Python: 4, SQL: 3, AWS: 1 },
            available: date(7),
          }
        : {}),
      ...(i === 18 ? { seniority: 'Senior', years: 6 } : {}),
      job: job.id,
      ...(stage === 'Pool' ? { pool: true } : { stage }),
      source: ['Referral', 'LinkedIn', 'Inbound', 'Agency'][i % 4],
      skills: job.skills.slice(0, i % 3 === 0 ? 1 : 3),
      rating: i % 3 === 0 || stage === 'Attached' ? null : 3 + (i % 3),
      applied: date(-i - 3),
      since: date(-i % 6),
      meeting: stage === 'Interview' ? `${date((i % 4) - 1)}T${i % 2 ? '14' : '10'}:30` : '',
      notes: [],
      consent: 'Granted',
      rights: { application: true, future: true, contact: true, share: false },
      retainUntil: date(365),
      events: ['Application received'],
    };
  });
  // The two sample applications at Offer have already passed hiring review.
  for (const c of candidates.filter(c=>c.stage==='Offer')) {
    const j = jobs.find(j=>j.id===c.job);
    c.decisions = [{actor:decisionOwner(j),job:j.id,decision:'Hire',reason:'Demo · Hiring decision'}];
  }
  // Explicit sandbox configuration. Never fill these in when upgrading a tenant.
  for (const job of jobs) job.delegation = { by: 'ceo', to: 'cpo', until: date(90), high: job.high || job.budget };
  const db = upgrade({ jobs, people, candidates, log: [], version: 1, rules: {
    margin: 30, targetDM: 30, minimumGM: 0, minimumDM: 0, overhead: 20,
    expiryDays: { urgent: 14, backfill: 30, strategic: 90, signed: 60, pending: 30 },
  } });
  // Mock historical HM reviews for the two seeded in-flight cases only.
  for(const j of jobs.filter(x=>['j6','j7'].includes(x.id) && x.selected?.length)){
    j.endorsements=Object.fromEntries(j.selected.map(pid=>[pid,{by:j.requesterId,version:j.cardVersion??1,
      reason:'Demo · JD reviewed',accept:true,at:Date.now()-86400000}]));
  }
  // The two sample requests already waiting for review have prior decisions.
  db.decisions = jobs
    .filter((j) => ['j6', 'j7'].includes(j.id))
    .flatMap((j) => {
      const internal = j.selected.length;
      const base = {
        job: j.id,
        project: j.client,
        title: j.title,
        kind: 'request',
        count: j.qty,
        internal,
        pool: 0,
        open: j.qty - internal,
        due: j.due,
      };
      const submitted = {
        ...base,
        id: 'sample-ta-' + j.id,
        role: 'TA Manager',
        actor: 'TA Manager',
        gate: 'CPO',
        time: Date.now() - 86400000,
      };
      return j.gate === 'CEO'
        ? [
            submitted,
            {
              ...base,
              id: 'sample-cpo-' + j.id,
              role: 'CPO',
              actor: 'CPO',
              gate: 'CEO',
              time: Date.now() - 3600000,
              total: j.cost * j.qty,
              revenue: j.monthly * j.qty,
              margin: 100 * (1 - j.cost / j.monthly),
            },
          ]
        : [submitted];
    });
  return db;
}
export function scoped(db, role) {
  const member = role === 'Member',
    hm = role === 'Hiring Manager',
    rec = role === 'Recruiter';
  const onPanel = (c) =>
    [c, ...(c.previousMeetings || [])].some((m) => m.panel?.some((p) => p.user_id === 'p0'));
  const jobs = db.jobs.filter((j) =>
    member
      ? db.candidates.some((c) => c.job === j.id && onPanel(c))
      : hm
        ? j.client === 'Aeris' || db.grants?.[j.client] === 'Granted'
        : rec
          ? j.owner === 'Linh Pham'
          : true,
  );
  const candidates = db.candidates.filter(
    (c) =>
      (c.consent !== 'Pending' || ['TA Manager', 'Recruiter', 'Super Admin'].includes(role)) &&
      // Talent Pool and contacted records are shared, so job scope cannot hide them.
      (jobs.some((j) => j.id === c.job) || (c.pool && !member && !hm)) &&
      (!member || onPanel(c)),
  );
  const people = member
    ? db.people.filter((p) => p.id === 'p0')
    : db.people.filter(
        (p) =>
          !hm ||
          p.project === 'Aeris' ||
          p.assignments?.some((a) => db.grants?.[a.project] === 'Granted') ||
          available(p),
      );
  return {
    jobs: ['CPO', 'CEO'].includes(role)
      ? jobs
      : jobs.map((j) => {
          const safe = { ...j };
          for (const key of ['envelope', 'internalCost', 'inputRate', 'fx', 'amendment'])
            delete safe[key];
          if (safe.history) safe.history = safe.history.map(({ changes, ...entry }) => entry);
          delete safe.monthly;
          delete safe.hmRate;
          delete safe.cpoNote;
          delete safe.changeSource;
          delete safe.sourceChanges;
          delete safe.cost;
          delete safe.exceptions;
          return safe;
        }),
    candidates,
    people: people.filter((p) => !p.inactive),
  };
}
const round = (n) => Math.round(n * 100) / 100;
const forever = '9999-12-31';
export const gap = (j) => Math.max(0, round(j.qty - j.filled));
export const matchedSkills = (p, j) =>
  j.skills.filter((s) =>
    p.skills.some(
      (a) => a.toLowerCase() === s.toLowerCase() && (p.levels?.[a] || 0) >= (j.minimum?.[s] || 0),
    ),
  );
export const loadOn = (p, day) =>
  p.assignments
    ? p.assignments.reduce((sum, a) => sum + (a.start <= day && day <= a.end ? a.pct : 0), 0)
    : p.load;
const after = (day) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + 86400000).toISOString().slice(0, 10);
function sync(p) {
  const latest = p.movements
    ?.filter((m) => m.start <= date() && (!m.released || m.released >= m.start))
    .sort((a, b) => a.start.localeCompare(b.start))
    .at(-1);
  if (latest) {
    p.title = latest.to;
    if (latest.grade) p.grade = latest.grade;
  }
  p.load = loadOn(p, date());
  p.over = p.load > 100;
  const future = p.assignments.filter((a) => a.end >= date());
  p.project = [...new Set(future.map((a) => a.project))].join(', ');
  p.job = future.length === 1 ? future[0].job : null;
  p.start = future.length ? future.map((a) => a.start).sort()[0] : null;
  const end = future
    .map((a) => a.end)
    .sort()
    .at(-1);
  p.free =
    end === forever ? null : [date(), p.ready || date(), end ? after(end) : date()].sort().at(-1);
}
export function upgrade(db) {
  const records = new Map(db.candidates.map(c=>[c.id,c]));
  for (const c of db.candidates) {
    if (!c.cvSource) continue;
    const source = records.get(c.cvSource);
    if (source?.cv?.data && source.person && source.person===c.person && c.cv && !c.erased && !source.erased) {
      c.cv.data=source.cv.data;
      c.cvText=source.cvText;
    }
    delete c.cvSource;
  }
  db.moves ??= [];
  for (const m of db.moves) m.events ??= [];
  db.grants ??= {};
  db.following ??= [];
  for (const j of db.jobs) {
    restoreHiringPlan(j,db);
    j.funded ??= j.qty;
    if (!j.commercialStatus && ['Pipeline', 'Backfill'].includes(j.demandType))
      j.commercialStatus = j.demandType === 'Pipeline' ? 'Pipeline' : 'Unconfirmed';
    if (!Array.isArray(j.support)) delete j.support;
    if (j.gate === 'Approved')
      j.approvedAt ??= j.history?.find((h) => h.gate === 'Approved')?.time || Date.now();
    initSeats(j, db);
    j.criteria ??= j.skills.slice();
    j.cardVersion ??= 1;
    // Existing requests created on behalf of an HM used to appear in both inboxes.
    if (j.gate==='TA Manager' && j.submittedBy && j.requesterId && j.submittedBy!==j.requesterId &&
        j.hmConfirmed===false && !j.reason && projectJob(j)) j.gate='Hiring Manager';
    j.rounds ??= ['Technical'];
  }
  for (const c of db.candidates) migrate(c);
  for (const m of db.moves) {
    if (m.state === 'Rejected') m.state = 'Declined';
    if (m.state === 'PMO review') m.state='Policy review';
    m.status = titleStatus(m.status);
  }
  for (const c of db.candidates) {
    const j = db.jobs.find((j) => j.id === c.job);
    if (!c.owner && j?.owner && openStages.includes(c.stage)) c.owner = j.owner;
    if (j?.sources && c.seat && !closed(c) && !['Sent','Accepted'].includes(c.offer?.state) &&
        !(expiry(j,c.seat) < date()) && !applicationSeats(j, c).includes(c.seat))
      delete c.seat;
    if (j && !c.pool && !c.seat) {
      const seats = j.sources ? applicationSeats(j, c) : openSeats(j);
      c.seat =
        seats.find(
          (k) => !db.candidates.some((x) => x.job === j.id && x.seat === k && !closed(x)),
        ) || seats[0];
    }
    if(!sendingOffer(c) && c.offer?.priorExpires<date() && c.stage==='Offer'){
      c.offer.state='Expired';
      resumeSiblings(db,c.id);
      closeApplication(c,'Rejected','Offer expired');
      c.events.unshift('Offer expired');
    }
    if (!sendingOffer(c) && ['Proposed','Draft', 'Approved', 'Sent','Counter'].includes(c.offer?.state) && c.offer.expires < date()) {
      if(['Sent','Counter'].includes(c.offer.state) && c.stage==='Offer') {
        resumeSiblings(db,c.id);
        closeApplication(c,'Rejected','Offer expired');
      }
      if(c.offer.recall){
        (c.recallHistory??=[]).push({action:'expired',version:c.offer.version,at:date()});
        delete c.offer.recall;
      }
      c.offer.state = 'Expired';
      c.events.unshift('Offer expired');
    }
    if (c.meeting) {
      c.round ??= 'Technical';
      c.criteria ??= j?.criteria.slice() || [];
      c.cardVersion ??= 1;
    }

    if (c.meeting) {
      c.provider ??= 'meet';
      if (c.provider !== 'onsite') c.roomId ??= `sample-${c.id}-${c.meeting}`;
    }
    for (const previous of c.previousMeetings || []) {
      previous.round ??= 'Technical';
      previous.criteria ??= j?.criteria.slice() || [];
      previous.cardVersion ??= 1;
      previous.cards ??= {};
      previous.recommendation ??= null;
      previous.location ??= null;
      previous.panel ??= [];
      if (!previous.panel.length) previous.panel = [{ user_id: 'p2', display_name: 'My Nguyen' }];
      if (previous.provider !== 'onsite') previous.roomId ??= previous.id;
      previous.provider ??= 'meet';
    }
    if (c.meeting && !c.panel?.length)
      c.panel = ['c0', 'c3'].includes(c.id)
        ? [{ user_id: 'p0', display_name: 'Quang Le' }]
        : [{ user_id: 'p2', display_name: 'My Nguyen' }];
  }
  for (const p of db.people) {
    if (!p.assignments) {
      p.ready = p.free || p.start || date();
      p.assignments = p.load
        ? [
            {
              id: `initial-${p.id}`,
              job: p.job,
              project: p.project,
              pct: p.load,
              start: p.start || date(),
              end: forever,
            },
          ]
        : [];
    }
    p.levels ??= Object.fromEntries(p.skills.map((s, i) => [s, Math.max(2, 4 - i)]));
    sync(p);
  }
  for (const j of db.jobs) {
    if (
      !j.workflow &&
      ((j.id === 'j6' && j.gate === 'CPO') || (j.id === 'j7' && j.gate === 'CEO'))
    ) {
      const internal = db.people
        .filter((p) => eligible(p, j))
        .slice(0, 1)
        .map((p) => p.id);
      const ceo = j.gate === 'CEO';
      Object.assign(j, {
        workflow: true,
        requestedBy: 'Hiring Manager',
        demandType: 'Confirmed',
        hmInternal: internal,
        hmRate: j.monthly,
        external: true,
        selected: internal,
        talentIds: [],
        checked: db.people.filter((p) => eligible(p, j)).map((p) => p.id),
        inputRate: j.monthly,
        currency: 'USD',
        unit: 'Month',
        // Seeded finance: CPO request lands near 38% margin, CEO request near 22%.
        low: ceo ? 1800 : 1700,
        high: ceo ? 2350 : 2050,
        budget: ceo ? 2600 : null,
        approvedLow: ceo ? 1800 : null,
        cost: ceo ? 3120 : null,
        status: 'Budgeted',
        exceptions: ceo ? ['Below margin target'] : [],
        cpoNote: ceo ? 'Biên dự kiến dưới 30%, cần CEO duyệt.' : '',
        funded: ceo ? j.qty : 0,
      });
    }
    if (!j.workflow && ['TA Manager', 'CPO', 'CEO'].includes(j.gate)) {
      // Old pending requests without a validated proposal must pass through TA.
      j.workflow = true;
      j.gate = 'TA Manager';
      j.hmInternal ??= [];
      j.hmTalent ??= [];
      j.demandType ??= 'Confirmed';
      j.hmRate ??= j.monthly;
      j.taAccepted = null;
      j.delegate = null;
    }
    if (
      j.workflow &&
      !j.requesterId &&
      (j.requestedBy === 'Hiring Manager' || ['j6', 'j7'].includes(j.id))
    )
      j.requesterId = 'hiring_manager';
    if (
      j.workflow &&
      j.parent &&
      j.gate === 'CPO' &&
      !j.funded &&
      j.history?.some((h) => h.gate === 'Approved')
    ) {
      const parent = db.jobs.find((x) => x.id === j.parent);
      j.hmInternal = (j.hmInternal || []).filter((id) => !parent?.selected?.includes(id));
      j.hmTalent = (j.hmTalent || []).filter((id) => !parent?.talentIds?.includes(id));
      j.history = j.history.slice(j.history.findLastIndex((h) => h.gate === 'Approved') + 1);
    }
    j.chance ??= 75;
    j.monthly ??= null;
    j.minimum ??= {};
  }
  db.version = 2;
  finishCancellations(db);
  return db;
}
export const available = (p) => !!p.free && !p.over;
export const eligible = (p, j, jobs = []) =>
  !p.inactive &&
  (j.due && p.ready && p.assignments
    ? capacityWindow(p, j.due, j.endDate || forever, holdsFor(jobs, p.id, j.id)).free >=
      (j.requiredPct ?? 100)
    : available(p) && (!j.due || p.free <= j.due)) &&
  j.skills.length > 0 &&
  matchedSkills(p, j).length === j.skills.length;
// Augment earlier matches only when their existing seat can still be covered.
export function coverage(jobs, people) {
  const ordered = [...jobs].sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
  const owners = new Map(),
    choices = ordered.map((j) => people.filter((p) => eligible(p, j, jobs)));
  function place(i, seen) {
    for (const p of choices[i]) {
      if (seen.has(p.id)) continue;
      seen.add(p.id);
      const old = owners.get(p.id);
      if (old === undefined || place(old, seen)) {
        owners.set(p.id, i);
        return true;
      }
    }
    return false;
  }
  for (let i = 0; i < ordered.length; i++)
    for (let n = 0; n < Math.floor(gap(ordered[i])); n++) if (!place(i, new Set())) break;
  return ordered.map((j, i) => {
    const options = choices[i].filter((p) => owners.get(p.id) === i);
    return { ...j, options, missing: round(gap(j) - options.length) };
  });
}
export function forecast(jobs) {
  const rows = jobs
    .filter((j) => ['TA Manager', 'CPO', 'CEO', 'Approved'].includes(j.gate) && gap(j) > 0)
    .map((j) => {
      const expected = round(gap(j) * (j.gate === 'Approved' ? 1 : Number(j.chance ?? 100) / 100));
      return {
        ...j,
        expected,
        revenue: j.monthly > 0 ? round(expected * Number(j.monthly)) : null,
      };
    });
  return {
    rows,
    expected: round(rows.reduce((a, j) => a + j.expected, 0)),
    revenue: rows.some((j) => j.revenue == null)
      ? null
      : round(rows.reduce((a, j) => a + j.revenue, 0)),
  };
}
export function book(db, pid, { job, project, pct, start, end, role, work, skills }) {
  const p = db.people.find((p) => p.id === pid),
    j = db.jobs.find((j) => j.id === job);
  if (end === undefined) end = j?.endDate || forever;
  const valid = (v) =>
    /^\d{4}-\d\d-\d\d$/.test(v) &&
    Number.isFinite(Date.parse(v)) &&
    new Date(v).toISOString().slice(0, 10) === v;
  if (
    !p ||
    p.inactive ||
    !Number.isInteger(pct) ||
    pct < 1 ||
    pct > 100 ||
    !valid(start) ||
    !valid(end) ||
    !workdays(start, end) ||
    start < p.ready ||
    (!j && !project?.trim())
  )
    throw Error('Check dates, effort and project.');
  if (job) {
    // Say which rule stopped the allocation, so the person can fix it.
    if (j?.gate !== 'Approved') throw Error('This match is no longer available.');
    if ((j.sources || j.requiredPct) && pct !== (j.requiredPct ?? 100))
      throw Error('Check approved effort.');
    if (
      gap(j) < pct / 100 ||
      (j.sources && !freeSources(j, j.selected?.includes(pid) ? 'internal' : 'open').length)
    )
      throw Error('This position has no opening left for an internal person.');
    if (matchedSkills(p, j).length !== j.skills.length)
      throw Error('This person does not have every required skill.');
    if (j.due && (start > (j.due < date() ? date() : j.due) || end < j.due))
      throw Error('The allocation must start by the date the position needs someone.');
    if (j.endDate && end > j.endDate) throw Error('The allocation ends after the position does.');
  }
  const window = capacityWindow(p, start, end, holdsFor(db.jobs, pid, job));
  if (window.free < pct && window.segments.some((x) => x.held))
    throw Error('This match is no longer available.');
  const permit=capacityException(db,p,j,start,end,pct,window.peak);
  const id = crypto.randomUUID();
  const used = (skills || j?.skills || []).filter((s) => p.skills.includes(s));
  p.assignments.push({
    id,
    bookedAt: date(),
    job,
    project: j?.client || project.trim(),
    ...(permit?{capacityApproval:permit.id}:{}),
    pct,
    start,
    end,
    role: role || j?.title || p.title,
    work: work || j?.responsibilities || '',
    skillLevels: Object.fromEntries(used.map((s) => [s, p.levels?.[s] ?? null])),
  });
  if (j) {
    const before = Math.ceil(gap(j));
    const seats = j.sources
      ? freeSources(j, j.selected?.includes(pid) ? 'internal' : 'open')
      : openSeats(j);
    const seat = seats.find((k) => !locked(db, j, k) && !(expiry(j, k) < date()));
    if (!seat) {
      p.assignments.pop();
      throw Error('Headcount committed to an offer.');
    }
    j.filled = round(j.filled + (j.sources || j.requiredPct ? 1 : pct / 100));
    if (before > Math.ceil(gap(j))) {
      p.assignments.at(-1).seat = seat;
      settle(db, j, seat);
    }
  }
  sync(p);
  return id;
}
// Split only ordinary project assignments. Funded seats retain their business workflow.
export function reviseMonth(db, pid, id, month, pct) {
  const p = db.people.find((person) => person.id === pid);
  const a = p?.assignments.find((row) => row.id === id);
  if (
    !a ||
    a.job ||
    !/^\d{4}-(0[1-9]|1[012])$/.test(month) ||
    !Number.isInteger(pct) ||
    pct < 0 ||
    pct > 100
  )
    throw Error('Check dates, effort and project.');
  const start = [month + '-01', date(), a.start].sort().at(-1);
  const end = [
    new Date(Date.UTC(+month.slice(0, 4), +month.slice(5), 0)).toISOString().slice(0, 10),
    a.end,
  ].sort()[0];
  if (!workdays(start, end)) throw Error('Check dates, effort and project.');
  if (pct === a.pct) return;
  const others = p.assignments.filter((row) => row !== a);
  const capacity = capacityWindow(
    { ...p, assignments: others },
    start,
    end,
    holdsFor(db.jobs, pid),
  );
  if (pct > capacity.free) throw Error('Capacity exceeds 100%.');
  const shift = (day, n) => new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10);
  const parts = [];
  if (a.start < start) parts.push({ ...a, end: shift(start, -1) });
  if (pct) parts.push({ ...a, start, end, pct });
  if (a.end > end) parts.push({ ...a, start: shift(end, 1) });
  p.assignments = [
    ...others,
    ...parts
      .filter((part) => workdays(part.start, part.end))
      .map((part, i) => (i ? { ...part, id: crypto.randomUUID() } : part)),
  ];
  sync(p);
}
export function release(db, pid, id, reason = '', actor = 'Hiring Manager') {
  const p = db.people.find((x) => x.id === pid),
    a = p?.assignments.find((x) => x.id === id);
  if (!a || a.end < date()) throw Error('This match is no longer available.');
  const archived = { ...a, released: date(), actor, reason: reason.trim() };
  const j = db.jobs.find((x) => x.id === a.job);
  if (j) {
    const before = Math.ceil(gap(j));
    j.filled = Math.max(0, round(j.filled - (j.sources || j.requiredPct ? 1 : a.pct / 100)));
    if (j.approvedSources && j.selected?.includes(pid) && a.pct === (j.requiredPct ?? 100)) {
      j.approvedSources.internal = Math.max(0, j.approvedSources.internal - 1);
      j.approvedSources.released++;
      j.selected = j.selected.filter((x) => x !== pid);
    }
    // Fractional bookings jointly hold a seat, regardless of release order.
    if (a.pct === (j.requiredPct ?? 100)) j.taken = j.taken?.filter((k) => k !== a.seat);
    else {
      const parts = db.people
        .flatMap((person) => person.assignments)
        .filter((x) => x.job === j.id && x.pct < 100);
      if (Math.ceil(gap(j)) > before) {
        const holder = a.seat ? a : parts.find((x) => x.seat);
        if (holder) {
          j.taken = j.taken?.filter((k) => k !== holder.seat);
          delete holder.seat;
        }
      } else if (a.seat) {
        const next = parts.find((x) => !x.seat);
        if (next) next.seat = a.seat;
      }
    }
    const move = db.moves?.find((m) => m.assignment === id);
    if (move) {
      move.state = 'Released';
      move.history.push({ role: actor, action: 'Released', at: date() });
      const movement = p.movements?.find((m) => m.move === move.id);
      if (movement) movement.released = date();
    }
  }
  (p.allocationHistory ??= []).unshift(archived);
  p.assignments = p.assignments.filter((x) => x.id !== id);
  sync(p);
}
export function allocate(db, jid, pid) {
  const j = db.jobs.find((x) => x.id === jid),
    p = db.people.find((x) => x.id === pid);
  if (!j || !p || !eligible(p, j)) throw Error('This match is no longer available.');
  book(db, pid, {
    job: jid,
    pct: j.requiredPct ?? 100,
    start: [date(), j.due || p.free].sort().at(-1),
    end: j.endDate || forever,
  });
}
export function locked(db, j, seat, except) {
  return db.candidates.some(
    (c) =>
      c.job === j.id &&
      c.id !== except &&
      (committedOffer(c)||sendingOffer(c)) &&
      (c.seat == null || c.seat === seat),
  );
}
export const heldSeats = (db, j, except) => hiringLimit(db,j,except).committed;
export const canOffer = (db, j, except) => !!j && hiringLimit(db,j,except).sendable > 0;
// A position is optional until the offer. Screening and interviews run without one.
export function checkOtherOffers(db, c, legacy = false) {
  if (
    db.candidates.some(
      (x) =>
        x.id !== c.id &&
        samePerson(c, x) &&
        !x.pool &&
        ((x.stage === 'Offer' && (!legacy || x.offer)) ||
          (x.stage === 'Hired' && x.onboarding?.status !== 'Withdrawn')),
    )
  )
    throw Error('Headcount or person already committed.');
}

// Copy profile data only. Interviews, scores, offers and history belong to one application.
export function addApplication(db, id, jobId) {
  const c = db.candidates.find((x) => x.id === id);
  const job = db.jobs.find((j) => j.id === jobId);
  if (
    !c?.job ||
    c.pool ||
    c.standby ||
    c.reconfirm ||
    !permitted(c) ||
    !['Attached', 'Screening', 'Interview'].includes(c.stage) ||
    job?.gate !== 'Approved' || hiringBlocked(job) ||
    !gap(job)
  )
    throw Error('This application is no longer open.');
  checkOtherOffers(db, c);
  if (db.candidates.some((x) => x.job === jobId && !closed(x) && (samePerson(c, x) || x === c)))
    throw Error('Application already exists.');
  const keys = [
    'name',
    'email',
    'phone',
    'contacts',
    'cv',
    'cvText',
    'levels',
    'domain',
    'skillEvidence',
    'skills',
    'languages',
    'seniority',
    'years',
    'birthday',
    'city',
    'region',
    'available',
    'source',
    'origin',
    'expected',
    'referrer',
    'finder',
    'createdBy',
    'sourcedAt',
    'firstContact',
    'consent',
    'rights',
    'consentLog',
    'retainUntil',
    'poolOrigin',
  ];
  const profile = Object.fromEntries(keys.filter((k) => Object.hasOwn(c, k)).map((k) => [k, c[k]]));
  const row = {
    ...structuredClone(profile),
    person: c.person || c.id,
    id: crypto.randomUUID(),
    owner: job.owner,
    stage: 'Attached',
    applied: date(),
    since: date(),
    notes: [],
    events: ['Application received'],
    rating: null,
  };
  c.person = row.person;
  db.candidates.push(row);
  attachJob(db, row.id, jobId);
  return row;
}
export function attachJob(db, id, jobId) {
  const c = db.candidates.find((x) => x.id === id);
  if (
    !c ||
    c.pool ||
    c.standby ||
    c.reconfirm ||
    !permitted(c) ||
    !['Attached', 'Screening', 'Interview'].includes(c.stage)
  )
    throw Error('This application is no longer open.');
  checkOtherOffers(db,c);
  if (jobId && jobId === c.job) return;
  const priorJob = c.job || c.detached?.job || c.previousJob;
  if (!jobId) {
    if (priorJob) c.previousJob = priorJob;
    for (const k of ['job', 'seat', 'position', 'fit']) delete c[k];
    c.events.unshift('Position removed');
    return;
  }
  const j = db.jobs.find((x) => x.id === jobId);
  if (!j || j.gate!=='Approved' || !gap(j) || hiringBlocked(j)) throw Error('Choose a position.');
  if (
    db.candidates.some(
      (x) => x.id !== c.id && x.job === j.id && !x.pool && !closed(x) && samePerson(c, x),
    )
  )
    throw Error('Application already exists.');
  if (priorJob && priorJob !== j.id) {
    const reviewed = c.meeting || c.previousMeetings?.length || c.decisions?.length ||
      Object.keys(c.cards || {}).length || c.customerApproval;
    if (reviewed) {
      c.requiresJobDecision = true;
      (c.jobReviews ??= []).push({
        from: priorJob, to: j.id, at: date(), hadCustomerApproval: !!c.customerApproval,
      });
      delete c.customerApproval;
    }
  }
  delete c.previousJob;
  c.owner = j.owner;
  c.job = j.id;
  c.position = j.title;
  delete c.seat;
  if (j.sources) c.seat = applicationSeats(j, c)[0];
  delete c.detached;
  if (j.skills?.length) c.fit = scoreFit(c, j);
  else delete c.fit;
  c.events.unshift('Position chosen');
}
// The position closed or filled up: the person keeps their stage and waits for another one.
function detach(db, c, j, reason) {
  if (c.stage==='Offer') resumeSiblings(db,c.id);
  if (c.job) c.previousJob = c.job;
  if (closed(c)) return;
  // A detached sibling must remain paused until its own offer lock is released.
  if (c.stage === 'Paused' && !c.pauseOffer) {
    c.stage = c.pausedFrom;
    delete c.pausedFrom;
    delete c.pausedBy;
  }
  if (c.stage === 'Offer') {
    if (c.offer) {
      c.versions ??= [];
      c.versions.push({ ...c.offer, state: 'Cancelled' });
      delete c.offer;
    }
    c.history ??= [{ stage: c.stage, at: c.since }];
    c.history.push({ stage: 'Interview', at: date() });
    c.stage = 'Interview';
    c.since = date();
  }
  c.detached = { job: j.id, title: j.title, reason, at: date() };
  for (const k of ['job', 'seat', 'position', 'fit']) delete c[k];
  c.events.unshift(reason);
}
export function advance(db, id, stage, data = {}) {
  const c = db.candidates.find((x) => x.id === id),
    j = db.jobs.find((x) => x.id === c?.job);
  if (c?.reconfirm && stage !== 'Rejected') throw Error('Confirm continued interest');
  if (c?.standby || c?.stage === 'Paused') throw Error('Paused for another offer.');
  if (!c || c.pool || !openStages.includes(c.stage))
    throw Error('This application is no longer open.');
  const at = stages.indexOf(c.stage);
  // One step back is allowed with a reason; an offer already sent has to be closed first.
  if (at > 0 && stage === stages[at - 1]) {
    if (!data.reason?.trim()) throw Error('Enter a reason.');
    if (sendingOffer(c) || committedOffer(c) || ['Sent', 'Accepted'].includes(c.offer?.state)) throw Error('Close the offer first.');
    if (c.stage === 'Offer') {
      if (c.offer) {
        c.versions ??= [];
        c.versions.push({ ...c.offer, state: 'Cancelled' });
        delete c.offer;
      }
      resumeSiblings(db, c.id);
    }
    c.history ??= [{ stage: c.stage, at: c.since }];
    c.history.push({ stage, at: date(), reason: data.reason.trim() });
    c.stage = stage;
    c.since = date();
    c.events.unshift(`Moved back to ${stage}`);
    return;
  }
  if (stage !== 'Rejected' && stages[at + 1] !== stage)
    throw Error('This application is no longer open.');
  if (['Screening', 'Interview'].includes(stage) && !permitted(c) && c.origin !== 'Internal')
    throw Error('Consent required before screening.');
  if (stage === 'Offer') {
    if(j?.cancelRequest || j?.amendment) throw Error('Review pending.');
    if (!j) throw Error('Choose a position before the offer.');
    if (c.origin === 'Internal' || !permitted(c) || c.reconfirm || c.reviewVersion)
      throw Error('Check application eligibility.');
    if (!canOffer(db, j, c.id)) throw Error('Approved headcount already committed.');
    if (!readyForOffer(c, j)) throw Error('Complete all interview scorecards first.');
    checkOtherOffers(db,c);
  }
  if (stage === 'Rejected') {
    if (sendingOffer(c) || committedOffer(c) || ['Sent', 'Accepted'].includes(c.offer?.state)) throw Error('Close the offer first.');
    c.rejectedAt = c.stage;
    for (const m of [c, ...(c.previousMeetings || [])])
      if (m.meeting && (!m.status || m.status === 'Scheduled')) m.status = 'Cancelled';
  }
  if (stage === 'Hired') {
    if (!j || !['Approved', 'Paused', 'Cancellation Pending'].includes(j.gate) || gap(j) < 1)
      throw Error('This application is no longer open.');
    checkSeat(j, c);
    if (c.offer?.checks && !['Passed', 'Waived'].includes(c.offer.check))
      throw Error('Checks pending');
    if (c.offer?.state !== 'Accepted') throw Error('An offer is required.');
    j.filled = round(j.filled + 1);
    settle(db, j, c.seat, c.id);
    c.onboarding = { start: c.offer.start, status: 'Pending' };
    for(const other of db.candidates) {
      if(other.pauseOffer!==id || other.stage!=='Paused') continue;
      cancelBookings(other);
      other.stage='Withdrawn';
      other.rejectedAt=other.pausedFrom;
      other.since=date();
      other.rejection='Hired for another Job';
      other.events.unshift(other.rejection);
      other.closedByHire=id;
      delete other.pauseOffer;
    }
  }
  if (stage === 'Rejected') resumeSiblings(db, c.id);
  c.history ??= [{ stage: c.stage, at: c.since }];
  c.history.push({ stage, at: date() });
  c.stage = stage;
  c.since = date();
  c.events.unshift(`Moved to ${stage}`);
}
// Entering the offer stage always names the position and the amount in one step.
export function startOffer(db, id, data, role) {
  // Validate against an isolated copy before applying changes to the original row references.
  createOffer(structuredClone(db),id,data,role);
  createOffer(db,id,data,role);
}
function createOffer(db, id, data, role) {
  const c = db.candidates.find((x) => x.id === id);
  if (!c) throw Error('This application is no longer open.');
  if (!(Number(data.salary) > 0)) throw Error('Enter the offer amount.');
  if(c.job && data.job && data.job!==c.job) throw Error('Choose a position before the offer.');
  if (data.job && data.job !== c.job) attachJob(db, id, data.job);
  if (!c.job) throw Error('Choose a position before the offer.');
  if(data.approvalGroup){
    const job=db.jobs.find(j=>j.id===c.job);
    const group=hiringLimit(db,job,id).groups.find(g=>g.members.includes(+data.approvalGroup));
    const source=job.talentIds?.includes(c.poolOrigin)?c.poolOrigin:'open';
    if(!group?.available.length || group.source!==source) throw Error('Outside funded headcount.');
    c.seat=group.available[0];
  }
  advance(db, id, 'Offer');
  offerDecision(db, id, role==='Recruiter' ? 'Proposed' : 'Draft', data, role);
}
export const onboardingTasks = {
  documents: 'Documents verified',
  equipment: 'Equipment delivered',
  access: 'Access confirmed',
  workspace: 'Workspace and badge ready',
  orientation: 'Project and mentor introduced',
};
export function finishOnboarding(db, id, tasks) {
  const c = db.candidates.find((x) => x.id === id),
    j = db.jobs.find((x) => x.id === c?.job);
  if (
    !j ||
    c.stage !== 'Hired' ||
    c.onboarding?.status !== 'Pending' ||
    db.people.some((p) => p.id === `hire-${id}`) ||
    !c.onboarding.start ||
    (j.endDate && c.onboarding.start > j.endDate) ||
    c.onboarding.start > date() ||
    c.onboarding.noShow || c.resolution?.withdrawal ||
    !tasks.documents ||
    c.origin === 'Internal' ||
    db.people.some((p) => !p.inactive && samePerson(c, p))
  )
    throw Error('Verify documents and arrival on or after the start date.');
  c.onboarding = { ...c.onboarding, ...tasks, status: 'Completed', completed: date() };
  c.handoff = { hr: date(), pm: null, finance: null };
  c.onboarding.pendingTasks = Object.keys(onboardingTasks)
    .filter((k) => !tasks[k])
    .map((task) => ({
      task,
      owner: ['equipment', 'access'].includes(task) ? 'IT' : 'HR Operations',
      due: date(1),
    }));
  for (const x of db.candidates) {
    if (
      x.pauseOffer === id ||
      (x.job === j.id &&
        x.standby &&
        !gap(j) &&
        !db.candidates.some((y) => y.job === j.id && y.onboarding?.status === 'Pending'))
    ) {
      delete x.standby;
      x.disposition = { owner: 'TA Manager', due: date(1), reason: 'Position filled' };
      detach(db, x, db.jobs.find((job) => job.id === x.job) || j, 'Position filled');
    }
  }
  c.events.unshift('Onboarding completed');
  const p = {
    id: `hire-${id}`,
    name: c.name,
    title: j.title,
    grade: j.grade,
    skills: c.skills,
    levels: c.levels || {},
    ready: c.onboarding.start,
    assignments: [
      {
        id: crypto.randomUUID(),
        job: j.id,
        seat: c.seat,
        project: j.client,
        pct: j.requiredPct ?? 100,
        actual: false,
        billing: null,
        start: c.onboarding.start,
        end: j.endDate || forever,
      },
    ],
  };
  const prior = db.people.find((x) => x.inactive && samePerson({ ...c, phone: undefined }, x));
  if (prior) {
    Object.assign(prior, {
      ...p,
      id: prior.id,
      assignments: [...(prior.assignments || []), ...p.assignments],
      periods: [...(prior.periods || []), { start: p.ready }],
      inactive: false,
    });
    sync(prior);
    c.workerId = prior.id;
  } else {
    p.email = c.email;
    p.birthday = c.birthday;
    p.periods = [{ start: p.ready }];
    sync(p);
    db.people.push(p);
    c.workerId = p.id;
  }
}
export function withdrawHire(db, id, reason, settling = false) {
  const c = db.candidates.find((x) => x.id === id);
  const job = db.jobs.find((x) => x.id === c?.job);
  if (
    !reason?.trim() ||
    !job ||
    job.filled < 1 ||
    c.stage !== 'Hired' ||
    c.onboarding?.status !== 'Pending'
  )
    throw Error('This application is no longer open.');
  const expired = expiry(job, c.seat) < date();
  if (!settling && (expired || job.gate === 'Cancellation Pending') && c.offer?.state === 'Accepted') {
    if (c.resolution) throw Error('Review outstanding commitments.');
    c.resolution = {withdrawal: reason.trim(), owner:'TA Manager', due:date(1)};
    return;
  }
  resumeSiblings(db, id);
  // Only reopen applications closed by this hire. Keep cancelled appointments cancelled.
  for (const x of db.candidates) {
    if (x.closedByHire !== id || x.stage !== 'Withdrawn' || !x.pausedFrom ||
        x.erased || !permitted(x) || !samePerson(c, x)) continue;
    const target = db.jobs.find(j => j.id === x.job);
    if (target?.gate !== 'Approved' || gap(target) < 1 || db.candidates.some(other =>
      other !== x && other.job === x.job && !closed(other) && samePerson(x, other))) continue;
    x.stage = x.pausedFrom;
    x.since = date();
    x.reconfirm = true;
    x.events.unshift('Position reopened');
    (x.history ??= []).push({stage:x.stage, at:x.since, reopenedAfter:id});
    for (const key of ['pausedFrom','pausedBy','closedByHire','rejectedAt','rejection','reviewBy'])
      delete x[key];
  }
  for (const x of db.candidates)
    if (!expired && job.gate === 'Approved' && x.job === job.id && x.standby) {
      delete x.standby;
      if (!job.sources || applicationSeats(job, x).includes(c.seat)) x.seat = c.seat;
      x.reconfirm = true;
      x.events.unshift('Position reopened');
    }
  job.filled = round(job.filled - 1);
  job.taken = job.taken?.filter((k) => k !== c.seat);
  c.onboarding.status = 'Withdrawn';
  c.stage = 'Withdrawn';
  c.rejection = reason.trim();
  c.since = date();
  c.events.unshift('Withdrawn');
}
const phoneKey = (value) => value.replace(/\D/g, '').replace(/^84/, '0');
export const samePerson = (a, b) =>
  Boolean(
    a.person && b.person
      ? a.person === b.person
      : (a.phone?.trim() &&
          b.phone?.trim() &&
          phoneKey(a.phone).length >= 7 &&
          phoneKey(a.phone) === phoneKey(b.phone)) ||
          (a.email && a.email.trim().toLowerCase() === b.email?.trim().toLowerCase()),
  );
export function openSeats(j) {
  const unavailable = new Set([...(j.taken || []), ...(j.closedSeats || [])]);
  return Array.from({ length: Math.ceil(gap(j)) + unavailable.size }, (_, i) => i + 1).filter(
    (k) => !unavailable.has(k) && !(expiry(j,k) < date()),
  );
}
export function freeSeat(j) {
  return openSeats(j)[0] ?? null;
}
export function resizeOpenings(db, id, qty, seat, reason) {
  const j = db.jobs.find((x) => x.id === id);
  if (
    !j ||
    !['Approved', 'Paused'].includes(j.gate) || lockedRequest(j) || j.allocation ||
    !Number.isInteger(qty) ||
    qty > j.funded ||
    qty < Math.max(1, Math.ceil(j.filled))
  )
    throw Error('Outside funded headcount.');
  const seats = openSeats(j),
    n = j.qty - qty;
  if (n > 0 && qty < j.filled + heldSeats(db,j) + hiringLimit(db,j).sending) throw Error('Headcount committed to an offer.');
  if (seat && locked(db, j, seat)) throw Error('Headcount committed to an offer.');
  if (seat && (!seats.includes(seat) || n !== 1 || !reason?.trim())) throw Error('Reason');
  const closing = seat ? [seat] : seats.filter(k=>!locked(db,j,k)).reverse().slice(0, Math.max(0, n));
  if (n > closing.length) throw Error('Outside funded headcount.');
  const apps = db.candidates.filter((c) => c.job === id && closing.includes(c.seat) && !closed(c));
  const moves = db.moves.filter((m) => m.job === id && closing.includes(m.seat) && pendingMove(m));
  if (!seat && (apps.length || moves.length)) throw Error('Transfer active applications first.');
  for (const c of apps) {
    c.disposition = { owner: 'TA Manager', due: date(1), reason };
    detach(db, c, j, reason);
  }
  for (const m of moves) {
    m.state = 'Cancelled';
    cancelBookings(m);
    m.history.push({ at: date(), action: 'Cancelled', reason, role: 'Hiring' });
  }
  j.closedSeats ??= [];
  if (n > 0) j.closedSeats.push(...closing);
  if (n < 0) j.closedSeats.splice(Math.max(0, j.closedSeats.length + n));
  j.originalQty??=j.qty;
  j.qty = qty;
}
function cancelBookings(c) {
  for (const m of [c, ...(c.previousMeetings || [])])
    if (m.meeting && (!m.status || m.status === 'Scheduled')) m.status = 'Cancelled';
}
function settle(db, j, seat, winner) {
  if (!seat || locked(db, j, seat, winner) || j.taken?.includes(seat))
    throw Error('This match is no longer available.');
  j.taken ??= [];
  j.taken.push(seat);
  for (const m of db.moves || [])
    if (m.job === j.id && m.id !== winner && (seat === m.seat || !gap(j)) && pendingMove(m)) {
      m.state = 'Cancelled';
      cancelBookings(m);
    }
  for (const c of db.candidates)
    if (c.job === j.id && c.id !== winner && !closed(c)) {
      if (['Sent', 'Accepted'].includes(c.offer?.state)) continue;
      if (!gap(j) && db.candidates.some((x) => x.id === winner)) {
        c.standby = { winner, at: date(), followUp: [7, 14, 30].map((n) => date(n)) };
        c.events.unshift('Standby');
      } else if (!gap(j)) detach(db, c, j, 'Position filled');
      else if (seat === c.seat) {
        // The position still needs people: keep the application and move it to a free opening.
        const [next] = applicationSeats(j, c);
        if (next) c.seat = next;
        else detach(db, c, j, 'Position filled');
      }
    }
}
export function closeJob(db, id, state, reason) {
  const j = db.jobs.find((j) => j.id === id);
  if (!j || !['Approved', 'Paused'].includes(j.gate) || !reason?.trim() || state !== 'Cancelled')
    throw Error('Access denied.');
  if(db.candidates.some(x=>x.job===id && sendingOffer(x))) throw Error('Review outstanding commitments.');
  const committed = db.candidates.filter(
    (x) =>
      (x.job === id && x.stage === 'Offer' && (committedOffer(x)||['Sent','Accepted'].includes(x.offer?.state))) ||
      (x.job === id && x.onboarding?.status === 'Pending'),
  );
  const allocations = db.people.flatMap((p) =>
    (p.assignments || []).filter((a) => a.job === id && a.end >= date()).map((a) => ({ p, a })),
  );
  j.reason = reason;
  j.holdUntil = null;
  if (committed.length || allocations.length) {
    j.gate = 'Cancellation Pending';
    j.cancellation = {
      reason,
      at: date(),
      offers: committed.map((x) => x.id),
      allocations: allocations.map(({ a }) => a.id),
    };
    for (const c of committed) c.resolution ??= { owner: 'TA Manager', due: date(1) };
    return;
  }
  j.gate = state;
  for (const c of db.candidates)
    if (c.job === id && !closed(c)) {
      c.disposition = { owner: 'TA Manager', due: date(1), reason };
      delete c.standby;
      detach(db, c, j, reason);
    }
  for (const m of db.moves)
    if (m.job === id && pendingMove(m)) {
      m.state = 'Cancelled';
      cancelBookings(m);
    }
}
export function settleOffer(db, id, a, reference) {
  const c = db.candidates.find((x) => x.id === id),
    j = db.jobs.find((x) => x.id === c?.job);
  const ref = reference?.trim();
  if (
    !ref ||
    !a.data.candidates.some((x) => x.id === id) ||
    !((j?.gate === 'Cancellation Pending' && j.cancellation?.offers.includes(id)) ||
      (j && c.resolution?.withdrawal && c.stage === 'Hired' && c.onboarding?.status === 'Pending')) ||
    !['Sent', 'Accepted'].includes(c.offer?.state) ||
    c.resolution?.closed
  )
    throw Error('Review outstanding commitments.');
  const grant = a.forJob(j);
  const previous = c.resolution?.review;
  if (!previous) {
    if (!grant.has('ta_manager')) throw Error('Access denied.');
    c.resolution = {
      ...c.resolution,
      review: {
        by: a.identity,
        reference: ref,
        at: date(),
        version: c.offer.version,
        state: c.offer.state,
      },
    };
    return;
  }
  if (
    !grant.can('budget') ||
    previous.by === a.identity ||
    previous.version !== c.offer.version ||
    previous.state !== c.offer.state
  )
    throw Error('Access denied.');
  if (c.stage === 'Hired') withdrawHire(db, id, ref, true);
  else if (c.stage === 'Offer') {
    resumeSiblings(db, id);
    c.stage = 'Withdrawn';
    c.since = date();
  } else throw Error('Access denied.');
  c.offer.state = 'Cancelled';
  c.resolution.closed = { by: a.identity, reference: ref, at: date() };
  c.events.unshift('Offer cancelled');
}
export function finalizeCancellation(db, id, actor, billingEnd) {
  const j = db.jobs.find((x) => x.id === id);
  if (
    j?.gate !== 'Cancellation Pending' ||
    actor !== 'CPO' ||
    !billingEnd ||
    db.candidates.some(
      (c) =>
        c.job === id &&
        (c.onboarding?.status === 'Pending' ||
          (c.stage === 'Offer' && ['Accepted', 'Sent'].includes(c.offer?.state))),
    )
  )
    throw Error('Review outstanding commitments.');
  for (const p of db.people)
    for (const a of [...(p.assignments || [])])
      if (a.job === id && a.end >= date()) {
        p.allocationHistory ??= [];
        p.allocationHistory.push({ ...a, released: date(), billingEnd, actor, reason: j.reason });
        p.assignments = p.assignments.filter((x) => x !== a);
        sync(p);
      }
  j.gate = 'Paused';
  j.cancellation.completed = date();
  closeJob(db, id, 'Cancelled', j.reason);
}
export const pendingMove = (m) =>
  [
    'Release review',
    'Receiving review',
    'Member confirmation',
    'Policy review',
    'Delivery review',
  ].includes(m.state);
export function applyMove(db, job, pid, note) {
  const j = db.jobs.find((j) => j.id === job),
    p = db.people.find((p) => p.id === pid);
  if (
    !j ||
    !p ||
    !note?.trim() || !projectJob(j) || hiringBlocked(j) ||
    j.gate !== 'Approved' ||
    gap(j) < 1 ||
    (j.sources && !freeSources(j, 'open').length) ||
    db.moves.some((m) => m.pid === pid && m.job === job && pendingMove(m))
  )
    throw Error('This match is no longer available.');
  const seat = (j.sources ? freeSources(j, 'open') : openSeats(j)).find((k) => !locked(db, j, k));
  if (!seat || p.inactive) throw Error('This match is no longer available.');
  const receiver = j.receivingHmId || j.requesterId || 'hiring_manager';
  const handovers=(p.assignments||[]).filter(a=>a.end>=date() && a.start<=(j.endDate||forever) && a.job!==job)
    .map(a=>({assignment:a.id,project:a.project,pct:a.pct,end:a.end,
      manager:a.managerId || db.jobs.find(x=>x.id===a.job)?.requesterId || db.organization?.[a.project]?.managerId}));
  const releaseManagers = [
    ...new Set(handovers.map(h=>h.manager).filter(Boolean)),
  ].filter((x) => x !== receiver);
  const m = {
    id: crypto.randomUUID(),
    job,
    pid,
    note,
    seat,
    receiver,
    releaseManagers,
    handovers,
    responseBy: holdDeadline(db.rules?.holidays),
    events: [],
    state: 'Receiving review',
    history: [{ role: 'Member', action: 'Applied', at: date() }],
  };
  db.moves.push(m);
  return m;
}
export function moveCapacity(db, p, j) {
  return capacityWindow(
    p,
    j.due > date() ? j.due : date(),
    j.endDate || forever,
    holdsFor(db.jobs, p.id, j.id),
  );
}
function commitMove(db, m, j, p, reason = '', override = false) {
  const start = j.due > date() ? j.due : date();
  if (gap(j) < 1 || j.taken?.includes(m.seat) || !p || p.inactive || !p.ready || p.ready > start)
    throw Error('This match is no longer available.');
  const pct = j.requiredPct ?? 100;
  if (
    expiry(j, m.seat) < date() ||
    locked(db, j, m.seat) ||
    !openSeats(j).includes(m.seat) ||
    (j.sources && !freeSources(j, 'open').includes(m.seat))
  )
    throw Error('Headcount committed to an offer.');
  const window=moveCapacity(db,p,j);
  if (!(pct > 0 && pct <= 100) || (window.free<pct && window.segments.some(s=>s.held))) throw Error('Capacity exceeds 100%.');
  const permit=capacityException(db,p,j,start,j.endDate||forever,pct,window.peak);
  m.override = !!permit;
  if(permit)m.capacityApproval=permit.id;
  m.state = 'Approved';
  m.assignment = crypto.randomUUID();
  p.assignments.push({
    id: m.assignment,
    bookedAt: date(),
    seat: m.seat,
    job: j.id,
    project: j.client,
    pct,
    start,
    end: j.endDate || forever,
  });
  p.movements ??= [];
  p.movements.push({
    from: p.title,
    to: j.title,
    fromGrade: p.grade,
    grade: j.grade || p.grade,
    start,
    move: m.id,
  });
  j.filled = round(j.filled + 1);
  settle(db, j, m.seat, m.id);
  sync(p);
}
export function reviewMove(
  db,
  id,
  role,
  action,
  reason = '',
  override = false,
  person = role === 'Member' ? 'p0' : role==='CPO'?'cpo':role==='CEO'?'ceo':'hiring_manager',
) {
  const m = db.moves.find((x) => x.id === id);
  if (!m || !pendingMove(m)) throw Error('Access denied.');
  const j = db.jobs.find((j) => j.id === m.job),
    p = db.people.find((p) => p.id === m.pid);
  const step = {
    'Release review': 'release',
    'Receiving review': 'receive',
    'Member confirmation': 'confirm',
    'Policy review': 'policy',
  }[m.state];
  const manager = step === 'release' ? m.releaseManagers?.[0] : m.receiver || j.requesterId;
  const actor = person;
  if (
    role === 'CEO' &&
    ['resolve','declineDispute'].includes(action) &&
    (m.state === 'Delivery review' || (m.state === 'Release review' && m.responseBy <= Date.now()))
  ) {
    if (!reason.trim()) throw Error('Reason required');
    m.state = action === 'resolve' ? (m.releaseManagers?.length ? 'Release review' : 'Policy review') : 'Declined';
    if(m.state==='Declined')cancelBookings(m);
    m.responseBy = holdDeadline(db.rules?.holidays);
    m.history.push({ role, actor, action, reason, at: date(), job: j.id });
    return;
  }
  let available;
  if (role === 'Member' && action === 'withdraw' && person === m.pid) m.state = 'Withdrawn';
  else {
    const valid =
      step === 'confirm'
        ? role === 'Member' && person === m.pid
        : step === 'policy'
          ? role === 'CPO'
          : role === 'Hiring Manager' && person === (manager || 'hiring_manager');
    if (step==='policy' && m.history.some(h=>h.actor===actor && h.role==='Hiring Manager')) throw Error('Access denied.');
    if (!step || !valid || ![step, 'reject'].includes(action) || j.gate !== 'Approved')
      throw Error('Access denied.');
    if (action === 'reject') {
      if (!reason.trim()) throw Error('Reason');
      m.state = ['release','policy'].includes(step) ? 'Delivery review' : 'Declined';
    } else {
      if(m.handovers?.some(h=>!h.manager)) throw Error('Missing source manager.');
      if(step==='policy'){
        const current=p.assignments.filter(a=>a.end>=date()&&a.start<=(j.endDate||forever)&&a.job!==j.id);
        if(current.some(a=>!m.history.some(h=>h.handovers?.some(r=>r.assignment===a.id &&
          r.manager===(a.managerId || db.jobs.find(x=>x.id===a.job)?.requesterId || db.organization?.[a.project]?.managerId) &&
          r.pct===a.pct && r.end===a.end && r.day===j.due && r.requestedPct===(j.requiredPct??100)))))
          throw Error('Manager confirmation required.');
      }
      if (hiringBlocked(j)) throw Error('Review pending.');
      if (locked(db,j,m.seat)) throw Error('Headcount committed to an offer.');
      available = moveCapacity(db, p, j).free;
      if (step==='receive' && !m.releaseManagers?.length && available < (j.requiredPct??100)) capacityException(db,p,j,j.due>date()?j.due:date(),j.endDate||forever,j.requiredPct??100,moveCapacity(db,p,j).peak);
      if (step === 'receive') m.state = 'Member confirmation';
      else if ((step === 'confirm' && m.releaseManagers?.length) || (step === 'release' && m.releaseManagers.length > 1)) {
        if (step === 'release') m.releaseManagers.shift();
        m.state = 'Release review';
        m.requestedAt=Date.now();
        m.responseBy = holdDeadline(db.rules?.holidays,m.requestedAt,db.rules?.releaseDays||3);
      } else if (
        step !== 'policy'
      )
        m.state = 'Policy review';
      else commitMove(db, m, j, p, reason, false);
    }
  }
  if (!pendingMove(m)) cancelBookings(m);
  const handovers=['receive','release'].includes(action) ?
    m.handovers?.filter(h=>h.manager===actor).map(h=>({...h,day:j.due,requestedPct:j.requiredPct??100})) : undefined;
  m.history.push({ role, actor, job: j.id, action, reason, available, handovers, at: date() });
}
// The interviewers' verdict: average of the scorecards handed in for the latest scored round.
export function cardScore(c) {
  for (const m of [c, ...(c.previousMeetings || []).slice().reverse()]) {
    const cards = Object.values(m.cards || {}).filter((x) => Number.isFinite(x?.rating));
    if (cards.length)
      return Math.round((cards.reduce((n, x) => n + x.rating, 0) / cards.length) * 10) / 10;
  }
  return null;
}
// Where an interview stands, taken from the scorecards and not from free-text comments.
export function roundState(m, overdue) {
  if (m.status && m.status !== 'Scheduled') return m.status;
  const total = m.panel?.length || 0,
    done = (m.panel || []).filter((p) => m.cards?.[p.user_id]).length;
  if (total && done === total) return 'Scorecards complete';
  if (done) return done + '/' + total;
  return overdue ? 'Feedback due' : 'Scheduled';
}
export function scoreRound(m, pid, v) {
  const valid = (n) => Number.isInteger(n) && n >= 1 && n <= 5;
  if (
    !m.panel?.some((p) => p.user_id === pid) ||
    (m.status && m.status !== 'Scheduled') ||
    Date.parse(m.meeting) > Date.now() ||
    !['pass', 'hold', 'fail'].includes(v.result) ||
    !['Hire', 'Next round', 'No hire'].includes(v.recommendation) ||
    !valid(v.rating) ||
    !m.criteria?.length ||
    m.criteria.some((k, i) => {
      const x = v.scores?.[i];
      return x?.criterion !== k || !valid(x.rating) || !x.evidence?.trim();
    })
  )
    throw Error('Incomplete scorecard');
  if (v.rating <= 2 && (v.result === 'pass' || v.recommendation === 'Hire'))
    throw Error('A rating of 1 or 2 cannot go with Pass or Hire.');
  m.cards ??= {};
  m.cards[pid] = structuredClone({ ...v, version: m.cardVersion, at: date() });
}
export function submitRound(m) {
  if (
    !m.panel?.length ||
    m.panel.some((p) => !m.cards?.[p.user_id] && !(p.optional && m.waivers?.[p.user_id])) ||
    (m.status && m.status !== 'Scheduled')
  )
    throw Error('Complete all interview scorecards first.');
  const cards = m.panel.map((p) => m.cards?.[p.user_id]).filter(Boolean);
  if (!cards.length) throw Error('Incomplete scorecard');
  m.result = cards.some((c) => c.result === 'fail')
    ? 'fail'
    : cards.every((c) => c.result === 'pass')
      ? 'pass'
      : 'hold';
  m.recommendation = cards.every((c) => c.recommendation === 'Hire')
    ? 'Hire'
    : cards.some((c) => c.recommendation === 'No hire')
      ? 'No hire'
      : 'Next round';
  m.feedback = cards.map((c) => c.scores.map((s) => s.evidence).join('\n')).join('\n');
  m.status = 'Completed';
}
export function hireConfirmed(c,j) {
  const last = c.decisions?.at(-1);
  return !!j && last?.decision==='Hire' && (!last.job || last.job===j.id) &&
    last.actor===decisionOwner(j) && !c.requiresJobDecision;
}
export function readyForOffer(c, j) {
  if (c.requiresJobDecision) return false;
  const rounds = [...(c.previousMeetings || []), c].filter(
    (m) => m.meeting && !['Cancelled', 'NoShow'].includes(m.status),
  );
  return Boolean(
    rounds.length &&
      rounds.every(
        (m) =>
          m.status === 'Completed' &&
          m.panel?.length &&
          m.panel.every((p) => m.cards?.[p.user_id] || (p.optional && m.waivers?.[p.user_id])),
      ) &&
      (j?.rounds || ['Technical']).every((r) =>
        credited(c,j,r) || rounds.some((m) => m.round === r && m.result === 'pass'),
      ) &&
      rounds.at(-1).result === 'pass' &&
      rounds.at(-1).recommendation === 'Hire',
  );
}
// C04. Only an explicit, unexpired mandate for this candidate can cover a counteroffer.
function withinMandate(o,data) {
  const a=o?.authority;
  return o?.state==='Counter' && a && expenseKeys.every(k=>+(data[k]||0)<=(a.charges?.[k]||0)) && +data.salary>=a.low && +data.salary<=a.high &&
    +(data.bonus||0)<=a.bonus && data.expires<=o.expires &&
    ['start','contract','location','schedule','benefits','checks'].every(k=>(data[k]||'')===(o[k]||''));
}

function closeApplication(c,stage,reason) {
  c.rejectedAt=c.stage;
  c.stage=stage;
  c.since=date();
  c.rejection=reason;
  (c.history??=[]).push({stage,at:c.since,reason});
}

// Validate the original terms against today's constraints without dispatching again.
export function reopenOffer(db,a,{id,version,note,at=Date.now()}) {
  const c=db.candidates.find(x=>x.id===id);
  const j=db.jobs.find(x=>x.id===c?.job);
  const old=c?.versions?.findLast(x=>x.state==='Counter');
  const o=c?.offer;
  if(!j || !a.includesJob(j) || !a.data.candidates.some(x=>x.id===id) ||
     !a.forJob(j).has('ta_manager') || !a.forJob(j).can('ta') || !a.forJob(j).can('offers') ||
     !note?.trim() || !old?.reference || old.expires<date() || old.expires!==o?.priorExpires ||
     o.state!=='Returned' || !o.approver || o.version!==version || old.recall || o.delivery)
    throw Error('Access denied.');
  const copy=structuredClone(db);
  const candidate=copy.candidates.find(x=>x.id===id);
  candidate.offer={...structuredClone(old),state:'Approved'};
  offerDecision(copy,id,'Sent',{reference:old.reference,version:old.version},'TA Manager');
  if(candidate.seat!==c.seat) throw Error('Review outstanding commitments.');
  c.versions.push(structuredClone(o));
  c.offer={...structuredClone(old),state:'Sent'};
  delete c.offer.responded;
  delete c.offer.reason;
  db.reopenEvent={id,version,restored:old.version,by:a.identity,at,note:note.trim()};
  (c.reopenHistory??=[]).push(db.reopenEvent);
  c.events.unshift('Reopen offer');
}

export function offerDecision(db, id, state, data = {}, role) {
  const c = db.candidates.find((c) => c.id === id),
    j = db.jobs.find((j) => j.id === c?.job),
    o = c?.offer;
  if(o?.recall) throw Error('Review pending.');
  // A pending delivery reserves a seat, but only the confirmed send counts as a commitment.
  if (['Reserve','Unknown','FailedSend','Delivered'].includes(state)) {
    const ref=data.reference?.trim();
    if(!['Recruiter','TA Manager'].includes(role) || c?.stage!=='Offer' || o?.state!=='Approved' ||
       data.version!==o.version || !ref || !j) throw Error('Check offer version and sending evidence.');
    if(state==='Reserve') {
      if(o.delivery) throw Error('Review outstanding commitments.');
      const preview=structuredClone(db);
      offerDecision(preview,id,'Sent',data,role);
      const reserved=preview.candidates.find(x=>x.id===id);
      c.seat=reserved.seat;
      o.delivery={letter:reserved.offer.letter,reference:ref,by:data.actor||role,day:date(),version:o.version};
    } else {
      if(!o.delivery || o.delivery.version!==o.version) throw Error('Review outstanding commitments.');
      if(state==='Unknown') o.delivery.unknown=ref;
      else {
        if(state==='Delivered'){
          // The provider is confirming an existing dispatch, even if the job was locked meanwhile.
          if(hiringBlocked(j) || j.gate!=='Approved' || o.expires<date()){
            Object.assign(o,{letter:o.delivery.letter,state:'Sent',reference:ref,sent:o.delivery.day});
            delete o.priorExpires;
          } else {
            const preview=structuredClone(db);
            const candidate=preview.candidates.find(x=>x.id===id);
            delete candidate.offer.delivery;
            offerDecision(preview,id,'Sent',data,role);
            Object.assign(j,preview.jobs.find(x=>x.id===j.id));
            Object.assign(c,candidate);
          }
        }
        (c.deliveryHistory??=[]).push({...o.delivery,state,proof:ref,by:data.actor||role,at:date()});
        delete c.offer.delivery;
      }
    }
    c.events.unshift(state);
    return;
  }
  if(c && sendingOffer(c)) throw Error('Review outstanding commitments.');
  const proposing = state === 'Proposed';
  const preparing = proposing || state === 'Draft';
  if((preparing || ['Approved','Sent'].includes(state)) &&
     (hiringBlocked(j) || j?.gate==='Cancellation Pending')) {
    if(rateChangePending(j)) throw Error('A client rate change is awaiting approval.');
    throw Error('Review pending.');
  }
  const resolving =
    ['Sent', 'Accepted'].includes(o?.state) && ['Paused', 'Cancellation Pending'].includes(j?.gate);
  if(c?.stage==='Paused' && preparing) throw Error('Headcount or person already committed.');
  if (c?.stage !== 'Offer' || (!resolving && j?.gate !== 'Approved') || gap(j) < 1)
    throw Error('This application is no longer open.');
  if (preparing || ['Sent','Accepted'].includes(state)) checkOtherOffers(db,c,true);
  if (preparing || state === 'Sent') selectApprovedTerms(db,j,c,state === 'Sent' || o?.state === 'Counter');
  checkSeat(j, c);
  const limit = terms(j, c.seat).high;
  const approve = ['CPO', 'CEO'].includes(role),
    manage = ['TA Manager', 'Recruiter'].includes(role);
  if (data.version != null && +data.version !== o?.version) throw Error('Offer version changed.');
  if (state === 'Approved' || state === 'Returned') {
    if (o?.expires < date()) throw Error('Offer expired');
    if (state === 'Approved' && !hireConfirmed(c,j)) throw Error('HM approval required.');
    if (!approve || o?.state !== 'Draft' || role === o.author) throw Error('Access denied.');
    if ((state === 'Approved' && o.route === 'blocked') || (offerNeedsCEO(o) ? role !== 'CEO' : role !== 'CPO'))
      throw Error('Access denied.');
    if (data.actor && [o.authorId,o.recommendation?.actor].includes(data.actor)) throw Error('Access denied.');
    const ceiling = Number(data.high || o.requestedHigh || o.salary);
    if (state === 'Approved' && (!Number.isFinite(ceiling) || ceiling < o.salary))
      throw Error('Check the budget.');
    const check = state === 'Approved' ? offerRoute(db,j,ceiling,limit,o.bonus,o.charges,c.seat) : null;
    if (state === 'Approved' && check.route === 'blocked') throw Error('Check financial policy.');
    if (state === 'Approved' && role === 'CPO' &&
        check.exception) {
      o.recommendation = {
        at: Date.now(),
        actor: data.actor || role,
        reason: data.reason?.trim() || '',
      };
      o.route = 'ceo';
      c.events.unshift('CPO → CEO');
      return;
    }
    if (state === 'Approved') {
      if ((role==='CEO' || check.status==='explain') && !data.reason?.trim()) throw Error('Reason required');
      o.authority={low:o.salary,high:ceiling,bonus:o.bonus||0,charges:o.charges,by:data.actor||role.toLowerCase()};
    }
    if (state === 'Returned' && !data.reason?.trim()) throw Error('Reason');
    Object.assign(o, { state, approver: role, decided: date(), reason: data.reason });
  } else if (!manage) throw Error('Access denied.');
  else if (state === 'Withdrawn') {
    // The author takes back an offer nobody has decided on yet, to correct it.
    if (o?.state !== 'Draft' || (data.actor && o.authorId !== data.actor)) throw Error('Access denied.');
    Object.assign(o, { state: 'Returned', reason: 'Withdrawn by the author', approver: undefined });
  } else if (preparing) {
    if (!hireConfirmed(c,j)) throw Error('HM approval required.');
    if (!canOffer(db,j,c.id)) throw Error('Approved headcount already committed.');
    if (proposing ? role !== 'Recruiter' || o || data.high : role !== 'TA Manager')
      throw Error('TA Manager approval required.');
    if (o && !['Proposed', 'Counter', 'Expired', 'Returned', 'Declined'].includes(o.state))
      throw Error('Access denied.');
    if (
      !(Number(data.salary) > 0) ||
      !Number.isFinite(+(data.bonus || 0)) ||
      +(data.bonus || 0) < 0 ||
      !Number.isFinite(Number(data.salary)) ||
      !data.expires ||
      data.expires < date() ||
      !data.start ||
      (j.endDate && data.start > j.endDate) ||
      data.start < data.expires
    )
      throw Error('Check the offer dates and salary.');
    const high=Number(data.high||data.salary);
    if (!Number.isFinite(high) || high < +data.salary) throw Error('Check the budget.');
    const charges=offerExpenses(data);
    const covered=withinMandate(o,data);
    if (j.contentReview || c.reviewVersion) throw Error('Review pending.');
    const priorExpires=o?.priorExpires || (o?.state==='Counter'?o.expires:null);
    if(priorExpires && (!data.reason?.trim() || priorExpires<date())) throw Error('Reason required');
    if (o) {
      c.versions ??= [];
      c.versions.push(structuredClone(o));
    }
    c.offer = {
      state,
      version: Math.max(0,...(c.versions||[]).map(x=>x.version||0),c.versions?.filter(x=>!x.version).length||0) + 1,
      submitted: date(),
      ...(priorExpires?{priorExpires,revisionReason:data.reason.trim()}:{}),
      author: role,
      salary: Number(data.salary),
      bonus: Number(data.bonus || 0),
      overLimit: !!(j.workflow && limit && +data.salary > limit),
      charges,requestedHigh:covered?o.authority.high:high, authorId:data.actor||role,
      ...offerRoute(db,j,covered?o.authority.high:high,limit,Number(data.bonus||0),charges,c.seat),
      ...(covered?{state:'Approved',authority:o.authority,approver:o.approver,recommendation:o.recommendation}:{}),
      expires: data.expires,
      start: data.start,
      checks: !!data.checks,
      contract: data.contract,
      location: data.location,
      schedule: data.schedule,
      benefits: data.benefits,
    };
    recordPay(db, c, j, c.offer.salary, 'offer', data.actor || role);
  } else if (state === 'Sent' && o?.state === 'Approved' && o.expires >= date()) {
    if (!permitted(c) || c.reviewVersion || c.standby || c.reconfirm || o.route === 'blocked')
      throw Error('Check consent and approved offer terms.');
    if (j.contentReview || j.pendingAddendum) throw Error('Review pending.');
    if (rateChangePending(j)) throw Error('A client rate change is awaiting approval.');
    if (!canOffer(db, j, c.id)) throw Error('Approved headcount already committed.');
    if (
      locked(db, j, c.seat, id) ||
      db.candidates.some(
        (x) =>
          x !== c &&
          samePerson(c, x) &&
          (committedOffer(x) || (x.stage==='Hired' && x.offer?.state==='Accepted')),
      )
    )
      throw Error('Headcount or person already committed.');
    if (pendingInternal(db, j).length) throw Error('Internal availability changed. Return to TA.');
    if (pendingContract(j)) throw Error('Pending contract');
    if (!hasContractEvidence(j)) throw Error('Contract reference required.');
    const actual=offerRoute(db,j,o.salary,limit,o.bonus,o.charges,c.seat);
    if (actual.route === 'blocked')
      throw Error('Check financial policy.');
    if (expiry(j, c.seat) < date()) throw Error('Approval expired');
    if (!(o.authority && expenseKeys.every(k=>(o.charges?.[k]||0)<=(o.authority.charges?.[k]||0)) && o.salary>=o.authority.low && o.salary<=o.authority.high && (o.bonus||0)<=o.authority.bonus &&
      ((o.approver==='CPO' && o.authority.high<=limit && !actual.exception) ||
       (o.approver==='CEO' && o.recommendation)))) throw Error('Check the budget.');
    if (!readyForOffer(c,j) || !hireConfirmed(c,j)) throw Error('HM approval required.');
    if (j.customerApprovalRequired && !c.customerApproval?.reference) throw Error('Customer approval required.');
    if (!data.reference?.trim() || data.version!==o.version) throw Error('Check offer version and sending evidence.');
    const increase = o.approver === 'CEO' ? Math.max(0, o.salary - (limit || 0)) : 0;
    if (increase && db.rules?.payrollLimit && portfolio(db, date()).free < increase)
      throw Error('Check the budget.');
    if (
      j.salaryLimit &&
      db.candidates
        .filter(
          (x) =>
            x.job === j.id &&
            x.id !== id &&
            (committedOffer(x) || sendingOffer(x) || x.offer?.state==='Accepted') &&
            x.onboarding?.status !== 'Withdrawn',
        )
        .reduce((n, x) => n + x.offer.salary, o.salary) >
        j.salaryLimit + increase
    )
      throw Error('Check the budget.');
    if (increase && j.salaryLimit) {
      j.salaryLimit += increase;
      (j.raisedCaps ??= {})[c.seat] = o.salary;
    }
    delete c.softHold;
    o.state = state;
    delete o.priorExpires;
    o.reference=data.reference.trim();
    o.sent = date();
    o.letter = [
      c.name,
      j.title,
      j.client,
      `${o.salary} USD`,
      o.charges?.allowance ? 'Monthly allowance USD '+o.charges.allowance:null,
      o.charges?.earlyStart ? 'Early start USD '+o.charges.earlyStart:null,
      o.charges?.relocation ? 'Relocation USD '+o.charges.relocation:null,
      o.bonus ? 'Signing bonus USD ' + o.bonus : null,
      o.start,
      o.expires,
      o.contract,
      o.location,
      o.schedule,
      o.benefits,
      o.approver,
    ]
      .filter(Boolean)
      .join('\n');
  } else if (o?.state === 'Sent' && ['Counter', 'Declined', 'Accepted'].includes(state)) {
    if (o.expires < date()) throw Error('Offer expired');
    if (
      state === 'Accepted' &&
      db.candidates.some(
        (x) =>
          x !== c &&
          x.offer?.state === 'Accepted' &&
          x.onboarding?.status !== 'Withdrawn' &&
          samePerson(c, x),
      )
    )
      throw Error('Duplicate acceptance');
    o.state = state;
    o.reason = data.reason;
    if (c.resolution?.review && !c.resolution.closed) delete c.resolution.review;
    o.responded = date();
    if (state === 'Declined') resumeSiblings(db,id);
    if (state === 'Accepted') pauseSiblings(db, id);
    if (state === 'Accepted' && !o.checks) advance(db, id, 'Hired');
  } else if (
    o?.state === 'Accepted' &&
    o.checks &&
    !o.check &&
    ['Passed', 'Failed', 'Waived'].includes(state) &&
    role !== 'Recruiter' &&
    data.reason?.trim()
  ) {
    o.check = state;
    o.reason = data.reason;
    if (state === 'Failed') {
      o.state = 'Failed';
      advance(db, id, 'Rejected');
      c.rejection = data.reason;
      c.disposition = { owner: 'TA Manager', due: date(1), reason: 'Checks' };
    } else advance(db, id, 'Hired');
  } else throw Error('An offer is required.');
  if(state==='Declined') closeApplication(c,'OfferDeclined','Offer declined');
  c.events.unshift(state);
}
// Interview and onboarding states use one casing: Title Case codes.
const statusCodes = {
  scheduled: 'Scheduled',
  completed: 'Completed',
  cancelled: 'Cancelled',
  canceled: 'Cancelled',
  no_show: 'NoShow',
};
export const titleStatus = (s) => (s && statusCodes[s]) || s;
// Older saved data: New, Pool stage, paused flag, withdrawn hires and declined offers.
function migrate(c) {
  if (c.stage === 'New') c.stage = 'Attached';
  if (c.stage === 'Pool') {
    c.pool = true;
    delete c.stage;
  }
  if (c.paused && openStages.includes(c.stage)) {
    c.pausedFrom = c.stage;
    c.pausedBy = c.paused;
    c.stage = 'Paused';
  }
  delete c.paused;
  if (c.stage === 'Rejected' && c.onboarding?.status === 'Withdrawn') c.stage = 'Withdrawn';
  if (c.stage === 'Rejected' && c.offer?.state === 'Declined') c.stage = 'OfferDeclined';
  for (const m of [c, ...(c.previousMeetings || [])])
    if (m.status) m.status = titleStatus(m.status);
  for (const h of c.history || []) if (h.stage === 'New') h.stage = 'Attached';
  if (c.rejectedAt === 'New') c.rejectedAt = 'Attached';
}

export function waiveCard(m, j, actor, pid, reason) {
  const p = m.panel?.find((x) => x.user_id === pid);
  if (
    actor !== (j.requesterId || 'hiring_manager') ||
    !p?.optional ||
    !reason?.trim() ||
    !(Date.parse(p.due || m.feedbackDue) < Date.now()) ||
    m.cards?.[pid] ||
    m.status === 'Completed'
  )
    throw Error('Access denied.');
  const evidence = Object.values(m.cards || {}).flatMap((card) => card.scores || []);
  if (
    !m.criteria?.length ||
    !m.criteria.every((k) => evidence.some((s) => s.criterion === k && s.evidence?.trim()))
  )
    throw Error('Incomplete scorecard');
  m.waivers = { ...m.waivers, [pid]: { actor, reason, at: Date.now() } };
}
export function decideInterview(m, j, actor, decision, reason) {
  const owner = decisionOwner(j);
  const cards = m.panel?.map((p) => m.cards?.[p.user_id]).filter(Boolean) || [];
  if (
    actor !== owner ||
    m.status !== 'Completed' ||
    !cards.length ||
    !reason?.trim() ||
    !['Hire', 'Next round', 'No hire'].includes(decision) ||
    m.panel.some((p) => !m.cards?.[p.user_id] && !(p.optional && m.waivers?.[p.user_id]))
  )
    throw Error('Access denied.');
  if (decision === 'Hire' && cards.every((x) => x.recommendation === 'No hire'))
    throw Error('Independent technical review required.');
  m.decisions = [
    ...(m.decisions || []),
    { actor, decision, reason, at: Date.now(), job: j.id, version: m.cardVersion },
  ];
  if (m.job === j.id && decision === 'Hire') delete m.requiresJobDecision;
  m.recommendation = decision;
  m.result = decision === 'No hire' ? 'fail' : 'pass';
}

export function recordArrival(db,id,access,start,reference,tasks) {
  const c=db.candidates.find(x=>x.id===id),j=db.jobs.find(x=>x.id===c?.job);
  if(!j || !access.includesJob(j) || !access.forJob(j).has('ta_manager') || !access.forJob(j).can('onboard') ||
    c.stage!=='Hired' || c.onboarding?.status!=='Pending' || c.onboarding.noShow || c.resolution?.withdrawal || !reference?.trim() ||
    !tasks.documents || !start || start>date() || (j.endDate && start>j.endDate)) throw Error('Verify documents and arrival on or after the start date.');
  c.onboarding.arrival={by:access.identity,reference:reference.trim(),start,
    tasks:Object.fromEntries(Object.keys(onboardingTasks).map(k=>[k,!!tasks[k]]))};
}
export function receiveHire(db,id,access){
  const c=db.candidates.find(x=>x.id===id),j=db.jobs.find(x=>x.id===c?.job),arrival=c?.onboarding?.arrival;
  if(!arrival || !j || !access.includesJob(j) || !access.forJob(j).can('endorse') ||
    access.identity!==(j.requesterId||'hiring_manager') || access.identity===arrival.by)
    throw Error('Access denied.');
  const planned=c.onboarding.start;
  c.onboarding.start=arrival.start;
  finishOnboarding(db,id,arrival.tasks);
  Object.assign(c.onboarding,{planned,receivedBy:access.identity,completed:arrival.start,receivedAt:date()});
  c.handoff.hr=arrival.start;
}
