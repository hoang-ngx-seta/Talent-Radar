import React from 'react';
import { it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { App } from './v2/main.jsx';
import { seed } from './v2/model.js';
import { journal, decisionRows } from './v2/journal.js';
import { policyFor } from './v2/access.js';
import { transition } from './v2/workflow.js';

beforeEach(() => {
  localStorage.clear();
  window.scrollTo = vi.fn();
});
function review() {
  const db = seed(),
    j = db.jobs[0];
  db.decisions = [];
  Object.assign(j, { gate: 'TA Manager', workflow: true, filled: 0, qty: 2 });
  for (const [role, v] of [
    [
      'TA Manager',
      {
        owner: 'Linh Pham',
        low: 1500,
        high: 2200,
        reason: 'Client request',
        reviewed: true,
        selected: [],
      },
    ],
    [
      'CPO',
      { budget: 2300, cost: 2500, cpoNote: 'Budget', funded: 2, status: 'Budgeted', monthly: 4000 },
    ],
  ]) {
    const before = structuredClone(db);
    transition(db, j.id, role, v);
    journal(before, db, role, role);
  }
  return db;
}
it('freezes official TAM and CPO submissions, filters access and skips replays', () => {
  const db = review();
  expect(db.decisions.map((x) => x.role)).toEqual(['TA Manager', 'CPO']);
  db.jobs[0].title = 'Changed';
  journal(structuredClone(db), db, 'CPO');
  expect(db.decisions).toHaveLength(2);
  expect(db.decisions[1].title).toBe('Platform Engineer');
  expect(decisionRows(db, db.jobs, policyFor(db, 'ta_manager'))).toEqual([]);
  expect(decisionRows(db, [], policyFor(db, 'ceo'))).toEqual([]);
  expect(
    decisionRows(db, db.jobs, policyFor(db, 'ceo')).filter((e) => e.job === 'j0'),
  ).toHaveLength(2);
});
it('opens the CEO event from notifications and filters by project', () => {
  const db = review();
  localStorage.setItem('seta-workforce-sandbox-v2', JSON.stringify(db));
  history.replaceState({}, '', '/approvals?role=ceo&lang=en&modal=notifications');
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: /CPO — .*Platform Engineer/ }));
  expect(document.querySelector('.radarEntry[aria-current=true]')).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Project'), { target: { value: 'Aeris' } });
  expect(document.querySelectorAll('.radarScroll tbody tr')).toHaveLength(2);
});
import { workforce } from './v2/workforcePlan.js';
import { date } from './v2/model.js';
it('reserves each person once and distinguishes weighted from confirmed demand', () => {
  const db = seed(),
    j = { ...db.jobs[0], qty: 1, filled: 0, due: date(3) };
  const d = {
    people: [db.people[0]],
    candidates: [],
    jobs: [j, { ...j, id: 'next', gate: 'CPO', chance: 50 }],
  };
  expect(workforce(d, 30, 'confirmed', 5).need).toBe(1);
  expect(workforce(d, 30, 'expected', 5).need).toBe(1.5);
  expect(workforce(d, 30, 'max', 5).filled).toBe(1);
  expect(workforce(d, 30, 'max', 5).rows[0].begin).toBe(date(-2));
});
it('keeps simulation financial controls restricted and changes no assignments', () => {
  for (const role of ['ceo', 'cpo', 'ta_manager']) {
    history.replaceState({}, '', '/demand?section=options&lang=en&role=' + role);
    const view = render(<App />);
    expect(screen.getByText('Staffing simulation')).toBeTruthy();
    expect(Boolean(screen.queryByText('Margin'))).toBe(role !== 'ta_manager');
    fireEvent.change(screen.getByLabelText('Delay in days'), { target: { value: '14' } });
    expect(localStorage.getItem('seta-workforce-sandbox-v2')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Planning' }));
    expect(screen.getByText('Workforce outlook')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Capabilities' }));
    expect(screen.getByText('Capability search')).toBeTruthy();
    view.unmount();
  }
});
it('isolates week and month cutoffs, including resubmissions', () => {
  const db = review();
  db.decisions[0].time = new Date(2026, 11, 20, 23, 59).getTime();
  db.decisions[1].time = new Date(2026, 11, 21, 0, 0).getTime();
  db.decisions.push({ ...db.decisions[0], id: 'resubmit', time: new Date(2027, 0, 1).getTime() });
  localStorage.setItem('seta-workforce-sandbox-v2', JSON.stringify(db));
  history.replaceState({}, '', '/approvals?role=ceo&section=decisions&lang=en');
  render(<App />);
  const count = () => document.querySelectorAll('.radarScroll tbody tr').length;
  fireEvent.change(screen.getByLabelText('Period'), { target: { value: 'week' } });
  fireEvent.change(screen.getByLabelText('Day in period'), { target: { value: '2026-12-21' } });
  expect(count()).toBe(1);
  fireEvent.change(screen.getByLabelText('Period'), { target: { value: 'month' } });
  expect(count()).toBe(2);
  fireEvent.change(screen.getByLabelText('Day in period'), { target: { value: '2027-01-01' } });
  expect(count()).toBe(1);
});
it('restores a named candidate filter after clearing it', () => {
  history.replaceState({}, '', '/candidates?role=ta_manager&lang=en');
  render(<App />);
  const details = document.querySelector('.radarAdvanced');
  details.open = true;
  fireEvent.change(screen.getByLabelText('All skills'), { target: { value: 'AWS' } });
  const name = screen.getByLabelText('Filter name');
  fireEvent.change(name, { target: { value: 'AWS shortlist' } });
  fireEvent.submit(name.closest('form'));
  fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
  expect(screen.getByLabelText('All skills').value).toBe('');
  fireEvent.click(screen.getByRole('button', { name: 'AWS shortlist' }));
  expect(screen.getByLabelText('All skills').value).toBe('AWS');
});

it('TC1 keeps queue filter labels compact',()=>{
  history.replaceState({}, '', '/demand?role=ta_manager&lang=vi');
  render(<App />);
  for(const [label,value] of [['Tất cả trạng thái','open'],['Tất cả thời hạn','7']]){
    const field=screen.getByDisplayValue(label), initial=field.value;
    fireEvent.change(field,{target:{value}});
    expect(field.options[field.selectedIndex].textContent).not.toMatch(/:|\(/);
    fireEvent.change(field,{target:{value:initial}});
    expect(field.options[field.selectedIndex].textContent).toBe(label);
  }
});
it('TC2 keeps the second position across views',()=>{
  history.replaceState({}, '', '/demand?section=plan&role=ta_manager&lang=en');
  render(<App />);
  fireEvent.click(screen.getAllByRole('button',{name:'Find people'})[1]);
  const id=new URLSearchParams(location.search).get('job');
  expect(id).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:'Compare sources'}));
  expect(screen.getByLabelText('Position').value).toBe(id);
  expect(screen.queryByText('Margin')).toBeNull();
});

it('TC3 counts today as day one and deducts each timely accepted offer once', () => {
  const job = { ...seed().jobs[0], qty: 2, filled: 0, endDate: date(100), gate: 'Approved' };
  const jobs = [-1,14,15,29,30,44,45,59,60,74,75,89,90].map(n => ({
    ...job, id: String(n), due: date(n),
  }));
  const offer = { id: 'one', job: '14', stage: 'Offer', offer: { state: 'Accepted', start: date(14) } };
  const candidates = [offer, {...offer}, {...offer, id:'late', offer:{...offer.offer, start:date(15)}}];
  for (const days of [15,30,45,60,75,90]) {
    const {rows,need} = workforce({people:[],jobs,candidates}, days, 'confirmed', 5);
    expect(rows.map(j => j.id)).toEqual(jobs.filter(j => +j.id < days).map(j => j.id));
    expect(rows.filter(j => j.overdue).map(j => j.id)).toEqual(['-1']);
    expect(need).toBe(rows.length * 2 - 1);
  }
});
it('TC4 reserves one person once across approved projects and reconciles the gap', () => {
  const db = seed(), job = {...db.jobs[0], qty:1, filled:0, due:date(3)};
  const jobs = [job, {...job, id:'second', client:'Second', due:date(4)}];
  const {rows,need,filled} = workforce({jobs, people:[db.people[0]], candidates:[]},15,'confirmed',5);
  expect(rows.flatMap(j => j.options).map(p => p.id)).toEqual([db.people[0].id]);
  expect(filled).toBe(1);
  expect(rows.reduce((sum,j) => sum+j.missing,0)).toBe(need-filled);
});

import { entries, experience, periodsFor, recordProject } from './v2/projectHistory.js';
import { assertWrite } from './v2/access.js';

const pastWork = {id:'entry',state:'pending',project:'Previous',start:'2021-01-01',end:'2021-01-31',
  pct:80,role:'Developer',work:'Implemented search',domain:'Retail',skills:['Java'],evidence:'Ticket 42'};
function projectDb() {
  const db = seed(), p = db.people[0];
  const job = db.jobs.find(j=>j.client==='Aeris');
  p.project = job.client;
  const base = {job:job.id,project:job.client,start:pastWork.start,end:pastWork.end,pct:60};
  p.assignments = [{...base,id:'a'},{...base,id:'future',start:date(1),end:date(30)}];
  p.allocationHistory = [{...base,id:'b',released:'2021-01-25'}, {...base,id:'void',released:base.start}];
  db.directory = ['Aeris','Other'].map((name,i)=>({id:'pm'+i,name,roles:['hiring_manager'],
    scope:'project',values:[i?name:job.project || job.client]}));
  return db;
}
function projectStep(db,actor,input) {
  const next = structuredClone(db), access = policyFor(db,actor);
  recordProject(next.people[0],access,input);
  assertWrite(db,next,access);
  return next;
}
it('TC5 unions verified calendar days, caps load and excludes cancelled and future work',()=>{
  let db = projectDb();
  expect(periodsFor(db.people[0]).map(x=>x.id)).toEqual(['a','b']);
  for(const source of ['a','b']) {
    const id = 'work-'+source;
    db=projectStep(db,'member',{...pastWork,id,source,end:source==='a'?pastWork.end:'2021-01-24'});
    db=projectStep(db,'pm0',{id,state:'verified'});
  }
  const [skill] = experience(db.people[0]);
  expect(skill).toMatchObject({months:1,calendarDays:31,effortDays:28.2,last:pastWork.end});
  expect(skill.projects.map(x=>x.source)).toEqual(['a','b']);
});
it('TC6 enforces project and author scope, preserves returned revisions and rejects forged events',()=>{
  let db=projectStep(projectDb(),'member',{...pastWork,sponsor:'a'});
  const verify={id:pastWork.id,state:'verified'};
  expect(()=>projectStep(db,'member',verify)).toThrow();
  expect(()=>projectStep(db,'pm1',verify)).toThrow();
  const forged=structuredClone(db);
  forged.people[0].projectEvents[0].state='verified';
  expect(()=>assertWrite(db,forged,policyFor(db,'member'))).toThrow();
  db=projectStep(db,'pm0',{...verify,state:'returned',reason:'Add reference'});
  db=projectStep(db,'member',{...pastWork,sponsor:'a',evidence:'Ticket 43'});
  expect(experience(db.people[0])).toEqual([]);
  db=projectStep(db,'pm0',verify);
  expect(entries(db.people[0])[0]).toMatchObject({actor:'pm0',day:date(),evidence:'Ticket 43'});
  expect(entries(db.people[0])[0].revisions).toHaveLength(4);
  expect(experience(db.people[0])).toHaveLength(1);
});
it('opens the member project form without unlocking the skills page',()=>{
  history.replaceState({}, '', '/interviews?role=member&lang=vi');
  render(<App/>);
  fireEvent.click(screen.getByRole('button',{name:'Lịch sử dự án'}));
  fireEvent.click(screen.getByRole('button',{name:'Thêm dự án trước khi gia nhập'}));
  expect(screen.getByLabelText('Tên dự án')).toBeTruthy();
});

it('keeps own assignments available to a self-scoped employee and blocks self-review',()=>{
  const db=projectDb();
  db.directory.push({id:'linked',name:'Linked',person:'p0',roles:['member','hiring_manager'],scope:'self'});
  const next=projectStep(db,'linked',{...pastWork,source:'a'});
  expect(()=>projectStep(next,'linked',{id:pastWork.id,state:'verified'})).toThrow();
});

import { defaultMatching, matchingRules } from './v2/matchingRules.js';

it('TC7 validates matching policy on writes independently of approval rules', () => {
  const db = seed();
  const admin = policyFor(db, 'super_admin');
  expect(matchingRules(db)).toEqual({
    ready:85, potential:65, required:30, experience:20, projects:20,
    domain:10, grade:10, preferred:5, recency:5,
  });
  const update = changes => ({ ...db, matchingRules: { ...defaultMatching, ...changes } });
  for (const changes of [{ready:64}, {ready:65}, {ready:101}, {required:31},
    {required:-1,experience:51}, {potential:''}, {ready:85.5}]) {
    expect(() => assertWrite(db, update(changes), admin)).toThrow();
  }
  expect(() => assertWrite(db, update({ready:90}), policyFor(db,'cpo'))).toThrow();
  expect(() => assertWrite(db, update({ready:90}), admin)).not.toThrow();
});

it('TC7 persists valid weights and thresholds after a reload and leaves approvals intact', () => {
  const key = 'seta-workforce-sandbox-v2', db = seed();
  db.rules = { margin: 38, sla: 48 };
  localStorage.setItem(key, JSON.stringify(db));
  history.replaceState({}, '', '/settings?role=super_admin&lang=vi&tab=matching');
  const view = render(<App />);
  const change = (label,value) => fireEvent.change(screen.getByLabelText(label),{target:{value}});
  const save = screen.getByRole('button',{name:'Lưu quy tắc đánh giá'});
  change('Kỹ năng bắt buộc (%)','35');
  expect(save.disabled).toBe(true);
  change('Kinh nghiệm (%)','15');
  change('Đáp ứng ngay từ (%)','60');
  expect(save.disabled).toBe(true);
  change('Đáp ứng ngay từ (%)','90');
  expect(save.disabled).toBe(false);
  fireEvent.click(save);
  expect(JSON.parse(localStorage.getItem(key)).rules).toEqual(db.rules);
  view.unmount();
  render(<App />);
  expect(screen.getByLabelText('Đáp ứng ngay từ (%)').value).toBe('90');
  expect(screen.getByLabelText('Kỹ năng bắt buộc (%)').value).toBe('35');
  fireEvent.click(screen.getByRole('button',{name:'Khôi phục mặc định'}));
  expect(screen.getByLabelText('Kỹ năng bắt buộc (%)').value).toBe('30');
  expect(JSON.parse(localStorage.getItem(key)).matchingRules.required).toBe(35);
});

import { internalMatch } from './v2/internalMatch.js';

it('TC8 scores only verified work, explains sources and keeps missing evidence in the denominator', () => {
  const person = { ...seed().people[0], skills:['Java'], levels:{Java:4}, experience:{Java:9},
    assignments:[], allocationHistory:[], ready:date(-50) };
  const job = { skills:['Java'], years0:1, domain:'Retail', similarProjects:true,
    recencyMonths:6, due:date(3) };
  const record = {...pastWork, start:date(-400), end:date(-1), state:'verified'};
  const score = event => internalMatch({...person,projectEvents:[event]},job);
  const verified = score(record), pending = score({...record,state:'pending'});
  expect(verified.score).toBe(100);
  expect(verified.projects[0]).toMatchObject({project:'Previous',evidence:'Ticket 42'});
  expect(verified.required[0].days).toBe(400);
  expect(verified.score).toBeGreaterThan(score({...record,domain:'Travel'}).score);
  expect(pending.score).toBe(Math.round(100*30/85));
  expect(pending.projects).toEqual([]);
  expect(pending.breakdown.find(x=>x.key==='experience').points).toBe(0);
  expect(pending.verify).toEqual(['Java']);
  expect(internalMatch(person,{skills:['Java']}).score).toBe(100);
});

it('TC9 keeps the score at 85 with only half the required capacity, and applies inclusive thresholds', () => {
  const db=seed(), p={...db.people[0],ready:date(),assignments:[]};
  const job={...db.jobs[0],due:date(1),endDate:date(10),qty:1,filled:0,bonus:['Unknown']};
  const rules = required => ({...defaultMatching,required,preferred:100-required,
    experience:0,projects:0,domain:0,grade:0,recency:0});
  const busy={...p,assignments:[{start:date(5),end:date(7),pct:50}]};
  const match=(person,n)=>internalMatch(person,job,{matchingRules:rules(n)});
  expect(match(p,85)).toMatchObject({score:85,free:100,band:'ready'});
  expect(match(busy,85)).toMatchObject({score:85,free:50,band:'potential',reasons:['capacity']});
  expect(match(p,65).band).toBe('potential');
  expect(match(p,64).band).toBe('unmet');
  const d={people:[busy],jobs:[job],candidates:[],matchingRules:rules(85)};
  expect(workforce(d,15,'confirmed',5).filled).toBe(0);
  const hold={...job,id:'hold',gate:'CPO',selected:[p.id],holdUntil:Date.now()+60000};
  expect(internalMatch(p,job,{jobs:[hold],matchingRules:rules(85)})).toMatchObject({
    score:85,band:'potential',held:true,free:0,
  });
});

import { matches } from './v2/workflow.js';

it('TC10 reconciles planning, capabilities, comparison and TAM without booking a person', () => {
  const db=seed(), j=db.jobs[6], p=db.people[7];
  Object.assign(j,{gate:'TA Manager',taAccepted:Date.now(),selected:[],holdUntil:null});
  db.people.push({...p,id:'busy',name:'Busy teammate',
    assignments:[{id:'overlap',start:j.due,end:date(60),pct:50,project:'Other'}]});
  const key='seta-workforce-sandbox-v2';
  localStorage.setItem(key,JSON.stringify(db));
  expect(matches(db,j).map(x=>x.id)).toEqual([p.id]);
  for(const url of ['demand?section=plan&job=j6','demand?section=talents&job=j6',
    'demand?section=options&job=j6','approvals?modal=job&id=j6']){
    history.replaceState({},'', '/'+url+'&role=ta_manager&lang=en');
    const view=render(<App/>);
    if(url.includes('plan')) fireEvent.change(screen.getByLabelText('Scenario'),{target:{value:'max'}});
    const list=document.querySelector('[data-matches]');
    expect(list,url).toBeTruthy();
    expect(list.querySelector('summary').textContent).toBe('Internal assessment');
    expect(list.querySelectorAll('[data-band="ready"]')).toHaveLength(1);
    const points = list.querySelector('table [data-band="ready"] td:nth-child(3)');
    expect(points.textContent).toContain('Required skills');
    expect(points.textContent).toContain('100 / 100');
    expect(points.textContent).not.toContain('Grade');
    expect(list.querySelector('[data-band="ready"]').textContent).toContain('Liam Pham');
    const potential=list.querySelector('[data-band="potential"]').textContent;
    expect(potential).toContain('Busy teammate');
    expect(potential).toContain('Free 50%');
    expect(potential).toContain('Review allocation dates');
    expect(list.textContent).not.toContain('$');
    view.unmount();
  }
  expect(JSON.parse(localStorage.getItem(key)).people).toEqual(JSON.parse(JSON.stringify(db.people)));
});

import { scoreFit } from './v2/candidateFlow.js';
it('uses one outcome select for CPO decisions, including reset', () => {
  const db=review();
  localStorage.setItem('seta-workforce-sandbox-v2',JSON.stringify(db));
  history.replaceState({}, '', '/approvals?role=ceo&section=decisions&lang=vi');
  render(<App/>);
  const select=screen.getByLabelText('Kết quả xử lý');
  const rows=()=>document.querySelectorAll('.radarScroll tbody tr').length;
  const initial=rows();
  expect(screen.queryByText(/yêu cầu — TAM/)).toBeNull();
  expect(screen.queryByRole('button',{name:/CPO duyệt/})).toBeNull();
  fireEvent.change(select,{target:{value:'CPO|Approved'}});
  expect(rows()).toBe(1);
  fireEvent.click(screen.getByRole('button',{name:'Đặt lại'}));
  expect(rows()).toBe(initial);
  expect(select.value).toBe('');
});
it('shows level evidence and reconciles the CV score with the JD',()=>{
  const j={id:'test',skills:['Go','AWS'],minimum:{Go:4,AWS:3}};
  const fit=scoreFit({consent:'Granted',skills:['Go','AWS'],levels:{Go:2}},j);
  expect(fit.score).toBe(50);
  expect(fit.items[0].rows[1]).toMatchObject({level:null,ratio:null});
  const db=seed();
  Object.assign(db.jobs[0],{minimum:{AWS:4}});
  Object.assign(db.candidates[0],{levels:{AWS:3}});
  localStorage.setItem('seta-workforce-sandbox-v2',JSON.stringify(db));
  history.replaceState({}, '', '/candidates?modal=candidate&id=c0&lang=vi&role=ta_manager');
  render(<App/>);
  const grid=document.querySelector('.scoreGrid');
  const aws=[...grid.querySelectorAll('tbody tr')].find(r=>r.firstElementChild.textContent==='AWS');
  expect([...aws.children].map(cell=>cell.textContent)).toEqual(['AWS','Cấp 4','Cấp 3','Thấp hơn yêu cầu','75']);
  expect(grid.querySelector('small')).toBeNull();
  expect(grid.textContent).toContain('Thấp hơn yêu cầu');
  expect(document.querySelector('.reviewNotes').textContent).toContain('Điểm mạnh');
});
it('shows offer terms and history without disclosing the client rate to TAM',()=>{
  const db=seed();
  db.candidates[2].offer={state:'Approved',salary:1976,author:'TA Manager',approver:'CPO',
    expires:date(3),start:date(7),location:'Hà Nội',schedule:'Hybrid',contract:'Full time'};
  localStorage.setItem('seta-workforce-sandbox-v2',JSON.stringify(db));
  for(const role of ['ceo','ta_manager']){
    history.replaceState({}, '', '/candidates?modal=candidate&id=c2&lang=vi&role='+role);
    const view=render(<App/>);
    const offer=document.querySelector('.offerSummary');
    expect(offer.textContent).toContain('Hà Nội');
    expect(offer.textContent.includes('$4,000')).toBe(role==='ceo');
    expect(Boolean(offer.querySelector('.profileAxis'))).toBe(role==='ceo');
    expect(document.querySelector('.offerVersions').textContent).toContain('CPO');
    view.unmount();
  }
});
