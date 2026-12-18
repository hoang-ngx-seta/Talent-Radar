import { PERSONA_LABEL, personaOf } from '../../src/shell/persona.ts';
import { capacityWindow, indefinite, plus } from './capacity.js';
import { date } from './model.js';

async function get(url) {
  const r = await fetch(`/api/${url}`, { credentials: 'include', cache: 'no-store' });
  if (!r.ok)
    throw Error(
      r.status === 401 ? 'Sign in to Hiring to view live data.' : `Unavailable (${r.status})`,
    );
  return r.json();
}
async function workers() {
  const rows = [];
  for (let page = 1; page <= 100; page++) {
    const res = await get(`people/v1/workers?pageSize=100&page=${page}`);
    if (!res.rows.length) break;
    rows.push(...res.rows);
    if (rows.length >= res.total) break;
  }
  return rows;
}
export function workerHistory(worker, utilization, allocations, today = date()) {
  const rows = allocations?.filter((a) => a.worker_id === worker.worker_id &&
    !['placeholder', 'cancelled', 'canceled'].includes(a.status));
  const assignments = rows?.filter((a) => a.bucket !== 'bench').map((a) => ({
    id: a.allocation_id,
    start: a.date_from || '1900-01-01',
    end: a.date_to || '9999-12-31',
    pct: a.planned_pct || 0,
    project: a.project_name,
    role: a.role,
    work: a.responsibilities || a.work_description,
    skillLevels: a.skill_levels || Object.fromEntries(
      (a.skills || []).filter((s) => s.name || s.skill_name)
        .map((s) => [s.name || s.skill_name, s.level]),
    ),
    version: a.version,
    canManage: a.can_manage,
  }));
  const active = rows?.filter((a) => a.bucket === 'bench' && a.date_from &&
    a.date_from <= today && (!a.date_to || a.date_to >= today));
  const previous = assignments?.filter((a) => a.end < today && a.pct > 0)
    .map((a) => a.end).sort().at(-1);
  const since = utilization?.bench_since || active?.map((a) => a.date_from).sort()[0] ||
    (previous && plus(previous, 1));
  return { assignments, benchSince: since && since <= today && since >= (worker.onboarding_date || '')
      ? since : null };
}

// Utilization may cover projects that this viewer cannot read. Keep only the
// unexplained effort, without inferring an end date or exposing project details.
function availability(worker, utilization, assignments, today) {
  if (!utilization) return { load: null, free: null };
  const { billable, internal, bench } = utilization.split;
  const load = Math.round(Number(billable) + Number(internal));
  if (!Number.isFinite(load)) return { load: null, free: null };
  const visible = (assignments || []).reduce((total, a) =>
    total + (a.start <= today && today <= a.end ? Number(a.pct) : 0), 0);
  const residual = Math.max(0, load - visible);
  const otherLoad = residual ? [{ start: today, end: indefinite, pct: residual }] : [];
  const ready = worker.onboarding_date > today ? worker.onboarding_date : today;
  const free = bench > 0 || load >= 100
    ? capacityWindow({ ready, assignments, otherLoad }, ready, indefinite)
        .segments.find(segment => segment.free > 0)?.day ?? null
    : null;
  return { load, otherLoad, free };
}

export async function liveData(revision = 0) {
  const s = await get(revision ? `identity/v1/me?refresh=${revision}` : 'identity/v1/me'),
    can = (k) => s.permissions.includes(k);
  const errors = [];
  const read = async (label, fn) => {
    try {
      return await fn();
    } catch (e) {
      errors.push(`${label} (${e.message})`);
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
  const [projectList, skills, ra, managed] = await Promise.all([
    can('hiring.requisition.read') && read('Project', () => get('hiring/v1/projects')),
    (hire || staff || can('hiring.requisition.read')) &&
      read('Skills', () => get('identity/v1/skills')),
    staff && can('pm.project.read') && read('Allocation', () => get('pm/v1/allocations')),
    can('pm.project.read') &&
      can('pm.project.manage') &&
      read('Project', () => get('pm/v1/projects')),
  ]);
  const jobs = (req?.requisitions || []).map((j) => ({
    id: j.id,
    title: j.title,
    note: j.note,
    client: j.account_name || j.project_name || 'Internal',
    qty: j.openings_open + j.openings_filled,
    createdAt: j.created_at,
    completedAt: j.filled_at,
    projectId: j.project_id,
    version: j.version,
    minimum: Object.fromEntries(j.skills.map((s) => [s.skill_name, s.min_level || 0])),
    filled: j.openings_filled,
    due: j.due_date,
    skills: j.skills.map((s) => s.skill_name),
    gate:
      j.approval_status !== 'approved'
        ? { pending_hrm: 'HRM', pending_ceo: 'CEO', draft: 'Draft' }[j.approval_status] ||
          j.approval_status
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
      active: c.status === 'active' && c.requisition_status === 'open',
      transferable: c.status === 'active',
      version: c.version,
      levels: Object.fromEntries(c.skills.map((s) => [s.skill_name, s.level])),
      person: c.candidate_id,
      requirements: c.required_skills || [],
      name: c.name,
      job: c.requisition_id,
      title: c.requisition_title,
      ...liveStage(cap(c.status === 'active' ? c.stage : c.status)),
      skills: c.skills.map((s) => s.skill_name),
      source: c.source || 'Unknown',
      rating: c.rating,
      applied: c.applied_at,
      since: c.stage_since,
      meeting: m?.scheduled_at,
      duration: m?.duration_minutes,
      notes: [],
      events: [],
      consent: 'Not available',
    };
  });
  for (const p of pool?.pool || [])
    candidates.push({
      id: `pool-${p.candidate_id}`,
      person: p.candidate_id,
      name: p.name,
      job: p.recommended[0]?.requisition_id,
      title: p.recommended[0]?.title || 'No matching position',
      pool: true,
      skills: [],
      notes: [],
      events: [],
      source: 'Talent pool',
      consent: 'Not available',
    });
  const today = date();
  const loads = new Map((capacity?.rows || []).map((r) => [r.worker_id, r]));
  const people = (roster || [])
    .filter((p) => !p.offboarding_date || p.offboarding_date > date())
    .map((p) => {
      const r = loads.get(p.worker_id);
      const history = workerHistory(p, r, ra?.allocations, today);
      return {
        id: p.worker_id,
        name: p.full_name,
        employeeNo: p.employee_no,
        email: p.work_email,
        start: p.onboarding_date,
        levels: Object.fromEntries(p.skills.map((s) => [s.name, s.level])),
        skillIds: Object.fromEntries(p.skills.map((s) => [s.name, s.id])),
        ...history,
        ...availability(p, r, history.assignments, today),
        title: p.job_title || 'Unspecified',
        skills: p.skills.map((s) => s.name),
        over: r?.over_allocated,
        project: r?.segments?.map((s) => s.project_name)
          .filter(Boolean)
          .join(', '),
      };
    });
  return {
    atomicAllocations: ra?.capabilities?.atomic_batch === true,
    managed: (managed?.projects || []).filter((p) => p.can_manage),
    permissions: s.permissions,
    projects: projectList?.projects || [],
    catalog: skills?.skills?.filter((x) => x.active !== false) || [],
    rosterReady: Array.isArray(roster),
    canBook: can('hiring.candidate.manage'),
    role: PERSONA_LABEL[personaOf(s)],
    name: s.display_name,
    viewerId: s.user_id,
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
export const readProfile = (id) => get(`hiring/v1/candidates/${encodeURIComponent(id)}`);
// The Hiring API still says new and pool; the app uses Attached and keeps Pool as storage.
function liveStage(s) {
  if (s === 'Pool') return { pool: true };
  return { stage: { New: 'Attached', Declined: 'OfferDeclined' }[s] || s };
}
