import {prepareInterview} from './offerFixture.js';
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
  profileFit, scoreFit,
  stuck,
} from './v2/candidateFlow.js';
import { talent, nearTalent } from './v2/decision.js';
import { App } from './v2/main.jsx';
import { advance, attachJob, canOffer, date, offerDecision, seed, startOffer } from './v2/model.js';

beforeEach(() => localStorage.clear());

it('scores only verified criteria with evidence and highlights missing data', () => {
  const j = { id: 'x', skills: ['Go', 'AWS'], grade: 'Senior', due: date(10) };
  const strong = scoreFit(
    { consent:'Granted', skills: ['Go', 'AWS'], seniority: 'Senior', available: date(5), cvText: 'Skills: Go, AWS\nLevel: Senior' },
    j,
  );
  expect(strong.score).toBe(100);
  expect(strong.low).toBe(false);
  expect(strong.items.find((x) => x.key === 'required')).toMatchObject({ state: 'match', quote: 'Skills: Go, AWS' });
  const weak = scoreFit({ consent:'Granted', skills: ['Go'], seniority: 'Junior' }, j);
  expect(weak.score).toBe(72.73);
  expect(weak.coverage).toBe(66.67);
  expect(weak.items.find((x) => x.key === 'required').state).toBe('unverified');
  expect(weak.gaps.length).toBeGreaterThan(0);
  expect(weak.gaps.length).toBeLessThanOrEqual(3);
  expect(weak.questions.length).toBeLessThanOrEqual(3);
});
it('keeps salary out of the score and warns separately above the salary ceiling', () => {
  const j = { id: 'x', skills: ['Go'], budget: 2000 };
  const a = scoreFit({ consent:'Granted', skills: ['Go'], expected: '1500' }, j),
    b = scoreFit({ consent:'Granted', skills: ['Go'], expected: '9000' }, j);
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
  const db = seed();
  const j = { monthly: 4000, budget: 2000 };
  expect(offerRoute(db, j, 2000).route).toBe('cpo');
  expect(offerRoute(db, j, 2300)).toMatchObject({ route: 'cpo', margin: 31 });
  expect(offerRoute(db, j, 2500)).toMatchObject({ route: 'cpo', margin: 25 });
  expect(offerRoute(db, { budget: 2000 }, 2500).route).toBe('blocked');
});
it('sends an offer within the approved salary with CPO, and requires CEO below 30% margin', () => {
  const db = seed(),
    c = db.candidates[2];
  offerDecision(db, c.id, 'Draft', { salary: 2100, start: date(7), expires: date(3) }, 'TA Manager');
  expect(c.offer).toMatchObject({ state: 'Draft', route: 'cpo' });
  offerDecision(db,c.id,'Approved',{},'CPO');
  offerDecision(db, c.id, 'Sent', prepareInterview(db,c.id), 'Recruiter');
  offerDecision(db, c.id, 'Counter', { reason: 'More' }, 'Recruiter');
  offerDecision(db, c.id, 'Draft', { salary: 2300, start: date(7), expires: date(3),reason:'Counter' }, 'TA Manager');
  expect(c.offer).toMatchObject({ state: 'Draft', route: 'cpo' });
  offerDecision(db, c.id, 'Approved', {}, 'CPO');
  expect(c.offer.route).toBe('ceo');offerDecision(db,c.id,'Approved',{reason:'Exception'},'CEO');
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
it('lets an application move before the position is approved and stops it at the offer', () => {
  const db = seed(),
    j = db.jobs.find((x) => x.gate !== 'Approved');
  db.candidates.push({
    id: 'n1', name: 'N', job: j.id, stage: 'Attached', consent: 'Granted', events: [], skills: [],
    meeting: `${date(-1)}T10:00`, status: 'Completed', result: 'pass', recommendation: 'Hire',
    round: 'Technical', panel: [{ user_id: 'u' }], cards: { u: {} },
  });
  advance(db, 'n1', 'Screening');
  advance(db, 'n1', 'Interview');
  expect(() => advance(db, 'n1', 'Offer')).toThrow('Approved headcount already committed.');
});
it('needs no position until the offer, then needs the position and the amount', () => {
  const db = seed();
  db.candidates.push({
    id: 'n2', name: 'No Position', stage: 'Attached', consent: 'Granted', events: [], skills: ['Go'],
  });
  advance(db, 'n2', 'Screening');
  advance(db, 'n2', 'Interview');
  const c = db.candidates.at(-1);
  Object.assign(c, {
    meeting: `${date(-1)}T10:00`, status: 'Completed', result: 'pass', recommendation: 'Hire',
    round: 'Technical', panel: [{ user_id: 'u' }], cards: { u: {} },
  });
  expect(() => advance(db, 'n2', 'Offer')).toThrow('Choose a position before the offer.');
  const offer = { expires: date(3), start: date(7) };
  expect(() => startOffer(db, 'n2', { ...offer, job: 'j0' }, 'Recruiter')).toThrow('Enter the offer amount.');
  expect(() => startOffer(db, 'n2', { ...offer, salary: 1500 }, 'Recruiter')).toThrow(
    'Choose a position before the offer.',
  );
  expect(()=>startOffer(db,'n2',{ ...offer, job:'j0', salary:1500 },'TA Manager')).toThrow('HM approval required.');
  attachJob(db,'n2','j0');
  prepareInterview(db,'n2');
  startOffer(db, 'n2', { ...offer, job: 'j0', salary: 1500 }, 'TA Manager');
  expect(c).toMatchObject({ stage: 'Offer', job: 'j0', offer: { salary: 1500 } });
});
it('steps back one stage only with a reason', () => {
  const db = seed(),
    c = db.candidates.find((x) => x.stage === 'Screening');
  expect(() => advance(db, c.id, 'Attached')).toThrow('Enter a reason.');
  advance(db, c.id, 'Attached', { reason: 'Moved by mistake' });
  expect(c.stage).toBe('Attached');
  expect(c.history.at(-1)).toMatchObject({ stage: 'Attached', reason: 'Moved by mistake' });
  expect(() => advance(db, c.id, 'Interview')).toThrow();
});
it('holds the last seat for a sent offer', () => {
  const db = seed(),
    j = db.jobs[0];
  j.qty = j.filled + 1;
  const ready = {
    stage: 'Interview', consent: 'Granted', events: [], skills: [], meeting: `${date(-1)}T10:00`,
    status: 'Completed', result: 'pass', recommendation: 'Hire', round: 'Technical',
    panel: [{ user_id: 'u' }], cards: { u: {} },
  };
  db.candidates = [
    { ...structuredClone(ready), id: 'a', name: 'A' },
    { ...structuredClone(ready), id: 'b', name: 'B' },
  ];
  const offer = { job: j.id, salary: 1000, expires: date(3), start: date(7) };
  attachJob(db,'a',j.id);
  prepareInterview(db,'a');
  startOffer(db, 'a', offer, 'TA Manager');
  expect(canOffer(db, j, 'b')).toBe(true);
  db.candidates[0].offer.state = 'Sent';
  expect(() => startOffer(db, 'b', offer, 'Recruiter')).toThrow('Approved headcount already committed.');
});
it('changes the position on the same application and rescores the fit', () => {
  const db = seed(),
    c = db.candidates.find((x) => x.stage === 'Screening'),
    count = db.candidates.length;
  const other = db.jobs.find((j) => j.id !== c.job && j.gate === 'Approved');
  attachJob(db, c.id, other.id);
  expect(c).toMatchObject({ job: other.id, position: other.title, stage: 'Screening' });
  expect(db.candidates).toHaveLength(count);
  attachJob(db, c.id, null);
  expect(c.job).toBeUndefined();
});
it('pauses the person’s other applications from Offering through acceptance', () => {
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
  expect(twin.stage).toBe('Screening');
  c.offer={state:'Sent',expires:date(),start:date(),checks:true};
  offerDecision(db,c.id,'Accepted',{},'Recruiter');
  expect(twin).toMatchObject({ stage: 'Paused', pausedFrom: 'Screening', pausedBy: 'j0' });
  expect(() => advance(db, 'twin', 'Interview')).toThrow('Paused for another offer.');
});
it('rejects with a mandatory reason and destination, keeping personal data until deletion review', () => {
  const db = seed();
  expect(() => rejectTo(db, 'c0', '', 'Talent Pool')).toThrow();
  expect(() => rejectTo(db, 'c0', 'Level', 'Nowhere')).toThrow();
  const before = db.candidates.length;
  rejectTo(db, 'c0', 'Level', 'Contacted');
  const kept = db.candidates.at(-1);
  expect(db.candidates.length).toBe(before + 1);
  expect(kept).toMatchObject({ pool: true, origin: 'Contacted', retainUntil: date(183) });
  const name=db.candidates[1].name;
  expect(()=>rejectTo(db,'c1','No consent','Erase data')).toThrow();
  rejectTo(db,'c1','No consent','Close application');
  expect(db.candidates[1]).toMatchObject({name,stage:'Rejected'});
});
it('returns a declined offer to the passed interview stage without a position', () => {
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
  expect(c).toMatchObject({ stage: 'Interview', declined: true, detached: { reason: 'Salary' } });
  expect(c.job).toBeUndefined();
  expect(c.offer).toBeUndefined();
  expect(db.candidates.find((x) => x.id === 'sib').stage).toBe('Screening');
});
it('routes internal profiles to employee mobility without creating a hire',()=>{
  const db=seed(),c=db.candidates[0];
  c.origin='Internal';
  expect(()=>confirmTransfer(db,c.id,'receiving')).toThrow();
  confirmTransfer(db,c.id,'p0');
  expect(db.moves[0].pid).toBe('p0');
  expect(c.stage).not.toBe('Hired');
  expect(()=>completeHandoff(db,c.id,'hr')).toThrow();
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
it('requires consent before the CV step and adds a working candidate without a JD', async () => {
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
  await userEvent.click(screen.getByRole('button', { name: 'Lưu ứng viên' }));
  expect([...msgs, ...screen.queryAllByRole('alert').map((a) => a.textContent)]).toEqual([]);
  const db = JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2'));
  expect(db.candidates.at(-1)).toMatchObject({ name: 'Pool Person', stage: 'Attached', consent: 'Granted' });
  expect(db.candidates.at(-1).pool).toBeUndefined();
  expect(db.candidates.at(-1).job).toBeUndefined();
});
it('internal staff use the employee directory', async () => {
  history.replaceState({}, '', '/candidates?modal=add&lang=en');
  render(React.createElement(App));
  await userEvent.click(screen.getByLabelText('Internal'));
  expect(screen.getByLabelText('Employee ID')).toBeTruthy();
});
it('shows the candidate profile as Information, History and Offer tabs with the AI review', async () => {
  history.replaceState({}, '', '/candidates?modal=candidate&id=c0&lang=vi');
  const view = render(React.createElement(App));
  expect(screen.getByRole('tab', { name: 'Thông tin' })).toBeTruthy();
  expect(screen.getByRole('tab', { name: 'Lịch sử' })).toBeTruthy();
  expect(view.container.querySelector('.fitReview .profileScore').textContent).toMatch(/^\d+ \/ 100$/);
  expect(view.container.querySelector('.scoreGrid tfoot td').textContent+' / 100')
    .toBe(view.container.querySelector('.profileScore').textContent);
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
it('edits the profile after creation and moves between stages from the stage bar', async () => {
  const db = seed();
  db.candidates.push({
    id: 'free', person: 'free', name: 'Free Agent', email: 'free@example.test', skills: ['Go'],
    stage: 'Attached', origin: 'New candidate', source: 'New candidate', consent: 'Granted',
    applied: date(), since: date(), notes: [], events: [], rating: null,
  });
  localStorage.setItem('seta-workforce-sandbox-v2', JSON.stringify(db));
  history.replaceState({}, '', '/candidates?role=recruiter&modal=candidate&id=free&lang=en');
  const view = render(React.createElement(App));
  const saved = () =>
    JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2')).candidates.find((c) => c.id === 'free');
  // No position, and the old button row under the profile is gone.
  expect(view.container.querySelector('.journey').textContent).toContain('No position chosen');
  await userEvent.click(screen.getByRole('button', { name: 'Move to Screening' }));
  expect(saved().stage).toBe('Screening');
  await userEvent.click(screen.getByRole('button', { name: 'Step back to New' }));
  await userEvent.type(screen.getByLabelText('Reason'), 'Wrong click');
  await userEvent.click(screen.getByRole('button', { name: 'Step back' }));
  expect(saved().stage).toBe('Attached');
  await userEvent.click(screen.getByText('Edit profile'));
  const name = screen.getByLabelText('Candidate name');
  await userEvent.clear(name);
  await userEvent.type(name, 'Free Agent Jr');
  await userEvent.click(screen.getByRole('button', { name: 'Save details' }));
  expect(saved()).toMatchObject({ name: 'Free Agent Jr', skills: ['Go'] });
});

it('routes the recruiter proposal through TAM before CPO can approve the ceiling', () => {
  const db = seed(), c = db.candidates[2];
  const pay = {salary:1900, expires:date(3), start:date(7)};
  offerDecision(db,c.id,'Proposed',{...pay,actor:'recruiter'},'Recruiter');
  expect(c.offer.state).toBe('Proposed');
  expect(() => offerDecision(db,c.id,'Approved',{},'CPO')).toThrow();
  expect(() => offerDecision(db,c.id,'Draft',pay,'Recruiter')).toThrow();
  offerDecision(db,c.id,'Draft',{...pay,high:2100,actor:'ta_manager',version:1},'TA Manager');
  expect(c.versions[0].author).toBe('Recruiter');
  expect(c.offer).toMatchObject({state:'Draft',version:2,requestedHigh:2100});
  expect(() => offerDecision(db,c.id,'Withdrawn',{actor:'recruiter'},'Recruiter')).toThrow();
  offerDecision(db,c.id,'Approved',{actor:'cpo',version:2},'CPO');
  expect(c.offer.authority).toMatchObject({low:1900,high:2100});
});

it('charges employer overhead only on salary and counts monthly allowance once', () => {
  const review=offerRoute(seed(),{monthly:4000,budget:2200},2000,2200,0,{allowance:100});
  expect(review.margin).toBeCloseTo(37.5);
  expect(review.dm).toBeCloseTo(37.5);
});

it('refreshes a cached CV score on JD or evidence changes and respects pool consent', () => {
  const job={id:'data',skills:['Go'],minimum:{Go:2}};
  const c={id:'pool',pool:true,skills:['GO'],levels:{GO:2},consent:'Granted',retainUntil:date(30),rights:{future:true}};
  const db={candidates:[c]};
  c.fit=scoreFit(c,job);
  expect(c.fit.score).toBe(100);
  job.minimum.Go=4;
  expect(profileFit(c,job)).toMatchObject({score:50,previous:100});
  job.minimum.Go=2;
  c.skillEvidence={GO:'Not Met'};
  expect(profileFit(c,job).score).toBe(0);
  expect(talent(db,job)).toHaveLength(0);
  expect(nearTalent(db,job)[0].fit.missing).toEqual(['Go']);
  c.rights.ai=false;
  expect(profileFit(c,job)).toBeNull();
  expect(nearTalent(db,job)).toHaveLength(0);
  expect(profileFit({skills:[],consent:'Granted',years:3},{skills:[],minYears:6}).score).toBe(50);
});
