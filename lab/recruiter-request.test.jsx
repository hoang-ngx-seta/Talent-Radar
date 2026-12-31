import {confirmRequest} from './v2/projectScope.js';
import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { App } from './v2/main.jsx';
import { seed } from './v2/model.js';
import { assertWrite, policyFor } from './v2/access.js';

const key = 'seta-workforce-sandbox-v2';
beforeEach(() => {
  cleanup();
  localStorage.clear();
  window.scrollTo = vi.fn();
});

// What the request form saves when a recruiter sends it for a Hiring Manager.
function sent() {
  const db = seed();
  const next = structuredClone(db);
  next.jobs.push({
    ...structuredClone(db.jobs[0]),
    id: 'sent-by-recruiter',
    title: 'UX Researcher',
    client: 'Aeris',
    gate: 'TA Manager',
    workflow: true,
    owner: null,
    hmId: 'hiring_manager',
    taAccepted: false,
    taDraft: null,
    filled: 0,
    funded: 0,
    history: [{ role: 'Recruiter', actor: 'Linh Pham', gate: 'TA Manager', time: Date.now() }],
  });
  // A recruiter does not set the client rate.
  delete next.jobs.at(-1).monthly;
  assertWrite(db, next, policyFor(db, 'recruiter'));
  return next;
}

it('TC1 project recruiter requests require HM confirmation', () => {
  expect(sent().jobs.at(-1)).toMatchObject({
    gate: 'Hiring Manager',
    requesterId: 'hiring_manager',
    submittedBy: 'recruiter',
    owner: 'Linh Pham',
  });
});

it('TC1 a recruiter cannot create a request that skips the TA Manager', () => {
  const db = seed();
  const next = structuredClone(db);
  next.jobs.push({ id: 'skip', client: 'Aeris', workflow: true, gate: 'CPO', owner: null });
  expect(() => assertWrite(db, next, policyFor(db, 'recruiter'))).toThrow();
});

it('TC2 the TA Manager finds it waiting and can open the processing panel', () => {
  const db=sent(),before=structuredClone(db),a=policyFor(before,'hiring_manager');
  confirmRequest(db,a,db.jobs.at(-1).id);
  assertWrite(before,db,a);
  localStorage.setItem(key, JSON.stringify(db));
  history.replaceState({}, '', '/approvals?role=ta_manager&lang=en');
  const { container } = render(<App />);
  const row = [...container.querySelectorAll('.reviewRows button')].find((b) =>
    b.textContent.includes('UX Researcher'),
  );
  expect(row).toBeTruthy();
  expect(row.querySelector('.railState').textContent).toBe('Awaiting TAM review');
  expect(row.getAttribute('aria-current')).toBe('true');
  // The panel beside the list is the request itself, ready to be handled.
  expect(container.querySelector('.reviewSplit').textContent).toContain('UX Researcher');
  expect(container.querySelector('.reviewSplit form, .reviewSplit button.primary')).toBeTruthy();
});

it('TC3 the recruiter still sees the request they sent, and only theirs', () => {
  const db = sent();
  const mine = db.jobs.at(-1);
  const recruiter = policyFor(db, 'recruiter');
  expect(recruiter.includesJob(mine)).toBe(true);
  expect(recruiter.data.jobs.some((j) => j.id === mine.id)).toBe(true);
  // Someone else's unassigned request stays out of view.
  expect(recruiter.includesJob({ ...mine, owner:null,submittedBy: 'other-recruiter' })).toBe(false);
  // Once approved, the usual rule applies: only the assigned recruiter sees it.
  expect(recruiter.includesJob({ ...mine, gate: 'Approved', owner: 'Mai Tran' })).toBe(false);
});
