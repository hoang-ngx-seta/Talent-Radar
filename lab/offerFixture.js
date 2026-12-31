export { prepareInterview } from './v2/ticketSamples.js';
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
