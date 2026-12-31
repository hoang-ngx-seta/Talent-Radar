import { requests } from './hmStats.js';
import { scenario } from './decision.js';
import { financials } from './evaluation.js';
import { nonBillable } from './forecast.js';
import { policyFor } from './poPolicy.js';
import { terms } from './seats.js';

function plan(db, j) {
  const policy = policyFor(db, j);
  const target = j.policySnapshot?.targetGM ?? j.targetGM ?? policy.targetGM;
  const overhead = j.policySnapshot?.overhead ?? j.overhead ?? policy.overhead;
  // Legacy approvals may have a salary ceiling but no cost breakdown.
  const estimated = !j.cost && !j.costRows && !j.sources && !j.selected?.length &&
    j.budget > 0 && overhead != null && Number.isFinite(+overhead);
  const f = scenario(estimated ? { ...j, cost: j.budget * (1 + overhead / 100) } : j);
  if (j.sources) {
    const seats = Object.keys(j.sources).map(Number).filter(k => !j.closedSeats?.includes(k));
    if (!seats.length || seats.some(k => !(terms(j, k).cost > 0))) return null;
    f.count = seats.length;
    f.revenue = j.monthly * (j.requiredPct ?? 100) / 100 * seats.length;
  }
  const term = financials(j, f);
  const fixed = j.pricingModel === 'Fixed Price';
  const contract = fixed || (j.contractValue > 0 && ['Dedicated Team', 'Hybrid'].includes(j.pricingModel));
  if (contract && (!(term.duration > 0) || !(j.contractValue > 0))) return null;
  if (!(term.duration > 0) && (j.oneTimeCost || term.costDuration > 0)) return null;
  // Normalize the full plan to a billing month before combining different durations.
  const revenue = term.duration > 0 ? term.revenue / term.duration : f.revenue;
  const cost = term.duration > 0 ? term.total / term.duration : f.total + Number(j.projectCost || 0);
  if (!(f.total > 0 && revenue > 0 && cost > 0 && Number.isFinite(revenue + cost))) return null;
  const shared = fixed ? j.contractRef || j.requestGroup || j.project : null;
  if (fixed && !shared) return null;
  return { revenue, cost, target, estimated, shared };
}

export function ceoRows(d, today) {
  const jobs = d.jobs.filter(j => ['Approved', 'Filled'].includes(j.gate));
  return requests(jobs, d.people, d.candidates, today).map(j => {
    const access = d.access.forJob(j);
    const permitted = ['rate', 'margin', 'budget'].every(k => access.field(k) > 0);
    const due = j.due && j.due <= today && (j.missing || j.ready);
    return {
      j, project: j.project || j.client, title: j.title,
      onTime: due ? !j.missing && j.ready <= j.due : null,
      billable: !nonBillable(j),
      plan: permitted && !nonBillable(j) ? plan(d.db, j) : null,
    };
  });
}

export function summarize(rows, byPosition = false) {
  let revenue = 0, cost = 0, goal = 0, qty = 0, filled = 0, due = 0, onTime = 0;
  const contracts = new Map();
  let complete = true, knownGoal = true;
  for (const row of rows) {
    qty += Number(row.j.qty);
    filled += row.j.filled;
    if (row.onTime != null) {
      due++;
      if (row.onTime) onTime++;
    }
    if (!row.billable) continue;
    const p = row.plan;
    if (!p || (p.shared && byPosition)) { complete = false; continue; }
    cost += p.cost;
    if (p.shared) {
      const previous = contracts.get(p.shared);
      if (previous) {
        if (previous.revenue !== p.revenue) complete = false;
        if (previous.target !== p.target) knownGoal = false;
        continue;
      }
      contracts.set(p.shared, p);
    }
    revenue += p.revenue;
    if (p.target == null || !Number.isFinite(+p.target)) knownGoal = false;
    else goal += p.revenue * p.target;
  }
  const valid = complete && revenue > 0;
  return {
    revenue: valid ? revenue : null, cost: valid ? cost : null,
    margin: valid ? (revenue - cost) / revenue : null,
    target: valid && knownGoal ? goal / revenue / 100 : null,
    qty, filled, due, onTime,
  };
}
