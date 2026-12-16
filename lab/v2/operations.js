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
