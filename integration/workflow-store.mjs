// Server-only adapter. Supply the authenticated directory ID from the host session,
// never an ID or role from the request body. One database per tenant.
import { DatabaseSync } from 'node:sqlite';
import { assertWrite, policyFor } from '../lab/v2/access.js';
import { journal } from '../lab/v2/journal.js';
import { transition } from '../lab/v2/workflow.js';
import { offerDecision, settleOffer, upgrade } from '../lab/v2/model.js';

export function workflowStore(path, initial) {
  const sql = new DatabaseSync(path);
  sql.exec(
    'PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS workforce(id INTEGER PRIMARY KEY CHECK(id=1),revision INTEGER NOT NULL,body TEXT NOT NULL)',
  );
  if (initial)
    sql
      .prepare('INSERT OR IGNORE INTO workforce VALUES(1,?,?)')
      .run(initial.revision ?? 0, JSON.stringify(initial));
  function read(identity) {
    const row = sql.prepare('SELECT * FROM workforce WHERE id=1').get();
    if (!row) throw Error('Missing workforce data');
    const db = upgrade(JSON.parse(row.body));
    if (!identity || !db.directory?.some((u) => u.id === identity && !u.disabled))
      throw Error('Access denied.');
    return { db, revision: row.revision, a: policyFor(db, identity) };
  }
  return {
    close: () => sql.close(),
    snapshot(identity) {
      const { revision, a } = read(identity);
      return { revision, ...a.data };
    },
    run(identity, revision, command) {
      sql.exec('BEGIN IMMEDIATE');
      try {
        const { db, a, revision: current } = read(identity);
        if (current !== revision) throw Error('Stale revision');
        const next = structuredClone(db);
        const { type, id } = command;
        const c = next.candidates.find((x) => x.id === id);
        const job = next.jobs.find((j) => j.id === (type === 'review' ? id : c?.job));
        if (!job || !a.includesJob(job)) throw Error('Access denied.');
        const grant = a.forJob(job);
        let role = a.role;
        if (type === 'review') {
          role = job.gate;
          const permission = { 'TA Manager': 'ta', CPO: 'budget', CEO: 'exception' }[role];
          if (
            !permission ||
            !grant.can(permission) ||
            !grant.can('approvals') ||
            job.requesterId === identity ||
            job.submittedBy === identity ||
            (role === 'CEO' && (!job.recommendation || job.recommendation.by === identity))
          )
            throw Error('Access denied.');
          transition(next, id, role, { ...command.values, actor: identity, identity });
        } else if (type === 'send') {
          if (
            !a.data.candidates.some((x) => x.id === id) ||
            !grant.can('manage') ||
            !grant.can('offers') ||
            grant.field('offer') !== 2
          )
            throw Error('Access denied.');
          offerDecision(next, id, 'Sent', {}, grant.can('ta') ? 'TA Manager' : 'Recruiter');
        } else if (type === 'settle') {
          settleOffer(next, id, a, command.reference);
        } else throw Error('Access denied.');
        assertWrite(db, next, a);
        journal(db, next, role, identity);
        next.log.unshift({ timestamp: Date.now(), role, actor: identity, msg: type, id });
        next.revision = revision + 1;
        sql
          .prepare('UPDATE workforce SET revision=?, body=? WHERE id=1')
          .run(next.revision, JSON.stringify(next));
        sql.exec('COMMIT');
        return next.revision;
      } catch (error) {
        sql.exec('ROLLBACK');
        throw error;
      }
    },
  };
}
