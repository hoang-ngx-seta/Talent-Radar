import React from 'react';
import { render, cleanup, fireEvent, screen } from '@testing-library/react';
import { it, expect, vi, beforeEach, afterEach } from 'vitest';
import { App } from './v2/main.jsx';
import { fitProfile, term } from './v2/requests/matching.js';
import { financials } from './v2/evaluation.js';
const db = () => JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2'));
const start = () => {
  cleanup();
  history.replaceState({}, '', '/demand?role=hiring_manager&modal=create&lang=en');
  render(<App />);
  return document.querySelector('.jdBuilder');
};
const field = (k) => document.querySelector('.jdBuilder [name="' + k + '"]');
const set = (key, value) => fireEvent.change(field(key), { target: { value } });
beforeEach(() => {
  localStorage.clear();
  window.scrollTo = vi.fn();
  window.alert = vi.fn();
});
afterEach(cleanup);
it('TC5 gates counts and results per JD across restore, copy, editing and storage failure', () => {
  let form = start();
  const tab = (i) => fireEvent.click(form.querySelector('#part-tab-' + i));
  const save = () => fireEvent.click(screen.getByText('Save draft'));
  const hidden = () => {
    expect(form.querySelector('#part-tab-2 span')).toBeNull();
    expect(form.querySelector('.jdPeople')).toBeNull();
    expect(form.querySelector('.jdFilter')).toBeNull();
  };
  set('title', 'Design');
  set('skills', 'Figma');
  tab(2);
  hidden();
  form = start();
  tab(2);
  hidden();
  const write = vi.fn(() => {
    throw Error('quota');
  });
  vi.stubGlobal('localStorage', { setItem: write });
  try {
    save();
    hidden();
    expect(form.textContent).toContain('Draft storage unavailable');
  } finally {
    vi.unstubAllGlobals();
  }
  save();
  expect(form.querySelector('.jdPeople').textContent).toContain('Sam Pham');
  const count = form.querySelector('#part-tab-2 span').textContent;
  tab(0);
  fireEvent.click(screen.getByText('Copy position'));
  hidden();
  set('title', 'Cloud');
  set('skills', 'AWS');
  form = start();
  tab(2);
  hidden();
  fireEvent.click(screen.getByText(/^1\. Design/));
  expect(form.querySelector('#part-tab-2 span').textContent).toBe(count);
  expect(form.querySelector('.jdPeople').textContent).toContain('Sam Pham');
  fireEvent.click(screen.getByText(/^2\. Cloud/));
  hidden();
  tab(1);
  fireEvent.click(screen.getByText('Continue'));
  expect(form.querySelector('.jdPeople').textContent).toContain('Tuan Vu');
  expect(form.querySelector('.jdPeople').textContent).not.toContain('Sam Pham');
  tab(0);
  set('level0', '4');
  hidden();
  form = start();
  hidden();
});
it('TC6 keeps projects, dates and selections separate without changing panels', () => {
  let form = start();
  const tab = (i) => fireEvent.click(form.querySelector('#part-tab-' + i));
  const job = (i) => fireEvent.click(form.querySelectorAll('.jdSwitch button')[i]);
  const selected = () => form.querySelector('[aria-label="Sam Pham"]');
  set('title', 'Design');
  set('client', 'Aeris');
  set('projectStart', '2031-01-01');
  set('skills', 'Figma');
  fireEvent.click(screen.getByText('Save draft'));
  tab(2);
  fireEvent.click(selected());
  tab(0);
  fireEvent.click(screen.getByText('Add position'));
  set('title', 'UX');
  set('skills', 'Figma');
  tab(1);
  set('client', 'AVIA');
  set('projectStart', '2032-01-01');
  job(0);
  expect(form.querySelector('#part-1').hidden).toBe(false);
  expect(field('client').value).toBe('Aeris');
  expect(field('projectStart').value).toBe('2031-01-01');
  job(1);
  expect(field('client').value).toBe('AVIA');
  expect(field('projectStart').value).toBe('2032-01-01');
  fireEvent.click(screen.getByText('Continue'));
  expect(selected().disabled).toBe(true);
  expect(selected().checked).toBe(false);
  fireEvent.click(form.querySelectorAll('.jdFilter button')[2]);
  fireEvent.click(form.querySelector('.jdName'));
  expect(document.querySelector('.jdDrawer')).toBeTruthy();
  job(0);
  expect(document.querySelector('.jdDrawer')).toBeNull();
  expect(form.querySelector('#part-2').hidden).toBe(false);
  expect(form.querySelector('.jdFilter button').getAttribute('aria-pressed')).toBe('true');
  expect(selected().checked).toBe(true);
  form = start();
  tab(2);
  expect(selected().checked).toBe(true);
  job(1);
  expect(selected().disabled).toBe(true);
  expect(field('client').value).toBe('AVIA');
});
it('restores a grouped draft and submits only when both positions are valid', () => {
  let form = start();
  set('title', 'Platform Lead');
  set('city', 'Hà Nội');
  set('client', 'Aeris');
  set('skills', 'Go');
  set('projectStart', '2032-01-01');
  set('projectEnd', '2032-03-31');
  set('billingStart', '2032-02-01');
  set('monthly', '4000');
  fireEvent.click(screen.getByText('Add position'));
  set('title', 'UX Designer');
  set('qty', '2');
  form = start();
  expect(field('title').value).toBe('UX Designer');
  const before = db()?.jobs.length;
  fireEvent.submit(form);
  expect(db()?.jobs.length).toBe(before);
  expect(form.querySelector('[role=alert]')).toBeTruthy();
  set('skills', 'Figma');
  fireEvent.submit(form);
  const [a, b] = db().jobs.slice(-2);
  expect(a).toMatchObject({
    title: 'Platform Lead',
    months: 2,
    allocationMonths: 3,
    monthly: 4000,
    skills: ['Go'],
    gate: 'TA Manager',
  });
  expect(b).toMatchObject({
    title: 'UX Designer',
    skills: ['Figma'],
    qty: 2,
    client: 'Aeris',
    projectEnd: '2032-03-31',
    gate: 'TA Manager',
  });
  expect(a.requestGroup).toBeTruthy();
  expect(b.requestGroup).toBe(a.requestGroup);
  expect(a.id).not.toBe(b.id);
  start();
  expect(field('title').value).toBe('');
});
it('previews the JD in a dialog and keeps private fields out of the matching drawer', async () => {
  const form = start();
  const file = new File(['Title: UX Designer\nSkills: Figma\nGrade: Senior'], 'demo.txt', {
    type: 'text/plain',
  });
  fireEvent.change(form.querySelector('[type=file]'), { target: { files: [file] } });
  fireEvent.click(await screen.findByText('Preview'));
  expect(document.querySelector('.jdPopup table').textContent).toContain('UX Designer');
  fireEvent.click(screen.getByText('Document text'));
  expect(document.querySelector('.jdPopup pre').textContent).toContain('Skills: Figma');
  fireEvent.click(document.querySelector('.jdPopup button'));
  expect(field('grade').value).toBe('Senior');
  fireEvent.click(screen.getByText('Save draft'));
  fireEvent.click(form.querySelector('.jdName'));
  const drawer = document.querySelector('.jdDrawer');
  expect(drawer.textContent).not.toContain('@');
  expect(drawer.querySelector('table')).toBeTruthy();
});
it('prorates the full allocation independently from billing', () => {
  expect(term('2032-02-01', '2032-02-15')).toBeCloseTo(15 / 29);
  expect(
    financials({ months: 2, allocationMonths: 3 }, { total: 2500, profit: 1500 }),
  ).toMatchObject({ total: 7500, result: 500 });
});
it('requires evidence of level and experience for bonus points', () => {
  const j = { skills: ['Go'], bonus: ['AWS'], bonusCriteria: { AWS: { level: 3, years: 2 } } };
  const p = { skills: ['Go', 'AWS'], levels: { Go: 3, AWS: 3 } };
  expect(fitProfile(p, j).score).toBe(80);
  expect(fitProfile({ ...p, experience: { AWS: 2 } }, j).score).toBe(100);
});
it('forwards partial suggestions for TA review without counting them as assigned staff', () => {
  const form = start();
  set('title', 'Cloud developer');
  set('client', 'Aeris');
  set('city', 'Hà Nội');
  set('skills', 'Go, AWS');
  set('monthly', '4312');
  fireEvent.click(screen.getByText('Save draft'));
  fireEvent.click(form.querySelector('input[aria-label="Tuan Vu"]'));
  fireEvent.submit(form);
  expect(form.querySelector('[role=alert]')).toBeTruthy();
  set('hmReason', 'Check Go experience');
  fireEvent.submit(form);
  const j = db().jobs.at(-1);
  expect(j.hmInternal).toEqual([]);
  expect(j.suggestions).toEqual([{ id: 'p1', internal: true }]);
  cleanup();
  history.replaceState({}, '', '/approvals?role=ta_manager&modal=job&lang=en&id=' + j.id);
  render(<App />);
  const review = document.querySelector('.dossier');
  expect(review.textContent).toContain('Tuan Vu');
  expect(review.textContent).toContain('Check Go experience');
  expect(document.querySelector('dialog').textContent).not.toMatch(/4,?312/);
});
it('navigates the three panels and opens the project tab on invalid billing dates', () => {
  const form = start();
  const tab = () => form.querySelector('[aria-selected=true]').id;
  expect(tab()).toBe('part-tab-0');
  set('title', 'Cloud lead');
  set('skills', 'Go');
  set('city', 'Hà Nội');
  fireEvent.click(screen.getByText('Continue'));
  expect(tab()).toBe('part-tab-1');
  set('client', 'Aeris');
  set('projectStart', '2032-01-01');
  set('projectEnd', '2032-03-31');
  set('billingEnd', '2032-05-01');
  fireEvent.click(screen.getByText('Continue'));
  expect(tab()).toBe('part-tab-2');
  fireEvent.submit(form);
  expect(tab()).toBe('part-tab-1');
  expect(field('title').value).toBe('Cloud lead');
  expect(form.querySelector('[role=alert]').textContent).toMatch(/Billing/);
});
it('moves to the next approval and leaves other requests intact after return', () => {
  const form = start();
  for (const title of ['First role', 'Second role']) {
    if (title === 'Second role') fireEvent.click(screen.getByText('Add position'));
    set('title', title);
    set('city', 'Hà Nội');
    set('client', 'Aeris');
    set('skills', 'Go');
  }
  fireEvent.submit(form);
  const [a, b] = db().jobs.slice(-2);
  cleanup();
  history.replaceState({}, '', '/approvals?role=ta_manager&lang=en');
  render(<App />);
  const rail = document.querySelector('.reviewRows');
  const title = () => document.querySelector('.reviewTitle h1').textContent;
  fireEvent.click(
    [...rail.querySelectorAll('button')].find((el) => el.textContent.includes(a.title)),
  );
  expect(title()).toBe(a.title);
  expect(document.querySelector('.reviewNumbers')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Return to HM' }));
  fireEvent.change(screen.getByPlaceholderText('Enter reason'), {
    target: { value: 'Confirm skills' },
  });
  fireEvent.submit(document.querySelector('.reviewSplit form'));
  expect(title()).toBe(b.title);
  expect(
    db()
      .jobs.slice(-2)
      .map((x) => x.gate),
  ).toEqual(['Hiring Manager', 'TA Manager']);
});
it('keeps separate unsaved edits across filters and removes the decision form for empty results', () => {
  const form = start();
  for (const title of ['Điều phối dự án', 'Cloud operations']) {
    if (title === 'Cloud operations') fireEvent.click(screen.getByText('Add position'));
    set('title', title);
    set('city', 'Hà Nội');
    set('client', 'Aeris');
    set('skills', 'Go');
  }
  fireEvent.submit(form);
  const original = db();
  cleanup();
  history.replaceState({}, '', '/approvals?role=ta_manager&lang=en');
  render(<App />);
  const search = (value) =>
    fireEvent.change(screen.getByLabelText('Search requests'), { target: { value } });
  const low = () => document.querySelector('.reviewSplit [name=low]');
  search('dieu phoi');
  expect(document.querySelector('.reviewTitle h1').textContent).toBe('Điều phối dự án');
  fireEvent.change(low(), { target: { value: '1800' } });
  search('cloud operations');
  expect(low().value).not.toBe('1800');
  fireEvent.change(low(), { target: { value: '2400' } });
  search('missing request');
  expect(document.querySelector('.reviewSplit form')).toBeNull();
  search('dieu phoi');
  expect(low().value).toBe('1800');
  vi.stubGlobal('confirm', () => true);
  try {
    fireEvent.click(screen.getByText('Discard edits'));
  } finally {
    vi.unstubAllGlobals();
  }
  expect(low().value).not.toBe('1800');
  search('cloud operations');
  expect(low().value).toBe('2400');
  expect(db()).toEqual(original);
});
