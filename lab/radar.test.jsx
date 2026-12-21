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
  fireEvent.click(screen.getByRole('button', { name: /CPO — Approved Platform Engineer/ }));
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
