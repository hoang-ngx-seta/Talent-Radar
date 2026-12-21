import { date, gap } from './model.js';
import { plus, holdsFor, dayCapacity } from './capacity.js';
import { internalMatch, internalRanking } from './internalMatch.js';

export const horizons = [15, 30, 45, 60, 75, 90];
export function coverageTotals(rows) {
  return {
    need: roundFte(rows.reduce((sum, j) => sum + j.need, 0)),
    filled: rows.reduce((sum, j) => sum + j.options.length, 0),
  };
}
export const roundFte = (n) => Math.round(n * 100) / 100;
export function qualified(p, j, jobs, rules) {
  return internalMatch(p, j, { jobs, matchingRules:rules }).band === 'ready';
}

export function timelyOffers(candidates, job, start) {
  const offers = candidates.filter(c => c.job === job.id && c.stage === 'Offer' &&
    c.offer?.state === 'Accepted' && c.offer.start && c.offer.start <= start);
  return Math.min(gap(job), new Set(offers.map(c => c.id ?? c)).size);
}

// One full-time suggestion per person across the horizon. Reserve confirmed demand first.
// A weighted pipeline gap is a forecast, never a fractional assignment.
export function workforce(d, horizon, mode, lead, from = date()) {
  const until = plus(from, horizon - 1);
  const jobs = d.jobs
    .filter(
      (j) =>
        gap(j) > 0 &&
        ['Approved', 'TA Manager', 'CPO', 'CEO'].includes(j.gate) &&
        (mode !== 'confirmed' || j.gate === 'Approved') &&
        j.due &&
        j.due <= until &&
        (!j.endDate || j.endDate >= from),
    )
    .sort(
      (a, b) =>
        Number(b.gate === 'Approved') - Number(a.gate === 'Approved') || a.due.localeCompare(b.due),
    );
  const assigned = new Set();
  const rows = jobs
    .map((j) => {
      const start = j.due < from ? from : j.due;
      const probability =
        mode === 'expected' && j.gate !== 'Approved'
          ? Math.max(0, Math.min(100, Number(j.chance ?? 100))) / 100
          : 1;
      const accepted = timelyOffers(d.candidates, j, start);
      const need = roundFte(Math.max(0, gap(j) - accepted) * probability);
      const ranking = internalRanking({
        people: d.people, jobs: d.jobs, matchingRules: d.db?.matchingRules ?? d.matchingRules,
      }, j, from);
      const available = ranking
        .filter(p => !assigned.has(p.id) && p.match.band === 'ready')
        .sort(
          (a, b) =>
            Number(j.selected?.includes(b.id) || false) -
            Number(j.selected?.includes(a.id) || false),
        );
      const options = available.slice(0, Math.floor(need));
      options.forEach((p) => assigned.add(p.id));
      return {
        ...j,
        need,
        overdue: j.due < from,
        options,
        ranking,
        accepted,
        missing: roundFte(need - options.length),
        begin: plus(j.due, -lead),
      };
    })
    .filter((j) => j.need > 0 || j.accepted);
  const releases = d.people
    .flatMap((p) =>
      (p.assignments || [])
        .map((a) => {
          if (!a.end || a.end >= until || a.end < plus(from, -1)) return null;
          const day = plus(a.end, 1);
          if (day < from || day > until) return null;
          const free = dayCapacity(p, day, holdsFor(d.jobs, p.id)).free;
          return free ? { p, project: a.project, day, free } : null;
        })
        .filter(Boolean),
    )
    .sort((a, b) => a.day.localeCompare(b.day));
  return {
    rows,
    releases,
    ...coverageTotals(rows),
  };
}
