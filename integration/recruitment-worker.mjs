// Server-only. A host owns the authenticated providers and invokes tick on its scheduler.
// Do not mount tick as a browser command or take provider URLs from a user request.
import { policyFor } from '../lab/v2/access.js';
import { remindersFor } from '../lab/v2/reminders.js';
import { offerDecision, upgrade } from '../lab/v2/model.js';
import { hiringSnapshot } from '../lab/v2/hiringLimits.js';
import { hiddenReason } from '../lab/v2/profilePolicy.js';
import { projectJob } from '../lab/v2/projectScope.js';

const keyOf = (parts) => JSON.stringify(parts);
export function notificationTasks(db, now) {
  const tasks = [];
  for (const u of db.directory || []) {
    if (u.disabled || !u.id || !u.name) continue;
    const access = policyFor(db, u.id);
    if (!access.has('ta_manager') && !access.has('recruiter')) continue;
    const position = (c) => access.data.jobs.find((j) => j.id === c.job);
    const d = { access, rec: access.has('recruiter'), db: { rules: db.rules }, position };
    for (const c of access.data.candidates) {
      if (hiddenReason(c, db.profilePolicy) || (c.job && !position(c))) continue;
      const grant = c.job ? access.forJob(position(c)) : access;
      if (!grant.can('manage')) continue;
      for (const event of remindersFor(c, d, now)) {
        for (const channel of ['teams', 'email']) {
          const mode = db.rules?.notifications?.[event.type]?.[channel];
          if (!['immediate', 'digest'].includes(mode)) continue;
          const key = keyOf([u.id, channel, c.id, event.type, event.base, event.at]);
          tasks.push({
            key,
            to: u.id,
            channel,
            mode,
            event: { type: event.type, id: c.id, at: event.at },
          });
        }
      }
    }
  }
  return tasks;
}

export function recruitmentWorker(sql) {
  sql.exec(`CREATE TABLE IF NOT EXISTS recruitment_outbox(
  key TEXT PRIMARY KEY, first INTEGER, attempts INTEGER DEFAULT 0,
  next INTEGER, state TEXT, lease INTEGER DEFAULT 0, channel TEXT, recipient TEXT)`);
  const row = () => sql.prepare('SELECT * FROM workforce WHERE id=1').get();
  const read = () => upgrade(JSON.parse(row().body));
  const get = (key) => sql.prepare('SELECT * FROM recruitment_outbox WHERE key=?').get(key);
  const save = sql.prepare(
    'UPDATE workforce SET revision=revision+1,body=? WHERE id=1 AND revision=?',
  );
  function commit(fn) {
    const { body, revision } = row(),
      db = upgrade(JSON.parse(body));
    if (!fn(db)) return false;
    db.revision = revision + 1;
    return !!save.run(JSON.stringify(hiringSnapshot(upgrade(db))), revision).changes;
  }
  // Rebuild the payload from current scoped data. No contact details, salaries or CVs in outbox.
  async function notify(provider, now, digest) {
    const active = notificationTasks(read(), now),
      batches = new Map();
    for (const item of active) {
      const s = get(item.key);
      if (s && (s.state !== 'pending' || s.next > now || s.lease > now)) continue;
      if (item.mode === 'digest' && !digest && !s?.attempts) continue;
      const batch = item.mode === 'digest' ? keyOf([item.channel, item.to]) : item.key;
      if (!batches.has(batch)) batches.set(batch, []);
      batches.get(batch).push(item);
    }
    for (const tasks of batches.values()) {
      const fresh = new Map(notificationTasks(read(), now).map((x) => [x.key, x]));
      const send = [];
      for (const item of tasks) {
        if (fresh.get(item.key)?.mode !== item.mode) continue;
        sql
          .prepare(
            "INSERT OR IGNORE INTO recruitment_outbox(key,first,next,state,channel,recipient) VALUES(?,?,?,'pending',?,?)",
          )
          .run(item.key, now, now, item.channel, item.to);
        if (
          sql
            .prepare(
              "UPDATE recruitment_outbox SET lease=? WHERE key=? AND state='pending' AND next<=? AND lease<=?",
            )
            .run(now + 60000, item.key, now, now).changes
        )
          send.push(item);
      }
      if (!send.length) continue;
      const { channel, to, mode } = send[0];
      let ok = false;
      try {
        ok =
          (
            await provider({
              channel,
              to,
              mode,
              events: send.map((x) => ({ ...x.event, idempotencyKey: x.key })),
            })
          )?.ok === true;
      } catch {}
      for (const item of send) {
        const s = get(item.key),
          delay = [1, 5, 15][s.attempts];
        const state = ok ? 'sent' : channel === 'teams' && delay ? 'pending' : 'failed';
        sql
          .prepare(
            'UPDATE recruitment_outbox SET state=?,attempts=attempts+1,next=?,lease=0 WHERE key=? AND lease=?',
          )
          .run(state, delay ? s.first + delay * 60000 : now, item.key, now + 60000);
      }
    }
  }
  function handoffs(db) {
    const rows = [];
    for (const c of db.candidates) {
      const o = c.onboarding;
      if (o?.status === 'Completed' && o.workVerity)
        rows.push({ kind: 'hire', id: c.id, job: c.job, day: o.completed, link: o.workVerity });
    }
    for (const m of db.moves || []) {
      if (m.joined?.workVerity)
        rows.push({
          kind: 'move',
          id: m.id,
          job: m.job,
          day: m.joined.day,
          link: m.joined.workVerity,
        });
    }
    return rows.filter((x) => x.id && ['Verify identity', 'Pending'].includes(x.link.status));
  }
  async function reconcile(providers) {
    const initial = read();
    const errors = [];
    async function queryProvider(name, payload) {
      try {
        return await providers[name](Object.freeze(payload));
      } catch {
        errors.push({ provider: name, id: payload.id });
        return null;
      }
    }
    if (providers.workVerity)
      for (const row of handoffs(initial)) {
        const { kind, id, job, day, link } = row;
        const j = initial.jobs.find((x) => x.id === job);
        if (!j) continue;
        const key = keyOf([kind, id, job, day]);
        const verify = link.status === 'Verify identity';
        const result = await queryProvider('workVerity', {
          key,
          kind,
          id,
          job,
          day,
          workerId: link.workerId,
          destination: projectJob(j) ? 'Project' : 'Pool',
          operation: verify ? 'identityStatus' : 'handoff',
        });
        if (!result || result.key !== key || !result.reference?.trim()) continue;
        // Only the authenticated HR service can resolve a duplicate. No identity inference here.
        if (verify && (!result.hrDecisionBy || !['same', 'different'].includes(result.decision)))
          continue;
        if (verify && result.decision === 'same' && !result.workerId) continue;
        if (!verify && !['linked', 'duplicate'].includes(result.status)) continue;
        if (
          !verify &&
          result.status === 'linked' &&
          (!result.workerId || (link.workerId && link.workerId !== result.workerId))
        )
          continue;
        commit((db) => {
          const current = handoffs(db).find(
            (x) => x.kind === kind && x.id === id && x.day === day && x.job === job,
          );
          if (!current || current.link.status !== link.status) return false;
          const out = current.link;
          out.reference = result.reference;
          if (verify) {
            out.hrDecision = {
              decision: result.decision,
              by: result.hrDecisionBy,
              reference: result.reference,
            };
            if (result.decision === 'same') out.workerId = result.workerId;
            out.status = 'Pending';
          } else if (result.status === 'duplicate') out.status = 'Verify identity';
          else Object.assign(out, { status: 'Linked', workerId: result.workerId });
          return true;
        });
      }
    if (providers.offerStatus)
      for (const c of initial.candidates) {
        const o = c.offer,
          dispatch = o?.delivery;
        if (!dispatch || o.state !== 'Approved' || c.stage !== 'Offer') continue;
        const query = { id: c.id, version: o.version, reference: dispatch.reference };
        const reply = await queryProvider('offerStatus', query);
        if (
          !reply ||
          !['Delivered', 'FailedSend'].includes(reply.state) ||
          !reply.proof?.trim() ||
          Object.keys(query).some((k) => reply[k] !== query[k])
        )
          continue;
        commit((db) => {
          const current = db.candidates.find((x) => x.id === c.id)?.offer;
          if (current?.version !== query.version || current.delivery?.reference !== query.reference)
            return false;
          offerDecision(
            db,
            c.id,
            reply.state,
            { actor: 'delivery-provider', version: query.version, reference: reply.proof },
            'TA Manager',
          );
          return true;
        });
      }
    return errors;
  }
  return {
    async tick(providers, { now = Date.now(), digest = false } = {}) {
      if (providers.notify) await notify(providers.notify, now, digest);
      return providers.workVerity || providers.offerStatus ? reconcile(providers) : [];
    },
    failures(identity) {
      const db = read();
      if (
        !db.directory?.some((u) => u.id === identity && !u.disabled) ||
        !policyFor(db, identity).can('settings')
      )
        throw Error('Access denied.');
      return sql
        .prepare(
          "SELECT channel,recipient,first,attempts FROM recruitment_outbox WHERE state='failed'",
        )
        .all();
    },
  };
}
