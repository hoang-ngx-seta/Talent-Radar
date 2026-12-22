import { date } from './v2/model.js';
// Complete interview and confirmed commercial evidence for tests of downstream transitions.
export function prepareInterview(db, id) {
  const c = db.candidates.find((x) => x.id === id);
  const j = db.jobs.find((x) => x.id === c.job);
  j.commercialStatus ??= 'Signed';
  j.contractRef ??= 'sample-contract';
  j.contractDecision ??= {value:'Signed', reference:j.contractRef, by:'hm', confirmedBy:'cpo'};
  Object.assign(c, {
    meeting: date(-1) + 'T10:00',
    round: 'Technical',
    status: 'Completed',
    panel: [{ user_id: 'p0' }],
    cards: { p0: { recommendation: 'Hire' } },
    result: 'pass',
    recommendation: 'Hire',
    decisions: [
      {
        actor: j.decisionOwner || j.requesterId || 'hiring_manager',
        decision: 'Hire',
        reason: 'Technical pass',
      },
    ],
  });
  return { reference: 'sample-letter', version: c.offer?.version };
}
export function approvedExample(c) {
  Object.assign(c.offer, {
    route: 'cpo',
    approver: 'CPO',
    version: 1,
    authority: { low: c.offer.salary, high: c.offer.salary, bonus: 0, by: 'cpo' },
  });
}
export function rateAccess(db, project) {
  db.directory = [
    ...(db.directory || []),
    {
      id: 'hiring_manager',
      name: 'Project lead',
      roles: ['hiring_manager'],
      rateProjects: [project],
      scope: 'default',
    },
  ];
  return db;
}
