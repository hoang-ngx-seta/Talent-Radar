import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { workflowStore } from './workflow-store.mjs';
import { seed } from '../lab/v2/model.js';
test('two sessions cannot decide one revision twice or supply an approver identity', () => {
  const dir = mkdtempSync(join(tmpdir(), 'radar-store-')),
    path = join(dir, 'db.sqlite');
  const data = seed();
  data.directory = [
    { id: 'budget-user', name: 'Budget', roles: ['cpo'] },
    { id: 'decision-user', name: 'Executive', roles: ['ceo'] },
  ];
  const a = workflowStore(path, data),
    b = workflowStore(path);
  try {
    const request = {
      type: 'review',
      id: 'j6',
      values: { decision: 'return', reason: 'Needs detail', actor: 'spoofed' },
    };
    const rev = a.snapshot('budget-user').revision;
    assert.throws(() => b.snapshot('ceo'), /Access denied/);
    assert.throws(() => b.run('decision-user', rev, request), /Access denied/);
    assert.equal(a.run('budget-user', rev, request), rev + 1);
    assert.throws(() => b.run('budget-user', rev, request), /Stale/);
    const j = b.snapshot('budget-user').jobs.find((j) => j.id === 'j6');
    assert.equal(j.gate, 'TA Manager');
    assert.equal(j.history.at(-1).actor, 'budget-user');
  } finally {
    a.close();
    b.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('C02 C04 C06 require independent sign-off and the current offer version', async () => {
  const { date } = await import('../lab/v2/model.js');
  const { prepareInterview } = await import('../lab/offerFixture.js');
  const data = seed();
  data.directory = [
    { id: 'budget', name: 'Budget', roles: ['cpo'] },
    { id: 'executive', name: 'Executive', roles: ['ceo'] },
    { id: 'lead', name: 'Lead', roles: ['ta_manager'] },
    { id: 'ta', name: 'Linh Pham', roles: ['recruiter'] },
  ];
  prepareInterview(data, 'c2');
  data.jobs[2].delegation.to = 'budget';
  data.jobs[2].owner = 'Linh Pham';
  data.jobs[2].commercialStatus = 'Unconfirmed';
  const s = workflowStore(':memory:', data);
  const run = (user, cmd) => s.run(user, s.snapshot(user).revision, cmd);
  try {
    const contract = { type: 'contract', id: 'j2', value: 'Signed' };
    run('budget', contract);
    assert.throws(() => run('budget', { ...contract, confirm: true }), /Access denied/);
    const draft = {
      type: 'offer',
      id: 'c2',
      state: 'Draft',
      values: { salary: 1900, high: 2000, start: date(4), expires: date(2) },
    };
    assert.throws(() => run('ta', draft));
    run('lead', draft);
    run('budget', {
      type: 'offer',
      id: 'c2',
      state: 'Approved',
      version: 1,
      values: { reason: 'In scope' },
    });
    const send = { type: 'send', id: 'c2', reference: 'Letter-1', version: 1 };
    assert.throws(() => run('ta', send), /Pending contract/);
    run('executive', { ...contract, confirm: true });
    assert.throws(() => run('ta', { ...send, version: 2 }), /version/);
    run('ta', send);
    assert.equal(s.snapshot('ta').candidates.find((c) => c.id === 'c2').offer.state, 'Sent');
  } finally {
    s.close();
  }
});

test('TC6 US03 CEO funds 2 of 5, minimum 3, only requesting HM can release seats once', async () => {
  const { transition } = await import('../lab/v2/workflow.js');
  const db = seed(), j = db.jobs[6];
  db.directory = ['receiving','other'].map(id=>({id,name:id,roles:['hiring_manager'],scope:'all'}));
  Object.assign(j,{selected:[],checked:[],talentIds:[],qty:5,minPeople:3,monthly:10000,
    skills:['Unique'],requesterId:'receiving',low:1000,high:3000,
    seatPlan:Array.from('ABCDE',id=>({id,kind:'new'}))});
  transition(db,j.id,'CPO',{status:'Budgeted',funded:5,costRows:j.seatPlan.map(()=>({high:2200})),actor:'budget',oppose:true,cpoNote:'Review scope'});
  transition(db,j.id,'CEO',{funded:2,partialReason:'Budget',actor:'executive',remainder:'TA Manager'});
  assert.equal(j.gate,'Hiring Manager');
  assert.equal(j.conditionalApproval.decision.count,2);
  const store=workflowStore(':memory:',db);
  try {
    const cmd={type:'confirmDelivery',id:j.id,reason:'Phase one'};
    const rev=store.snapshot('receiving').revision;
    assert.throws(()=>store.run('other',rev,cmd));
    assert.throws(()=>store.run('receiving',rev,{...cmd,reason:' '}));
    store.run('receiving',rev,cmd);
    const result=store.snapshot('receiving').jobs.find(x=>x.id===j.id);
    assert.equal(result.gate,'Approved');
    assert.equal(result.qty,2);
    assert.equal(result.seatPlan.length,2);
    assert.throws(()=>store.run('receiving',rev+1,cmd));
  } finally {store.close();}
});

test('US16 stage legacy references separately, retry without inventing approvals or duplicating rows',()=>{
  const data=seed();
  data.directory=[{id:'lead',name:'TAM',roles:['ta_manager']},{id:'r',name:'TA',roles:['recruiter']}];
  const s=workflowStore(':memory:',data);
  try {
    const before=s.snapshot('lead');
    const input={source:'HR',externalId:'JD-1',revision:'1',contractRef:' ',approvalRef:''};
    assert.throws(()=>s.stageIntake('r',input));
    assert.deepEqual(s.stageIntake('lead',input),{duplicate:false,state:'Pending verification'});
    assert.equal(s.stageIntake('lead',input).duplicate,true);
    assert.throws(()=>s.stageIntake('lead',{...input,approvalRef:'A'}),/revision/);
    assert.equal(s.stageIntake('lead',{...input,revision:'2',approvalRef:'A',contractRef:'C'}).state,'Pending reconciliation');
    assert.deepEqual(s.snapshot('lead'),before);
  }finally{s.close();}
});

test('TC6 US07 two TA sessions submit the final approved offer, US14 scoped snapshots omit GM',async()=>{
  const {date,offerDecision}=await import('../lab/v2/model.js');
  const {prepareInterview}=await import('../lab/offerFixture.js');
  const db=seed(),j=db.jobs[2],c=db.candidates[2];
  j.qty=j.filled+1;j.funded=j.qty;j.owner='TA';c.owner='TA';
  prepareInterview(db,c.id);
  offerDecision(db,c.id,'Draft',{salary:1900,expires:date(2),start:date(3)},'TA Manager');
  offerDecision(db,c.id,'Approved',{actor:'cpo'},'CPO');
  const other={...structuredClone(c),id:'c-other',name:'B',email:'b@example.test',phone:'',person:'b'};
  db.candidates.push(other);
  db.directory=['ta1','ta2'].map(id=>({id,name:'TA',roles:['recruiter']}));
  db.directory.push({id:'it',name:'IT',roles:['super_admin']});
  const dir=mkdtempSync(join(tmpdir(),'radar-r1-')),path=join(dir,'r1.db');
  const a=workflowStore(path,db),b=workflowStore(path);
  try {
    const rev=a.snapshot('ta1').revision;
    for(const user of ['ta1','it']){
      const d=a.snapshot(user);
      for(const row of d.candidates)assert.equal(row.offer?.margin,undefined);
      for(const job of d.jobs)assert.equal(job.policySnapshot,undefined);
    }
    assert.equal(b.snapshot('ta2').revision,rev);
    const send=id=>({type:'send',id,reference:'ref-'+id,version:1});
    const delivery=state=>({...send(c.id),type:'delivery',state});
    a.run('ta1',rev,delivery('Reserve'));
    assert.throws(()=>b.run('ta2',rev+1,send(other.id)),/seat|committed/i);
    a.run('ta1',rev+1,delivery('Unknown'));
    assert.throws(()=>b.run('ta2',rev+2,send(other.id)),/seat|committed/i);
    a.run('ta1',rev+2,delivery('FailedSend'));
    b.run('ta2',rev+3,{...delivery('Reserve'),id:other.id});
    b.run('ta2',rev+4,{...delivery('Delivered'),id:other.id});
    assert.throws(()=>a.run('ta1',rev+5,send(c.id)),/seat|committed/i);
    assert.throws(()=>b.run('ta2',rev,send(other.id)),/Stale/);
    assert.equal(b.snapshot('ta2').candidates.filter(x=>x.job===j.id && x.offer?.state==='Sent').length,1);
  } finally {a.close();b.close();rmSync(dir,{recursive:true,force:true});}
});

test('JN1 receiving HM confirms Joined once without creating an employee', async () => {
  const {date} = await import('../lab/v2/model.js');
  const db = seed(), c = db.candidates[2], j = db.jobs[2];
  j.requesterId = 'receiver';
  c.stage = 'Hired';
  c.onboarding = {status:'Pending', start: date(-15)};
  db.directory = [
    {id:'tam',roles:['ta_manager']}, {id:'receiver',roles:['hiring_manager']},
    {id:'other',roles:['hiring_manager'],scope:'all'}, {id:'budget',roles:['cpo']},
  ].map(u=>({...u,name:u.id}));
  const s = workflowStore(':memory:',db);
  const run = (id,cmd)=>s.run(id,s.snapshot(id).revision,{id:c.id,...cmd});
  try {
    const command={type:'joining',action:'join',day:date(-15),note:'HR-1'};
    assert.throws(()=>run('tam',command));
    assert.throws(()=>run('other',command));
    const before=s.snapshot('receiver').people;
    run('receiver',command);
    assert.throws(()=>run('receiver',command));
    assert.deepEqual(s.snapshot('receiver').people,before);
    assert.equal(s.snapshot('receiver').candidates.find(x=>x.id===c.id).onboarding.completed,date(-15));
  } finally {s.close();}
});

test('two TA sessions cannot start offers for the same person on different jobs', async () => {
  const { date, addApplication } = await import('../lab/v2/model.js');
  const { prepareInterview } = await import('../lab/offerFixture.js');
  const data = seed();
  data.directory = ['one', 'two'].map((id) => ({ id, name: id, roles: ['ta_manager'] }));
  const other = addApplication(data, 'c0', 'j1');
  other.stage = 'Interview';
  for (const id of ['c0', other.id]) prepareInterview(data, id);
  const dir = mkdtempSync(join(tmpdir(), 'radar-offers-'));
  const path = join(dir, 'data.sqlite');
  const a = workflowStore(path, data),
    b = workflowStore(path);
  try {
    const rev = b.snapshot('two').revision;
    const draft = (id) => ({
      type: 'offer',
      state: 'Draft',
      id,
      values: { salary: 1000, expires: date(2), start: date(4) },
    });
    a.run('one', rev, draft('c0'));
    assert.throws(() => b.run('two', rev, draft(other.id)), /Stale/);
    assert.throws(() => b.run('two', rev + 1, draft(other.id)), /committed/);
    assert.equal(b.snapshot('two').candidates.find((x) => x.id === other.id).stage, 'Interview');
  } finally {
    a.close();
    b.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
