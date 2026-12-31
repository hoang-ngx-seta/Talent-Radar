// The three ways to staff a request, priced so an approver can compare them. Only the
// option TAM proposed has real people behind it; the other two are estimates and, when
// chosen, send the request back for TAM to pick the people.
export const optionKind = (internal, count) =>
  internal >= count ? 'internal' : internal > 0 ? 'mix' : 'external';
export const proposedKind = (j, count = j.qty) =>
  optionKind(Math.min(j.selected?.length || 0, count), count);
export const optionName = (kind, t) =>
  ({
    internal: t('Nội bộ toàn bộ', 'All internal'),
    external: t('Ngoài toàn bộ', 'All external'),
    mix: t('Kết hợp', 'Mixed'),
  })[kind];

export function sourcingOptions({ db, j, count, staff, f, overhead, salary, rate }) {
  const proposed = proposedKind(j, count);
  // Internal people who could take a seat: the ones TAM picked, then other full matches.
  const ids = [...new Set([...(j.selected || []), ...staff.filter((p) => !p.late && !p.partial).map((p) => p.id)])];
  const costs = ids.map((id) => {
    const n = Number(db.people.find((p) => p.id === id)?.monthlyCost ?? j.internalCost);
    return n > 0 ? n : null;
  });
  const hire = salary > 0 ? salary * (1 + overhead / 100) : null;
  // Compare alternatives against the same billed effort as TAM's proposal.
  const revenue = f.revenue ?? (rate > 0 ? rate * count * (j.requiredPct ?? 100) / 100 : null);
  const price = (internal) => {
    const inside = costs.slice(0, internal);
    const outside = count - internal;
    if (inside.includes(null) || (outside > 0 && hire == null)) return null;
    return inside.reduce((a, b) => a + b, 0) + outside * hire;
  };
  return ['mix', 'external', 'internal']
    .map((kind) => {
      if (kind === proposed)
        return {
          kind,
          proposed: true,
          internal: f.internal,
          outside: f.outside,
          total: f.total,
          profit: f.revenue && f.total ? f.revenue - f.total : null,
          margin: f.margin,
        };
      const internal =
        kind === 'internal' ? count : kind === 'external' ? 0 : Math.min(ids.length, count - 1);
      const blocked =
        kind === 'mix' && count < 2
          ? 'single'
          : kind !== 'external' && ids.length < (kind === 'mix' ? 1 : count)
            ? 'short'
            : kind !== 'internal' && hire == null
              ? 'unpriced'
              : null;
      const total = blocked ? null : price(internal);
      return {
        kind,
        estimate: true,
        blocked,
        available: ids.length,
        internal,
        outside: count - internal,
        total,
        profit: total && revenue ? revenue - total : null,
        margin: total && revenue ? (100 * (revenue - total)) / revenue : null,
      };
    })
    .sort((a, b) => Number(!!b.proposed) - Number(!!a.proposed));
}
