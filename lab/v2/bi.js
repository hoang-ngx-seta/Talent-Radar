import { date, stages, gap } from './model.js';
import { days } from './insights.js';
import { completed, events } from './kpi.js';
export { completed, events } from './kpi.js';
import { current, openJob } from './recruiting.js';

import { sum, percent } from './kpi.js';
export { sum, percent } from './kpi.js';
const iso = (d) => d.toISOString().slice(0, 10);
const add = (s, n) => iso(new Date(Date.parse(s) + n * 86400000));
export function month(offset, today = date()) {
  const [y, m] = today.split('-').map(Number);
  return iso(new Date(Date.UTC(y, m - 1 + offset, 1))).slice(0, 7);
}
export function period(offset, today = date()) {
  const start = month(offset, today) + '-01',
    last = add(month(offset + 1, today) + '-01', -1);
  const end = last < today ? last : today;
  const compare = (n) => {
    const first = month(offset - n, today) + '-01',
      limit = add(month(offset - n + 1, today) + '-01', -1);
    const until = offset === 0 ? first.slice(0, 8) + end.slice(8) : limit;
    return [first, until > limit ? limit : until];
  };
  return { range: [start, end], previous: compare(1), year: compare(12), last };
}
export const fee = (c) => (c.source === 'Agency' ? Number(c.cost) || 0 : 0);
// Closed, synthetic campaigns share only the dimensions of the sample positions.
// No synthetic record is written to the operational database or consumes a seat.
export function archive(jobs, today = date()) {
  const out = [];
  for (const j of jobs) {
    if (!/^j[0-589]$/.test(j.id)) continue;
    for (let k = -25; k <= 0; k++) {
      const start = month(k, today) + '-01';
      let seed = Number(start.slice(0, 7).replace('-', '')) * 17 + Number(j.id[1]) * 871;
      const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
      const size = 9 + Math.floor(rand() * 13);
      for (let i = 0; i < size; i++) {
        const applied = add(start, Math.floor(rand() * 28)),
          source = ['Referral', 'LinkedIn', 'Inbound', 'Agency'][Math.floor(rand() * 4)];
        const last =
          rand() < 0.29 ? 0 : rand() < 0.46 ? 1 : rand() < 0.57 ? 2 : rand() < 0.23 ? 3 : 4;
        const at = [0, 1, 4, 8, 11, 15].map((n, t) =>
          add(applied, n + Math.floor(rand() * Math.min(t + 1, 4))),
        );
        const hired = last === 4,
          finish = hired ? at[5] : at[last + 1];
        if (finish > today) continue;
        const id = 'BI-' + j.id.slice(1) + '-' + start.slice(0, 7) + '-' + (i + 1);
        out.push({
          id,
          name: id,
          archive: true,
          job: j.id,
          owner: j.id === 'j8' ? 'TA Manager' : Number(j.id[1]) % 2 ? 'Mai Tran' : 'Linh Pham',
          source,
          applied,
          cost:
            source === 'Agency'
              ? hired
                ? 1800
                : 0
              : source === 'Referral'
                ? hired
                  ? 350
                  : 0
                : source === 'LinkedIn'
                  ? 28
                  : 5,
          stage: hired ? 'Hired' : 'Rejected',
          since: at[Math.min(4, last + 1)],
          history: stages.slice(0, last + 1).map((stage, t) => ({ stage, at: at[t] })),
          rejectedAt: hired ? null : stages[last],
          tags: hired ? [] : [['Skills', 'Experience', 'Interview', 'Offer declined'][last]],
          offer:
            last >= 3
              ? { sent: at[3], responded: at[4], state: hired ? 'Accepted' : 'Declined' }
              : null,
          onboarding: hired ? { status: 'Completed', completed: finish } : null,
        });
      }
    }
  }
  return out;
}
export function reached(c, index) {
  if (index === 0) return true;
  if (index === 5) return !!completed(c);
  if (index === 4) return c.offer?.state === 'Accepted' || c.stage === 'Hired';
  return (
    c.history?.some((h) => h.stage === stages[index]) ||
    stages.slice(index, 5).includes(c.rejectedAt || c.stage)
  );
}
export const funnel = (rows) =>
  Array.from({ length: 6 }, (_, i) => rows.filter((c) => reached(c, i)));
export const difficulty = (j) =>
  1 +
  (/senior|lead|expert|architect/i.test(j.grade || j.title) ? 0.5 : 0) +
  (j.skills?.length >= 3 ? 0.25 : 0);
export function forecast(j, rows, deadline = j.due, today = date()) {
  const active = rows.filter(
    (c) =>
      !c.archive &&
      c.job === j.id &&
      current(c) &&
      !['Declined', 'Expired', 'Failed'].includes(c.offer?.state),
  );
  const past = rows.filter(
    (c) => ['Hired', 'Rejected', 'Withdrawn', 'OfferDeclined'].includes(c.stage) && c.applied && days(c.applied, today) >= 30,
  );
  const remaining = deadline ? days(today, deadline) : null;
  let dist = [1],
    unknown = false;
  for (const c of active) {
    const i = c.offer?.state === 'Accepted' ? 4 : stages.indexOf(c.stage);
    const pool = past.filter((a) => reached(a, i));
    const same = pool.filter((a) => a.job === j.id);
    const sample = same.length >= 10 ? same : pool;
    if (sample.length < 10 || remaining === null) {
      unknown = true;
      continue;
    }
    const wins = sample.filter((a) => {
      const start =
        i === 4
          ? a.offer?.responded
          : a.history?.find((h) => h.stage === stages[i])?.at || a.applied;
      return start && completed(a) && days(start, completed(a)) <= remaining;
    });
    const p = deadline < today ? 0 : wins.length / sample.length;
    dist = [...dist, 0].map((_, n) => (dist[n] || 0) * (1 - p) + (dist[n - 1] || 0) * p);
  }
  const need = Math.ceil(gap(j));
  return {
    j,
    active,
    need,
    chance: unknown
      ? null
      : percent(
          sum(dist.slice(need), (x) => x),
          1,
        ),
    expected: unknown
      ? null
      : sum(
          dist.map((v, i) => v * Math.min(i, need)),
          (x) => x,
        ),
  };
}
export function projections(jobs, rows, end) {
  const plans = jobs.filter(openJob).map((j) => forecast(j, rows, end));
  const pending = rows.filter(
    (c) =>
      c.stage === 'Hired' &&
      c.onboarding?.status === 'Pending' &&
      c.onboarding.start &&
      c.onboarding.start <= end,
  ).length;
  return plans.some((p) => p.expected == null)
    ? null
    : pending + Math.round(sum(plans, (p) => p.expected));
}
export function teamMean(db, range, demo) {
  const jobs = db.jobs.filter((j) => j.owner);
  const owners = [...new Set(jobs.map((j) => j.owner))];
  if (owners.length < 3) return null;
  const records = [
    ...db.candidates.filter((c) => jobs.some((j) => j.id === c.job) && !c.pool),
    ...(demo ? archive(jobs) : []),
  ];
  return +(events(records, range).onboard.length / owners.length).toFixed(1);
}
