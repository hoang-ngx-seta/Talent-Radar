import { date } from './seatDates.js';

export const defaults = { pending: 30, months: 24, light: 3, medium: 6, severe: 12 };
export function afterMonths(day, months) {
  const d = new Date(day + 'T00:00:00Z');
  const n = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + Number(months) + 1, 0);
  d.setUTCDate(Math.min(n, d.getUTCDate()));
  return d.toISOString().slice(0, 10);
}

export function hiddenReason(c, policy = defaults) {
  if (c.erased || c.erasureReview?.status === 'approved') return 'approved';
  if (c.consent === 'Withdrawn') return 'withdrawn';
  const logged = c.consentLog?.at;
  const start = (typeof logged === 'string' && logged.slice(0, 10)) || c.applied;
  if (
    start &&
    (!/^\d{4}-\d{2}-\d{2}$/.test(start) ||
      !Number.isFinite(Date.parse(start)) ||
      new Date(start).toISOString().slice(0, 10) !== start)
  )
    return 'invalid';
  if (c.consent === 'Pending' && start && start < date(-(policy.pending ?? 30))) return 'pending';
  const end = c.retainUntil || (start && afterMonths(start, policy.months ?? 24));
  if (end && end < date()) return 'expired';
}

export function unanswered(c) {
  let count = 0;
  for (const event of [...(c.profileHistory || [])].reverse()) {
    if (event.action === 'pauseContact') break;
    if (event.action !== 'contacted') continue;
    if (event.evidence !== 'no response') break;
    count++;
  }
  return count;
}

export function profileCommand(
  db,
  a,
  { id, action, note = '', value = '', evidence = '', at = Date.now() },
) {
  const c = db.candidates.find((x) => x.id === id);
  const by = a.identity;
  const deny = () => {
    throw Error('Access denied.');
  };
  const rules = { ...defaults, ...db.profilePolicy };
  if (
    !Number.isSafeInteger(at) ||
    Math.abs(at - Date.now()) > 60000 ||
    !c ||
    c.erased ||
    !note.trim()
  )
    deny();
  const rows = db.candidates.filter((x) => !x.erased && (x.person || x.id) === (c.person || c.id));
  const event = {
    id,
    action,
    by,
    note: note.trim(),
    value: value.trim(),
    evidence: evidence.trim(),
    at,
  };
  if (action === 'approveDeletion' || action === 'denyDeletion') {
    if (
      !a.can('settings') ||
      c.erasureReview?.status === 'approved' ||
      !(hiddenReason(c, rules) || c.erasureReview?.status === 'pending') ||
      c.erasureReview?.by === by
    )
      deny();
    for (const x of rows)
      x.erasureReview = {
        ...x.erasureReview,
        status: action === 'approveDeletion' ? 'approved' : 'denied',
        decision: event,
      };
  } else {
    if (!a.data.candidates.some((x) => x.id === id) || hiddenReason(c, rules)) deny();
    const grant = c.job ? a.forJob(db.jobs.find((j) => j.id === c.job)) : a;
    const rec = grant.has('recruiter') && grant.can('manage');
    const manager = grant.has('ta_manager') && grant.can('ta');
    const pending = c.profileRequest;
    switch (action) {
      case 'firstContact':
        if (!rec || grant.field('contact') !== 2 || !event.value || c.consent !== 'Granted' ||
            !c.rights?.contact || c.blacklist || c.suspended || rows.some(x => x.firstContact)) deny();
        for (const row of rows) row.firstContact = { by, at };
        break;
      case 'pauseContact':
        if (!rec || c.consent !== 'Granted' || !c.rights?.contact || c.blacklist || c.suspended ||
            !c.followUp?.done || c.followUp.paused || unanswered(c) < 3 ||
            c.followUp.owner !== (a.user?.name || 'Linh Pham')) deny();
        c.followUp.paused = event;
        break;
      case 'follow':
        if (
          !rec ||
          c.consent !== 'Granted' ||
          !c.rights?.contact ||
          c.blacklist ||
          c.suspended ||
          !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
          value < date() ||
          (c.retainUntil && value > c.retainUntil)
        )
          deny();
        c.followUp = {
          day: value,
          reason: event.note,
          owner: c.owner || a.user?.name || 'Linh Pham',
          by,
        };
        break;
      case 'contacted':
        if (
          !rec ||
          !event.value ||
          !event.evidence ||
          c.consent !== 'Granted' || c.suspended ||
          !c.followUp ||
          c.followUp.owner !== (a.user?.name || 'Linh Pham') ||
          c.followUp.done ||
          !c.rights?.contact ||
          c.blacklist
        )
          deny();
        c.followUp.done = event;
        for (const row of rows) row.firstContact ??= { by, at };
        break;
      case 'delete':
        if (!rec || c.erasureReview?.status === 'pending') deny();
        for (const x of rows) x.erasureReview = { ...event, status: 'pending' };
        break;
      case 'finder':
      case 'blacklist':
      case 'remove':
        if (
          !rec ||
          pending ||
          (action === 'finder' && (!event.value || event.value === c.finder)) ||
          (action === 'blacklist' &&
            (c.blacklist || !event.evidence || !['light', 'medium', 'severe'].includes(value))) ||
          (action === 'remove' && !c.blacklist)
        )
          deny();
        for (const x of rows) x.profileRequest = { ...event, previous: c.finder || '' };
        break;
      case 'approve':
      case 'reject':
      case 'extend':
      case 'lift': {
        const review = ['extend', 'lift'].includes(action);
        if (
          !manager ||
          (review
            ? !c.blacklist || c.blacklist.until > date() || pending
            : !pending || pending.by === by)
        )
          deny();
        const kind = review ? action : pending.action;
        const block = action !== 'reject' && ['blacklist', 'extend'].includes(kind);
        if (block && !['light', 'medium', 'severe'].includes(value)) deny();
        for (const x of rows) {
          if (action !== 'reject') {
            if (kind === 'finder') x.finder = pending.value;
            if (kind === 'remove' || kind === 'lift') delete x.blacklist;
            if (block) {
              x.blacklist = { level: value, until: afterMonths(date(), rules[value]), by };
              if (['Attached', 'Screening', 'Interview'].includes(x.stage)) {
                x.suspended = true;
                if (x.meeting && (!x.status || x.status === 'Scheduled')) x.status = 'Cancelled';
              }
            }
          }
          delete x.profileRequest;
        }
        break;
      }
      case 'restore': {
        const j = db.jobs.find((j) => j.id === c.job);
        if (
          !rec ||
          c.blacklist ||
          !c.suspended ||
          j?.gate !== 'Approved' ||
          j.amendment ||
          j.qty <= j.filled ||
          (c.owner || j.owner) !== (a.user?.name || 'Linh Pham')
        )
          deny();
        delete c.suspended;
        break;
      }
      default:
        deny();
    }
  }
  for (const x of ['restore', 'follow', 'contacted', 'firstContact', 'pauseContact'].includes(action) ? [c] : rows)
    (x.profileHistory ??= []).push(event);
  db.profileEvent = event;
}
