import { date } from './model.js';
import { personaOf, PERSONA_LABEL } from '../../../src/shell/persona.ts';
async function get(url) {
  const r = await fetch('/api/' + url, { credentials: 'include', cache: 'no-store' });
  if (!r.ok)
    throw Error(
      r.status === 401 ? 'Sign in to Hiring to view live data.' : 'Unavailable (' + r.status + ')',
    );
  return r.json();
}
async function workers() {
  const rows = [];
  for (let page = 1; page <= 100; page++) {
    const res = await get('people/v1/workers?pageSize=100&page=' + page);
    if (!res.rows.length) break;
    rows.push(...res.rows);
    if (rows.length >= res.total) break;
  }
  return rows;
}
export async function liveData() {
  const s = await get('identity/v1/me'),
    can = (k) => s.permissions.includes(k);
  const errors = [];
  const read = async (label, fn) => {
    try {
      return await fn();
    } catch (e) {
      errors.push(label + ' · ' + e.message);
      return null;
    }
  };
  const hire = can('hiring.candidate.read'),
    staff = can('people.worker.read');
  const [req, active, rejected, calendar, roster, capacity, pool] = await Promise.all([
    can('hiring.requisition.read') && read('Positions', () => get('hiring/v1/requisitions')),
    hire && read('Candidates', () => get('hiring/v1/candidates')),
    hire && read('Rejected', () => get('hiring/v1/candidates/rejected')),
    hire && read('Interviews', () => get('hiring/v1/interviews')),
    staff && read('Skills', workers),
    staff && read('Allocation', () => get('people/v1/allocation/utilization')),
    hire && read('Talent pool', () => get('hiring/v1/talent-pool')),
  ]);
  const jobs = (req?.requisitions || []).map((j) => ({
    id: j.id,
    title: j.title,
    client: j.account_name || j.project_name || 'Internal',
    qty: j.openings_total,
    filled: j.openings_filled,
    due: j.due_date,
    skills: j.skills.map((s) => s.skill_name),
    gate:
      j.approval_status !== 'approved'
        ? { pending_hrm: 'CPO', pending_ceo: 'CEO', draft: 'Draft' }[j.approval_status]
        : j.status === 'open'
          ? 'Approved'
          : j.status,
    owner: '',
  }));
  const meetings = calendar?.interviews || [];
  const candidates = [...(active?.candidates || []), ...(rejected?.candidates || [])].map((c) => {
    const m = meetings.find(
      (i) => i.application_id === c.application_id && i.status === 'scheduled',
    );
    return {
      id: c.application_id,
      active: c.status === 'active',
      person: c.candidate_id,
      name: c.name,
      job: c.requisition_id,
      title: c.requisition_title,
      stage: cap(c.status === 'active' ? c.stage : c.status),
      skills: c.skills.map((s) => s.skill_name),
      source: c.source || 'Unknown',
      rating: c.rating,
      applied: c.applied_at,
      since: c.stage_since,
      meeting: m?.scheduled_at,
      notes: [],
      events: [],
      consent: 'Not available',
    };
  });
  for (const p of pool?.pool || [])
    candidates.push({
      id: 'pool-' + p.candidate_id,
      person: p.candidate_id,
      name: p.name,
      job: p.recommended[0]?.requisition_id,
      title: p.recommended[0]?.title || 'No matching position',
      stage: 'Pool',
      skills: [],
      notes: [],
      events: [],
      source: 'Talent pool',
      consent: 'Not available',
    });
  const loads = new Map((capacity?.rows || []).map((r) => [r.worker_id, r]));
  const people = (roster || [])
    .filter((p) => !p.offboarding_date || p.offboarding_date > date())
    .map((p) => {
      const r = loads.get(p.worker_id),
        load = r ? Math.round(r.split.billable + r.split.internal) : null;
      return {
        id: p.worker_id,
        name: p.full_name,
        title: p.job_title || 'Unspecified',
        skills: p.skills.map((s) => s.name),
        load,
        over: r?.over_allocated,
        project: r?.segments
          .map((s) => s.project_name)
          .filter(Boolean)
          .join(', '),
        free: r && load === 0 && r.split.bench > 0 ? date() : null,
      };
    });
  return {
    canBook: can('hiring.candidate.manage'),
    role: PERSONA_LABEL[personaOf(s)],
    name: s.display_name,
    jobs,
    candidates,
    people,
    log: [],
    errors,
    hire,
    staff,
    meetings,
    req: can('hiring.requisition.read'),
    admin: can('hiring.jd_template.manage'),
    approval: can('hiring.requisition.approve_hrm') || can('hiring.requisition.approve_ceo'),
  };
}
function cap(x) {
  return x[0].toUpperCase() + x.slice(1);
}
export const readProfile = (id) => get('hiring/v1/candidates/' + encodeURIComponent(id));
