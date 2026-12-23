import {it,expect} from 'vitest';
import {seed,date,applyMove,book,reviewMove,offerDecision} from './v2/model.js';
import {policyFor,assertWrite} from './v2/access.js';
import {offerRoute,permittedCeiling,applyRateChange} from './v2/candidateFlow.js';
import {requestApproval,sourceDecision} from './v2/decision.js';
import {journal} from './v2/journal.js';
import {answer,feedback,responseTimes,endorse,endorsed} from './v2/staffingReview.js';
import {extendHold,decideExtension,executiveReview} from './v2/workflow.js';
import {submitContent,reviewContent} from './v2/amendments.js';
import {prepareInterview} from './offerFixture.js';

function project(){
 const db=seed();
 const j={id:'job-A',client:'Agency',project:'A',pricingModel:'Fixed Price',months:1,
 contractRef:'signed-1',contractValue:8000,qty:1,cost:3000,budget:2500,status:'Budgeted',gate:'Approved'};
 db.jobs.push(j);
 return {j,db};
}
it('03.1 / 03.4 one contract, two jobs, pending revenue excluded',()=>{
 const {db,j}=project();
 db.jobs.push({...j,id:'B',pendingRevenue:9000});
 expect(requestApproval(db,j)).toMatchObject({total:6000,gm:25,dm:25,route:'ceo'});
 expect(offerRoute(db,j,2500,2500)).toMatchObject({margin:25,exception:true});
 db.jobs.at(-1).contractValue=9000;
 expect(requestApproval(db,j).route).toBe('blocked');
});
it('03.2 / 05.1 replace seat forecast and keep the last monthly correction only',()=>{
 const {db,j}=project();
 expect(offerRoute(db,j,2000,2500)).toMatchObject({margin:70,dm:70,exception:false});
 db.actuals=[2900,3200].map(actualCost=>({job:j.id,month:'2026-01',actualCost,plannedCost:3000}));
 expect(requestApproval(db,j)).toMatchObject({total:3200,actual:3200,baseline:3000,gm:60});
});
it.each(['Strategic','Internal'])('04.1–04.4 %s uses plan, money and seats without a rate',demandType=>{
 const {db,j}=project();
 Object.assign(j,{demandType,costCenter:'HR',investmentOwner:'HM',planRef:'plan',purpose:'AI',
 reviewDate:date(50),planSeats:1,investmentBudget:3500,planStatus:'Approved'});
 expect(requestApproval(db,j)).toMatchObject({gm:null,dm:null,route:'cpo'});
 expect(offerRoute(db,j,2500,2500)).toMatchObject({status:'budget',exception:false});
 j.planStatus='Outside';
 expect(requestApproval(db,j).route).toBe('ceo');
 j.planStatus='Approved';
 db.jobs.push({...j,id:'other',cost:100});
 expect(requestApproval(db,j).route).toBe('ceo');
 delete j.planRef;
 expect(requestApproval(db,j).route).toBe('blocked');
});
it('05.2 / 05.3 ceiling includes both margins, checks one-off caps independently',()=>{
 const db=seed(),j={monthly:4500,budget:2700};
 expect(permittedCeiling(db,j,{offer:{},seat:1})).toBe(2625);
 expect(offerRoute(db,j,2400,2700,1000).exception).toBe(true);
 db.rules.targetDM=40;
 expect(permittedCeiling(db,j,{offer:{},seat:1})).toBe(2250);
});
it('02.1 a new source within limits stops at CPO, excess goes to CEO',()=>{
 const db=seed(),j={qty:1,sources:{1:'open'},budget:2500,monthly:5000,status:'Budgeted'};
 expect(sourceDecision(db,j,{seat:1,high:2400},2880)).toBe('cpo');
 expect(sourceDecision(db,j,{seat:1,high:2600},3120)).toBe('ceo');
});
it('06.1–06.4 assigned TA asks, returns with a reason, no clock reset',()=>{
 const db=seed(),j=db.jobs[6];
 Object.assign(j,{gate:'TA Manager',owner:'Linh Pham',history:[{gate:'TA Manager',time:10}]});
 const a=policyFor(db,'recruiter');
 const copy=structuredClone(db),x=copy.jobs[6];
 expect(()=>feedback(x,a,'returnHM','')).toThrow();
 expect(()=>feedback({...x,owner:'Other',support:[]},a,'returnHM','Fix')).toThrow();
 feedback(x,a,'clarify','Location?',20);
 expect(x.gate).toBe('TA Manager');
 assertWrite(db,copy,a);
 const hm=policyFor(copy,x.requesterId),asked=structuredClone(copy);
 expect(()=>answer(x,a,20,'Remote')).toThrow();
 answer(x,hm,20,'Remote',25);
 assertWrite(asked,copy,hm);
 expect(()=>answer(x,hm,20,'Duplicate')).toThrow();
 expect(x.gate).toBe('TA Manager');
 const before=structuredClone(copy);
 feedback(x,a,'returnHM','Missing skills',30);
 assertWrite(before,copy,a);
 expect(responseTimes(x,50)).toMatchObject({returns:1,total:40,waits:{'Hiring Manager':20,'TA Manager':20}});
});
it('07.1 / 07.4 distinct HM endorsement, extension effective only after CPO',()=>{
 const db=seed(),j=db.jobs[6],p=j.selected[0];
 const a=policyFor(db,'hiring_manager');
 delete j.endorsements;
 const old=structuredClone(db);
 endorse(j,a,p,'JD verified',true);
 assertWrite(old,db,a);
 expect(endorsed(j,p)).toBe(true);
 j.cardVersion++;
 expect(endorsed(j,p)).toBe(false);
 j.holdUntil=Date.now()+60000;
 const until=j.holdUntil;
 extendHold(db,j,1,policyFor(db,'ta_manager'),'Schedule');
 expect(j.holdUntil).toBe(until);
 decideExtension(j,policyFor(db,'cpo'),true,'Confirmed');
 expect(j.holdUntil).toBeGreaterThan(until);
});
it('08.1 same manager records both responsibilities, missing manager blocks',()=>{
 const db=seed(),p=db.people[0],j=db.jobs[0];
 j.reviewHold={time:1};
 j.requiredPct=50;
 book(db,p.id,{project:'Other',start:date(),pct:50});
 const move=applyMove(db,j.id,p.id,'Available');
 expect(()=>reviewMove(db,move.id,'Hiring Manager','receive')).toThrow('Missing source manager');
 db.moves.pop();
 p.assignments[0].managerId='hiring_manager';
 const next=applyMove(db,j.id,p.id,'Available');
 reviewMove(db,next.id,'Hiring Manager','receive');
 expect(next.history.at(-1).handovers[0]).toMatchObject({project:'Other',pct:50});
});
it('09.1 / 09.4 escalation without a state change creates a single CEO event',()=>{
 const db=seed(),c=db.candidates[2];
 prepareInterview(db,c.id);
 offerDecision(db,c.id,'Draft',{salary:1900,bonus:1000,start:date(),expires:date()},'TA Manager');
 const before=structuredClone(db);
 offerDecision(db,c.id,'Approved',{actor:'cpo',reason:'Bonus'},'CPO');
 journal(before,db,'CPO','cpo');
 expect(db.decisions.at(-1)).toMatchObject({application:c.id,gate:'CEO',reason:'Bonus'});
 expect(db.decisions.length).toBe(before.decisions.length+1);
 const altered=structuredClone(db);altered.decisions.pop();
 expect(()=>assertWrite(db,altered,policyFor(db,'super_admin'))).toThrow();
});
it('01.1–01.3 HM reviews description and preserves sent evidence',()=>{
 const db=seed(),j=db.jobs[0];j.requesterId='hiring_manager';
 const c=db.candidates[0];Object.assign(c,{job:j.id,offer:{state:'Sent',letter:'Original'}});
 submitContent(j,{description:'New description'},'recruiter');
 const old=structuredClone(db),a=policyFor(old,'hiring_manager');
 reviewContent(db,j,a,'Scope',true);
 expect(j.description).toBe('New description');
 expect(j.contentReview).toBeUndefined();
 expect(c.offer.letter).toBe('Original');
 assertWrite(old,db,a);
});
it('05.4 / 09.2 rate improves, approval stays valid, historical review does not block send',()=>{
 const db=seed(),c=db.candidates[2],j=db.jobs[2];
 prepareInterview(db,c.id);
 offerDecision(db,c.id,'Draft',{salary:1900,start:date(),expires:date()},'TA Manager');
 offerDecision(db,c.id,'Approved',{},'CPO');
 const prior=j.monthly; j.monthly=8000;
 applyRateChange(db,j,prior,'cpo');
 expect(c.offer.state).toBe('Approved');
 const access=policyFor(db,'ceo');
 for(const action of ['review','resume'])
  expect(()=>executiveReview(db,j.id,action,'Recheck',access)).toThrow();
 j.reviewHold={time:1};
 const send=()=>offerDecision(db,c.id,'Sent',{version:1,reference:'A'},'Recruiter');
 for(const key of ['pendingAddendum','contentReview']){
  j[key]=true;
  expect(send).toThrow('Review pending');
  delete j[key];
 }
 send();
 expect(c.offer.state).toBe('Sent');
 expect(j.reviewHold.time).toBe(1);
});
