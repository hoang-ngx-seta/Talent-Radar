import {date, expiry} from './seatDates.js';
// Stable seat numbers survive a partial closure, a withdrawal or a source change.
export function initSeats(j, db) {
  if (!j.approvedSources || j.sources) return;
  const map = (j.sources = {});
  const available = Array.from({ length: j.funded || j.qty }, (_, i) => i + 1);
  const take = (source, seat) => {
    const k = seat || available[0];
    if (k == null || !available.includes(k)) return;
    map[k] = source;
    available.splice(available.indexOf(k), 1);
  };
  for (const p of db.people)
    for (const a of p.assignments || [])
      if (a.job === j.id && j.selected?.includes(p.id) && a.seat) take('internal', a.seat);
  for (const c of db.candidates)
    if (c.job === j.id && c.stage === 'Hired' && c.seat)
      take(j.talentIds?.includes(c.poolOrigin) ? c.poolOrigin : 'open', c.seat);
  for (
    let i = Object.values(map).filter((v) => v === 'internal').length;
    i < j.approvedSources.internal;
    i++
  )
    take('internal');
  for (const id of j.talentIds || []) if (!Object.values(map).includes(id)) take(id);
  for (let i = 0; i < j.approvedSources.released; i++) take('internal');
  for (const k of available) map[k] = 'open';
  const open = Object.keys(map)
    .filter((k) => map[k] === 'open')
    .map(Number);
  for (const change of [...(j.sourceChanges || [])].reverse()) change.seat ??= open.pop();
}
export const freeSources = (j, source) =>
  Object.keys(j.sources || {})
    .map(Number)
    .filter((k) => j.sources[k] === source && !j.taken?.includes(k) && !j.closedSeats?.includes(k) && !(expiry(j,k) < date()));
export function applicationSeats(j, c = {}) {
  const source = j.talentIds?.includes(c.poolOrigin) ? c.poolOrigin : 'open';
  return freeSources(j, source);
}
export function terms(j, seat) {
  const change = j.sourceChanges?.find((v) => v.seat === seat);
  const high = j.raisedCaps?.[seat] ?? change?.high ?? j.costRows?.[seat-1]?.high ?? j.budget;
  // A lower client rate also lowers the limit of every seat approved before it.
  const capped = j.rateChange && j.salaryCeiling > 0 && !(change?.approvedAt > j.rateChange.at);
  return {
    cost: change?.cost ?? j.costRows?.[seat-1]?.cost ?? ((j.sources?.[seat] === 'internal' && j.internalCost) || j.cost),
    low: change?.low ?? j.approvedLow,
    high: capped && high ? Math.min(high, j.salaryCeiling) : high,
  };
}
export function checkSeat(j, c) {
  if (!j.sources) return;
  const options = applicationSeats(j, c);
  if (!options.includes(c.seat ?? options[0])) throw Error('Outside funded headcount.');
  c.seat ??= options[0];
}
