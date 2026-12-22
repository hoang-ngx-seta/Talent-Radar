import { scenario } from './decision.js';

const relevant = (h) => !h.assignment && ['TA Manager', 'CPO'].includes(h.role);
const eventId = (j, h, i) => [j.id, h.role, h.time, i].join('-');
function entries(job) {
  return (job.history || [])
    .map((h, i) => ({
      id: eventId(job, h, i),
      job: job.id,
      title: job.title,
      project: job.client,
      role: h.role,
      actor: h.actor || h.role,
      time: h.time,
      gate: h.gate,
      reason: h.financeNote || h.reason,
      assignment: h.assignment,
    }))
    .filter(relevant);
}

// Freeze only committed changes. The same IDs drive the report and the CEO inbox.
export function journal(before, after, role, actor) {
  const events = [];
  for (const job of after.jobs) {
    const old = before.jobs.find((j) => j.id === job.id);
    const seen = new Set(old ? entries(old).map((e) => e.id) : []);
    const added = entries(job).filter((e) => !seen.has(e.id));
    if (
      !added.length &&
      old &&
      ['TA Manager', 'CPO'].includes(role) &&
      old.gate !== job.gate &&
      (old.gate === role || ['Cancelled', 'Withdrawn'].includes(job.gate))
    )
      added.push({
        id: crypto.randomUUID(),
        job: job.id,
        project: job.client,
        title: job.title,
        role,
        time: Date.now(),
        gate: job.gate,
        reason: job.reason,
      });
    for (const e of added) {
      const { count, internal, pool, open, total, margin, revenue } = scenario(job);
      events.push({
        ...e,
        actor: e.actor && e.actor !== e.role ? e.actor : actor || e.role,
        kind:
          old?.changeSource ||
          job.changeSource ||
          old?.sourceChanges?.length !== job.sourceChanges?.length
            ? 'source'
            : old?.amendment || job.amendment
              ? 'amendment'
              : 'request',
        count,
        internal,
        pool,
        open,
        total,
        margin: job.finalDecision?.gm ?? margin,
        dm:job.finalDecision?.dm,
        policy:structuredClone(job.policySnapshot),
        revenue,
        due: job.due,
      });
    }
  }
  for (const c of after.candidates) {
    const old = before.candidates.find((x) => x.id === c.id)?.offer;
    const o = c.offer;
    if (
      !o ||
      (old?.state === o.state && !(!old?.recommendation && o.recommendation)) ||
      !(
        (role==='CPO' && o.recommendation && !old?.recommendation) ||
        (o.approver === 'CPO' && ['Approved', 'Returned'].includes(o.state)) ||
        (role === 'TA Manager' && ['Draft', 'Returned'].includes(o.state))
      )
    )
      continue;
    const j = after.jobs.find((x) => x.id === c.job);
    if (j)
      events.push({
        id: crypto.randomUUID(),
        kind: 'offer',
        job: j.id,
        project: j.client,
        title: j.title,
        role: o.approver || role,
        actor: actor || role,
        gate: o.state==='Draft' && o.recommendation ? 'CEO' : o.state,
        application:c.id, offerVersion:o.version, dm:o.dm,
        policy:structuredClone(j.policySnapshot),
        terms:{salary:o.salary,high:o.authority?.high??o.requestedHigh,bonus:o.bonus,charges:structuredClone(o.charges)},
        time: Date.now(),
        reason: o.reason || o.recommendation?.reason,
        margin: o.margin,
      });
  }
  if (events.length) after.decisions = [...(before.decisions || []), ...events];
}

export function decisionRows(db, jobs, access) {
  if (!['CEO', 'CPO'].includes(access.role) || !access.can('approvals')) return [];
  const allowed = new Set(jobs.map((j) => j.id));
  const records = new Map(jobs.flatMap(entries).map((e) => [e.id, e]));
  for (const e of db.decisions || []) if (allowed.has(e.job)) records.set(e.id, e);
  const finance = ['rate', 'budget', 'margin', 'offer'].every((k) => access.field(k) > 0);
  return Array.from(records.values(), (e) =>
    finance
      ? e
      : {
          id: e.id,
          job: e.job,
          project: e.project,
          title: e.title,
          time: e.time,
          role: e.role,
          actor: e.actor,
          gate: e.gate,
          kind: e.kind,
          count: e.count,
          internal: e.internal,
          pool: e.pool,
          open: e.open,
        },
  ).sort((a, b) => b.time - a.time);
}
