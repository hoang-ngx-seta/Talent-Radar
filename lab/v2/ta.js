import { recordPay } from './candidateFlow.js';
import { date } from './model.js';
import { roster } from './recruiting.js';

// Vietnam office hours, Monday–Friday, 08–12 and 13–17.
export function deadline(start, hours, holidays = []) {
  const offset = 7 * 3600000;
  let d = new Date(start + offset),
    left = hours * 3600000;
  if (!Number.isFinite(+d) || !(hours > 0 && hours <= 720)) return null;
  while (left > 0) {
    const day = d.getUTCDay(),
      h = d.getUTCHours();
    if (day === 0 || day === 6 || h >= 17 || holidays.includes(d.toISOString().slice(0, 10))) {
      d.setUTCHours(32, 0, 0, 0);
      continue;
    }
    if (h < 8) d.setUTCHours(8, 0, 0, 0);
    if (h === 12) d.setUTCHours(13, 0, 0, 0);
    const end = new Date(d).setUTCHours(d.getUTCHours() < 12 ? 12 : 17, 0, 0, 0);
    const use = Math.min(left, end - d);
    left -= use;
    d = new Date(+d + use);
  }
  return +d - offset;
}
export function timing(j, rules = {}, now = Date.now()) {
  const last = j.history?.findLast((e) => !e.assignment && !['clarify','fit'].includes(e.kind));
  if (j.gate !== 'TA Manager' || !last?.time) return {};
  const accept = deadline(last.time, rules.taAccept || 24, rules.holidays),
    submit = deadline(last.time, rules.taSubmit || 48, rules.holidays);
  const returned = ['CPO', 'CEO'].includes(last.role);
  const due = j.taAccepted || returned ? submit : Math.min(accept, submit);
  return { accept, submit, due, late: now > due, returned };
}
export function transfers(db, j, ids) {
  return db.people
    .filter((p) => ids.includes(p.id))
    .flatMap((p) =>
      (p.assignments || [])
        .filter((a) => a.start <= (j.endDate || '9999-12-31') && a.end >= date() && a.job!==j.id)
        .map((a) => {
          const source = db.jobs.find((x) => x.id === a.job);
          const manager =
            a.managerId ||
            source?.requesterId ||
            db.organization?.[a.project]?.managerId || null;

          const key = JSON.stringify([
            j.id,
            p.id,
            a.id,
            a.end,
            j.due,
            j.endDate,
            manager,
            j.history?.filter((e) => !e.assignment).length,
          ]);
          return {
            key,
            manager,
            pid: p.id,
            person: p.name,
            project: a.project,
            destination: j.client,
            title: j.title,
            start: j.due,
            job: j.id,
            state: !manager ? 'unassigned' : db.releases?.find((r) => r.key === key)?.state || 'pending',
          };
        }),
    );
}
export function saveTA(db, id, v, actor) {
  const j = db.jobs.find((x) => x.id === id);
  if (j?.gate !== 'TA Manager') throw Error('Access denied.');
  j.taAccepted ||= Date.now();
  j.taDraft = Object.fromEntries(
    [
      'selected',
      'talentIds',
      'reason',
      'owner',
      'low',
      'high',
      'poolPay',
      'targetDate',
      'targetEnd',
      'scout',
    ].map((k) => [k, v[k]]),
  );
  j.taDraft.actor = actor;
  recordPay(db, j, { ...j, gate: 'TA Manager' }, v.high, 'range', actor);
  const requests = transfers(db, j, v.selected);
  db.releases = [...(db.releases || []).filter((r) => r.job !== id), ...requests];
}
export function staffing(db, j) {
  return roster(db, j)
    .map((name) => {
      const owned = db.jobs.filter((x) => x.owner === name),
        open = owned.filter((x) => x.gate === 'Approved' && x.filled < x.qty);
      const late = open.filter((x) => x.due && x.due < date()).length;
      const skills = [...new Set(owned.flatMap((x) => x.skills))];
      const days = db.candidates
        .filter((c) => c.stage === 'Hired' && owned.some((x) => x.id === c.job))
        .map((c) => (Date.parse(c.since) - Date.parse(c.applied)) / 86400000)
        .filter((n) => n >= 0);
      const avg = days.length ? Math.round(days.reduce((a, b) => a + b, 0) / days.length) : null;
      // Counted per person, so a three-person position filled twice in time reads 2 of 3.
      const hired = db.candidates.filter(
        (c) => c.stage === 'Hired' && owned.some((x) => x.id === c.job),
      );
      const onTime = hired.filter((c) => {
        const due = owned.find((x) => x.id === c.job).due,
          start = String(c.onboarding?.start || c.offer?.start || c.since || '').slice(0, 10);
        return !due || (start && start <= due);
      }).length;
      const known = j.skills.filter((s) => skills.includes(s)).length;
      // Out of 100: half for skills already hired, a quarter each for delivery and free time.
      const fit = Math.round(
        (j.skills.length ? known / j.skills.length : 0) * 50 +
          (hired.length ? onTime / hired.length : 0.5) * 25 +
          Math.max(0, 1 - (open.length + late) / 6) * 25,
      );
      return {
        name,
        total: hired.length,
        onTime,
        fit,
        open: open.length,
        late,
        skills,
        avg,
        score:
          j.skills.filter((s) => skills.includes(s)).length * 5 -
          open.length -
          late * 2 -
          (avg ?? 30) / 10,
      };
    })
    .sort((a, b) => b.fit - a.fit || b.score - a.score);
}
