import {prepareInterview} from './offerFixture.js';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import { reviewContent } from './v2/amendments.js';
import { policyFor as accessForJD, assertWrite as checkJD } from './v2/access.js';
import { metrics, parseResume } from './v2/insights.js';
import { App } from './v2/main.jsx';
import {
  advance, decideInterview,
  applyMove,
  book,
  closeJob, finalizeCancellation,
  date,
  finishOnboarding,
  gap,
  offerDecision,
  release,
  reviewMove,
  scoped,
  scoreRound,
  seed,
  submitRound,
  upgrade,
} from './v2/model.js';

beforeEach(() => {
  localStorage.clear();
  history.replaceState({}, '', '/');
  window.scrollTo = vi.fn();
});
const terms = { salary: 2100, expires: date(2), start: date(3) };
function issue(db, id = 'c2', extra = {}) {
  offerDecision(db, id, 'Draft', { ...terms, ...extra }, 'TA Manager');
  offerDecision(db, id, 'Approved', {}, 'CPO');
  offerDecision(db, id, 'Sent', prepareInterview(db,id), 'Recruiter');
}
// Add-candidate flow: source and consent first, then the CV.
async function startCandidate(source = 'New candidate') {
  await userEvent.click(screen.getByLabelText(source));
  if (source !== 'Internal')
    await userEvent.click(
      screen.getByLabelText('The candidate agreed to have their profile stored and processed'),
    );
  await userEvent.click(screen.getByRole('tab', { name: 'CV' }));
}

it('QA15/51: blocks direct send and self approval, keeps counters and requires new approval', () => {
  const db = seed();
  expect(() => offerDecision(db, 'c2', 'Sent', terms, 'Recruiter')).toThrow();
  issue(db);
  offerDecision(db, 'c2', 'Counter', {}, 'Recruiter');
  offerDecision(db, 'c2', 'Draft', { ...terms, salary: 2800,reason:'Counter' }, 'TA Manager');
  expect(() => offerDecision(db, 'c2', 'Approved', {}, 'Recruiter')).toThrow();
  expect(() => offerDecision(db, 'c2', 'Sent', {}, 'Recruiter')).toThrow();
  expect(db.candidates[2].versions[0].salary).toBe(2100);
});
it('QA16/17/18/46: one identity, one hire, reuses former worker', () => {
  const db = seed(),
    c = db.candidates[2];
  c.email = 'return@example.test';
  db.candidates[11].email = c.email;
  db.people.push({
    id: 'former',
    inactive: true,
    email: c.email,
    assignments: [],
    skills: [],
    periods: [{}],
  });
  issue(db, 'c2', { expires: date(), start: date() });
  expect(()=>issue(db, 'c11')).toThrow('already committed');
  offerDecision(db, 'c2', 'Accepted', {}, 'TA Manager');
  expect(c.stage).toBe('Hired');
  expect(() => offerDecision(db, 'c11', 'Accepted', {}, 'TA Manager')).toThrow();
  expect(() => offerDecision(db, 'c2', 'Accepted', {}, 'TA Manager')).toThrow();
  finishOnboarding(db, c.id, {
    workspace: true,
    orientation: true,
    equipment: true,
    documents: true,
    access: true,
  });
  expect(db.people.find((p) => p.id === 'former').periods).toHaveLength(2);
  expect(db.people.some((p) => p.id === 'hire-c2')).toBe(false);
});
it('QA52: check blocks handoff and failure leaves capacity', () => {
  const db = seed();
  issue(db, 'c2', { checks: true });
  const before = gap(db.jobs[2]);
  offerDecision(db, 'c2', 'Accepted', {}, 'Recruiter');
  expect(() => advance(db, 'c2', 'Hired')).toThrow();
  offerDecision(db, 'c2', 'Failed', { reason: 'Missing reference' }, 'TA Manager');
  expect(gap(db.jobs[2])).toBe(before);
  expect(db.candidates[2].stage).toBe('Rejected');
});
it('QA41: flags expiry on reload', () => {
  const db = seed();
  issue(db);
  db.candidates[2].offer.expires = date(-1);
  expect(upgrade(db).candidates[2].offer.state).toBe('Expired');
});
it('QA19–23/42/47: enforces ordered approvals, fills only one seat, stops the linked external path', () => {
  const db = seed();
  const m = applyMove(db, 'j0', 'p0', 'Growth');
  expect(() => reviewMove(db, m.id, 'CPO', 'release')).toThrow();
  reviewMove(db, m.id, 'Hiring Manager', 'receive');
  expect(m.state).toBe('Member confirmation');
  expect(()=>reviewMove(db,m.id,'CPO','policy')).toThrow();
  reviewMove(db,m.id,'Member','confirm');
  expect(m.state).toBe('Policy review');
  reviewMove(db,m.id,'CPO','policy');
  expect(gap(db.jobs[0])).toBe(2);
  expect(db.people[0].assignments[0].job).toBe('j0');
  // The seat went to an internal move: the applicant keeps their stage and loses the position.
  expect(db.candidates[0]).toMatchObject({ stage: 'Interview', detached: { reason: 'Position filled' } });
  expect(db.candidates[0].job).toBeUndefined();
  expect(db.candidates[6].stage).toBe('Attached');
  expect(() => reviewMove(db, m.id, 'Member', 'withdraw')).toThrow();
});
it('QA20: migrates a legacy PMO review transfer to pending CPO review', () => {
  const db = seed(),
    m = applyMove(db, 'j0', 'p0', 'Growth');
  m.state = 'PMO review';
  upgrade(db);
  expect(m.state).toBe('Policy review');
  expect(db.moves.some((x) => x.state === 'PMO review')).toBe(false);
});
it('QA21: refuses override for simultaneous assignments', () => {
  const db = seed();
  book(db, 'p0', { project: 'Other', start: date(), pct: 50 });
  db.people[0].assignments[0].managerId='hiring_manager';
  const m = applyMove(db, 'j0', 'p0', 'Growth');
  expect(() => reviewMove(db, m.id, 'Hiring Manager', 'receive')).toThrow();
  expect(()=>reviewMove(db, m.id, 'Hiring Manager', 'receive', 'Approved overtime', true)).toThrow('Capacity');
  expect(m.state).toBe('Receiving review');
});
it('QA13/14/39/50: immutable panel reviews gate the offer', () => {
  const db = seed(),
    c = db.candidates[0];
  c.panel.push({ user_id: 'p1' });
  c.meeting = `${date(-1)}T09:00`;
  const v = {
    rating: 4,
    result: 'pass',
    recommendation: 'Hire',
    transcript: 'Text',
    scores: [{ criterion: 'Go', rating: 4, evidence: 'Reviewed' }],
  };
  c.criteria = ['Go'];
  scoreRound(c, 'p0', v);
  v.scores[0].rating = 1;
  expect(c.cards.p0.scores[0].rating).toBe(4);
  expect(() => submitRound(c)).toThrow();
  expect(() => advance(db, c.id, 'Offer')).toThrow();
  scoreRound(c, 'p1', v);
  submitRound(c);
  advance(db, c.id, 'Offer');
  expect(c.stage).toBe('Offer');
});
it('QA33: cancellation frees the applications from the position and keeps their stage', () => {
  const db = seed();
  closeJob(db, 'j0', 'Cancelled', 'Lost project');
  expect(db.jobs[0].gate).toBe('Cancellation Pending');
  finalizeCancellation(db,'j0','CPO',date());
  expect(db.candidates[0]).toMatchObject({ stage: 'Interview', detached: { reason: 'Lost project' } });
  expect(db.candidates.some((c) => c.job === 'j0')).toBe(false);
  advance(db, 'c6', 'Screening');
  expect(db.candidates[6].stage).toBe('Screening');
});
it('QA5/35: extracts reviewable labeled CV data', () => {
  expect(
    parseResume('Họ tên: Nguyễn Hà\nEmail: ha@example.test\nKỹ năng: Java, SQL\nCấp bậc: Senior'),
  ).toMatchObject({
    name: 'Nguyễn Hà',
    email: 'ha@example.test',
    skills: 'Java, SQL',
    seniority: 'Senior',
  });
});
it('QA55: access expires when revoked', () => {
  const db = seed();
  db.grants = { AVIA: 'Granted' };
  expect(scoped(db, 'Hiring Manager').jobs.some((j) => j.client === 'AVIA')).toBe(true);
  db.grants.AVIA = 'Revoked';
  expect(scoped(db, 'Hiring Manager').jobs.some((j) => j.client === 'AVIA')).toBe(false);
});
it('QA26/44: counts real stage entries and source spend', () => {
  const db = seed();
  issue(db);
  offerDecision(db, 'c2', 'Accepted', {}, 'TA Manager');
  const c = db.candidates[2];
  c.cost = 200;
  const result = metrics([c], db.jobs);
  expect(result.hires).toBe(1);
  expect(result.sources[0].spend).toBe(200);
  expect(result.funnel[0].entered).toBe(1);
});
it.each([
  ['en', 'Follow', 'Following', 'Motivation', 'Apply internally', 'Receiving review'],
  ['vi', 'Theo dõi', 'Đang theo dõi', 'Lý do ứng tuyển', 'Ứng tuyển nội bộ', 'Chờ quản lý bên nhận'],
])('TC2 QA4: member can follow and apply without redundant summaries (%s)', async (
  lang, follow, following, motivation, apply, status,
) => {
  history.replaceState({}, '', '/mobility?role=member&lang=' + lang);
  const { container } = render(React.createElement(App));
  const checkCards = () => {
    const cards = container.querySelectorAll('main article');
    expect(cards.length).toBeGreaterThan(1);
    for (const card of cards) {
      expect(card.textContent).not.toMatch(/Required by|Cần trước ngày|(?:Matches|Phù hợp) \d+\/\d+|\d+\/\d+ (?:Skills|Kỹ năng)/);
    }
  };
  checkCards();
  const first = screen.getAllByRole('button', { name: follow })[0];
  expect(first.closest('article').textContent).toContain('Platform Engineer');
  await userEvent.click(first);
  expect(screen.getByRole('button', { name: following })).toBeTruthy();
  await userEvent.type(screen.getAllByLabelText(motivation)[0], 'Growth');
  await userEvent.click(screen.getAllByRole('button', { name: apply })[0]);
  const request = screen.getByText(status).closest('article');
  expect(request.textContent).toContain('Growth');
  expect(request.querySelector('time')).toBeTruthy();
  checkCards();
});
it('QA3: switching board and list keeps a position query', async () => {
  history.replaceState({}, '', '/positions?q=Aeris');
  render(React.createElement(App));
  await userEvent.click(screen.getByRole('button', { name: 'Board' }));
  expect(screen.getByText('Platform Engineer')).toBeTruthy();
  expect(screen.queryByText('Product Designer')).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'List' }));
  expect(screen.getByDisplayValue('Aeris')).toBeTruthy();
});
it('QA10/11: onsite booking advances screening without online URL', async () => {
  history.replaceState({}, '', '/interviews?modal=schedule&id=c1');
  render(React.createElement(App));
  await userEvent.selectOptions(screen.getByLabelText('Meeting platform'), 'onsite');
  await userEvent.type(screen.getByLabelText('Location'), 'Hanoi 4B');
  await userEvent.click(screen.getByRole('button', { name: 'Save sample interview' }));
  expect(screen.queryByLabelText('Room link')).toBeNull();
  expect(screen.getAllByText(/Hanoi 4B/).length).toBeGreaterThan(0);
  expect(JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2')).candidates[1].stage).toBe(
    'Interview',
  );
});
it('QA28: manager cannot read private application details', () => {
  const db = seed();
  db.candidates[0].email = 'private@example.test';
  localStorage.setItem('seta-workforce-sandbox-v2', JSON.stringify(db));
  history.replaceState({}, '', '/candidates?role=hiring_manager&modal=candidate&id=c0');
  render(React.createElement(App));
  expect(screen.queryByText(/private@example/)).toBeNull();
  expect(screen.getByText('Restricted contact and compensation')).toBeTruthy();
});
it('QA24: overdue demand has an actionable alert', () => {
  const db = seed();
  db.jobs[0].due = date(-1);
  localStorage.setItem('seta-workforce-sandbox-v2', JSON.stringify(db));
  history.replaceState({}, '', '/attention?role=cpo');
  render(React.createElement(App));
  expect(screen.getByRole('button', { name: /Overdue.*Platform Engineer/ })).toBeTruthy();
});
it('QA40: decline closes only that application and blocks a new offer on it', () => {
  const db = seed();
  issue(db);
  const n = gap(db.jobs[2]);
  offerDecision(db, 'c2', 'Declined', {}, 'Recruiter');
  expect(gap(db.jobs[2])).toBe(n);
  expect(db.candidates[2].stage).toBe('OfferDeclined');
  expect(()=>issue(db)).toThrow();
});
it('QA42: withdrawing an internal bid prevents further approval', () => {
  const db = seed(),
    m = applyMove(db, 'j0', 'p0', 'Growth');
  reviewMove(db, m.id, 'Member', 'withdraw');
  expect(() => reviewMove(db, m.id, 'Hiring Manager', 'release')).toThrow();
  expect(db.people[0].assignments.length).toBe(0);
});
it('QA6/7: rejecting an applicant closes active interview rooms and freezes the profile', () => {
  const db = seed();
  advance(db, 'c0', 'Rejected');
  expect(db.candidates[0].status).toBe('Cancelled');
  expect(() => advance(db, 'c0', 'Offer')).toThrow();
});
it('QA23: releasing a placement permits filling its seat again', () => {
  const db = seed();
  const allocation = book(db, 'p0', { job: 'j0', pct: 100, start: db.jobs[0].due });
  release(db, 'p0', allocation);
  expect(() => book(db, 'p0', { job: 'j0', pct: 100, start: db.jobs[0].due })).not.toThrow();
});
it('QA5/35/36: review a local CV before saving and open it from the same candidate', async () => {
  history.replaceState({}, '', '/candidates?modal=add&lang=en');
  render(React.createElement(App));
  await startCandidate();
  const f = new File(
    ['Name: Demo CV\nLevel: Senior\nEmail: demo@example.test\nSkills: Go, AWS'],
    'demo.txt',
    {
      type: 'text/plain',
    },
  );
  await userEvent.upload(screen.getByLabelText('CV'), f);
  expect(await screen.findByDisplayValue('Demo CV')).toBeTruthy();
  expect(localStorage.getItem('seta-workforce-sandbox-v2')).toBeNull();
  await userEvent.click(screen.getByRole('tab', { name: 'Attach JD' }));
  await userEvent.click(screen.getByLabelText('Platform Engineer Aeris'));
  await userEvent.click(screen.getByRole('button', { name: 'Add to pipeline' }));
  await userEvent.click(screen.getByRole('tab', { name: 'Information' }));
  expect(screen.getByRole('link', { name: 'CV (demo.txt)' })).toBeTruthy();
});
it('QA49: change a scorecard plan without altering already booked rounds', async () => {
  history.replaceState({}, '', '/positions?modal=job&id=j0&lang=en');
  render(React.createElement(App));
  await userEvent.click(screen.getByRole('tab', { name: 'Manage' }));
  const input = screen.getByLabelText('Scoring criteria');
  await userEvent.clear(input);
  await userEvent.type(input, 'Go, Design');
  await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
  const db = JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2'));
  expect(db.jobs[0].cardVersion).toBe(1);
  for(const actor of ['hiring_manager','ta_manager']) {
    const before=structuredClone(db), access=accessForJD(before,actor);
    reviewContent(db,db.jobs[0],access,'Reviewed',true);
    checkJD(before,db,access);
  }
  expect(db.jobs[0].cardVersion).toBe(2);
  expect(db.candidates[0].criteria).toEqual(['AWS', 'Kubernetes', 'Go']);
});
it('QA27/48/54: retrospective and risk metrics use actual decisions', () => {
  const db = seed(),
    j = db.jobs[0];
  closeJob(db, j.id, 'Cancelled', 'Budget');
  finalizeCancellation(db,j.id,'CPO',date());
  db.candidates[0].tags = ['Timing'];
  db.candidates[0].status = 'Completed';
  db.candidates[0].result = 'pass';
  const r = metrics(db.candidates, db.jobs);
  expect(r.rounds).toContainEqual({ name: 'Technical', total: 1, pass: 1 });
  expect(r.reasons[0]).toEqual(['Timing', 1]);
});
it('QA9/37: creates a fresh application for a rejected candidate, preserving the old profile', async () => {
  history.replaceState({}, '', '/candidates?stage=Rejected&modal=candidate&id=c14&lang=en');
  render(React.createElement(App));
  await userEvent.click(screen.getByText('Find another role'));
  await userEvent.click(screen.getByRole('button', { name: 'Create application' }));
  const db = JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2'));
  expect(db.candidates[14].stage).toBe('Rejected');
  expect(db.candidates.at(-1)).toMatchObject({ stage: 'Attached', name: db.candidates[14].name });
});

it('reads DOCX text locally without a connected service', async () => {
  const { resumeText } = await import('./v2/insights.js');
  const bytes = Uint8Array.from(
    atob(
      'UEsDBBQAAAAIADBgkF2hoQf1eAAAAJ0AAAARAAAAd29yZC9kb2N1bWVudC54bWxFzjEOwjAMBdCrVD0ArhgYopCJA3CFkJi2Um1HdlDg9jRlYHlftvUl++aypBch1+FNG5tr13GptTgASwtStJMU5P32FKVY91FnaKK5qCQ0W3mmDc7TdAGKK4/BN/eQ/OlZOtqp4YYkwx3VhD30RVcPy+GvBP+HwhdQSwECFAMUAAAACAAwYJBdoaEH9XgAAACdAAAAEQAAAAAAAAAAAAAAgAEAAAAAd29yZC9kb2N1bWVudC54bWxQSwUGAAAAAAEAAQA/AAAApwAAAAAA',
    ),
    (ch) => ch.charCodeAt(0),
  );
  expect(await resumeText(new File([bytes], 'sample.docx'))).toContain('Demo Person');
});
it('QA32: imports staffing line skills without treating person-months as headcount', async () => {
  const { fromStaffingPlan } = await import('./v2/operations.js');
  const line = {
    role: 'Data Engineer',
    line_id: 'project-line',
    version: 3,
    effort_mm: '12',
    skills: [{ skill_id: 's1', skill_name: 'SQL', min_level: 4 }],
  };
  expect(fromStaffingPlan(line, [], [{ id: 's1' }])).toEqual({
    title: 'Data Engineer',
    reference: 'PM/project-line/v3',
    skills: line.skills,
  });
  expect(() => fromStaffingPlan(line, [{ note: 'PM/project-line/v3' }], [{ id: 's1' }])).toThrow();
  expect(() => fromStaffingPlan(line, [], [])).toThrow();
});
it('QA49: a fractional allocation leaves a partial vacancy until fully staffed', () => {
  const db = seed(),
    j = db.jobs[0];
  j.qty = j.filled + 1;
  const id = book(db, 'p0', { job: 'j0', start: j.due, pct: 50 });
  expect(gap(j)).toBe(0.5);
  expect(db.candidates[0].stage).toBe('Interview');
  release(db, 'p0', id);
  expect(gap(j)).toBe(1);
  expect(db.candidates[0].stage).toBe('Interview');
});
it('QA39: scoring a round and confirming Hire enables the offer transition', async () => {
  history.replaceState({}, '', '/interviews?modal=interview&id=c0&appointment=c0&lang=en');
  render(React.createElement(App));
  // The interviewer's own scorecard is already open, with a labelled 1 to 5 scale.
  for (const key of ['AWS', 'Kubernetes', 'Go', 'Overall rating'])
    await userEvent.selectOptions(screen.getByLabelText(key), '4');
  for (const field of screen.getAllByLabelText('Evidence'))
    await userEvent.type(field, 'Project review');
  await userEvent.selectOptions(screen.getByLabelText('Result'), 'pass');
  await userEvent.selectOptions(screen.getByLabelText('Recommendation'), 'Hire');
  await userEvent.click(screen.getByRole('button', { name: 'Submit scorecard' }));
  await userEvent.click(screen.getByRole('button', { name: 'Complete round' }));
  await userEvent.click(screen.getByRole('button', { name: 'View profile' }));
  await userEvent.click(screen.getByRole('button', { name: 'Move to Offer' }));
  expect(screen.getByText('HM approval required.')).toBeTruthy();
  const db = JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2'));
  decideInterview(db.candidates[0],db.jobs[0],'hiring_manager','Hire','Ready');
  localStorage.setItem('seta-workforce-sandbox-v2',JSON.stringify(db));
  cleanup();
  history.replaceState({}, '', '/candidates?role=ta_manager&modal=candidate&id=c0&lang=en');
  render(<App />);
  await userEvent.click(screen.getByRole('button', { name: 'Move to Offer' }));
  expect(JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2')).candidates[0].stage).toBe(
    'Interview',
  );
  await userEvent.type(screen.getByLabelText('Proposed salary / month (USD)'), '1500');
  await userEvent.click(screen.getByRole('button', { name: 'Submit offer for approval' }));
  expect(JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2')).candidates[0]).toMatchObject({
    stage: 'Offer',
    job: 'j0',
    offer: { salary: 1500 },
  });
});
it('QA19/20: bench transfer needs employee consent after receipt', async () => {
  const db = seed();
  applyMove(db, 'j0', 'p0', 'Growth');
  localStorage.setItem('seta-workforce-sandbox-v2', JSON.stringify(db));
  history.replaceState({}, '', '/mobility?role=hiring_manager&lang=en');
  render(React.createElement(App));
  const click = (name) => userEvent.click(screen.getByRole('button', { name }));
  expect(screen.queryByRole('button',{name:'Approve release'})).toBeNull();
  await click('Approve receipt');
  const state = JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2'));
  expect(state.moves[0].state).toBe('Member confirmation');
  expect(state.jobs[0].filled).toBe(2);
  expect(state.log[0].role).toBe('Hiring Manager');
  expect(JSON.stringify(state)).not.toContain('PMO');
});
it('QA10/19: books an internal applicant, blocks self interview and hides panel scores from the applicant', async () => {
  const db = seed(),
    m = applyMove(db, 'j0', 'p0', 'Growth');
  localStorage.setItem('seta-workforce-sandbox-v2', JSON.stringify(db));
  history.replaceState({}, '', '/mobility?role=ta_manager&lang=en');
  const app = render(React.createElement(App));
  await userEvent.click(screen.getByRole('button', { name: 'Schedule interview' }));
  expect(screen.queryByRole('button', { name: 'Quang Le ×' })).toBeNull();
  await userEvent.type(screen.getByLabelText('Interview panel'), 'Tuan Vu');
  await userEvent.click(screen.getByRole('button', { name: 'Save sample interview' }));
  const data = JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2'));
  expect(data.moves[0].meeting).toBeTruthy();
  expect(data.candidates).toHaveLength(db.candidates.length);
  app.unmount();
  history.replaceState(
    {},
    '',
    `/interviews?role=member&modal=interview&id=${m.id}&appointment=${m.id}`,
  );
  render(React.createElement(App));
  expect(screen.getByLabelText('Room link')).toBeTruthy();
  expect(screen.queryByLabelText('Panel feedback')).toBeNull();
  reviewMove(data, m.id, 'Member', 'withdraw');
  expect(data.moves[0].status).toBe('Cancelled');
});
it('Member proposals never change verified matching levels until a reviewer confirms', async () => {
  history.replaceState({}, '', '/skills?role=member&modal=worker&id=p0&lang=en');
  const view = render(React.createElement(App));
  expect(screen.queryByRole('button', { name: 'Update skills' })).toBeNull();
  await userEvent.type(screen.getByLabelText('Additional skill'), 'Rust');
  await userEvent.selectOptions(screen.getByLabelText('Additional skill level'), '3');
  await userEvent.selectOptions(screen.getByLabelText('AWS'), '1');
  await userEvent.type(screen.getByLabelText('Evidence'), 'Demo certification');
  await userEvent.click(screen.getByRole('button', { name: 'Save assessment' }));
  const read = () => JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2')).people[0];
  expect(read().levels.AWS).toBe(4);
  view.unmount();
  history.replaceState({}, '', '/skills?role=hiring_manager&modal=worker&id=p0&lang=en');
  render(React.createElement(App));
  await userEvent.click(screen.getByRole('button', { name: 'Verify skills' }));
  expect(read()).toMatchObject({ id: 'p0', levels: { AWS: 1, Rust: 3 }, verified: 'Hiring Manager' });
});

it('QA49: removing either half of a shared seat reopens it and permits a replacement', () => {
  const db = seed(),
    j = db.jobs[0];
  j.qty = j.filled + 1;
  const add = () => book(db, 'p0', { job: j.id, start: j.due, pct: 50 });
  const first = add();
  add();
  expect(j.taken).toHaveLength(1);
  release(db, 'p0', first);
  expect(j.taken).toHaveLength(0);
  add();
  expect(gap(j)).toBe(0);
  expect(j.taken).toEqual([1]);
});
it('QA26: a booking which skips screening must not count as a screening', () => {
  const result = metrics(
    [{ stage: 'Interview', history: [{ stage: 'Attached' }, { stage: 'Interview' }] }],
    [],
  );
  expect(result.funnel.map((s) => s.entered)).toEqual([1, 0, 1, 0, 0]);
});

it('QA23/49: closing one vacancy preserves sibling paths and reopening respects the budget', async () => {
  const { resizeOpenings, freeSeat } = await import('./v2/model.js');
  const db = seed(),
    j = db.jobs[0],
    q = j.qty,
    m = applyMove(db, j.id, 'p0', 'Growth');
  expect(gap(j)).toBeGreaterThan(1);
  expect(() => resizeOpenings(db, j.id, q + 1)).toThrow();
  expect(() => resizeOpenings(db, j.id, q - 1)).toThrow();
  resizeOpenings(db, j.id, q - 1, 1, 'Budget');
  expect(m.state).toBe('Cancelled');
  expect(freeSeat(j)).toBe(2);
  expect(db.candidates.find((c) => c.job === j.id && c.seat === 2).stage).not.toBe('Rejected');
  resizeOpenings(db, j.id, q);
  expect(freeSeat(j)).toBe(1);
});
it('QA20: each endorsement captures available capacity at the proposed start date', () => {
  const db = seed(),
    m = applyMove(db, 'j0', 'p0', 'Growth');
  reviewMove(db,m.id,'Hiring Manager','receive');
  expect(m.history.at(-1).available).toBe(100);
});

it('QA1/49: recruiter submits a specific backfill, CPO sets a headcount ceiling', async () => {
  history.replaceState({}, '', '/positions?role=recruiter&lang=en');
  render(React.createElement(App));
  const click = (name) => userEvent.click(screen.getByRole('button', { name }));
  await click('New staffing request');
  await userEvent.selectOptions(screen.getByLabelText('Hiring type'), 'backfill');
  await userEvent.selectOptions(screen.getByLabelText('Seniority'), 'Senior');
  for (const [k, v] of [
    ['Position title', 'UX researcher'],
    ['Required skills, separated by commas', 'Figma'],

    ['Vacant position ID', 'HEAD-28'],
    ['Responsibilities', 'Interview users'],
  ])
    await userEvent.type(screen.getByLabelText(k), v);
  await userEvent.selectOptions(screen.getByLabelText('Work location'), 'Hà Nội');
  await userEvent.selectOptions(screen.getByLabelText('Project'), 'AVIA');
  await userEvent.click(screen.getByRole('tab', { name: /Matching people/ }));
  await click('Send to hiring manager');
  const read = () => JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2')).jobs.at(-1);
  expect(read()).toMatchObject({
    gate: 'Hiring Manager',
    submittedBy: 'recruiter',
    requesterId: 'hiring_manager',
    owner: 'Linh Pham',
    grade: 'Senior',
    vacancy: 'HEAD-28',
    responsibilities: 'Interview users',
  });
  await click('Close');
  await userEvent.selectOptions(screen.getByLabelText('Test role'), 'hiring_manager');
  await click('Notifications');
  await click(/Confirm hiring request.*UX researcher/);
  await click('Confirm hiring request');
  expect(read().hmConfirmed).toBe(true);
  await userEvent.selectOptions(screen.getByLabelText('Test role'), 'ta_manager');
  await click('Notifications');
  await click(/Review staffing request.*UX researcher/);
  await userEvent.click(screen.getByLabelText('I reviewed internal availability'));
  expect(screen.getByRole('button',{name:'Selected Linh Pham'})).toBeTruthy();
  const reason = screen.getByLabelText('Reason');
  if (reason) await userEvent.type(reason, 'Client requires bilingual support');
  await userEvent.type(screen.getByLabelText('Proposed salary – min (USD)'), '1800');
  await userEvent.type(screen.getByLabelText('Proposed salary – max (USD)'), '2200');
  await click('Send to CPO');
  await userEvent.selectOptions(screen.getByLabelText('Test role'), 'cpo');
  await click(/^Approvals \d/);
  await click(/UX researcher/);
  await userEvent.click(screen.getByRole('tab',{name:'Decision'}));
  expect(screen.getByLabelText('Approved headcount').value).toBe('1');
  expect(screen.queryByLabelText('Budget source')).toBeNull();
  await userEvent.clear(screen.getByLabelText(/^Maximum offer salary/));
  await userEvent.type(screen.getByLabelText(/^Maximum offer salary/), '2250');
  expect(screen.getAllByText('$2,700')[0]).toBeTruthy();
  await userEvent.type(screen.getByLabelText(/^Client rate/), '3000');
  await userEvent.type(document.querySelector('[name=cpoNote]'), 'Strategic project');
  await click('Send to CEO');
  expect(read().gate).toBe('CEO');
});
it('QA5: extracts selectable PDF text locally', async () => {
  const { resumeText } = await import('./v2/insights.js');
  const stream = 'BT /F1 12 Tf 40 90 Td (Name: Demo PDF) Tj ET';
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Count 1 /Kids [3 0 R] >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 300] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  ];
  let pdf = '%PDF-1.4\n',
    xref = 'xref\n0 6\n0000000000 65535 f \n';
  objs.forEach((o, i) => {
    xref += `${String(pdf.length).padStart(10, '0')} 00000 n \n`;
    pdf += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  pdf += `${xref}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${pdf.length}\n%%EOF`;
  expect(parseResume(await resumeText(new File([pdf], 'demo.pdf'))).name).toBe('Demo PDF');
});

it('QA47: records title and grade on the effective date and retains movement history on release', () => {
  const db = seed(),
    j = db.jobs[0],
    p = db.people[0];
  j.grade = 'L4';
  p.grade = 'L3';
  j.due = date();
  const m = applyMove(db, j.id, p.id, 'Growth');
  reviewMove(db, m.id, 'Hiring Manager', 'receive');
  expect(m.state).toBe('Member confirmation');
  expect(()=>reviewMove(db,m.id,'CPO','policy')).toThrow();
  reviewMove(db,m.id,'Member','confirm');
  expect(m.state).toBe('Policy review');
  reviewMove(db,m.id,'CPO','policy');
  expect(p.grade).toBe('L4');
  release(db, p.id, m.assignment);
  expect(p.movements[0]).toMatchObject({ fromGrade: 'L3', grade: 'L4', released: date() });
});

it('Dev CV: phone-only, linked location, source attribution and consent before the CV', async () => {
  history.replaceState({}, '', '/candidates?modal=add&lang=en&role=recruiter');
  render(React.createElement(App));
  const field = (k) => screen.getByLabelText(k);
  expect(screen.getByRole('tab', { name: 'CV' }).disabled).toBe(true);
  await userEvent.click(field('New candidate'));
  expect(screen.getByRole('tab', { name: 'CV' }).disabled).toBe(true);
  await userEvent.selectOptions(field('Source'), 'Facebook');
  await startCandidate();
  await userEvent.upload(
    field('CV'),
    new File(
      ['Name: Avery Demo\nPhone: 0901234567\nLevel: Senior\nSkills: SQL\nLanguages: English'],
      'sample.txt',
      { type: 'text/plain' },
    ),
  );
  await screen.findByDisplayValue('Avery Demo');
  expect(field('Email').className).toContain('aiUnsure');
  await userEvent.selectOptions(field('Province or city'), 'Đà Nẵng');
  await userEvent.type(field('Years of experience'), '6');
  await userEvent.click(screen.getByRole('tab', { name: 'Additional details' }));
  await userEvent.type(field('Expected salary'), '3000 USD');
  await userEvent.click(screen.getByRole('tab', { name: 'Attach JD' }));
  await userEvent.click(field('Platform Engineer Aeris'));
  await userEvent.click(screen.getByRole('button', { name: 'Add to pipeline' }));
  expect(screen.queryByRole('alert')).toBeNull();
  const db = JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2')),
    c = db.candidates.at(-1);
  expect(c).toMatchObject({
    region: 'Central',
    languages: 'English',
    owner: 'Linh Pham',
    source: 'Facebook',
    origin: 'New candidate',
    consent: 'Granted',
    expected: '3000 USD',
    stage: 'Attached',
  });
  expect(c.fit).toMatchObject({ job: 'j0',weightVersion:1 });
  expect(c.fit.coverage).toBeLessThan(100);
});
it('Dev JD: import into a reviewable request, keep AM, priority, benefits and location', async () => {
  history.replaceState({}, '', '/demand?modal=create&lang=en');
  render(React.createElement(App));
  await userEvent.upload(
    screen.getByLabelText('Import JD'),
    new File(
      [
        'Vị trí cần tuyển: Test engineer\nDự án: Aeris\nKỹ năng: QA, SQL\nLợi ích: Insurance\nYêu cầu công việc: SQL\nMô tả công việc: Product QA',
      ],
      'jd.txt',
      { type: 'text/plain' },
    ),
  );
  await screen.findByDisplayValue('Test engineer');
  expect(localStorage.getItem('seta-workforce-sandbox-v2')).toBeNull();
  await userEvent.selectOptions(screen.getByLabelText('Priority'), 'High');
  await userEvent.selectOptions(screen.getByLabelText('Work location'), 'Hà Nội');
  await userEvent.click(screen.getByRole('tab', { name: /Matching people/ }));
  await userEvent.click(screen.getByRole('button', { name: 'Send to hiring manager' }));
  expect(JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2')).jobs.at(-1)).toMatchObject({
    region: 'North',
    priority: 'High',
    benefits: 'Insurance',
    requirements: 'SQL',
    client: 'Aeris',
    am: expect.any(String),
  });
});
it('Dev plan: create Vietnamese before English, check dates and control internal visibility', async () => {
  history.replaceState({}, '', '/positions?modal=job&id=j0&lang=en');
  render(React.createElement(App));
  await userEvent.click(screen.getByRole('tab', { name: 'Manage' }));
  await userEvent.click(screen.getByText('Recruitment plan'));
  for (const [k, v] of [
    ['Department', 'IT'],
    ['Monthly salary (USD)', '2100'],
    ['Work schedule', 'Mon to Fri'],

    ['About the role', 'QA'],
    ['Requirements', 'SQL'],
    ['Benefits', 'Insurance'],
  ])
    await userEvent.type(screen.getAllByLabelText(k)[0], v);
  await userEvent.selectOptions(screen.getByLabelText('Work location'), 'Hà Nội');
  await userEvent.selectOptions(screen.getByLabelText('Visibility'), 'INTERNAL');
  await userEvent.selectOptions(screen.getAllByLabelText('Seniority')[0], 'Senior');
  await userEvent.click(screen.getByRole('button', { name: 'Save plan' }));
  expect(
    JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2')).jobs[0].plans.vi.visibility,
  ).toBe('INTERNAL');
});

it('Dev interview: saves the contact and invitation settings, reserves the onsite room', async () => {
  history.replaceState({}, '', '/interviews?modal=schedule&id=c1&lang=en');
  render(React.createElement(App));
  await userEvent.selectOptions(screen.getByLabelText('Meeting platform'), 'onsite');
  await userEvent.type(screen.getByLabelText('Location'), 'A4');
  await userEvent.click(screen.getByLabelText('Reserve room'));
  await userEvent.type(screen.getByLabelText('Email message'), 'Reception');
  await userEvent.click(screen.getByLabelText('Candidate survey'));
  await userEvent.click(screen.getByRole('button', { name: 'Save sample interview' }));
  const x = JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2')).candidates[1];
  expect(x.invitation).toMatchObject({
    contact: 'Mai Tran',
    message: 'Reception',
    reserve: true,
    survey: true,
  });
});
it('Dev CV: detect duplicate phone across formats and refuse consent bypass', async () => {
  const { samePerson } = await import('./v2/model.js');
  expect(samePerson({ phone: '090 123 4567' }, { phone: '+84 901234567' })).toBe(true);
  const db = seed(),
    x = db.candidates[1];
  x.consent = 'Pending';
  expect(() => advance(db, x.id, 'Interview')).toThrow();
});
it('Dev offer: includes the approved work terms on the versioned letter', () => {
  const db = seed();
  issue(db, 'c2', { contract: '12 months', benefits: 'Lunch', location: 'HQ' });
  expect(db.candidates[2].offer.letter).toContain('Lunch');
});

it('Dev setup: admin creates sample recruiter and source reused on the CV form', async () => {
  history.replaceState({}, '', '/settings?role=super_admin&lang=en');
  const view = render(React.createElement(App));
  const click = (name) => userEvent.click(screen.getByRole('button', { name }));
  await userEvent.click(screen.getByText('Add user'));
  await userEvent.type(screen.getByLabelText('SSO email'), 'sample@example.test');
  await userEvent.type(screen.getByLabelText('Full name'), 'Test HR');
  await userEvent.click(screen.getByLabelText('Recruiter'));
  await click('Save user');
  await userEvent.click(screen.getByRole('tab', { name: 'Catalogues' }));
  await userEvent.click(screen.getByText('Add catalog value'));
  await userEvent.type(screen.getByLabelText('Value name'), 'Career Day');
  await click('Save value');
  view.unmount();
  history.replaceState({}, '', '/candidates?role=ta_manager&lang=en&modal=add');
  render(React.createElement(App));
  expect(
    Array.from(screen.getByLabelText('Source').options).some((o) => o.value === 'Career Day'),
  ).toBe(true);
  expect(
    Array.from(screen.getByLabelText('Sourced by').options).some((o) => o.value === 'Test HR'),
  ).toBe(true);
});
it('Dev interview: reserved rooms block unrelated interviews with a different panel', async () => {
  const db = seed(),
    m = db.candidates[3];
  m.meeting = `${date(1)}T09:00`;
  m.invitation = { reserve: true };
  m.location = 'HQ';
  m.provider = 'onsite';
  m.panel = [{ user_id: 'p2', display_name: 'My Nguyen' }];
  localStorage.setItem('seta-workforce-sandbox-v2', JSON.stringify(db));
  history.replaceState({}, '', '/interviews?modal=schedule&id=c1&lang=en');
  render(React.createElement(App));
  await userEvent.selectOptions(screen.getByLabelText('Meeting platform'), 'onsite');
  await userEvent.type(screen.getByLabelText('Location'), 'hq');
  await userEvent.click(screen.getByLabelText('Reserve room'));
  expect(screen.getByRole('button', { name: 'Save sample interview' }).disabled).toBe(true);
});

it('Dev onboarding: tracks pending equipment after arrival', () => {
  const db = seed();
  issue(db, 'c2', { expires: date(), start: date() });
  offerDecision(db, 'c2', 'Accepted', {}, 'TA Manager');
  const basics = { documents: true, equipment: true, access: true };
  finishOnboarding(db,'c2',{...basics,equipment:false});
  expect(db.candidates[2].onboarding.pendingTasks.map(x=>x.task)).toContain('equipment');
  expect(db.candidates[2].onboarding.status).toBe('Completed');
});
it('Dev CV: distinguish finder KPI from the handling recruiter', () => {
  const db = seed(),
    c = { ...db.candidates[0], finder: 'Origin', owner: 'Handler' };
  const report = metrics([c], db.jobs);
  expect(report.finders[0].name).toBe('Origin');
  expect(report.owners[0].name).toBe('Handler');
});

it('Dev CV: replacing a file clears extracted contacts from the previous applicant', async () => {
  history.replaceState({}, '', '/candidates?modal=add&lang=en');
  render(React.createElement(App));
  await startCandidate();
  const upload = (name, txt) =>
    userEvent.upload(screen.getByLabelText('CV'), new File([txt], name, { type: 'text/plain' }));
  await upload('a.txt', 'Name: First person\nEmail: first@example.test\nPhone: 0123456789');
  await screen.findByDisplayValue('First person');
  await upload('b.txt', 'Name: Second person\nSkills: Go');
  await screen.findByDisplayValue('Second person');
  expect(screen.getByLabelText('Email').value).toBe('');
  expect(screen.getByLabelText('Phone').value).toBe('');
});
