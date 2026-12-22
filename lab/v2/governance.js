import { date, gap, withdrawHire } from './model.js';
import { transition } from './workflow.js';
import { holdDeadline, dayCapacity, holdsFor } from './capacity.js';
import { scenario } from './decision.js';
import { financials } from './evaluation.js';
import { pendingContract } from './candidateFlow.js';

export function reviewTeam(db, group, choices, access) {
  const rows = db.jobs.filter(
    (j) => j.requestGroup === group && !j.parent && !['Cancelled', 'Declined'].includes(j.gate),
  );
  if (
    !group ||
    rows.length < 2 ||
    rows.length !== Object.keys(choices).length ||
    !rows.every(
      (j) =>
        j.gate === 'CEO' &&
        choices[j.id] &&
        access.includesJob(j) &&
        access.forJob(j).can('exception') &&
        access.forJob(j).can('approvals'),
    )
  )
    throw Error('Access denied.');
  const trial = structuredClone(db);
  for (const j of rows)
    transition(trial, j.id, 'CEO', { ...choices[j.id], actor: access.identity });
  Object.assign(db, trial);
}

export function teamTotals(jobs, choices) {
  let cost = 0,
    revenue = 0,
    priced = true,
    people = 0,
    fte = 0;
  const contracts = new Map();
  for (const j of jobs) {
    const count = Number(choices[j.id]?.funded ?? j.funded ?? j.qty);
    const row = { ...j, funded: count };
    const plan = scenario(row),
      term = financials(row, plan);
    people += count;
    fte += (count * (j.requiredPct ?? 100)) / 100;
    if (!term.total || !term.revenue) priced = false;
    cost += term.total || 0;
    if (
      j.contractValue > 0 &&
      ['Fixed Price', 'Hybrid', 'Dedicated Team'].includes(j.pricingModel)
    ) {
      const key = j.contractRef || j.client;
      if (contracts.has(key) && contracts.get(key) !== term.revenue) priced = false;
      contracts.set(key, term.revenue);
    } else revenue += term.revenue || 0;
  }
  for (const amount of contracts.values()) revenue += amount || 0;
  return {
    people,
    fte,
    cost: priced ? cost : null,
    revenue: priced ? revenue : null,
    gm: priced && revenue ? 100 * (1 - cost / revenue) : null,
  };
}

export function attendance(db, id, event, reason, actor) {
  const c = db.candidates.find((x) => x.id === id),
    o = c?.onboarding;
  if (
    !actor.can('onboard') ||
    !actor.can('onboarding') ||
    !actor.data.candidates.some((x) => x.id === id) ||
    !reason?.trim() ||
    o?.status !== 'Pending' ||
    o.start > date()
  )
    throw Error('Access denied.');
  if (event === 'verify' && !o.noShow) {
    o.noShow = {
      by: actor.identity,
      reason,
      at: Date.now(),
      due: holdDeadline(db.rules?.holidays, Date.now(), 1),
    };
  } else if (event === 'confirmed' && o.noShow) {
    withdrawHire(db, id, reason);
    o.noShow.confirmedBy = actor.identity;
  } else if (event === 'arrived' && o.noShow) {
    o.previousCheck = { ...o.noShow, by: actor.identity, resolution: reason };
    delete o.noShow;
  } else throw Error('Record changed or unavailable. Refresh and review.');
  c.events.unshift('No-show / ' + event + ' / ' + reason);
}

export function demandSummary(db, day, skill = '') {
  const matches = (x) =>
    !skill || x.skills?.some((s) => s.toLowerCase() === skill.trim().toLowerCase());
  const jobs = db.jobs.filter(
    (j) =>
      matches(j) &&
      ['TA Manager', 'CPO', 'CEO', 'Approved'].includes(j.gate) &&
      j.due <= day &&
      (!j.endDate || j.endDate >= day),
  );
  const people = db.people.filter((p) => matches(p) && !p.inactive);
  let free = 0,
    scheduled = 0,
    actual = 0,
    held = 0;
  for (const p of people) {
    const cap = dayCapacity(p, day, holdsFor(db.jobs, p.id));
    free += cap.free;
    held += cap.reserved;
    for (const a of cap.assignments) {
      scheduled += a.pct;
      if (a.actual === true && day <= date()) actual += a.pct;
    }
  }
  let max = 0,
    expected = 0;
  for (const j of jobs) {
    const open = (gap(j) * (j.requiredPct ?? 100)) / 100;
    max += open;
    expected += open * (pendingContract(j) ? Math.min(100, Math.max(0, j.chance ?? 0)) / 100 : 1);
  }
  const unique = new Set(
    db.candidates
      .filter((c) => jobs.some((j) => j.id === c.job) && ['Interview', 'Offer'].includes(c.stage))
      .map((c) => c.person || c.email?.trim().toLowerCase() || c.id),
  );
  return {
    max,
    expected,
    free: free / 100,
    held: held / 100,
    scheduled: scheduled / 100,
    actual: actual / 100,
    candidates: unique.size,
  };
}

export function fulfillment(db, j) {
  const apps = db.candidates.filter((c) => c.job === j.id && c.onboarding?.status !== 'Withdrawn');
  const hires = apps.filter((c) => c.onboarding?.status === 'Completed');
  const internal = db.people.flatMap((p) =>
    (p.assignments || []).filter(
      (a) =>
        a.job === j.id &&
        a.start <= date() &&
        a.actual === true &&
        !hires.some((c) => (c.workerId || 'hire-' + c.id) === p.id),
    ),
  );
  return {
    secured: apps.filter((c) => c.offer?.state === 'Accepted').length,
    joined: hires.length,
    fulfilled: hires.length + internal.length,
    passed: hires.filter((c) => c.onboarding.probation === 'Passed').length,
  };
}

export const marketAge = (survey, today = date()) => {
  const limit = (n) => {
    const d = new Date(survey + 'T00:00Z');
    const day = d.getUTCDate();
    d.setUTCMonth(d.getUTCMonth() + n, 1);
    d.setUTCDate(
      Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()),
    );
    return d.toISOString().slice(0, 10);
  };
  return today <= limit(6)
    ? 'Current'
    : today <= limit(12)
      ? 'Aging'
      : today <= limit(18)
        ? 'Outdated'
        : 'Expired';
};
export function marketReference(db, j) {
  const same = (a, b) => a?.trim().toLowerCase() === b?.trim().toLowerCase();
  return (db.market || [])
    .filter(
      (r) =>
        r.publishedBy &&
        same(r.title, j.title) &&
        same(r.grade, j.grade) &&
        same(r.city, j.city) &&
        marketAge(r.survey) !== 'Expired',
    )
    .sort((a, b) => b.survey.localeCompare(a.survey) || b.at - a.at)[0];
}
// Tab-separated cells pasted from a spreadsheet. Commit only after validating the whole batch.
export function importMarket(db, a, source, text) {
  const lines = text.trim().split(/\r?\n/);
  if (lines.length > 500) throw Error('Maximum 500 rows.');
  const copy = { marketSources: db.marketSources, market: [...(db.market || [])] };
  for (const [index, line] of lines.entries()) {
    const values = line.split('\t').map((x) => x.trim());
    const [title, grade, city, survey, low, median, high, n] = values;
    if (
      values.length !== 8 ||
      values.some((v) => !v) ||
      copy.market.some(
        (r) =>
          r.source === source &&
          r.title === title &&
          r.grade === grade &&
          r.city === city &&
          r.survey === survey,
      )
    )
      throw Error('Invalid or duplicate row ' + (index + 1));
    try {
      marketAction(copy, a, {
        type: 'submit',
        source,
        title,
        grade,
        city,
        survey,
        low,
        median,
        high,
        n,
      });
    } catch (e) {
      throw Error(index + 1 + ' / ' + e.message);
    }
  }
  db.market = copy.market;
}
export function marketAction(db, a, cmd) {
  const by = a.identity;
  if (cmd.type === 'source' && a.can('budget') && cmd.source?.trim()) {
    db.marketSources = [...new Set([...(db.marketSources || []), cmd.source.trim()])];
    return;
  }
  if (cmd.type === 'publish' && a.has('hr_operations')) {
    const r = db.market?.find((r) => r.id === cmd.id);
    if (!r || by === r.by || r.publishedBy || marketAge(r.survey) === 'Expired')
      throw Error('Access denied.');
    Object.assign(r, { publishedBy: by, publishedAt: Date.now() });
    return;
  }
  if (
    cmd.type !== 'submit' ||
    !(a.can('ta') || a.has('hr_operations')) ||
    !db.marketSources?.includes(cmd.source)
  )
    throw Error('Access denied.');
  const { source, title, grade, city, survey } = cmd;
  const [low, median, high, n] = ['low', 'median', 'high', 'n'].map((k) => Number(cmd[k]));
  if (
    !title?.trim() ||
    !grade?.trim() ||
    !city?.trim() ||
    !/^\d{4}-\d{2}-\d{2}$/.test(survey) ||
    !Number.isFinite(Date.parse(survey)) ||
    new Date(survey).toISOString().slice(0, 10) !== survey ||
    survey > date() ||
    !Number.isInteger(n) ||
    n < 3 ||
    !(low > 0 && low <= median && median <= high && Number.isFinite(high))
  )
    throw Error('Check the budget.');
  (db.market ??= []).push({
    id: crypto.randomUUID(),
    by,
    at: Date.now(),
    title,
    grade,
    city,
    source,
    survey,
    low,
    median,
    high,
    n,
  });
}
