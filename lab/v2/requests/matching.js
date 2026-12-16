export const grades = ['Intern', 'Fresher', 'Junior', 'Middle', 'Senior', 'Lead', 'Expert'];
export function term(start, end) {
  if (!start || !end || end < start) return null;
  const a = new Date(start + 'T00:00Z'),
    b = new Date(end + 'T00:00Z');
  const index = (d) => d.getUTCFullYear() * 12 + d.getUTCMonth();
  const length = (d) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  const months = index(b) - index(a);
  return months === 0
    ? (b.getUTCDate() - a.getUTCDate() + 1) / length(a)
    : months - (a.getUTCDate() - 1) / length(a) + b.getUTCDate() / length(b);
}
export function fitProfile(p, j) {
  const map = new Map(p.skills.map((s) => [s.toLowerCase(), s]));
  const key = (s) => map.get(s.toLowerCase());
  const matched = [],
    missing = [],
    verify = [],
    years = [];
  j.skills.forEach((s, i) => {
    const k = key(s),
      min = j.minimum?.[s] || 1,
      n = +j['years' + i] || 0;
    if (!k || (p.levels?.[k] != null && p.levels[k] < min)) missing.push(s);
    else if (p.levels?.[k] == null) verify.push(s);
    else matched.push(s);
    if (n) {
      const exp = p.experience?.[k];
      years.push(exp != null && exp >= n);
      if (k && exp == null) verify.push(s);
      if (k && exp != null && exp < n) missing.push(s);
    }
  });
  const grade = p.seniority || p.grade,
    required = grades.indexOf(j.grade);
  const gradeOk =
    grade && (grade === j.grade || (required >= 0 && grades.indexOf(grade) >= required));
  const bonus = (j.bonus || []).filter((s) => {
    const k = key(s),
      req = j.bonusCriteria?.[s];
    return (
      k && p.levels?.[k] >= (req?.level || 1) && (!req?.years || p.experience?.[k] >= req.years)
    );
  });
  const free = p.free || p.available;
  const factors = [
    [40, j.skills.length, matched.length],
    [20, years.length, years.filter(Boolean).length],
    [15, j.grade ? 1 : 0, +!!gradeOk],
    [15, j.due ? 1 : 0, free && free <= j.due ? 1 : 0],
    [10, j.bonus?.length, bonus.length],
  ].filter((x) => x[1]);
  const score = Math.round(
    (100 * factors.reduce((n, [w, total, met]) => n + (w * met) / total, 0)) /
      factors.reduce((n, [w]) => n + w, 0),
  );
  return {
    score: score || 0,
    matched,
    missing: [...new Set(missing)],
    verify: [...new Set(verify)],
    bonus,
    gradeOk,
    years,
  };
}
