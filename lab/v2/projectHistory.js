import { plus } from './capacity.js';
import { date } from './model.js';

const minDay = (a,b) => a < b ? a : b;
const valid = day => /^\d{4}-\d\d-\d\d$/.test(day) && day >= '1900-01-01' &&
  Number.isFinite(Date.parse(day)) && plus(day,0) === day;
export function periodsFor(p, today = date()) {
  return [...(p.assignments || []), ...(p.allocationHistory || [])].flatMap(a => {
    const end = minDay(today, a.released ? minDay(a.end,plus(a.released,-1)) : a.end);
    return valid(a.start) && valid(end) && a.start <= end && a.pct > 0
      ? [{ ...a, end }] : [];
  });
}
export function ownHistory(a,p) {
  return a.person === p.id && (a.member || !!a.user?.person);
}
export function scopedHistory(p, jobs, unrestricted) {
  const visible = x => unrestricted || jobs.some(j => x.job ? j.id === x.job :
    (j.project || j.client) === x.project);
  const assignments = (p.assignments || []).filter(visible);
  const allocationHistory = (p.allocationHistory || []).filter(visible);
  const ids = new Set([...assignments,...allocationHistory].map(x=>x.id));
  const projectEvents = (p.projectEvents || []).filter(e =>
    e.source ? ids.has(e.source) : unrestricted || (e.sponsor && ids.has(e.sponsor)));
  return {...p, assignments, allocationHistory, projectEvents};
}
export function entries(p, today = date()) {
  const periods = periodsFor(p,today);
  const all = p.projectEvents || [];
  return [...new Map(all.map(e=>[e.id,e])).values()].flatMap(e=>{
    const a = periods.find(x=>x.id===e.source);
    if (e.source && (!a || a.project !== e.project || e.start < a.start || e.end > a.end ||
        e.pct !== a.pct)) return [];
    if (e.end > today) return [];
    return [{...e, revisions:all.filter(x=>x.id===e.id)}];
  });
}
export function mayReview(a,p,e) {
  return a.can('verifyProject') && (!a.user?.person && !a.member || a.person !== p.id) && a.identity !== e.author &&
    e.state === 'pending' && !!p.projectEvents?.some(x=>x.id===e.id);
}
function check(ok) {
  if (!ok) throw Error('Access denied.');
}
export function recordProject(p,a,input,today = date()) {
  const person = a.data.people.find(x=>x.id===p.id);
  const visible = person && scopedHistory(person,a.data.jobs,a.fullHistory || ownHistory(a,p));
  check(visible && !p.inactive);
  const old = entries(visible,today).find(e=>e.id===input.id);
  const actor = a.identity, name = a.user?.name || a.role;
  const text = x => typeof x === 'string' ? x.trim() : '';
  let event;
  if (input.state === 'pending') {
    check(ownHistory(a,p) && text(input.id) && (!old || old.state === 'returned'));
    check(old || !p.projectEvents?.some(e=>e.id===input.id));
    const periods = periodsFor(visible,today);
    const source = input.source || '', sponsor = input.sponsor || '';
    const allocation = periods.find(x=>x.id===source);
    check(!source || allocation);
    check(!sponsor || (!source && periods.some(x=>x.id===sponsor)));
    check(!old || (old.source === source && old.sponsor === sponsor));
    const {start,end} = input;
    check(valid(start) && valid(end) && start <= end && end <= today);
    if (allocation) check(start >= allocation.start && end <= allocation.end);
    else if (p.joinDate) check(end < p.joinDate);
    const pct = allocation?.pct ?? Number(input.pct);
    const skills = [...new Set(input.skills.map(text).filter(Boolean))];
    const project = allocation?.project || text(input.project);
    const role = text(input.role), work = text(input.work), domain = text(input.domain);
    const evidence = text(input.evidence);
    check(project && role && work && domain && evidence && skills.length && pct > 0 && pct <= 100);
    event = {id:input.id,source,sponsor,project,start,end,pct,role,work,domain,skills,evidence,
      author:actor,state:'pending',actor,name,day:today};
  } else {
    check(old && mayReview(a,visible,old) && ['verified','returned'].includes(input.state));
    const reason = text(input.reason);
    check(input.state !== 'returned' || reason);
    const {revisions,...base} = old;
    event = {...base,state:input.state,reason,actor,name,day:today};
  }
  (p.projectEvents ??= []).push(event);
}

// Sweep interval boundaries. Concurrent roles share calendar days and at most one FTE.
export function experience(p, today = date()) {
  const verified = entries(p,today).filter(e=>e.state==='verified');
  const groups = new Map();
  for (const e of verified) for (const skill of e.skills) {
    const key = skill.toLowerCase();
    if (!groups.has(key)) groups.set(key,{skill,projects:[]});
    const group = groups.get(key);
    if (!group.projects.includes(e)) group.projects.push(e);
  }
  return [...groups.values()].map(({skill,projects})=>{
    const days = [...new Set(projects.flatMap(e=>[e.start,plus(e.end,1)]))].sort();
    const months = new Set();
    let effortDays=0, calendarDays=0;
    days.slice(0,-1).forEach((day,i)=>{
      const loads = new Map();
      for(const e of projects) if(e.start<=day && day<=e.end) {
        const key = e.source || e.project.toLowerCase();
        loads.set(key, Math.max(loads.get(key)||0,e.pct));
      }
      if(!loads.size) return;
      const count = (Date.parse(days[i+1])-Date.parse(day))/86400000;
      calendarDays += count;
      effortDays += count*Math.min(100,[...loads.values()].reduce((a,b)=>a+b,0))/100;
      for(let m=day.slice(0,7)+'-01';m<days[i+1];m=plus(m,32).slice(0,7)+'-01')
        months.add(m.slice(0,7));
    });
    return {skill,projects,months:months.size,calendarDays,effortDays:Math.round(effortDays*100)/100,
      last:plus(days.at(-1),-1)};
  });
}
