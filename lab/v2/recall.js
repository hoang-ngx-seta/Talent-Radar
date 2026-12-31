import { date } from './seatDates.js';

export function recall(db, a, { id, action, note, version, at = Date.now() }) {
  const c = db.candidates.find((x) => x.id === id);
  const j = db.jobs.find((x) => x.id === c?.job);
  const o = c?.offer;
  const by = a.identity;
  const deny = () => {
    throw Error('Access denied.');
  };
  if (
    !j ||
    !a.includesJob(j) ||
    !a.data.candidates.some((x) => x.id === id) ||
    !note?.trim() ||
    c.stage !== 'Offer' ||
    o?.version !== version ||
    o.delivery ||
    !['Sent', 'Counter'].includes(o.state) ||
    o.expires < date()
  )
    deny();
  const grant = a.forJob(j);
  const event = { id, action, note: note.trim(), version, by, at };
  if (['correction', 'unsuitable'].includes(action)) {
    if (!grant.has('ta_manager') || !grant.can('ta') || o.recall) deny();
    o.recall = event;
  } else {
    if (
      !o.recall ||
      o.recall.by === by ||
      !grant.can('approveOffer') ||
      !grant.has(o.approver === 'CEO' ? 'ceo' : 'cpo') ||
      !['approve', 'reject'].includes(action)
    )
      deny();
    if (action === 'approve') {
      const correction = o.recall.action === 'correction';
      o.state = correction ? 'Returned' : 'Recalled';
      o.reason = event.note;
      if (!correction) {
        c.rejectedAt = c.stage;
        c.stage = 'Rejected';
        c.rejection = event.note;
        c.since = date();
        (c.history ??= []).push({ stage: c.stage, at: c.since, reason: event.note });
      }
    }
    delete o.recall;
  }
  (c.recallHistory ??= []).push(event);
  db.recallEvent = event;
}
