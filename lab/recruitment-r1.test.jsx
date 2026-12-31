import {it,expect} from 'vitest';
import {seed,date,offerDecision,recordArrival,receiveHire,withdrawHire,openSeats,settleOffer} from './v2/model.js';
import {contractDecision,expiryDays} from './v2/poPolicy.js';
import {policyFor,assertWrite} from './v2/access.js';
import {completeHandoff} from './v2/candidateFlow.js';
import {prepareInterview} from './offerFixture.js';
import {transition} from './v2/workflow.js';

function example(){
  const db=seed(), c=db.candidates[2], j=db.jobs[2];
  prepareInterview(db,c.id);
  const act=(state,role,v={})=>offerDecision(db,c.id,state,v,role);
  const draft=(extra={})=>act('Draft','TA Manager',{salary:1900,high:2000,expires:date(),start:date(),...extra});
  const approve=()=>act('Approved','CPO',{actor:'cpo'});
  const send=()=>act('Sent','Recruiter',{reference:'send-1',version:1});
  return {db,c,j,act,draft,approve,send};
}
it('US01 TA Manager must explain return to HM and cannot decline',()=>{
  const db=seed(),j=db.jobs[6];
  j.gate='TA Manager';j.requesterId='hm';
  const review=(decision,reason)=>transition(db,j.id,'TA Manager',{decision,reason});
  expect(()=>review('returnHM',' ')).toThrow();
  expect(()=>review('decline','No JD')).toThrow();
  review('returnHM','No JD');
  expect(j).toMatchObject({gate:'Hiring Manager',reason:'No JD'});
});
it('TC1 US02 CPO approves at 42% GM unless opposed',()=>{
  for(const oppose of [false,true]){
    const db=seed(),j=db.jobs[6];
    Object.assign(j,{monthly:5000,qty:1,selected:[],talentIds:[],skills:['Unique']});
    transition(db,j.id,'CPO',{funded:1,status:'Budgeted',cost:2900,oppose,cpoNote:'Review',actor:'cpo'});
    expect(j.gate).toBe(oppose?'CEO':'Approved');
    expect(!!j.recommendation.opposed).toBe(oppose);
  }
});
it('TC3 R01 missing policy blocks drafting for approval and invalidates an unsent decision',()=>{
  const x=example(); x.db.rules={};x.draft();
  expect(x.c.offer).toMatchObject({status:'unknown',route:'blocked'});
  expect(x.approve).toThrow();
  const y=example();y.draft();y.approve();delete y.db.rules.minimumDM;
  expect(y.send).toThrow(/policy/);
});
it.each(['missing','expired','revoked','wrong recipient','lower ceiling'])('TC4 CPO needs no separate grant for an in-budget offer (%s delegation)',kind=>{
  const {j,c,draft,approve,act,send}=example();
  draft();
  if(kind==='missing')delete j.delegation;
  else Object.assign(j.delegation,{'expired':{until:date(-1)},revoked:{revoked:true},'wrong recipient':{to:'other'},'lower ceiling':{high:1950}}[kind]);
  approve();expect(c.offer.approver).toBe('CPO');send();
  expect(c.offer.state).toBe('Sent');
});
it('TC4 does not require a per-job grant at send time',()=>{
  const x=example();x.draft();x.approve();x.j.delegation.until=date(-1);x.send();expect(x.c.offer.state).toBe("Sent");
});
it('TC5 US05 R03 blocks unsigned, missing and stale evidence until independently confirmed',()=>{
  const {j,db,draft,approve,send}=example();
  j.commercialStatus='Pending Signature';delete j.contractRef;delete j.contractDecision;
  draft();approve();expect(send).toThrow(/Pending contract/);
  contractDecision(j,policyFor(db,'cpo'),'cpo','Signed');
  const confirm=ref=>contractDecision(j,policyFor(db,'ceo'),'ceo','Signed',true,ref);
  expect(()=>confirm(' ')).toThrow();confirm('ref-1');
  j.contractRef='ref-2';expect(send).toThrow();j.contractRef='ref-1';send();
});
it.each(['targetGM', 'targetDM'])('TC2 %s below target needs CEO even above minimum', key => {
  const {db, j, c, draft, approve} = example();
  db.rules[key === 'targetGM' ? 'margin' : key] = 75;
  draft();
  approve();
  expect(c.offer.route).toBe('ceo');
  const request = db.jobs[6];
  Object.assign(request, {monthly:5000,qty:1,selected:[],talentIds:[],skills:['Unique']});
  transition(db,request.id,'CPO',{funded:1,status:'Budgeted',cost:2900,cpoNote:'Review',actor:'cpo'});
  expect(request.gate).toBe('CEO');
});
it('US06 unbudgeted bonus needs CEO and old letter cannot be sent',()=>{
  const x=example();x.draft({bonus:1});x.approve();expect(x.c.offer.route).toBe('ceo');expect(x.send).toThrow();
});
it('US09 R04 retains prior employment and allocation on return, separates the three dates',()=>{
  const {j,c,db}=example();
  j.requesterId='hiring_manager';c.stage='Hired';c.email='return@example.test';
  const year=Number(date().slice(0,4))-1,day=n=>year+'-03-'+n;
  c.onboarding={status:'Pending',start:day('01')};
  const old={id:'old-assignment',start:year+'-01-01',end:year+'-02-01',pct:100,job:'prior'};
  db.people.push({id:'former',inactive:true,email:c.email,periods:[{start:old.start,end:old.end}],assignments:[old]});
  recordArrival(db,c.id,policyFor(db,'ta_manager'),day('01'),'hr-1',{documents:true});
  const before=structuredClone(db),hm=policyFor(before,'hiring_manager');
  receiveHire(db,c.id,hm);assertWrite(before,db,hm);
  expect(c.workerId).toBe('former');
  const p=db.people.at(-1);
  expect(p.assignments[0]).toEqual(old);expect(p.periods).toHaveLength(2);
  const pending = structuredClone(db);
  const scopedHM = policyFor(pending,'hiring_manager');
  const priorPeople = scopedHM.data.people.map(person=>person.id);
  completeHandoff(db,c.id,'pm',['hiring_manager'],'hiring_manager',day('05'));
  assertWrite(pending, db, scopedHM);
  expect(policyFor(db,'hiring_manager').data.people.map(person=>person.id)).toEqual(priorPeople);
  const tampered = structuredClone(db);
  tampered.people.at(-1).assignments.at(-1).pct = 20;
  expect(()=>assertWrite(pending,tampered,scopedHM)).toThrow();
  expect(()=>assertWrite(pending,db,policyFor(pending,'ta_manager'))).toThrow();
  const billing = structuredClone(db);
  completeHandoff(db,c.id,'finance',['cpo'],'cpo',day('15'));
  assertWrite(billing,db,policyFor(billing,'cpo'));
  expect(c.handoff).toEqual({hr:day('01'),pm:day('05'),finance:day('15')});
});
it('R06 no tenant expiry fallback',()=>{
  expect(()=>expiryDays({},{})).toThrow();
  expect(expiryDays({rules:{expiryDays:{signed:12}}},{commercialStatus:'Signed'})).toBe(12);
});
it('US17 withdrawal against an expired approval cannot reopen the seat twice',()=>{
  const {j,c,db,draft,approve,send,act}=example();draft();approve();send();act('Accepted','Recruiter');
  j.seatExpiry={[c.seat]:date(-1)};
  withdrawHire(db,c.id,'Candidate withdrew');
  expect(()=>withdrawHire(db,c.id,'Duplicate')).toThrow();
  expect(c.stage).toBe('Hired');
  for (const role of ['ta_manager','cpo']){
    const before=structuredClone(db),a=policyFor(before,role);
    settleOffer(db,c.id,a,'proof-'+role);assertWrite(before,db,a);
  }
  expect(c.stage).toBe('Withdrawn');
  expect(()=>settleOffer(db,c.id,policyFor(db,'cpo'),'again')).toThrow();
  expect(openSeats(j)).not.toContain(c.seat);
});

import React from 'react';
import {render,fireEvent} from '@testing-library/react';
import {vi} from 'vitest';
import {Language} from './v2/i18n.js';
import {Decisions} from './v2/Decisions.jsx';
it.each(['recruiter','super_admin'])('US14 %s financial fields excluded from decisions and Excel',async role=>{
  const db=seed(),access=policyFor(db,role);
  for(const row of db.decisions)Object.assign(row,{margin:47.3,total:784521,revenue:948251});
  const view=render(<Language.Provider value={{lang:'en',locale:'en-US',tr:s=>s}}>
    <Decisions d={{db,access,route:{},jobs:db.jobs}} /></Language.Provider>);
  const download=vi.spyOn(URL,'createObjectURL').mockReturnValue('blob:example');
  const click=vi.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(()=>{});
  try{
    expect(view.container.textContent).not.toContain('47.3%');
    fireEvent.click(view.getByText('Export Excel'));
    const bytes=await download.mock.calls[0][0].arrayBuffer();
    const xml=new TextDecoder().decode(bytes);
    expect(xml).toContain('Radar');
    expect(xml).not.toMatch(/47\.3%|784521|948251|Monthly revenue/);
  }finally{download.mockRestore();click.mockRestore();view.unmount();}
});

import {closeJob,finalizeCancellation} from './v2/model.js';
it('US08 cancellation tracks sent and accepted offers separately and keeps existing staff',()=>{
  const {db,j,c,draft,approve,send}=example();
  draft();approve();send();
  const worker=db.people[0];
  worker.assignments.push({id:'active',job:j.id,seat:3,pct:50,start:date(-5),end:date(7)});
  const other=structuredClone(c);
  Object.assign(other,{id:'accepted',seat:2,stage:'Hired',onboarding:{status:'Pending'},email:'accepted@example.test'});
  other.offer.state='Accepted';db.candidates.push(other);
  closeJob(db,j.id,'Cancelled','Project ended');
  expect(j.cancellation.offers).toEqual([c.id,other.id]);
  for(const id of j.cancellation.offers){
    expect(()=>finalizeCancellation(db,j.id,'CPO',date())).toThrow();
    for(const role of ['ta_manager','cpo'])settleOffer(db,id,policyFor(db,role),role+'-'+id);
  }
  finalizeCancellation(db,j.id,'CPO',date());
  expect(j.gate).toBe('Cancelled');
  expect(worker.allocationHistory.at(-1).id).toBe('active');
  expect(db.people).toContain(worker);
});

import { defaultLocks } from './v2/locks.js';
import { book, applyMove, reviewMove } from './v2/model.js';

it('keeps People pages outside the recruitment workspace', () => {
  expect(defaultLocks).toEqual(['bench', 'allocation', 'skills', 'mobility']);
});

it('US04 lets the source HM decide only the handover without opening staff records', () => {

 const db=seed(),person=db.people[0],j=db.jobs[0];j.requesterId='receiving';j.requiredPct=50;
 book(db,person.id,{project:'Other',start:date(),pct:50});person.assignments[0].managerId='hiring_manager';
 const m=applyMove(db,j.id,person.id,'Development');
 reviewMove(db,m.id,'Hiring Manager','receive','OK',false,'receiving');

  const access = () => policyFor(db, 'hiring_manager');
  expect(access().moveReviews).toHaveLength(0);
  reviewMove(db, m.id, 'Member', 'confirm', '', false, person.id);
  const a = access();
  expect(a.data.people.some(p => p.id === person.id)).toBe(false);
  expect(a.moveReviews[0].worker).toEqual({ name: person.name, project: 'Other' });
  const next = structuredClone(db);
  reviewMove(next, m.id, 'Hiring Manager', 'reject', 'No replacement');
  assertWrite(db, next, a);
  next.people[0].currentSalary = 1;
  expect(() => assertWrite(db, next, a)).toThrow();
  reviewMove(db, m.id, 'Hiring Manager', 'release');
  expect(m.state).toBe('Policy review');
  const final = structuredClone(db);
  reviewMove(final, m.id, 'CPO', 'policy');
  assertWrite(db, final, policyFor(db, 'cpo'));
  expect(final.jobs[0].filled).toBe(j.filled + 1);
  expect(final.people[0].assignments).toHaveLength(2);
});

it('US04 does not invent a release manager for a disputed bench move', () => {
  const db = seed();
  const m = applyMove(db, 'j0', 'p0', 'New assignment');
  reviewMove(db, m.id, 'Hiring Manager', 'receive');
  reviewMove(db,m.id,'Member','confirm');
  reviewMove(db, m.id, 'CPO', 'reject', 'Check terms');
  expect(() => reviewMove(db, m.id, 'Hiring Manager', 'reject', 'Stop')).toThrow();
  reviewMove(db, m.id, 'CEO', 'resolve', 'Confirm terms again');
  expect(m.state).toBe('Policy review');
});

import { submitHM } from './v2/requests/IntakePanel.jsx';
import { advance, scoreRound, submitRound, decideInterview, gap } from './v2/model.js';

it('R1 follows one request through both sources, interview, offer, arrival and billing', () => {
  const db = seed(), j = db.jobs[0];
  Object.assign(j, {gate:'Hiring Manager', workflow:true, requesterId:'hiring_manager',
    filled:0, qty:2, rounds:['Technical'], due:date(), history:[]});
  submitHM(db, j, {id:j.id, title:j.title, client:j.client, purpose:'Delivery',
    qty:2, kind:'new', demandType:'Confirmed', staffing:'Flexible', due:date(),
    external:true, hmInternal:[], hmTalent:[], hmReason:'Parallel search', skills:'Go',
    requiredPct:100, inputRate:5000}, (vi,en)=>en);
  expect(j.gate).toBe('TA Manager');
  transition(db, j.id, 'TA Manager', {owner:'Linh Pham', low:1500, high:2200,
    reason:'Two seats', reviewed:true, selected:[]});
  expect(j.gate).toBe('CPO');
  transition(db, j.id, 'CPO', {monthly:5000, budget:2300, cost:2500, cpoNote:'Checked',
    funded:2, status:'Budgeted'});
  expect(j.finalDecision.role).toBe('CPO');
  expect(j.gate).toBe('Approved');
  contractDecision(j, policyFor(db,'cpo'), 'cpo', 'Signed', true, 'AGR-R1');
  const move = applyMove(db, j.id, 'p0', 'Internal position');
  const c = db.candidates.find(x => x.id === 'c0');
  Object.assign(c, {stage:'Attached', consent:'Granted', meeting:date(-1)+'T10:00',
    criteria:['Go'], round:'Technical', panel:[{user_id:'p1'}], cards:{}, status:'Scheduled'});
  advance(db, c.id, 'Screening');
  advance(db, c.id, 'Interview');
  reviewMove(db, move.id, 'Hiring Manager', 'receive');
  reviewMove(db,move.id,'Member','confirm');
  reviewMove(db, move.id, 'CPO', 'policy');
  expect(gap(j)).toBe(1);
  scoreRound(c, 'p1', {rating:4, result:'pass', recommendation:'Hire',
    scores:[{criterion:'Go', rating:4, evidence:'Code review'}]});
  submitRound(c);
  decideInterview(c, j, 'hiring_manager', 'Hire', 'Meets JD');
  advance(db, c.id, 'Offer');
  const act = (state,role,v={}) => offerDecision(db,c.id,state,v,role);
  act('Draft','TA Manager',{salary:1800, high:1900, expires:date(), start:date()});
  act('Approved','CPO',{actor:'cpo'});
  if (c.offer.route === 'ceo') act('Approved','CEO',{actor:'ceo',reason:'Confirmed'});
  act('Sent','Recruiter',{reference:'R1-mail', version:c.offer.version});
  expect(c.seat).not.toBe(move.seat);
  act('Accepted','Recruiter');
  recordArrival(db,c.id,policyFor(db,'ta_manager'),date(),'HR-R1',{documents:true});
  receiveHire(db,c.id,policyFor(db,'hiring_manager'));
  completeHandoff(db,c.id,'pm',['hiring_manager'],'hiring_manager',date());
  completeHandoff(db,c.id,'finance',['cpo'],'cpo',date());
  expect(c.handoff.finance).toBe(date());
  expect(gap(j)).toBe(0);
});
