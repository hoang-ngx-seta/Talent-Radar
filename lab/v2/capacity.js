export const indefinite = '9999-12-31';
export function plus(day, n) {
  const at = new Date(day + 'T00:00Z');
  at.setUTCDate(at.getUTCDate() + n);
  return at.toISOString().slice(0, 10);
}
export const overlaps = (a, b, c, d) => a <= d && b >= c;
export function holdsFor(jobs, id, exclude) {
  return jobs
    .filter(
      (j) =>
        j.id !== exclude &&
        j.holdUntil > Date.now() &&
        ['CPO', 'CEO'].includes(j.gate) &&
        j.selected?.includes(id),
    )
    .map((j) => ({
      start: j.due || '1900-01-01',
      end: j.endDate || indefinite,
      project: j.client,
      until: j.holdUntil,
      pct: j.requiredPct ?? 100,
    }));
}
function intervals(p) {
  const previous = (p.allocationHistory || [])
    .filter((a) => a.start < a.released)
    .map((a) => ({ ...a, end: plus(a.released, -1) }));
  return [...(p.assignments || []), ...(p.otherLoad || []), ...previous];
}
export function dayCapacity(p, day, holds = []) {
  const assignments = [...intervals(p)].filter((a) => a.start <= day && a.end >= day);
  const load = assignments.reduce((s, a) => s + a.pct, 0);
  const ready = !!p.ready && p.ready <= day && !p.inactive;
  const reserved = holds
    .filter((a) => a.start <= day && a.end >= day)
    .reduce((n, a) => n + (a.pct ?? 100), 0);
  const held = reserved > 0;
  return {
    day,
    load,
    reserved,
    held,
    ready,
    free: ready ? Math.max(0, 100 - load - reserved) : 0,
    assignments,
  };
}
// Capacity changes at the start of an interval or the day after its inclusive end.
export function capacityWindow(p, start, end, holds = []) {
  if (!start || !end || start > end) return { free: 0, peak: 0, segments: [] };
  const dates = new Set([start]);
  function add(day) {
    if (day > start && day <= end) dates.add(day);
  }
  add(p.ready);
  for (const a of [...intervals(p), ...holds]) {
    add(a.start);
    if (a.end >= start && a.end < end) add(plus(a.end, 1));
  }
  const sorted = [...dates].sort();
  const segments = sorted.map((day, i) => ({
    ...dayCapacity(p, day, holds),
    end: sorted[i + 1] ? plus(sorted[i + 1], -1) : end,
  }));
  return {
    segments,
    free: Math.min(...segments.map((x) => x.free)),
    peak: Math.max(...segments.map((x) => x.load)),
  };
}
export function forecastCapacity(p, start, count, holds = []) {
  const days = Array.from({ length: count }, (_, i) => dayCapacity(p, plus(start, i), holds));
  const work = days.filter((x) => ![0, 6].includes(new Date(x.day).getUTCDay()));
  return {
    days,
    first: days.find((x) => x.free > 0),
    full: days.find((x) => x.free === 100),
    idle: work.reduce((n, x) => n + x.free, 0) / 100,
    peak: Math.max(...days.map((x) => x.load)),
  };
}

// Free days that fall on a weekend only matter from the next working day.
export const workday = (day, holidays = []) => {
  const d = new Date(day + 'T12:00');
  const key = () =>
    [d.getFullYear(), d.getMonth() + 1, d.getDate()]
      .map((n) => String(n).padStart(2, '0'))
      .join('-');
  while ([0, 6].includes(d.getDay()) || holidays.includes(key())) d.setDate(d.getDate() + 1);
  return key();
};

export function holdDeadline(holidays = [], start = Date.now(), days = 3) {
  const d = new Date(start);
  while (days > 0) {
    d.setDate(d.getDate() + 1);
    const key = [d.getFullYear(), d.getMonth() + 1, d.getDate()]
      .map((n) => String(n).padStart(2, '0'))
      .join('-');
    if (workday(key, holidays) === key) days--;
  }
  return d.getTime();
}
