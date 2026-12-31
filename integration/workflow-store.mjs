import {resolveIdentity} from '../lab/v2/identityReview.js';
import {recruitmentWorker} from './recruitment-worker.mjs';
import {requestControl} from '../lab/v2/requestControls.js';
import {cancellation} from '../lab/v2/cancellation.js';
import { hiringSnapshot } from '../lab/v2/hiringLimits.js';
import {feedback,endorse,answer} from '../lab/v2/staffingReview.js';
import { completeHandoff } from '../lab/v2/candidateFlow.js';
import { contractDecision } from '../lab/v2/poPolicy.js';
import { moveSaving, extendApproval, extendSeat } from '../lab/v2/commitments.js';
import {applyJoining} from '../lab/v2/joining.js';
import {profileCommand} from '../lab/v2/profilePolicy.js';
import {setWeights} from '../lab/v2/candidateFlow.js';
import { date } from '../lab/v2/model.js';
// Server-only adapter. Supply the authenticated directory ID from the host session,
// never an ID or role from the request body. One database per tenant.
import { DatabaseSync } from 'node:sqlite';
import { assertWrite, policyFor } from '../lab/v2/access.js';
import { journal } from '../lab/v2/journal.js';
import { confirmDelivery, transition } from '../lab/v2/workflow.js';
import { startOffer, offerDecision, settleOffer, upgrade } from '../lab/v2/model.js';

export function workflowStore(path, initial) {
  const sql = new DatabaseSync(path);
  sql.exec(
    'PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS workforce(id INTEGER PRIMARY KEY CHECK(id=1),revision INTEGER NOT NULL,body TEXT NOT NULL)',
  );
  // R1 dry run only. Keep source references separate from operational records.
  sql.exec(`CREATE TABLE IF NOT EXISTS intake_review (
    source TEXT NOT NULL, external_id TEXT NOT NULL, revision TEXT NOT NULL,
    approval_ref TEXT NOT NULL, contract_ref TEXT NOT NULL, imported_by TEXT NOT NULL,
    PRIMARY KEY(source,external_id,revision)
  )`);
  if (initial)
    sql
      .prepare('INSERT OR IGNORE INTO workforce VALUES(1,?,?)')
      .run(initial.revision ?? 0, JSON.stringify(hiringSnapshot(initial)));
  function read(identity) {
    const row = sql.prepare('SELECT * FROM workforce WHERE id=1').get();
    if (!row) throw Error('Missing workforce data');
    const db = upgrade(JSON.parse(row.body));
    if (!identity || !db.directory?.some((u) => u.id === identity && !u.disabled))
      throw Error('Access denied.');
    return { db, revision: row.revision, a: policyFor(db, identity) };
  }
  return {
    worker: recruitmentWorker(sql),
    close: () => sql.close(),
    stageIntake(identity, input) {
      const { a } = read(identity);
      if (!a.has('ta_manager') || !a.can('ta')) throw Error('Access denied.');
      const fields = ['source','externalId','revision','approvalRef','contractRef'];
      const values = fields.map(k => {
        const v = input[k] ?? '';
        if (typeof v !== 'string' || v.length > 256) throw Error('Check source reference.');
        return v.trim();
      });
      const [source, id, revision, approval, contract] = values;
      if (!source || !id || !revision) throw Error('Check source reference.');
      const result = sql.prepare('INSERT INTO intake_review VALUES(?,?,?,?,?,?) ON CONFLICT DO NOTHING')
        .run(...values,identity);
      if (!result.changes) {
        const old = sql.prepare('SELECT * FROM intake_review WHERE source=? AND external_id=? AND revision=?')
          .get(source,id,revision);
        if (old.approval_ref !== approval || old.contract_ref !== contract)
          throw Error('Source revision changed.');
      }
      return {duplicate: !result.changes, state: approval && contract ? 'Pending reconciliation' : 'Pending verification'};
    },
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
        const job = next.jobs.find(
          (j) =>
            j.id ===
            (['control','cancel','weights','closeJob','answer','feedback','endorse','review', 'confirmDelivery', 'contract', 'extendSeat', 'extendApproval', 'moveSaving'].includes(type) ? id : c?.job),
        );
        if (!['identity','profile'].includes(type) && (!job || !a.includesJob(job))) throw Error('Access denied.');
        const grant = job && a.forJob(job);
        let role = a.role;
        if(type==='identity')resolveIdentity(next,a,{...command,at:Date.now()});
        else if(type==='control')requestControl(next,a,{...command,at:Date.now()});
        else if(type==='cancel')cancellation(next,a,{...command,at:Date.now()});
        else if(type==='answer'){
          answer(job,a,command.question,command.reason);
          role='Hiring Manager';
        } else if (type==='feedback') {
          feedback(job,a,command.action,command.reason);
          role='Recruiter';
        } else if(type==='endorse'){
          endorse(job,a,command.person,command.reason,command.accept);
          role='Hiring Manager';
        } else if (type === 'confirmDelivery') {
          if (!grant.can('endorse')) throw Error('Access denied.');
          role = 'Hiring Manager';
          confirmDelivery(next, id, identity, command.reason);
        } else if (type === 'review') {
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
        } else if(type==='joining' || type==='closeJob') {
          applyJoining(next,a,{id,action:type==='closeJob'?'close':command.action,day:command.day,note:command.note});
        } else if(type==='profile') {
          profileCommand(next,a,{id,action:command.action,value:command.value,note:command.note,evidence:command.evidence});
        } else if(type==='weights') {
          setWeights(next,a,id,command.values);
        } else if (type === 'handoff') {
          const owner = {pm:'hiring_manager', finance:'cpo'}[command.step];
          if (!['pm','finance'].includes(command.step) || !grant.has(owner) ||
              !grant.can(command.step === 'pm' ? 'endorse' : 'reconcile') ||
              !a.data.candidates.some(x => x.id === id) || !command.day)
            throw Error('Access denied.');
          role = command.step === 'pm' ? 'Hiring Manager' : 'CPO';
          completeHandoff(next, id, command.step, [owner], identity, command.day);
        } else if (type === 'contract') {
          contractDecision(job, grant, identity, command.value, command.confirm === true, command.reference);
        } else if (type === 'moveSaving') {
          if (command.from?.job !== job.id) throw Error('Access denied.');
          moveSaving(next, a, command, date());
        } else if (type === 'extendApproval') {
          if(!Number.isInteger(command.group))throw Error('Check approval expiry.');
          extendApproval(job,a,command.group,command.until,command.reason,date());
        } else if (type === 'extendSeat') {
          extendSeat(job, a, command.seat, command.until, command.reason, date());
        } else if (type === 'offer') {
          if (!a.data.candidates.some((x) => x.id === id)) throw Error('Access denied.');
          const state = command.state;
          if (['Approved', 'Returned'].includes(state)) {
            role = c.offer?.recommendation ? 'CEO' : 'CPO';
            if (!grant.has(role.toLowerCase()) || !grant.can('approveOffer'))
              throw Error('Access denied.');
          } else {
            if (
              !['Draft', 'Accepted', 'Declined', 'Counter'].includes(state) ||
              !grant.can('manage') ||
              grant.field('offer') !== 2
            )
              throw Error('Access denied.');
            role = grant.has('ta_manager') ? 'TA Manager' : 'Recruiter';
          }
          if (c.offer && command.version !== c.offer.version) throw Error('Offer version changed.');
          if(state==='Draft' && c.stage==='Interview') {
            startOffer(next,id,{...command.values,job:job.id,actor:identity},role);
            c.offer.authorId=identity;
          } else offerDecision(
            next,
            id,
            state,
            { ...command.values, actor: identity, version: command.version },
            role,
          );
        } else if (type === 'send' || type==='delivery') {
          if(type==='delivery' && !['Reserve','Unknown','Delivered','FailedSend'].includes(command.state)) throw Error('Access denied.');
          if (
            !a.data.candidates.some((x) => x.id === id) ||
            !grant.can('manage') ||
            !grant.can('offers') ||
            grant.field('offer') !== 2
          )
            throw Error('Access denied.');
          offerDecision(
            next,
            id,
            type==='send'?'Sent':command.state,
            { actor:identity,reference: command.reference, version: command.version },
            grant.can('ta') ? 'TA Manager' : 'Recruiter',
          );
        } else if (type === 'settle') {
          settleOffer(next, id, a, command.reference);
        } else throw Error('Access denied.');
        assertWrite(db, next, a);
        journal(db, next, role, identity);
        next.log.unshift({ timestamp: Date.now(), role, actor: identity, msg: type, id });
        next.revision = revision + 1;
        sql
          .prepare('UPDATE workforce SET revision=?, body=? WHERE id=1')
          .run(next.revision, JSON.stringify(hiringSnapshot(next)));
        sql.exec('COMMIT');
        return next.revision;
      } catch (error) {
        sql.exec('ROLLBACK');
        throw error;
      }
    },
  };
}
