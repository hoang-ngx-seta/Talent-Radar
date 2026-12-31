export function projectJob(j) {
  return !!j && !!(j.projectId || (j.project ?? j.client)?.trim()?.replace(/^N\/A$/i, ''));
}

export function decisionOwner(j) {
  return (
    j.decisionOwner ||
    (projectJob(j) ? j.receivingHmId || j.requesterId || 'hiring_manager' : 'cpo')
  );
}

export function confirmRequest(db, a, id) {
  const j = db.jobs.find((x) => x.id === id);
  if (
    !j ||
    !a.includesJob(j) ||
    !a.forJob(j).can('endorse') ||
    j.requesterId !== a.identity ||
    !projectJob(j) ||
    !j.submittedBy ||
    j.submittedBy === a.identity ||
    j.hmConfirmed || j.returnedTo || j.cancelRequest || j.revisionRequest ||
    j.reason ||
    !['Hiring Manager', 'TA Manager'].includes(j.gate)
  )
    throw Error('Access denied.');
  j.hmConfirmed = true;
  j.gate = 'TA Manager';
  (j.history ??= []).push({
    kind: 'hmConfirmed',
    actor: a.identity,
    role: 'Hiring Manager',
    gate: j.gate,
    time: Date.now(),
  });
}
