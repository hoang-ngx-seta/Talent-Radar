import { fireEvent, render, screen, within } from '@testing-library/react';
import React from 'react';
import { beforeEach, expect, it } from 'vitest';
import { App } from './v2/main.jsx';
import { lockedPages } from './v2/locks.js';

const locked = ['overview', 'bench', 'allocation', 'skills', 'mobility'];
beforeEach(() => {
  localStorage.clear();
  for (const k of locked) lockedPages.add(k);
});

it('hides People and keeps the locked overview disabled', () => {
  history.replaceState({}, '', '/?role=ta_manager&lang=en');
  render(React.createElement(App));
  expect(screen.getByRole('button', {name: /^Overview/})).toBeDisabled();
  for (const name of ['Bench', 'Allocation', 'Skills matrix', 'Internal mobility'])
    expect(screen.queryByRole('button', {name})).toBeNull();
  expect(screen.getByRole('button', { name: /^Candidates/ }).disabled).toBe(false);
});
it('lands on the first open screen instead of the overview', () => {
  history.replaceState({}, '', '/?role=recruiter&lang=en');
  render(React.createElement(App));
  expect(location.pathname).not.toBe('/');
  expect(locked).not.toContain(location.pathname.slice(1));
  expect(screen.queryByRole('alert')).toBeNull();
});
it('turns a direct link to a locked screen away with a message', async () => {
  history.replaceState({}, '', '/bench?role=ta_manager&lang=en');
  render(React.createElement(App));
  expect(await screen.findByText('This screen is locked for now.')).toBeTruthy();
  expect(location.pathname).not.toBe('/bench');
});

it.each([['ta_manager','demand'],['recruiter','positions']])('uses one hiring menu for %s', async (role, target) => {
  lockedPages.delete('overview');
  history.replaceState({}, '', '/?role='+role+'&lang=vi');
  render(<App />);
  const menu = () => screen.getByRole('button', {name:'Nhu cầu tuyển dụng'});
  fireEvent.click(menu());
  await screen.findByRole('heading', {name:'Nhu cầu tuyển dụng'});
  expect(location.pathname).toBe('/'+target);
  expect(document.querySelector('aside nav').textContent).not.toMatch(/Vị trí tuyển dụng|Điều chuyển|Ma trận kỹ năng|Phân bổ nhân sự/);
  expect(screen.queryByText('Hoạch định')).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:'Dạng bảng'}));
  const cards = () => document.querySelectorAll('main .pipeline button');
  expect(cards().length).toBeGreaterThan(0);
  fireEvent.change(screen.getByLabelText('Xem theo'), {target: {value:target==='demand'?'positions':'demand'}});
  expect(cards().length).toBeGreaterThan(0);
  fireEvent.click(cards()[0]);
  expect(document.querySelector('dialog')).toBeTruthy();
  expect(location.pathname).toBe(target==='demand'?'/positions':'/demand');
  expect(menu()).toHaveAttribute('aria-current','page');
});

it.each([
  ['recruiter', 'Active applications by source'],
  ['cpo', 'Revenue awaiting hires'],
  ['hiring_manager', 'Positions to watch'],
  ['super_admin', 'Permissions by role'],
  ['member', 'Interview workload'],
])('shows role-specific content in the shared overview for %s', (role, title) => {
  lockedPages.delete('overview');
  history.replaceState({}, '', '/?role='+role+'&lang=en');
  render(<App />);
  expect(document.querySelector('.oc .doPanels')).toHaveTextContent(title);
  expect(document.querySelector('.ocStats, .ocTrend, .ocRing')).toBeNull();
  if (role === 'member' || role === 'super_admin') {
    expect(document.querySelector('.decision')).not.toHaveTextContent('Candidate sources');
    expect(document.querySelector('.decision')).not.toHaveTextContent('Revenue awaiting hires');
  }
  if (role==='member') {
    expect(document.querySelectorAll('.doPlot button')).toHaveLength(7);
    fireEvent.change(screen.getByLabelText('Time range'), {target: {value:'1'}});
    expect(screen.getByLabelText('Time range')).toHaveValue('1');
  }
});

it('keeps the selected pipeline stage pinned while previewing another and opening a profile', () => {
  lockedPages.delete('overview');
  history.replaceState({}, '', '/?role=ta_manager&lang=en');
  render(<App />);
  fireEvent.change(screen.getByLabelText('Position owner'), {target:{value:'Mai Tran'}});
  const [first,second] = document.querySelectorAll('.doPlot button');
  fireEvent.click(first);
  fireEvent.pointerEnter(second);
  fireEvent.focus(second);
  expect(first).toHaveAttribute('aria-pressed','true');
  expect(document.querySelector('.doDetail').textContent).toEqual(first.getAttribute('aria-label'));
  fireEvent.click(document.querySelector('.doPanels section .doList .doRow'));
  expect(location.pathname).toEqual('/');
  expect(location.search).toContain('modal=candidate');
  fireEvent.click(document.querySelector('dialog .modalhead button'));
  expect(screen.getByLabelText('Position owner')).toHaveValue('Mai Tran');
  expect(first).toHaveAttribute('aria-pressed','true');
  expect(document.querySelector('.doPanels section .doList .doRow')).toBeTruthy();
});

it('opens financial detail in place and keeps period and expanded project', () => {
  lockedPages.delete('overview');
  history.replaceState({}, '', '/?role=ceo&lang=en&section=progress');
  render(<App />);
  fireEvent.change(screen.getByLabelText('Time range'),{target:{value:'month'}});
  // The CEO reads projects in the margin table, so the project list is not repeated below it.
  expect(document.querySelector('.decision .projectPanel')).toBeNull();
  fireEvent.click(within(document.querySelector('.ceoMetrics')).getByText('Commerce Canal'));
  fireEvent.click(document.querySelector('.doMatrix .doRow'));
  expect(location.pathname).toEqual('/');
  expect(location.search).toContain('modal=job');
  fireEvent.click(document.querySelector('dialog .modalhead button'));
  expect(document.querySelectorAll('.ceoMetrics .metricJob').length).toBeGreaterThan(0);
  expect(screen.getByLabelText('Time range')).toHaveValue('month');
});

it.each(['ceo','ta_manager'])('filters the decision overview for %s', role => {
  lockedPages.delete('overview');
  history.replaceState({}, '', '/?role='+role+'&lang=en'+(role==='ceo'?'&section=progress':''));
  render(<App />);
  const plot = () => document.querySelectorAll('.doPlot button');
  if (role==='ceo') {
    expect(plot()).toHaveLength(6);
    expect(screen.getByText('Simulated forecast')).toBeTruthy();
    expect(screen.getByText('Revenue awaiting hires')).toBeTruthy();
    const first = plot()[0].textContent;
    fireEvent.change(screen.getByLabelText('Time range'), {target:{value:'month'}});
    expect(plot()[0].textContent).not.toEqual(first);
    expect(document.querySelector('.doMatrix button')).toBeTruthy();
  } else {
    expect(plot()).toHaveLength(4);
    const stats = document.querySelector('.doDetail');
    const before = stats.textContent;
    fireEvent.change(screen.getByLabelText('Position owner'), {target:{value:'Mai Tran'}});
    expect(stats.textContent).not.toEqual(before);
    expect(document.querySelector('.doRank[aria-pressed=true]')).toHaveTextContent('Mai Tran');
  }
  fireEvent.click(document.querySelector('.doList .doRow'));
  expect(location.search).toContain('modal=');
});

it('keeps the same CEO navigation and separates decisions from demand', () => {
  lockedPages.delete('overview');
  history.replaceState({}, '', '/?role=ceo&lang=vi');
  render(<App />);
  const nav = document.querySelector('.ocNav');
  // The overview charts are a hiring report now: the CEO opens on their work.
  expect([...nav.children].map(x => x.textContent)).toEqual(['Công việc', 'Báo cáo tuyển dụng']);
  expect(document.querySelector('.execReview')).toHaveTextContent('Business Analyst');
  for (const i of [1, 0]) {
    fireEvent.click(nav.children[i]);
    expect(nav.children[i]).toHaveAttribute('aria-pressed','true');
    expect(document.querySelectorAll('.ocNav')).toHaveLength(1);
    expect(document.querySelector('.dashboardTabs')).toBeNull();
    if (i===1) {
      expect(document.querySelector('.viewOptions [aria-pressed=true]')).toHaveTextContent('Tiến độ và biên lợi nhuận');
      expect(document.querySelector('.ceoMetrics')).toBeTruthy();
      expect(document.querySelector('.positionPanel')).toBeTruthy();
    } else {
      expect(screen.queryByText('Nhu cầu sắp tới')).toBeNull();
      expect(document.querySelector('.execReview')).toHaveTextContent('Business Analyst');
      expect(document.querySelector('.execReview')).toHaveTextContent('22% / 30%');
    }
  }
});

it('opens the remaining deadlines and collapses them again', () => {
  lockedPages.delete('overview');
  history.replaceState({}, '', '/?role=cpo&lang=en');
  render(<App />);
  const panel = document.querySelector('.doMatrix');
  const toggle = panel.querySelector('.doLink');
  expect(panel.querySelectorAll('.doRow')).toHaveLength(4);
  fireEvent.click(toggle);
  expect(panel.querySelectorAll('.doRow').length).toBeGreaterThan(4);
  fireEvent.click(toggle);
  expect(panel.querySelectorAll('.doRow')).toHaveLength(4);
});

it('lets a member filter interviews by day without filtering outstanding feedback', () => {
  lockedPages.delete('overview');
  history.replaceState({}, '', '/?role=member&lang=en');
  render(<App />);
  const [schedule, feedback] = document.querySelectorAll('.memberOverview .doList');
  const before = schedule.textContent;
  const pending = feedback.textContent;
  const emptyDay = [...document.querySelectorAll('.calendarDays button')].find(b => !b.querySelector('small'));
  fireEvent.click(emptyDay);
  expect(schedule.querySelector('.doRow')).toBeNull();
  expect(feedback.textContent).toBe(pending);
  fireEvent.click(emptyDay);
  expect(schedule.textContent).toBe(before);
});
