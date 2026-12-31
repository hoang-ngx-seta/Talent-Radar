import {hiringBlocked} from './requestControls.js';
import { sendingOffer, committedOffer, hiringGroups } from './hiringGroups.js';
import { date } from './seatDates.js';

export function hiringLimit(db, job, except, today = date()) {
  if (job.quantityPlan) {
    const restored = structuredClone({
      jobs: [job],
      candidates: (db.candidates || []).filter((c) => c.job === job.id),
    });
    restoreHiringPlan(restored.jobs[0], restored);
    return hiringLimit(restored, restored.jobs[0], except, today);
  }
  const offers = (db.candidates || []).filter(
    (c) => c.job === job.id && c.id !== except && (committedOffer(c, today)||sendingOffer(c)),
  );
  const remaining = Math.max(0, job.qty - (job.filled || 0));
  const unavailable = new Set(job.taken || []);
  for (const c of offers) if (c.seat != null) unavailable.add(c.seat);
  const groups = hiringGroups(job)
    .filter((g) => !g.closed)
    .map((g) => {
      const external = g.source !== 'internal' && !(g.until < today);
      const available = external ? g.members.filter((n) => !unavailable.has(n)) : [];
      return { ...g, available };
    });
  const capacity = groups.reduce((n, g) => n + g.available.length, 0);
  return {
    groups,
    remaining,
    committed: offers.filter(c=>committedOffer(c,today)).length,
    sending: offers.filter(c=>sendingOffer(c)&&!committedOffer(c,today)).length,
    sendable:
      job.gate === 'Approved' && !hiringBlocked(job)
        ? Math.max(0, Math.min(capacity, Math.floor(remaining) - offers.length))
        : 0,
  };
}

// A second recruiter may have sent an offer against the same terms since
// approval. Never substitute a different salary ceiling, source or expiry.
export function selectApprovedTerms(db, job, c, approved = false) {
  const { groups, sendable } = hiringLimit(db, job, c.id);
  if (!sendable) throw Error('Approved headcount already committed.');
  const source = job.talentIds?.includes(c.poolOrigin) ? c.poolOrigin : 'open';
  const eligible = groups.filter((g) => g.source === source && g.available.length);
  const same = eligible.find((g) => g.members.includes(c.seat));
  const group = same || (!approved || c.seat == null ? eligible[0] : null);
  if (!group) throw Error('Approved headcount already committed.');
  if (!group.available.includes(c.seat)) c.seat = group.available[0];
}

export function groupLabel(g, vi = true) {
  const source =
    g.source === 'internal'
      ? vi
        ? 'Nội bộ'
        : 'Internal'
      : g.source === 'open'
        ? vi
          ? 'Tuyển ngoài'
          : 'External'
        : 'Talent Pool';
  return [
    source,
    g.plan.vacancy,
    g.quantity + (vi ? ' người' : ' hires'),
    g.high ? '≤ ' + g.high + ' USD' : '',
    g.until,
  ]
    .filter(Boolean)
    .join(' / ');
}

// The policy and accounting adapters consume ordered arrays. Store the
// repeated values once per business group and rebuild those arrays on read.
// Runs preserve the original order for historical references and partial approvals.
// Only the policy adapter needs the ordering of cost rows. Active records
// refer to their approved group. Keep offsets only for previously linked
// accounting records so round-tripping cannot change an existing contract.
function bindings(db, job) {
  return [
    ...(db.candidates || []),
    ...(db.moves || []),
    ...(db.people || []).flatMap((p) => p.assignments || []),
  ].filter((r) => r.job === job.id);
}

const fields = ['seatPlan', 'costRows', 'sources', 'raisedCaps', 'seatExpiry', 'financialEvidence'];
export function hiringSnapshot(db) {
  const copy = structuredClone(db);
  // Store one copy of a shared CV, even when a recruiter selects several jobs.
  const documents = new Map();
  for (const c of copy.candidates || []) {
    if (!c.person || !c.cv?.data || c.erased) continue;
    const prior = documents.get(c.person);
    if (prior && prior.cv.data === c.cv.data && prior.cvText === c.cvText) {
      c.cvSource = prior.id;
      delete c.cv.data;
      delete c.cvText;
    } else documents.set(c.person, c);
  }
  for (const j of copy.jobs) {
    if (j.quantityPlan) continue;
    const count = Math.max(
      j.qty || 0,
      j.funded || 0,
      j.seatPlan?.length || 0,
      j.costRows?.length || 0,
    );
    if (!Number.isSafeInteger(count) || count < 1) continue;
    const keys = fields.filter(
      (k) =>
        j[k] &&
        typeof j[k] === 'object' &&
        (Array.isArray(j[k])
          ? j[k].length <= count
          : Object.keys(j[k]).every((n) => Number.isInteger(+n) && +n > 0 && +n <= count)),
    );
    const layout = Object.fromEntries(
      keys.map((k) => [k, Array.isArray(j[k]) ? j[k].length : null]),
    );
    const groups = [],
      runs = [],
      index = new Map(),
      links = [],
      legacyIds = {};
    for (let n = 1; n <= count; n++) {
      const row = {};
      for (const k of keys) {
        const value = j[k][layout[k] === null ? n : n - 1];
        if (value === undefined) continue;
        if (k === 'seatPlan' && value?.id != null) {
          const { id, ...plan } = value;
          if (id !== j.id + '-' + n) legacyIds[n] = id;
          row[k] = plan;
          row.generated = true;
        } else row[k] = value;
      }
      if (j.closedSeats?.includes(n)) row.closed = true;
      const signature = JSON.stringify(row);
      if (!index.has(signature)) {
        index.set(signature, groups.length);
        groups.push({ terms: row, quantity: 0 });
      }
      const group = index.get(signature);
      links[n] = { group, offset: groups[group].quantity };
      groups[group].quantity++;
      if (runs.at(-1)?.group === group) runs.at(-1).count++;
      else runs.push({ group, count: 1 });
    }
    const link = (n) => {
      if (!links[n]) throw Error('Inconsistent approved headcount.');
      return links[n];
    };
    for (const record of bindings(copy, j)) {
      if (record.seat == null) continue;
      const { group, offset } = link(record.seat);
      record.groupId = group;
      if (offset) record.policyOffset = offset;
      delete record.seat;
    }
    const filled = j.taken?.map(link);
    const reductions = j.closedSeats?.map(link);
    j.quantityPlan = { groups, runs, layout, filled, reductions };
    if (Object.keys(legacyIds).length) j.quantityPlan.legacyIds = legacyIds;
    delete j.taken;
    delete j.closedSeats;
    for (const k of keys) delete j[k];
  }
  return copy;
}

export function restoreHiringPlan(job, db = {}) {
  if (!job.quantityPlan) return;
  const { groups, runs, layout } = job.quantityPlan;
  const remaining = groups.map((g) => g.quantity);
  const rows = groups.map(() => []);
  const keys = fields.filter((k) => Object.hasOwn(layout, k));
  const data = Object.fromEntries(keys.map((k) => [k, layout[k] === null ? {} : Array(layout[k])]));
  let n = 0;
  for (const run of runs) {
    const row = groups[run.group]?.terms;
    if (
      !row ||
      !Number.isSafeInteger(run.count) ||
      run.count <= 0 ||
      run.count > remaining[run.group]
    )
      throw Error('Inconsistent approved headcount.');
    remaining[run.group] -= run.count;
    for (let i = 0; i < run.count; i++) {
      n++;
      rows[run.group].push(n);
      for (const k of keys)
        if (Object.hasOwn(row, k)) {
          const value = structuredClone(row[k]);
          data[k][layout[k] === null ? n : n - 1] =
            k === 'seatPlan' && row.generated
              ? { id: job.quantityPlan.legacyIds?.[n] ?? job.id + '-' + n, ...value }
              : value;
        }
    }
  }
  if (remaining.some((v) => v !== 0)) throw Error('Inconsistent approved headcount.');
  function policyRow({ group, offset = 0 }) {
    const n = rows[group]?.[offset];
    if (!n) throw Error('Inconsistent approved headcount.');
    return n;
  }
  if (job.quantityPlan.filled) data.taken = job.quantityPlan.filled.map(policyRow);
  if (job.quantityPlan.reductions) data.closedSeats = job.quantityPlan.reductions.map(policyRow);
  for (const record of bindings(db, job)) {
    if (!Number.isInteger(record.groupId)) continue;
    record.seat = policyRow({ group: record.groupId, offset: record.policyOffset });
    delete record.groupId;
    delete record.policyOffset;
  }
  Object.assign(job, data);
  delete job.quantityPlan;
}
