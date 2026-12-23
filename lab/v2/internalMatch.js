import { evidenceState } from './evidence.js';
import { date } from './model.js';
import { grades } from './requests/matching.js';
import { capacityWindow, holdsFor, indefinite } from './capacity.js';
import { experience, entries } from './projectHistory.js';
import { criteria, matchingRules } from './matchingRules.js';

const key = value => String(value || '').trim().toLowerCase();
const mean = rows => rows.length ? rows.reduce((sum, n) => sum + n, 0) / rows.length : null;
const yearDays = 365;
const ratio = (actual, required) => Math.min(1, Math.max(0, actual / required));

// Always pass the viewer's scoped person. A planned assignment never establishes experience.
export function internalMatch(p, job, db = {}, today = date()) {
  const rules = matchingRules(db);
  const history = new Map(experience(p, today).map(row => [key(row.skill), row]));
  const projects = entries(p, today).filter(row => row.state === 'verified');
  const profile = new Map((p.skills || []).map(skill => [key(skill), skill]));
  const skills = job.skills || [];
  const missing = [], verify = [];
  function skillFit(skill, minimum, years, mandatory) {
    const name = profile.get(key(skill));
    const level = name ? p.levels?.[name] : undefined;
    const used = history.get(key(skill));
    const days = used?.calendarDays || 0;
    const requiredLevel = Number(minimum) || 1;
    const experienceFit = years > 0 ? ratio(days, years * yearDays) : null;
    const levelFit = level == null ? Number(!!used && requiredLevel === 1) : ratio(level, requiredLevel);
    const freshness=evidenceState(p,name,requiredLevel,today,db.rules);
    if (mandatory) {
      if ((!name && !used) || (level != null && level < requiredLevel)) missing.push(skill);
      else if (freshness==='reassess' || !name || level == null || levelFit < 1 || (years > 0 && experienceFit < 1)) verify.push(skill);
    }
    return { skill,freshness, level, requiredLevel, levelFit, years, experienceFit, days,
      last: used?.last, sources: used?.projects.map(e => e.id) || [] };
  }
  const required = skills.map((skill, i) => skillFit(skill, job.minimum?.[skill],
    Number(job['years' + i] || job.experience?.[skill]) || 0, true));
  const preferred = (job.bonus || []).map(skill => {
    const req = job.bonusCriteria?.[skill];
    return skillFit(skill, req?.level, Number(req?.years) || 0, false);
  });
  const grade = p.seniority || p.grade;
  const gradeOk = !job.grade || grade === job.grade ||
    (grades.includes(job.grade) && grades.indexOf(grade) >= grades.indexOf(job.grade));
  const domain = key(job.domain);
  const similar = !!job.similarProjects;
  const recent = Number(job.recencyMonths);
  const relevant = projects.map(e => {
    const overlap = skills.filter(s => e.skills.some(x => key(x) === key(s)));
    const domainMatch = !!domain && key(e.domain) === domain;
    const similarity = skills.length ? overlap.length / skills.length :
      Number(!!job.title && key(e.role) === key(job.title));
    return { id:e.id, project:e.project, source:e.source, role:e.role, domain:e.domain,
      start:e.start, end:e.end, evidence:e.evidence, overlap, domainMatch, similarity };
  }).filter(e => e.overlap.length || e.domainMatch || (similar && e.similarity));
  const cutoff = new Date(today + 'T00:00Z');
  const day = cutoff.getUTCDate();
  cutoff.setUTCDate(1);
  cutoff.setUTCMonth(cutoff.getUTCMonth() - (recent > 0 ? recent : 0));
  const monthEnd = new Date(cutoff);
  monthEnd.setUTCMonth(monthEnd.getUTCMonth() + 1, 0);
  cutoff.setUTCDate(Math.min(day, monthEnd.getUTCDate()));
  const factors = {
    required: mean(required.map(x => x.levelFit)),
    experience: mean(required.filter(x => x.years > 0).map(x => x.experienceFit)),
    projects: similar ? Math.max(0, ...relevant.map(e => e.similarity)) : null,
    domain: domain ? Number(relevant.some(e => e.domainMatch)) : null,
    grade: job.grade ? Number(gradeOk) : null,
    preferred: mean(preferred.map(x => Math.min(x.levelFit, x.experienceFit ?? 1))),
    recency: recent > 0 ? mean(required.map(x => Number(!!x.last &&
      Date.parse(x.last) >= cutoff.getTime()))) ?? 0 : null,
  };
  const active = criteria.filter(k => factors[k] !== null);
  const total = active.reduce((sum, k) => sum + rules[k], 0);
  const breakdown = active.map(k => {
    const weight = total ? 100 * rules[k] / total : 0;
    return { key:k, weight, fraction:factors[k], points:weight * factors[k] };
  });
  const score = Math.round(breakdown.reduce((sum,x) => sum + x.points, 0));
  const start = job.due && job.due > today ? job.due : today;
  const end = job.endDate || indefinite;
  const person = p.ready ? p : { ...p, ready:p.free || p.available };
  const capacity = capacityWindow(person, start, end, holdsFor(db.jobs || [], p.id, job.id));
  const free = capacity.free;
  const held = capacity.segments.some(x => x.held);
  const requiredPct = job.requiredPct ?? 100;
  const reasons = [];
  if (!skills.length || !total) reasons.push('requirements');
  if (missing.length) reasons.push('skills');
  if (verify.length) reasons.push('evidence');
  if (!gradeOk) reasons.push('grade');
  if (score < rules.ready) reasons.push('score');
  if (held && free < requiredPct) reasons.push('hold');
  if (free < requiredPct && !held) reasons.push('capacity');
  if (p.inactive) reasons.push('inactive');
  const band = !total || !skills.length || p.inactive || score < rules.potential ? 'unmet' :
    reasons.length ? 'potential' : 'ready';
  return { score, band, reasons, grade, requiredGrade:job.grade, free, requiredPct, held, start, end, missing, verify, gradeOk,
    required, preferred, breakdown, projects:relevant };
}

export function internalRanking(db, job, today = date()) {
  const order = { ready:0, potential:1, unmet:2 };
  return db.people.filter(p => !p.inactive)
    .map(p => ({ ...p, match:internalMatch(p,job,db,today) }))
    .sort((a,b) => order[a.match.band] - order[b.match.band] || b.match.score - a.match.score);
}

export function internalProfiles(db, j) {
  return internalRanking(db, j).map(p => {
    const fit = p.match;
    const ready = fit.band === 'ready';
    return {
      ...p,
      free: ready && j.due && (!p.free || p.free > j.due) ? fit.start : p.free,
      fit: {
        ...fit,
        matched: fit.required.filter(x => x.levelFit === 1).map(x => x.skill),
        bonus: fit.preferred.filter(x => x.levelFit === 1 && (x.experienceFit ?? 1) === 1)
          .map(x => x.skill),
      },
    };
  });
}
