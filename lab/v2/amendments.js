import { historyEntry } from './evaluation.js';
import { applyRateChange } from './candidateFlow.js';
export const jobFields = [
  'description',
  'grade',
  'responsibilities',
  'requirements',
  'preferred',
  'benefits',
  'criteria',
  'rounds',
  'due',
];
export function proposeEdit(j, fields, role) {
  if (j.amendment || j.changeSource || j.gate !== 'Approved')
    throw Error('Record changed or unavailable. Refresh and review.');
  const changes = Object.fromEntries(
    jobFields
      .filter(
        (k) =>
          Object.hasOwn(fields, k) &&
          JSON.stringify(fields[k] ?? '') !== JSON.stringify(j[k] ?? ''),
      )
      .map((k) => [k, fields[k]]),
  );
  if (changes.due && (j.filled || (j.endDate && j.endDate < changes.due)))
    throw Error('Check dates, effort and project.');
  if (!Object.keys(changes).length) throw Error('No changes');
  j.amendment = { changes, gate: 'CPO', role, time: Date.now() };
  j.history = [
    ...(j.history || []),
    { role, gate: 'CPO', reason: 'Request changes', time: Date.now() },
  ];
}
export function reviewEdit(j, role, v, db) {
  if (j.gate !== 'Approved' || role !== j.amendment?.gate || !['CPO', 'CEO'].includes(role))
    throw Error('Access denied.');
  if (!v.reason?.trim()) throw Error('Reason required');
  const before = { ...j };
  const a = j.amendment;
  if (v.reject) delete j.amendment;
  else if (role === 'CPO') {
    if (v.monthly !== undefined) a.changes.monthly = +v.monthly || null;
    if (
      a.changes.monthly != null &&
      (!Number.isFinite(a.changes.monthly) || a.changes.monthly <= 0)
    )
      throw Error('Check the budget.');
    a.note = v.reason;
    a.gate = 'CEO';
  } else {
    if (a.changes.due && j.filled) throw Error('Check dates, effort and project.');
    const previousRate = j.monthly;
    Object.assign(j, a.changes);
    if (db && Object.hasOwn(a.changes, 'monthly')) applyRateChange(db, j, previousRate, v.actor);
    if (Object.keys(a.changes).some((k) => k !== 'monthly')) j.cardVersion++;
    delete j.amendment;
  }
  const entry = historyEntry(before, j, role, v.actor, v.reason);
  entry.gate = v.reject ? 'Declined' : j.amendment?.gate || 'Approved';
  entry.amendment = true;
  j.history = [...(j.history || []), entry];
}
