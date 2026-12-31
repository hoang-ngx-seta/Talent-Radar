export const grades = ['Intern', 'Fresher', 'Junior', 'Middle', 'Senior', 'Lead', 'Expert'];
export const MD_PER_MM = 22;
export function workdays(start, end) {
  if (!start || !end || end < start) return 0;
  const first = new Date(start + 'T00:00Z');
  const count = (Date.parse(end + 'T00:00Z') - first.getTime()) / 86400000 + 1;
  let result = Math.floor(count / 7) * 5;
  for (let i = 0; i < count % 7; i++) {
    if ((first.getUTCDay() + i + 6) % 7 < 5) result++;
  }
  return result;
}
export function term(start, end) {
  return start && end && end >= start ? workdays(start, end) / MD_PER_MM : null;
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
    const failed = (p.skillEvidence?.[s] ?? p.skillEvidence?.[k]) === 'Not Met';
    if (failed || !k || (p.levels?.[k] != null && p.levels[k] < min)) missing.push(s);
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
      k && (p.skillEvidence?.[s] ?? p.skillEvidence?.[k]) !== 'Not Met' && p.levels?.[k] >= (req?.level || 1) && (!req?.years || p.experience?.[k] >= req.years)
    );
  });
  const free = p.free || p.available;
  const factors = [
    ['required', 40, j.skills.length, matched.length],
    ['experience', 20, years.length, years.filter(Boolean).length],
    ['grade', 15, j.grade ? 1 : 0, +!!gradeOk],
    ['availability', 15, j.due ? 1 : 0, free && free <= j.due ? 1 : 0],
    ['preferred', 10, j.bonus?.length, bonus.length],
  ].filter(([, , count]) => count);
  const totalWeight = factors.reduce((sum, [, w]) => sum + w, 0);
  const breakdown = factors.map(([key, w, count, met]) => {
    const weight = 100 * w / totalWeight;
    const fraction = met / count;
    return { key, weight, fraction, points: weight * fraction, count, met };
  });
  // Round once, preserving the original order of operations at half points.
  const score = totalWeight ? Math.round(
    100 * factors.reduce((n, [, w, count, met]) => n + (w * met) / count, 0) / totalWeight,
  ) : 0;
  return {
    score,
    breakdown,
    grade,
    requiredGrade: j.grade,
    matched,
    missing: [...new Set(missing)],
    verify: [...new Set(verify)],
    bonus,
    gradeOk,
    years,
  };
}
