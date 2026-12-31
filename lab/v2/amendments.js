import {requestApproval} from './decision.js';
export function amendmentRoute(db,j,changes){
  return db ? requestApproval(db,{...j,...changes}).route : 'ceo';
}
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
  if (j.cancelRequest || j.amendment || j.changeSource || j.gate !== 'Approved')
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
  const apply = () => {
    if (a.changes.due && j.filled) throw Error('Check dates, effort and project.');
    const previousRate = j.monthly;
    Object.assign(j, a.changes);
    if (db && Object.hasOwn(a.changes, 'monthly')) applyRateChange(db, j, previousRate, v.actor);
    if (Object.keys(a.changes).some((k) => k !== 'monthly')) j.cardVersion++;
    delete j.amendment;
  };
  if (v.reject && role==='CEO') delete j.amendment;
  else if (role === 'CPO') {
    if (v.monthly !== undefined) a.changes.monthly = +v.monthly || null;
    if (
      a.changes.monthly != null &&
      (!Number.isFinite(a.changes.monthly) || a.changes.monthly <= 0)
    )
      throw Error('Check the budget.');
    a.opposed=!!v.reject;
    a.note=v.reason;
    const route=amendmentRoute(db,j,a.changes);
    if(route==='blocked') throw Error('Check the budget.');
    if(!a.opposed && route==='cpo') apply();
    else a.gate='CEO';
  } else apply();
  const entry = historyEntry(before, j, role, v.actor, v.reason);
  entry.gate = v.reject && role==='CEO' ? 'Declined' : j.amendment?.gate || 'Approved';
  entry.amendment = true;
  j.history = [...(j.history || []), entry];
}

// Content changes have their own review trail. Sent offers keep the original text.
export function submitContent(j, changes, actor, copyOnly = false) {
  if (j.gate !== 'Approved' || j.contentReview || j.amendment || j.cancelRequest) throw Error('Review pending.');
  const keys = Object.keys(changes);
  if (
    !keys.length ||
    keys.some(
      (k) =>
        ![
          'description',
          'criteria',
          'requirements',
          'responsibilities',
          'preferred',
          'rounds',
          'skills', 'grade', 'due',
        ].includes(k),
    )
  )
    throw Error('Check the JD.');
  if (copyOnly) {
    if (keys.length !== 1 || keys[0] !== 'description')
      throw Error('Only the description can be corrected.');
    j.history = [
      ...(j.history || []),
      {
        actor,
        time: Date.now(),
        gate: j.gate,
        reason: 'Copy correction',
        changes: [{ key: 'description', from: j.description, to: changes.description }],
      },
    ];
    j.description = changes.description;
    for (const plan of Object.values(j.plans || {})) plan.needsUpdate = true;
    return;
  }
  j.contentReview = { changes, actor, gate: 'Hiring Manager', time: Date.now() };
}

export function reviewContent(db, j, access, reason, accept) {
  const request = j.contentReview;
  if (!request || !reason?.trim() || !access.includesJob(j)) throw Error('Reason required');
  const hm = request.gate === 'Hiring Manager';
  if (
    hm
      ? !(access.can('endorse') && access.identity === (j.requesterId || 'hiring_manager'))
      : !access.can('ta')
  )
    throw Error('Access denied.');
  j.history = [
    ...(j.history || []),
    {
      actor: access.identity,
      role: request.gate,
      gate: j.gate,
      time: Date.now(),
      reason,
      accept,
      content: true,
    },
  ];
  if (!accept) {
    delete j.contentReview;
    return;
  }
  if (hm && Object.keys(request.changes).some(k=>!['description','responsibilities','preferred'].includes(k))) {
    request.gate = 'TA Manager';
    return;
  }
  j.history.at(-1).changes=Object.entries(request.changes).map(([key,to])=>({key,from:j[key],to}));
  Object.assign(j, request.changes);
  j.cardVersion = (j.cardVersion || 1) + 1;
  for (const plan of Object.values(j.plans || {})) plan.needsUpdate = true;
  for (const c of db.candidates)
    if (c.job === j.id && !['Sent', 'Accepted'].includes(c.offer?.state)) {
      c.reviewVersion = j.cardVersion;
      delete c.fit;
    }
  delete j.contentReview;
}
