import { plus, dayCapacity, holdsFor, indefinite, capacityWindow } from './capacity.js';

const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
const round = (n) => Math.round(n * 100) / 100;
export function iso(value) {
  if (!value) return null;
  if (typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value)) return value;
  const d = new Date(value);
  return Number.isFinite(+d)
    ? new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
    : null;
}
export function month(day, offset = 0) {
  const d = new Date(day.slice(0, 7) + '-01T00:00Z');
  d.setUTCMonth(d.getUTCMonth() + offset);
  return d.toISOString().slice(0, 10);
}
export function intervals(today, weekly, count) {
  const monday = plus(today, -((new Date(today).getUTCDay() + 6) % 7));
  const at = (i) => (weekly ? plus(monday, 7 * i) : month(today, i));
  return Array.from({ length: count }, (_, i) => ({
    start: at(i - count + 1),
    end: plus(at(i - count + 2), -1),
  }));
}
export const project = (j) => j.project || j.client;
export function requests(jobs, people, candidates, today) {
  return jobs
    .filter(
      (j) =>
        !['cancelled', 'canceled', 'draft', 'declined', 'rejected'].includes(j.gate?.toLowerCase()),
    )
    .map((j) => {
      const apps = candidates.filter((c) => c.job === j.id);
      const hires = apps.filter((c) => c.stage === 'Hired' && c.onboarding?.status !== 'Withdrawn');
      const staff = people.flatMap((p) =>
        (p.assignments || [])
          .filter(
            (a) => a.job === j.id && !hires.some((c) => (c.workerId || 'hire-' + c.id) === p.id),
          )
          .map((a) => ({ ...a, name: p.name, pid: p.id })),
      );
      const filled = Number(j.filled) || 0,
        missing = Math.max(0, round(j.qty - filled));
      const created = iso(j.createdAt || j.history?.[0]?.time);
      const events = [
        ...staff.map((a) => ({ day: iso(a.bookedAt), start: a.start, n: a.pct / 100 })),
        ...hires.map((c) => ({
          day: iso(c.history?.findLast((x) => x.stage === 'Hired')?.at || c.since),
          start: c.onboarding?.start || c.offer?.start,
          n: 1,
        })),
      ];
      const known = events.length && round(sum(events, (e) => e.n)) >= j.qty;
      const completed = missing
        ? null
        : iso(j.completedAt) ||
          (known && events.every((e) => e.day)
            ? events
                .map((e) => e.day)
                .sort()
                .at(-1)
            : null);
      const ready =
        known && events.every((e) => e.start)
          ? events
              .map((e) => e.start)
              .sort()
              .at(-1)
          : completed;
      const stages = [['Attached', 'Screening'], ['Interview'], ['Offer']].map((group) =>
        apps.filter((c) => group.includes(c.stage)),
      );
      const status = !missing
        ? 'done'
        : j.due && j.due < today
          ? 'late'
          : j.gate !== 'Approved'
            ? 'pending'
            : j.due &&
                j.due <= plus(today, 7) &&
                stages[2].filter((c) => c.offer?.state === 'Accepted').length < missing
              ? 'risk'
              : 'open';
      return {
        ...j,
        filled,
        missing,
        created,
        completed,
        ready,
        events,
        stages,
        status,
        staff,
        hires,
      };
    });
}
export function hiringSeries(rows, ranges, seats) {
  return ranges.map(({ start, end }) => {
    const inside = (day) => day >= start && day <= end;
    const opened = rows.filter((r) => inside(r.created));
    const won = rows.filter((r) =>
      seats ? r.events.some((e) => inside(e.day)) : inside(r.completed),
    );
    const unknownOpen = rows.length && !rows.some((r) => r.created);
    const unknownWon =
      rows.some((r) => (seats ? r.filled : !r.missing)) &&
      !rows.some((r) => (seats ? r.events.some((e) => e.day) : r.completed));
    return {
      start,
      end,
      opened,
      won,
      values: [
        unknownOpen ? null : seats ? sum(opened, (r) => r.qty) : opened.length,
        unknownWon
          ? null
          : seats
            ? round(
                sum(won, (r) =>
                  sum(
                    r.events.filter((e) => inside(e.day)),
                    (e) => e.n,
                  ),
                ),
              )
            : won.length,
      ],
    };
  });
}
export function workforce(people, jobs, period, client, mm, today, allJobs = jobs) {
  const { start, end } = period;
  const days = [];
  for (let day = start; day <= end; day = plus(day, 1))
    if (![0, 6].includes(new Date(day).getUTCDay())) days.push(day);
  const snapshot = today >= start && today <= end ? today : end;
  const roster = people.filter(
    (p) =>
      !p.inactive &&
      (!client ||
        [...(p.assignments || []), ...(p.allocationHistory || [])].some(
          (a) => a.project === client && a.start <= end && (a.released || a.end) >= start,
        )),
  );
  const on = [],
    bench = [];
  let assigned = 0,
    free = 0;
  for (const p of roster) {
    const holds = holdsFor(allJobs, p.id);
    let used = 0,
      idle = 0;
    for (const day of mm ? days : [snapshot]) {
      if ((p.start || p.ready || today) > day) continue;
      const cap = dayCapacity(p, day, holds);
      if (client && !cap.assignments.some((a) => a.project === client)) continue;
      const pct = client
        ? sum(
            cap.assignments.filter((a) => a.project === client),
            (a) => a.pct,
          )
        : cap.load;
      if (pct > 0) used += mm ? pct / 2200 : 1;
      if (!client && cap.free > 0 && (mm || !pct)) idle += mm ? cap.free / 2200 : 1;
    }
    if (used) on.push(p);
    if (idle) bench.push(p);
    assigned += used;
    free += idle;
  }
  const need = (j) =>
    j.due &&
    j.due <= end &&
    (j.endDate || indefinite) >= start &&
    (!j.created || j.created <= end) &&
    j.gate !== 'Paused';
  const active = jobs.filter(need);
  const demand = (j) =>
    j.qty *
    (mm ? days.filter((day) => day >= j.due && day <= (j.endDate || indefinite)).length / 22 : 1);
  const confirmed = active.filter((j) => j.gate === 'Approved'),
    pending = active.filter((j) => j.gate !== 'Approved');
  const observed = !!client || roster.some((p) => (p.start || p.ready || today) <= end);
  return {
    start,
    end,
    on,
    bench,
    confirmed,
    pending,
    values: [
      observed ? round(assigned) : null,
      observed ? round(free) : null,
      round(sum(confirmed, demand)),
      round(sum(pending, demand)),
    ],
  };
}
export function skills(people, jobs, min, today, until, allJobs = jobs) {
  const fits = new Map();
  // A current assignee already covers their seat. Other people must be free for the whole requested window.
  if (today)
    for (const j of jobs) {
      const start = j.due > today ? j.due : today;
      const end = j.endDate && j.endDate < until ? j.endDate : until;
      fits.set(
        j,
        new Set(
          people.filter(
            (p) =>
              p.assignments?.some(
                (a) => a.job === j.id && a.start <= start && a.end >= end && a.pct === 100,
              ) || capacityWindow(p, start, end, holdsFor(allJobs, p.id, j.id)).free === 100,
          ),
        ),
      );
    }
  const names = new Set([...people, ...jobs].flatMap((p) => p.skills || []));
  return Array.from(names, (name) => {
    const groups = Array.from({ length: 6 }, () => []);
    for (const p of people)
      if (p.skills?.includes(name)) groups[Number(p.levels?.[name]) || 0]?.push(p);
    const qualified = groups.slice(min).flat();
    const demand = jobs.filter((j) => j.gate === 'Approved' && j.skills?.includes(name));
    // Reassign a flexible match when a more constrained seat needs the same person.
    const slots = demand.flatMap((j) => {
      const eligible = qualified.filter(
        (p) =>
          p.levels[name] >= Math.max(min, j.minimum?.[name] || 1) && (!today || fits.get(j).has(p)),
      );
      return Array.from({ length: Math.ceil(j.qty) }, () => eligible);
    });
    const matched = new Map();
    function assign(slot, seen) {
      for (const p of slot) {
        if (seen.has(p)) continue;
        seen.add(p);
        if (!matched.has(p) || assign(matched.get(p), seen)) {
          matched.set(p, slot);
          return true;
        }
      }
      return false;
    }
    for (const slot of slots) assign(slot, new Set());
    return {
      name,
      groups,
      qualified,
      need: slots.length,
      short: slots.length - matched.size,
      experts: groups[4].length + groups[5].length,
    };
  }).sort((a, b) => b.short - a.short || b.need - a.need || a.name.localeCompare(b.name));
}
