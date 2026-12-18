import { workdays } from './requests/matching.js';
export async function request(path, init = {}) {
  const res = await fetch(`/api${path}`, { ...init, cache: 'no-store', credentials: 'include' });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw Error(
      res.status === 409
        ? 'Record changed or unavailable. Refresh and review.'
        : res.status === 403
          ? 'Access denied.'
          : body?.message || 'Could not save. Verify the fields and try again.',
    );
  }
  if (res.status === 204) return null;
  if (!res.headers.get('content-type')?.includes('application/json'))
    throw Error('Unexpected server response.');
  return res.json();
}
export function mutate(path, body, method = 'POST') {
  return request(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}
export function fromStaffingPlan(line, jobs, catalog) {
  const reference = `PM/${line.line_id}/v${line.version}`;
  if (jobs.some((j) => j.note?.split('\n')[0] === reference)) throw Error('Demand already linked.');
  if (line.skills.some((s) => !catalog.some((k) => s.skill_id === k.id)))
    throw Error('Refresh the skills catalog before importing.');
  return { title: line.role, reference, skills: line.skills };
}
export async function updateAllocation(worker, allocation, start, end, effort) {
  if (!allocation.canManage || allocation.version == null) throw Error('Access denied.');
  if (!workdays(start, end) || !Number.isInteger(effort) || effort < 1 || effort > 100)
    throw Error('Check dates, effort and project.');
  const params = { date_from: start, date_to: end, planned_pct: effort };
  const check = await request(
    '/pm/v1/allocations/effort-check?' +
      new URLSearchParams({
        ...params,
        worker_id: worker,
        exclude_allocation_id: allocation.id,
      }),
  );
  if (check.exceeds !== false) throw Error('Capacity exceeds 100%.');
  return mutate(
    `/pm/v1/allocations/${allocation.id}`,
    { ...params, expected_version: allocation.version },
    'PATCH',
  );
}

// Only include periods with working days in the monthly editor.
export function monthRanges(start, end) {
  if (!workdays(start, end)) return [];
  const ranges = [];
  for (let from = start; from <= end;) {
    const next = new Date(from + 'T00:00Z');
    next.setUTCMonth(next.getUTCMonth() + 1, 1);
    const through = new Date(+next - 86400000).toISOString().slice(0,10);
    const to = through < end ? through : end;
    if (workdays(from, to)) ranges.push({date_from: from, date_to: to});
    if (to === end) break;
    from = next.toISOString().slice(0,10);
  }
  return ranges;
}

export async function createAllocations(worker, details, rows, atomicBatch = false) {
  if (
    !rows.length ||
    rows.some(({ date_from, date_to, planned_pct }, i) =>
      !workdays(date_from, date_to) || !Number.isInteger(planned_pct) ||
      planned_pct < 1 || planned_pct > 100 || (i && date_from <= rows[i - 1].date_to))
  ) throw Error('Check dates, effort and project.');

  const plans = rows.map(row => ({ ...row, worker_id: worker }));
  const uniform = plans.every((row, i) =>
    row.planned_pct === plans[0].planned_pct &&
    (!i || Date.parse(row.date_from) - Date.parse(plans[i - 1].date_to) === 86400000));
  const batch = plans.length > 1 && atomicBatch === true;
  if (!batch && !uniform) throw Error('This server cannot save different monthly rates together. No changes saved.');

  for (const plan of plans) {
    const check = await request('/pm/v1/allocations/effort-check?' + new URLSearchParams(plan));
    if (check.exceeds !== false) throw Error('Capacity exceeds 100%.');
  }
  // Never retry a failed batch as separate writes. A later conflict would leave a partial plan.
  const payload = plan => ({ ...details, ...plan, status: 'committed' });
  if (batch) return mutate('/pm/v1/allocations/batch', { allocations: plans.map(payload) });
  return mutate('/pm/v1/allocations', payload({ ...plans[0], date_to: plans.at(-1).date_to }));
}
