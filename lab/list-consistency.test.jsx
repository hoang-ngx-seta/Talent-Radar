import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { App } from './v2/main.jsx';
import { lockedPages, peoplePages } from './v2/locks.js';
import { seed } from './v2/model.js';

beforeEach(() => {
  localStorage.clear();
  window.scrollTo = vi.fn();
  peoplePages.forEach(page => lockedPages.add(page));
});
function visit(page, extra = '') {
  history.replaceState({}, '', '/' + page + '?role=ta_manager&lang=en' + extra);
  return render(<App />);
}
const bodyRows = () => document.querySelectorAll('.tablepanel table.dataTable tbody tr');

it('keeps instant request filters after Escape and reload, then resets them together', () => {
  const app = visit('demand');
  expect(bodyRows()).toHaveLength(8);
  expect(screen.getByText('1–8 / 10')).toBeTruthy();
  const menu = app.container.querySelector('.filterDropdown');
  menu.open = true;
  const change = (name, value) => fireEvent.change(within(menu).getByLabelText(name), { target: { value } });
  change('Status', 'pending');
  change('Due date', 'custom');
  change('Due by', '2099-01-01');
  expect(within(menu).getByRole('button', { name: 'Done filtering' })).toHaveTextContent('Done');
  fireEvent.keyDown(menu, { key: 'Escape' });
  expect(menu.open).toBe(false);
  expect(bodyRows()).toHaveLength(2);
  app.unmount();
  render(<App />);
  expect(bodyRows()).toHaveLength(2);
  expect(screen.getByLabelText('Due by')).toHaveValue('2099-01-01');
  fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
  expect(location.search).not.toContain('queue');
  expect(bodyRows()).toHaveLength(8);
  expect(screen.getByText('1–8 / 10')).toBeTruthy();
});

it('separates tracked approvals from the actionable inbox without extra count labels', () => {
  visit('approvals');
  expect(bodyRows()).toHaveLength(0);
  fireEvent.click(screen.getByRole('button', { name: 'View all requests' }));
  expect(bodyRows()).toHaveLength(8);
  expect(screen.getByText('1–8 / 10')).toBeTruthy();
  expect(screen.queryByText(/2 awaiting approval/)).toBeNull();
  fireEvent.change(screen.getByLabelText('Group by'), { target: { value: 'positions' } });
  expect(bodyRows()).toHaveLength(8);
  expect(screen.queryByText(/excludes 2 pending requests/)).toBeNull();
});

it.each(['demand','positions','approvals','candidates','interviews','onboarding'])(
  'offers an immediate reset for an empty search in %s', page => {
    const app = visit(page, '&q=zzzzzzzzz');
    const empty = app.container.querySelector('.listEmpty');
    expect(app.container.querySelector('table.dataTable')).toBeNull();
    fireEvent.click(within(empty).getByRole('button', { name: 'Clear filters' }));
    expect(location.search).not.toContain('q=');
    expect(screen.queryByRole('button', { name: 'Clear filters' })).toBeNull();
  },
);

it('provides mobile field labels for a populated onboarding list', () => {
  const db = seed();
  db.candidates[0].stage = 'Hired';
  localStorage.setItem('seta-workforce-sandbox-v2', JSON.stringify(db));
  visit('onboarding');
  const labels = [...bodyRows()[0].querySelectorAll('[data-label]')].map(td => td.dataset.label);
  expect(labels).toEqual(['Position', 'Start date', 'Status', 'Action']);
});

it('shows CPO and CEO handoffs under tracking only', () => {
  visit('overview', '&section=home');
  const tracking = screen.getByRole('heading', { name: /Tracking approvals/ }).closest('section');
  const review = screen.getByRole('heading', { name: /Needs review/ }).closest('section');
  for (const role of ['CPO', 'CEO']) {
    expect(tracking).toHaveTextContent('Awaiting ' + role + ' approval');
    expect(review).not.toHaveTextContent(role);
  }
});

it('sorts requests by due date in both directions and clears the order',()=>{
  visit('demand');
  const header = document.querySelector('th[data-col="Due date"]');
  const titles = () => Array.from(bodyRows(), r=>r.cells[0].textContent);
  const original=titles();
  fireEvent.click(header.querySelector('button'));
  expect(header).toHaveAttribute('aria-sort','ascending');
  fireEvent.click(screen.getByRole('button', {name: 'Next page'}));
  expect(bodyRows()).toHaveLength(2);
  const asc=titles();
  fireEvent.click(header.querySelector('button'));
  expect(header).toHaveAttribute('aria-sort','descending');
  expect(titles()[0]).toBe(asc.at(-1));
  fireEvent.click(header.querySelector('button'));
  expect(titles()).toEqual(original);
});

it('moves position cards between columns without changing candidate records',()=>{
  visit('positions','&layout=board');
  const card=document.querySelector('.pipeline button[draggable]');
  const target=[...document.querySelectorAll('.pipeline section')].find(x=>!x.contains(card));
  const title=card.querySelector('b').textContent;
  const before=localStorage.getItem('seta-workforce-sandbox-v2');
  let id;
  const dataTransfer={setData:(_,v)=>{id=v},getData:()=>id};
  fireEvent.dragStart(card,{dataTransfer});
  fireEvent.drop(target,{dataTransfer});
  expect(target).toHaveTextContent(title);
  expect(localStorage.getItem('seta-workforce-sandbox-v2')).toBe(before);
});

it('pages candidates by person and resets on search and page size changes', () => {
  visit('candidates');
  expect(bodyRows()).toHaveLength(8);
  fireEvent.click(screen.getByRole('button', {name: 'Next page'}));
  expect(screen.getByText('9–16 / 16')).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Rows per page'), {target:{value:'15'}});
  expect(bodyRows()).toHaveLength(15);
  fireEvent.click(screen.getByRole('button', {name: 'Next page'}));
  fireEvent.change(document.querySelector('.tablepanel input[type="search"]') || document.querySelector('.tablepanel input'), {target:{value:'Alex'}});
  expect(screen.getByText('1–1 / 1')).toBeTruthy();
  expect(bodyRows()[0].textContent).toContain('Alex Le');
});
