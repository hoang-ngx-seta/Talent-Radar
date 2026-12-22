// 03.1–04.4. Project totals include the pending proposal exactly once.
// A replacement is a new price for one seat, never an extra head.
import {reconciliation} from './actuals.js';
import {financials} from './evaluation.js';
import {terms} from './seats.js';
import {approvalRoute,hasFinancialPolicy} from './poPolicy.js';

export const nonBillable = j => ['Internal','Strategic'].includes(j.demandType);
const fixed = j => j.pricingModel === 'Fixed Price';
const missing = {route:'blocked',gm:null,dm:null};
const samePlan = (a,b) =>
  (a.requestGroup && a.requestGroup===b.requestGroup) ||
  (a.contractRef && a.contractRef===b.contractRef) ||
  (a.project && a.project!==a.client && a.project===b.project && a.client===b.client);

export function forecast(db,j,policy,exception=false,replacement=null) {
  if (!fixed(j) && !nonBillable(j)) return null;
  if (!hasFinancialPolicy(policy)) return missing;
  const internal = nonBillable(j);
  const rows=[j,...(db.jobs||[]).filter(x=>x.id!==j.id &&
    !['Cancelled','Declined','Withdrawn'].includes(x.gate) &&
    (internal ? nonBillable(x) && j.costCenter && x.costCenter===j.costCenter &&
      x.planRef===j.planRef : fixed(x) && !nonBillable(x) && samePlan(j,x)))];
  const settled=reconciliation(db.actuals||[]);
  if(!internal && !j.contractRef && !j.requestGroup && (!j.project || j.project===j.client))return missing;
  const contracts=new Map();
  let actual=0,committed=0,baseline=0;
  let direct=0,total=0,count=0;
  for (const row of rows) {
    const seats=row.sources ? Object.keys(row.sources).map(Number).filter(s=>!row.closedSeats?.[s])
      : Array.from({length:row.funded||row.qty},(_,i)=>i+1);
    const months=financials(row,{}).costDuration;
    if(internal && (+row.investmentBudget!==+j.investmentBudget || +row.planSeats!==+j.planSeats))
      return missing;
    if (!seats.length && row.sources)continue;
    if (!(months>0) || !seats.length) return missing;
    if (!internal) {
      const key=row.contractRef || row.requestGroup || row.project;
      if (!key || (!row.contractRef && j.contractRef && row.requestGroup===j.requestGroup)) return missing;
      const value=+row.contractValue;
      if (!Number.isFinite(value) || !(value>0) || (contracts.has(key)&&contracts.get(key)!==value)) return missing;
      contracts.set(key,value);
    }
    const posted=settled.filter(x=>x.job===row.id);
    if (posted.some(x=>![x.actualCost,x.plannedCost].every(Number.isFinite))) return missing;
    const actualCost=posted.reduce((s,r)=>s+r.actualCost,0);
    const plannedCost=posted.reduce((s,r)=>s+r.plannedCost,0);
    actual+=actualCost;
    const prior=direct;
    for (const seat of seats) {
      count++;
      const active=(db.candidates||[]).find(c=>c.job===row.id && c.seat===seat &&
        ['Sent','Accepted'].includes(c.offer?.state) && c.onboarding?.status!=='Withdrawn');
      const o=row===j && replacement?.seat===seat ? replacement : active?.offer;
      const extra=o?.charges||{};
      const cost=o ? +o.salary*(1+(row.policySnapshot||policy).overhead/100)+Number(extra.allowance||0)
        : Number(row.sources ? terms(row,seat).cost : row.costRows?.[seat-1]?.cost ??
          (seat<=row.selected?.length ? row.internalCost || row.cost : row.cost));
      if (!(cost>0)) return missing;
      const amount=cost*months+Number(o?.bonus||0)+Number(extra.earlyStart||0)+Number(extra.relocation||0);
      const base=Number(row.sources?terms(row,seat).cost:row.costRows?.[seat-1]?.cost??row.cost);
      baseline+=(base>0?base:cost)*months;
      if(active && o===active.offer)committed+=amount;
      direct+=amount;
      total+=amount+Object.entries(extra).reduce((sum,[k,v])=>
        ['allowance','earlyStart','relocation'].includes(k)?sum:sum+Number(v),0);
    }
    // Monthly reconciliations replace the matching planned labour amount.
    const adjustment=actualCost-Math.min(plannedCost,direct-prior);
    const other=Number(row.projectCost||0)*months+Number(row.oneTimeCost||0);
    direct+=adjustment;
    total+=other+adjustment;
    baseline+=other;
  }
  const totals={baseline,committed,actual,total,count};
  if (!Number.isFinite(total)) return missing;
  if (internal) {
    if (!(Number.isFinite(+j.investmentBudget) && +j.investmentBudget>0 && j.costCenter && j.investmentOwner && j.planRef &&
      Number.isInteger(+j.planSeats) && +j.planSeats>0 && j.reviewDate &&
      (j.demandType!=='Strategic'||j.purpose))) return missing;
    return {gm:null,dm:null,...totals,route:exception || count>+j.planSeats ||
      total>+j.investmentBudget || j.planStatus!=='Approved' ? 'ceo':'cpo'};
  }
  const revenue=[...contracts.values()].reduce((s,n)=>s+n,0);
  const gm=100*(revenue-total)/revenue, dm=100*(revenue-direct)/revenue;
  return {gm,dm,...totals,revenue,route:approvalRoute(policy,gm,dm,exception)};
}
