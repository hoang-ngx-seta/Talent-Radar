import { deadlineFor } from './hiringSteps.js';
import { date, gap } from './model.js';
import { events } from './kpi.js';

export const defaultTargets = {
  applications: 40,
  offers: 6,
  onboarded: 3,
  acceptance: 80,
  time: 30,
};
export const targetLabels = {
  applications: 'Applications received',
  offers: 'Offers sent',
  onboarded: 'Onboarded',
  acceptance: 'Acceptance (%)',
  time: 'Time to hire (days)',
};
export const defaults = { first: 48, feedback: 24, stale: 3, final: 7 };
export const thresholds = {
  first: 'Hours to first CV',
  feedback: 'Hours to interview feedback',
  stale: 'Days without an update',
  final: 'Days before deadline without a finalist',
};
export const identity = (d) => d.access.user?.name || (d.rec ? 'Linh Pham' : 'TA Manager');
export function roster(db, j) {
  const directory = db.directory || [];
  const allowed = (u) => {
    if (u.disabled || !u.roles?.some((r) => ['ta_manager', 'recruiter'].includes(r))) return false;
    if (!j || ['default', 'assigned', 'all'].includes(u.scope || 'default')) return true;
    if (u.scope === 'self') return j.requesterId === u.id;
    const values = {
      account: j.client,
      project: j.project || j.client,
      department:
        db.organization?.[j.client]?.department || j.department || j.plans?.vi?.department,
      unit: db.organization?.[j.client]?.unit || j.unit || j.plans?.vi?.unit,
    };
    return u.values?.includes(values[u.scope]);
  };
  return [
    ...new Set([
      ...['Linh Pham', 'Mai Tran', 'TA Manager'].filter(
        (name) => !directory.some((u) => u.name === name),
      ),
      ...directory.filter(allowed).filter((u) =>
        !directory.some((other) => other.name === u.name && other.disabled),
      ).map((u) => u.name),
    ]),
  ];
}
export const openJob = (j) => j.gate === 'Approved' && gap(j) > 0;
export const current = (c) => ['New', 'Screening', 'Interview', 'Offer'].includes(c.stage);
export function assign(db, j, owner, actor = 'TA Manager') {
  if (j.gate !== 'Approved' || !roster(db, j).includes(owner)) throw Error('Choose a recruiter.');
  const from = j.owner;
  if (from !== owner) {
    delete j.receivedAt;
    delete j.receivedBy;
  }
  j.owner = owner;
  delete j.support;
  for (const plan of Object.values(j.plans || {})) plan.owner = owner;
  for (const c of db.candidates) if (c.job === j.id && current(c)) c.owner = owner;
  if (from !== owner)
    j.history = [
      ...(j.history || []),
      {
        role: actor,
        time: Date.now(),
        gate: j.gate,
        reason: [from, owner].filter(Boolean).join(' → '),
        assignment: true,
      },
    ];
}
export function monthStats(apps, month) {
  const end = month + '-31';
  const {
    values: [onboarded, applications, offers, acceptance, time],
  } = events(
    apps.filter((c) => c.stage !== 'Pool'),
    [month + '-01', end < date() ? end : date()],
  );
  return { onboarded, applications, offers, acceptance, time };
}
export function alerts(d) {
  const rules = { ...defaults, ...d.db.rules?.recruitment };
  const now = Date.now(),
    out = [];
  if (!d.allowed('candidates')) return out;
  for (const j of d.jobs.filter(openJob)) {
    const list = d.candidates.filter((c) => c.job === j.id && c.stage !== 'Pool');
    const job = (label) =>
      out.push({
        label,
        name: j.title,
        page: d.allowed('positions') ? 'positions' : 'demand',
        opts: { modal: 'job', id: j.id },
        job: j.id,
      });
    if (!list.length && j.approvedAt && now - j.approvedAt >= rules.first * 3600000)
      job('No CV received');
    if (
      deadlineFor(j) &&
      deadlineFor(j) <= date(+rules.final) &&
      !list.some(
        (c) =>
          (c.stage === 'Offer' && !['Declined', 'Expired', 'Failed'].includes(c.offer?.state)) ||
          (c.stage === 'Interview' && c.recommendation === 'Hire' && c.result === 'pass'),
      )
    )
      job('No finalist near deadline');
    for (const c of list.filter(current)) {
      if (c.screen?.follow && c.screen.follow <= date() && ['New', 'Screening'].includes(c.stage))
        out.push({
          label: 'Screening follow-up due',
          name: c.name,
          page: 'candidates',
          opts: { modal: 'candidate', id: c.id },
          job: j.id,
        });
      const last = c.updatedAt || Date.parse((c.since || c.applied) + 'T00:00');
      if (now - last >= rules.stale * 86400000)
        out.push({
          label: 'No candidate update',
          name: c.name,
          page: 'candidates',
          opts: { modal: 'candidate', id: c.id },
          job: j.id,
        });
      if (d.allowed('interviews'))
        for (const m of [c, ...(c.previousMeetings || [])]) {
          if (
            !m.meeting ||
            m.status === 'cancelled' ||
            m.feedback ||
            (m.panel?.length && m.panel.every((p) => m.cards?.[p.user_id])) ||
            (m.status === 'completed' && !m.panel?.length)
          )
            continue;
          if (now - Date.parse(m.meeting) - (m.duration || 60) * 60000 >= rules.feedback * 3600000)
            out.push({
              label: 'Feedback overdue',
              name: c.name,
              page: 'interviews',
              opts: { modal: 'interview', id: c.id, appointment: m.id },
              job: j.id,
            });
        }
    }
  }
  return out.filter((a) => d.allowed(a.page));
}
