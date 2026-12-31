import { terms } from './seats.js';
import { date, expiry } from './seatDates.js';

// Group by actual approval terms, never by a row number or applicant.
function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map((k) => [k, canonical(value[k])]),
  );
}

export function hiringGroups(job) {
  const groups = new Map();
  const total = job.funded ?? job.qty ?? 0;
  if (!Number.isSafeInteger(total) || total < 0) throw Error('Outside funded headcount.');
  for (let n = 1; n <= total; n++) {
    const { id, seat, until, ...plan } = job.seatPlan?.[n - 1] || {};
    const { id: rowId, seat: index, ...costs } = job.costRows?.[n - 1] || {};
    const source = job.sources?.[n] ?? 'open';
    const band = job.offerBands?.find((b) => b.seat === n);
    const salary = terms(job, n);
    if (band) Object.assign(salary, { high: band.high, low: band.low });
    const conditions = canonical({
      source,
      until: expiry(job, n),
      plan,
      costs,
      ...salary,
      approval: job.approvalId,
      closed: !!job.closedSeats?.includes(n),
    });
    const key = JSON.stringify(conditions);
    if (!groups.has(key)) groups.set(key, { ...conditions, quantity: 0, members: [] });
    const group = groups.get(key);
    group.quantity++;
    group.members.push(n);
  }
  return [...groups.values()];
}

export const sendingOffer=c=>c.stage==='Offer' && c.offer?.state==='Approved' && !!c.offer.delivery;
export function committedOffer(c, today = date()) {
  return (
    c.stage === 'Offer' &&
    (c.offer?.state==='Accepted' || c.offer?.priorExpires>=today ||
      (['Sent','Counter'].includes(c.offer?.state) && !(c.offer.expires<today)))
  );
}

// Copy first. A failed reconciliation must leave the original snapshot intact.
export function migrateHiringGroups(snapshot) {
  const db = structuredClone(snapshot);
  for (const job of db.jobs) {
    if (job.hiringGroups) continue;
    const rows = hiringGroups(job);
    const links = new Map();
    const occupied = new Set(job.taken || []);
    const active = new Set();
    const failed = () => {
      throw Error('Cannot reconcile hiring quantities for ' + job.id);
    };
    job.hiringGroups = rows.map(({ members, ...group }, i) => {
      const id = job.id + ':group:' + (i + 1);
      for (const n of members) links.set(n, id);
      return { ...group, id, filled: members.filter((n) => occupied.has(n)).length };
    });
    if (
      links.size !== (job.funded ?? job.qty) ||
      occupied.size !== (job.taken || []).length ||
      [...occupied].some((n) => !links.has(n) || job.closedSeats?.includes(n))
    )
      failed();
    const attach = (record) => {
      if (record.seat == null) return;
      record.groupId = links.get(record.seat);
      if (!record.groupId) failed();
      delete record.seat;
    };
    for (const c of db.candidates || []) {
      if (c.job !== job.id) continue;
      if (committedOffer(c)) {
        if (
          !links.has(c.seat) ||
          active.has(c.seat) ||
          occupied.has(c.seat) ||
          job.closedSeats?.includes(c.seat)
        )
          failed();
        active.add(c.seat);
      }
      if (c.stage === 'Hired' && c.seat != null) occupied.add(c.seat);
      attach(c);
    }
    for (const person of db.people || []) {
      for (const a of person.assignments || [])
        if (a.job === job.id) {
          if (a.seat != null) occupied.add(a.seat);
          attach(a);
        }
    }
    for (const m of db.moves || []) if (m.job === job.id) attach(m);
    for (const change of job.sourceChanges || []) attach(change);
    for (const [i, { members }] of rows.entries()) {
      job.hiringGroups[i].filled = members.filter((n) => occupied.has(n)).length;
    }
    if (occupied.size !== (job.filled ?? 0) || [...active].some((n) => occupied.has(n))) failed();
    for (const k of [
      'seatPlan',
      'seatExpiry',
      'taken',
      'closedSeats',
      'sources',
      'costRows',
      'raisedCaps',
    ])
      delete job[k];
  }
  return db;
}
