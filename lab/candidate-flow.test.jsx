import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { beforeEach, expect, it } from 'vitest';
import {
  completeHandoff,
  confirmTransfer,
  declineToPool,
  duplicateOf,
  offerRoute,
  rejectTo,
  rescoreJob,
  roundNames,
  salaryCheck,
  scoreFit,
  stuck,
} from './v2/candidateFlow.js';
import { App } from './v2/main.jsx';
import { advance, date, offerDecision, seed } from './v2/model.js';

beforeEach(() => localStorage.clear());

it('scores a CV against a JD per criterion with evidence, gaps and a 70% weak-match flag', () => {
  const j = { id: 'x', skills: ['Go', 'AWS'], grade: 'Senior', due: date(10) };
  const strong = scoreFit(
    { skills: ['Go', 'AWS'], seniority: 'Senior', available: date(5), cvText: 'Skills: Go, AWS\nLevel: Senior' },
    j,
  );
  expect(strong.score).toBe(100);
  expect(strong.low).toBe(false);
  expect(strong.items.find((x) => x.key === 'required')).toMatchObject({ state: 'match', quote: 'Skills: Go, AWS' });
  const weak = scoreFit({ skills: ['Go'], seniority: 'Junior' }, j);
  expect(weak.low).toBe(true);
  expect(weak.items.find((x) => x.key === 'required').state).toBe('partial');
  expect(weak.gaps.length).toBeGreaterThan(0);
  expect(weak.gaps.length).toBeLessThanOrEqual(3);
  expect(weak.questions.length).toBeLessThanOrEqual(3);
});
it('keeps salary out of the score and warns separately above the salary ceiling', () => {
  const j = { id: 'x', skills: ['Go'], budget: 2000 };
  const a = scoreFit({ skills: ['Go'], expected: '1500' }, j),
    b = scoreFit({ skills: ['Go'], expected: '9000' }, j);
  expect(a.score).toBe(b.score);
  expect(salaryCheck({ expected: '2500 USD' }, j)).toMatchObject({ over: true, want: 2500, cap: 2000 });
  expect(salaryCheck({ expected: '1800' }, j).over).toBe(false);
});
it('rescoring after a JD change keeps the previous score', () => {
  const db = seed();
  const c = db.candidates[0];
  c.fit = scoreFit(c, db.jobs[0]);
  db.jobs[0].skills = ['Rust'];
  rescoreJob(db, 'j0');
  expect(c.fit.previous).toBeDefined();
  expect(c.fit.previous).not.toBe(c.fit.score);
});
it('routes an offer by approved salary and the 30% margin floor', () => {
  const db = { rules: { overhead: 20 } };
  const j = { monthly: 4000, budget: 2000 };
  expect(offerRoute(db, j, 2000).route).toBe('recruiter');
  expect(offerRoute(db, j, 2300)).toMatchObject({ route: 'cpo', margin: 31 });
  expect(offerRoute(db, j, 2500)).toMatchObject({ route: 'ceo', margin: 25 });
  expect(offerRoute(db, { budget: 2000 }, 2500).route).toBe('blocked');
});
it('sends an offer within the approved salary without CPO, and requires CEO below 30% margin', () => {
  const db = seed(),
    c = db.candidates[2];
  offerDecision(db, c.id, 'Draft', { salary: 2100, start: date(7), expires: date(3) }, 'Recruiter');
  expect(c.offer).toMatchObject({ state: 'Approved', route: 'recruiter' });
  offerDecision(db, c.id, 'Sent', {}, 'Recruiter');
  offerDecision(db, c.id, 'Counter', { reason: 'More' }, 'Recruiter');
  offerDecision(db, c.id, 'Draft', { salary: 2300, start: date(7), expires: date(3) }, 'Recruiter');
  expect(c.offer).toMatchObject({ state: 'Draft', route: 'cpo' });
  offerDecision(db, c.id, 'Approved', {}, 'CPO');
  expect(c.offer.state).toBe('Approved');
});
it('blocks screening without consent unless the person is internal', () => {
  const db = seed(),
    c = db.candidates.find((x) => x.stage === 'Attached' && db.jobs.find((j) => j.id === x.job).gate === 'Approved');
  c.consent = 'Withdrawn';
  expect(() => advance(db, c.id, 'Screening')).toThrow('Consent required before screening.');
  c.origin = 'Internal';
  expect(() => advance(db, c.id, 'Screening')).not.toThrow();
});
it('keeps applications on unapproved jobs locked before screening', () => {
  const db = seed(),
    j = db.jobs.find((x) => x.gate !== 'Approved');
  db.candidates.push({ id: 'n1', name: 'N', job: j.id, stage: 'Attached', consent: 'Granted', events: [], skills: [] });
  expect(() => advance(db, 'n1', 'Screening')).toThrow();
});
it('pauses the person’s other applications when one reaches offer', () => {
  const db = seed(),
    c = db.candidates[0];
  const twin = { ...structuredClone(c), id: 'twin', job: 'j2', stage: 'Screening', person: 'P1', events: [] };
  c.person = 'P1';
  db.candidates.push(twin);
  c.stage = 'Interview';
  c.meeting = `${date(-1)}T10:00`;
  c.status = 'Completed';
  c.result = 'pass';
  c.recommendation = 'Hire';
  c.round = 'Technical';
  c.panel = [{ user_id: 'u' }];
  c.cards = { u: {} };
  advance(db, c.id, 'Offer');
  expect(twin).toMatchObject({ stage: 'Paused', pausedFrom: 'Screening', pausedBy: 'j0' });
  expect(() => advance(db, 'twin', 'Interview')).toThrow('Paused for another offer.');
});
it('rejects with a mandatory reason and destination, erasing data on request', () => {
  const db = seed();
  expect(() => rejectTo(db, 'c0', '', 'Talent Pool')).toThrow();
  expect(() => rejectTo(db, 'c0', 'Level', 'Nowhere')).toThrow();
  const before = db.candidates.length;
  rejectTo(db, 'c0', 'Level', 'Contacted');
  const kept = db.candidates.at(-1);
  expect(db.candidates.length).toBe(before + 1);
  expect(kept).toMatchObject({ pool: true, origin: 'Contacted', retainUntil: date(183) });
  rejectTo(db, 'c1', 'No consent', 'Erase data');
  expect(db.candidates[1]).toMatchObject({ name: '—', stage: 'Rejected' });
  expect(db.candidates[1].email).toBeUndefined();
});
it('returns a declined offer to Talent Pool and resumes paused applications', () => {
  const db = seed(),
    c = db.candidates[2];
  db.candidates.push({
    ...structuredClone(db.candidates[0]),
    id: 'sib',
    person: 'Q',
    stage: 'Paused',
    pausedFrom: 'Screening',
    pausedBy: c.job,
  });
  c.person = 'Q';
  declineToPool(db, c.id, 'Salary');
  expect(c.stage).toBe('OfferDeclined');
  expect(db.candidates.find((x) => x.id === 'sib').stage).toBe('Screening');
  expect(db.candidates.some((x) => x.pool && x.person === 'Q')).toBe(true);
});
it('completes an internal transfer only when both PMs confirm, then hands over in order', () => {
  const db = seed(),
    c = db.candidates[0],
    j = db.jobs[0],
    filled = j.filled;
  c.origin = 'Internal';
  confirmTransfer(db, c.id, 'receiving');
  expect(c.stage).not.toBe('Hired');
  confirmTransfer(db, c.id, 'releasing');
  expect(c.stage).toBe('Hired');
  expect(j.filled).toBe(filled + 1);
  expect(() => completeHandoff(db, c.id, 'pm')).toThrow();
  completeHandoff(db, c.id, 'hr');
  completeHandoff(db, c.id, 'pm');
  completeHandoff(db, c.id, 'finance');
  expect(Object.values(c.handoff).every(Boolean)).toBe(true);
});
it('alerts the recruiter after 5 idle days and the TA Manager after 10', () => {
  const db = seed();
  db.candidates[0].since = date(-6);
  db.candidates[1].since = date(-11);
  db.candidates[2].since = date(-2);
  const list = stuck(db);
  expect(list.find((x) => x.c.id === 'c0').to).toBe('Recruiter');
  expect(list.find((x) => x.c.id === 'c1').to).toBe('TA Manager');
  expect(list.some((x) => x.c.id === 'c2')).toBe(false);
});
it('finds duplicates by email or phone across all jobs', () => {
  const db = seed();
  db.candidates[0].email = 'a@b.test';
  expect(duplicateOf(db, { email: 'A@b.test' })?.id).toBe('c0');
  expect(duplicateOf(db, { email: 'new@b.test' })).toBeFalsy();
});
it('limits interview rounds to 1–3', () => {
  expect(roundNames(0)).toHaveLength(1);
  expect(roundNames(2)).toEqual(['Round 1', 'Round 2']);
  expect(roundNames(9)).toHaveLength(3);
});
it('requires consent before the CV step and allows saving to Talent Pool without a JD', async () => {
  history.replaceState({}, '', '/candidates?modal=add&lang=vi');
  render(React.createElement(App));
  expect(screen.getByRole('tab', { name: 'CV' }).disabled).toBe(true);
  await userEvent.click(screen.getByLabelText('Ứng viên mới'));
  expect(screen.getByRole('tab', { name: 'CV' }).disabled).toBe(true);
  await userEvent.click(screen.getByLabelText('Ứng viên đã đồng ý cho lưu và xử lý hồ sơ'));
  await userEvent.click(screen.getByRole('tab', { name: 'CV' }));
  await userEvent.upload(
    screen.getByLabelText('CV'),
    new File(['Name: Pool Person\nEmail: pool@example.test\nSkills: Go, AWS'], 'p.txt', { type: 'text/plain' }),
  );
  await screen.findByDisplayValue('Pool Person');
  await userEvent.click(screen.getByRole('tab', { name: 'Gắn JD' }));
  expect(screen.getAllByText('Gợi ý').length).toBeGreaterThan(0);
  // Positions still waiting for approval cannot take an application.
  expect(screen.queryByText('Chưa duyệt')).toBeNull();
  const msgs = []; window.alert = (m) => msgs.push(m);
  await userEvent.click(screen.getByRole('button', { name: 'Lưu vào Talent Pool' }));
  expect([...msgs, ...screen.queryAllByRole('alert').map((a) => a.textContent)]).toEqual([]);
  const db = JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2'));
  expect(db.candidates.at(-1)).toMatchObject({ name: 'Pool Person', pool: true, consent: 'Granted' });
});
it('internal staff skip consent', async () => {
  history.replaceState({}, '', '/candidates?modal=add&lang=en');
  render(React.createElement(App));
  await userEvent.click(screen.getByLabelText('Internal'));
  expect(screen.getByRole('tab', { name: 'CV' }).disabled).toBe(false);
});
it('shows the candidate profile as Information, History and Offer tabs with the AI review', async () => {
  history.replaceState({}, '', '/candidates?modal=candidate&id=c0&lang=vi');
  const view = render(React.createElement(App));
  expect(screen.getByRole('tab', { name: 'Thông tin' })).toBeTruthy();
  expect(screen.getByRole('tab', { name: 'Lịch sử' })).toBeTruthy();
  expect(view.container.querySelector('.fitReview .fitScore').textContent).toMatch(/^\d+%$/);
  expect(view.container.querySelector('.candidateHead small')).toBeNull();
});
it('keeps candidate and approval screens free of #codes, name subtitles and slash-joined labels', () => {
  for (const r of [
    '/candidates?role=ta_manager',
    '/candidates?role=ta_manager&modal=candidate&id=c0',
    '/demand?role=ta_manager&modal=job&id=j0',
    '/demand?role=ceo&modal=job&id=j7',
    '/approvals?role=ceo',
  ]) {
    localStorage.clear();
    history.replaceState({}, '', r + '&lang=vi');
    const v = render(React.createElement(App));
    const text = v.container.textContent;
    expect(text).not.toMatch(/#\d/);
    expect(v.container.querySelector('.person small')).toBeNull();
    for (const el of v.container.querySelectorAll('p, b, dd, td, option'))
      if (!el.children.length) expect(el.textContent).not.toMatch(/[^\d\s] \/ \S/);
    v.unmount();
  }
});
