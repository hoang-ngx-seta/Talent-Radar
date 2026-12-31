import { saveScreen } from './hiringSteps.js';
import { date, seed, offerDecision } from './model.js';
// Complete interview and confirmed commercial evidence for sample offers.
export function prepareInterview(db, id) {
  const c = db.candidates.find((x) => x.id === id);
  const j = db.jobs.find((x) => x.id === c.job);
  j.commercialStatus ??= 'Signed';
  j.contractRef ??= 'sample-contract';
  j.contractDecision ??= {
    value: 'Signed',
    reference: j.contractRef,
    by: 'hm',
    confirmedBy: 'cpo',
  };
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

export const ticketSamples = [
  'shortlist',
  'rate',
  'offer',
  'draft',
  'approved',
  'sent',
  'counter',
  'joining',
  'absence',
  'unassigned',
];

export function seedTicket(sample) {
  const db = seed();
  if (!ticketSamples.includes(sample)) return db;
  if (sample === 'rate') {
    db.directory = [...(db.directory || []), {id:'hiring_manager',roles:['hiring_manager'],
      name:'HM Aeris',scope:'default',rateProjects:['Aeris']}];
    return db;
  }
  if (sample === 'shortlist') {
    saveScreen(db, 'c4', { decision: 'Proceed', summary: 'Đã xác minh kinh nghiệm kiểm thử.' }, 'Linh Pham');
    return db;
  }
  const c = db.candidates.find((x) => x.id === 'c2');
  const j = db.jobs.find((x) => x.id === c.job);
  if (['joining', 'absence'].includes(sample)) j.requesterId = 'hiring_manager';
  if (sample === 'unassigned')
    Object.assign(j, { project: '', projectId: null, decisionOwner: 'cpo' });
  prepareInterview(db,c.id);
  if (sample === 'offer') return db;
  offerDecision(
    db,
    c.id,
    'Draft',
    { salary: 2100, start: date(7), expires: date(3) },
    'TA Manager',
  );
  const evidence = { reference:'sample-letter', version:c.offer.version };
  if (sample === 'draft') return db;
  offerDecision(db, c.id, 'Approved', {}, 'CPO');
  if (sample === 'approved') return db;
  offerDecision(db, c.id, 'Sent', evidence, 'Recruiter');
  if (sample === 'counter')
    offerDecision(db, c.id, 'Counter', { reason: 'Salary review' }, 'Recruiter');
  if (['joining', 'absence', 'unassigned'].includes(sample)) {
    offerDecision(db, c.id, 'Accepted', {}, 'Recruiter');
    c.onboarding.start = c.offer.start = date(-1);
  }
  return db;
}
