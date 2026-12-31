import { hiddenReason } from './profilePolicy.js';
import { date } from './seatDates.js';
import { decisionOwner, projectJob } from './projectScope.js';

export const roundDays = {
  HR: 90,
  Technical: 90,
  English: 180,
  Japanese: 180,
  Culture: 180,
  Customer: 90,
};
const kind = (round) =>
  Object.keys(roundDays).find((k) => round?.toLowerCase().startsWith(k.toLowerCase()));
const criteria = (j) => JSON.stringify([j.title, j.grade, j.skills, j.minimum, j.criteria]);

export function eligibleRounds(db, c, j) {
  if (
    !j ||
    !c.person ||
    c.blacklist ||
    c.suspended ||
    c.consent !== 'Granted' ||
    !['Screening', 'Interview'].includes(c.stage) ||
    j.gate !== 'Approved' ||
    j.amendment
  )
    return [];
  const options = [];
  for (const source of db.candidates) {
    if (
      hiddenReason(source, db.profilePolicy) ||
      source.person !== c.person ||
      source.job === j.id ||
      source.consent !== 'Granted' ||
      source.erased
    )
      continue;
    const from = db.jobs.find((x) => x.id === source.job);
    if (!from || criteria(from) !== criteria(j)) continue;
    for (const m of [source, ...(source.previousMeetings || [])]) {
      const key = kind(m.round);
      const day = (m.resultAt || m.meeting)?.slice?.(0, 10);
      const days = db.roundDays?.[key] ?? roundDays[key];
      if (
        !key ||
        !day ||
        !Number.isFinite(Date.parse(day)) ||
        day > date() ||
        day < date(-days) ||
        m.status !== 'Completed' ||
        m.result !== 'pass' ||
        !(j.rounds || ['Technical']).includes(m.round) ||
        (key === 'Customer' && (!from.client || from.client !== j.client))
      )
        continue;
      options.push({
        source: source.id,
        round: m.round,
        day,
        customer: key === 'Customer',
        criteria: criteria(j),
      });
    }
  }
  return options;
}

export function creditRound(db, a, { id, source, round, day, action, note, evidence = '' }) {
  const c = db.candidates.find((x) => x.id === id);
  const j = db.jobs.find((x) => x.id === c?.job);
  const by = a.identity;
  if (!j || !a.includesJob(j) || !a.data.candidates.some((x) => x.id === id) || !note?.trim())
    throw Error('Access denied.');
  const g = a.forJob(j);
  const existing = c.roundCredits?.[round];
  const event = {
    id,
    source,
    round,
    day,
    action,
    note: note.trim(),
    evidence: evidence.trim(),
    by,
    at: date(),
  };
  if (action === 'propose') {
    const candidate = eligibleRounds({ ...a.data, roundDays: db.roundDays }, c, j).find(
      (x) => x.source === source && x.round === round && x.day === day,
    );
    if (
      !candidate ||
      !g.can('manage') ||
      (candidate.customer && !event.evidence) ||
      (existing && existing.action !== 'reject')
    )
      throw Error('Access denied.');
    (c.roundCredits ??= {})[round] = { ...event, criteria: criteria(j) };
  } else {
    if (
      !['approve', 'reject'].includes(action) ||
      existing?.action !== 'propose' ||
      by === existing.by ||
      decisionOwner(j) !== by ||
      !(projectJob(j) ? g.can('endorse') : g.has('cpo') || j.decisionOwner === by) ||
      !eligibleRounds(db, c, j).some(
        (x) =>
          x.source === existing.source &&
          x.round === round &&
          x.day === existing.day &&
          x.criteria === existing.criteria,
      )
    )
      throw Error('Access denied.');
    Object.assign(existing, { action, decision: event });
  }
  (c.creditHistory ??= []).push(event);
  db.creditEvent = event;
}

export function credited(c, j, round) {
  const credit = c.roundCredits?.[round];
  return (
    credit?.action === 'approve' && credit.criteria === criteria(j) && credit.decision.id === c.id
  );
}

export function interviewName(key,lang) {
  if (key==='Technical') return lang==='vi'?'Phỏng vấn kỹ thuật':'Technical Interview';
  if (key==='Customer') return lang==='vi'?'Phỏng vấn với khách hàng':'Customer Interview';
  return key;
}
