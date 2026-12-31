import React from 'react';
import { beforeEach, it, expect, vi } from 'vitest';
import { fireEvent, render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './v2/main.jsx';
import { applyMove, seed } from './v2/model.js';
import { assertWrite, policyFor } from './v2/access.js';
import { peoplePages, lockedPages } from './v2/locks.js';

beforeEach(() => {
  localStorage.clear();
  window.scrollTo = vi.fn();
  peoplePages.forEach(page => lockedPages.add(page));
});

function load(query = '&modal=add', db = seed()) {
  localStorage.setItem('seta-workforce-sandbox-v2', JSON.stringify(db));
  history.replaceState({}, '', '/candidates?lang=en&role=recruiter' + query);
  render(<App />);
}

async function source(user) {
  await user.click(screen.getByLabelText('New candidate'));
  await user.click(screen.getByLabelText('The candidate agreed to have their profile stored and processed'));
}

it('QA01 blocks mobility from candidate intake and duplicate employee lookup', async () => {
  const db = seed();
  db.people[0].email = 'team@example.test';
  load('&modal=add', db);
  expect(screen.queryByLabelText('Internal')).toBeNull();
  const user = userEvent.setup();
  await source(user);
  await user.click(screen.getByRole('tab', {name:'CV'}));
  const mail = document.querySelector('input[name="email"]');
  fireEvent.change(mail, {target:{value:'team@example.test'}});
  fireEvent.blur(mail);
  expect(screen.getByText(/email is already in use/)).toBeVisible();
  expect(screen.queryByRole('button', {name:/internal mobility/i})).toBeNull();
  const next = structuredClone(db);
  applyMove(next, 'j0', 'p0', 'Review');
  expect(() => assertWrite(db, next, policyFor(db, 'recruiter'))).not.toThrow();
  expect(() => assertWrite(db, next, policyFor(db, 'recruiter'), {recruitmentOnly:true})).toThrow('Access denied.');
});

it('QA02 protects unsaved changes on Escape and close, and allows deliberate discard', async () => {
  load();
  const user = userEvent.setup();
  await source(user);
  await user.click(screen.getByRole('tab', {name:'CV'}));
  const form = screen.getByRole('dialog');
  const name = form.querySelector('input[name="name"]');
  await user.type(name, 'Ada Test');
  fireEvent(form, new Event('cancel', {cancelable:true}));
  const prompt = await screen.findByRole('alertdialog');
  await user.click(within(prompt).getByText('Cancel'));
  expect(name).toHaveValue('Ada Test');
  await user.click(within(form).getByRole('button', {name:'Close'}));
  await user.click(screen.getByText('Discard changes'));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
});

it('QA04 omits coverage fractions in the list and profile', () => {
  load('&modal=candidate&id=c0');
  expect(document.querySelector('.fitSummary .fitScore.partial')).toHaveTextContent('100 / 100');
  expect(document.querySelector('.fitSummary .fitCoverage')).toBeNull();
  expect(document.querySelector('.leadMetrics .fitCoverage')).toBeNull();
  expect(screen.getByText('Unverified criteria are excluded from the score.')).toBeVisible();
});

it('QA15 links intake tabs to panels and skips disabled steps on arrow navigation', async () => {
  load();
  const user = userEvent.setup();
  const tabs = screen.getAllByRole('tab');
  expect(tabs).toHaveLength(4);
  for (const tab of tabs) {
    expect(tab).not.toHaveAttribute('aria-pressed');
    expect(document.getElementById(tab.getAttribute('aria-controls'))).toHaveAttribute('role','tabpanel');
  }
  tabs[0].focus();
  await user.keyboard('{ArrowRight}');
  expect(tabs[0]).toHaveFocus();
  await source(user);
  tabs[0].focus();
  await user.keyboard('{ArrowRight}');
  expect(tabs[1]).toHaveFocus();
  expect(tabs[1]).toHaveAttribute('aria-selected','true');
  expect(screen.getByRole('tabpanel',{name:'CV and contact details'})).toBeVisible();
  await user.keyboard('{End}');
  expect(tabs[3]).toHaveFocus();
  await user.keyboard('{Home}');
  expect(tabs[0]).toHaveFocus();
});
