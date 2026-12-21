import { days, answeredOffers } from './insights.js';
export const sum = (rows, get) => rows.reduce((n, r) => n + (Number(get(r)) || 0), 0);
export const percent = (n, total) => (total ? Math.round((n * 100) / total) : null);
export const inside = (s, [a, b]) => !!s && s.slice(0, 10) >= a && s.slice(0, 10) <= b;
export const completed = (c) =>
  c.onboarding?.status === 'Completed' ? c.onboarding.completed : null;
export function events(rows, range) {
  const apps = rows.filter((c) => inside(c.applied, range));
  const hires = rows.filter((c) => c.stage === 'Hired' && inside(c.since, range) && c.applied);
  const offers = rows.filter((c) =>
    [c.offer, ...(c.versions || [])].some((o) => inside(o?.sent, range)),
  );
  const responses = answeredOffers(rows).filter((c) => inside(c.offer.responded, range));
  const onboard = [...new Map(rows.filter(c=>inside(completed(c),range)).map(c=>[c.workerId||c.person||c.id,c])).values()];
  return {
    apps,
    hires,
    offers,
    responses,
    onboard,
    values: [
      onboard.length,
      apps.length,
      offers.length,
      percent(responses.filter((c) => c.offer.state === 'Accepted').length, responses.length),
      hires.length ? Math.round(sum(hires, (c) => days(c.applied, c.since)) / hires.length) : null,
    ],
  };
}
