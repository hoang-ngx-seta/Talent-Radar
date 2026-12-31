import React from 'react';
import { beforeEach, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import cvText from './v2/demo-cv.txt?raw';
import jdText from './v2/demo-jd.txt?raw';
import { parseResume, metrics } from './v2/insights.js';
import { attendance } from './v2/governance.js';
import { attachJob, decideInterview, readyForOffer, upgrade } from './v2/model.js';
import { Language, language } from './v2/i18n.js';
import { Field } from './v2/Planning.jsx';
import { App } from './v2/main.jsx';
import { hybrid } from './v2/hybrid.js';
import { choices, normalizeFields, readJD } from './v2/Intake.jsx';
import { addApplication, advance, date, seed, startOffer, offerDecision } from './v2/model.js';
import { prepareInterview } from './offerFixture.js';
import { assertWrite, policyFor } from './v2/access.js';

beforeEach(() => {
  localStorage.clear();
  window.scrollTo = vi.fn();
});
it('fills only missing fields on a template and rejects invented values on a free CV', async () => {
  const text = 'Title: Analyst\nSkills: SQL\nBased in Aeris';
  const model = vi.fn(async () => ({
    client: 'Aeris',
    title: 'SQL',
    qty: '200',
    benefits: 'Stock',
  }));
  const jd = await hybrid('jd', text, readJD(text), model);
  expect(jd.template).toBe(true);
  expect(model.mock.calls[0][0].fields).not.toContain('title');
  expect(jd.values).toEqual({ title: 'Analyst', skills: 'SQL', client: 'Aeris' });
  const cv = await hybrid('cv', 'Profile of Ana, Go developer', {}, async () => ({
    name: 'Ana',
    skills: 'Go',
    years: '9',
    consent: 'Granted',
  }));
  expect(cv.values).toEqual({ name: 'Ana', skills: 'Go' });
  const fallback = await hybrid('cv', 'Ana', { name: 'Ana' }, async () => {
    throw Error();
  });
  expect(fallback).toMatchObject({ unavailable: true, values: { name: 'Ana' } });
});
it('maps aliases, respects ordering and omits inactive items', () => {
  const db = {
    catalog: {
      Skill: ['Go', 'JavaScript', 'Legacy'],
      metadata: {
        '["Skill","JavaScript"]': { aliases: ['JS'], order: 1 },
        '["Skill","Legacy"]': { disabled: true },
      },
    },
  };
  expect(choices(db, 'Skill')).toEqual(['JavaScript', 'Go']);
  expect(normalizeFields(db, { skills: 'JS, Go, JavaScript' }).skills).toBe('JavaScript, Go');
});
function example() {
  const db = seed(),
    c = db.candidates[0];
  prepareInterview(db, c.id);
  const other = addApplication(db, c.id, 'j1');
  return { db, c, other };
}
const terms = { salary: 1000, expires: date(2), start: date(4) };
it('keeps a parallel application active but blocks a second offer', () => {
  const { db, c, other } = example();
  expect(other.person).toBe(c.person);
  expect(other.cards).toBeUndefined();
  expect(() => addApplication(db, c.id, 'j1')).toThrow('already exists');
  const before = structuredClone(db);
  expect(() => startOffer(db, c.id, { ...terms, start: date(-1) }, 'TA Manager')).toThrow();
  expect(db).toEqual(before);
  startOffer(db, c.id, terms, 'TA Manager');
  expect(other.stage).toBe('Attached');
  expect(() => startOffer(db, other.id, terms, 'TA Manager')).toThrow();
  expect(() => addApplication(db, c.id, 'j3')).toThrow();
  advance(db, c.id, 'Interview', { reason: 'Correction' });
  expect(other.stage).toBe('Attached');
  expect(other.reconfirm).toBeFalsy();
});
it('closes the other application on hiring and preserves the job history', () => {
  const { db, c, other } = example();
  startOffer(db, c.id, terms, 'TA Manager');
  c.offer.state = 'Sent';
  offerDecision(db, c.id, 'Accepted', {}, 'TA Manager');
  expect(c.stage).toBe('Hired');
  expect(other).toMatchObject({ stage: 'Withdrawn', job: 'j1', closedByHire: c.id });
});
it('permits a second application within TA scope', () => {
  const db = seed(),
    next = structuredClone(db);
  addApplication(next, 'c0', 'j1');
  assertWrite(db, next, policyFor(db, 'ta_manager'));
});
it.each(['ta_manager', 'cpo'])('%s uploads once, selects two jobs and expands one candidate row', async role => {
  history.replaceState({}, '', '/candidates?lang=en&role=' + role);
  const view = render(<App />);
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', {name: 'Add candidate'}));
  await user.click(screen.getByLabelText('New candidate'));
  await user.click(
    screen.getByLabelText('The candidate agreed to have their profile stored and processed'),
  );
  await user.click(screen.getByRole('tab', { name: 'CV' }));
  await user.upload(
    screen.getByLabelText('CV'),
    new File(['Name: Multi Sample\nEmail: multi@example.test\nSkills: Go'], 'cv.txt', {
      type: 'text/plain',
    }),
  );
  await screen.findByDisplayValue('Multi Sample');
  await user.click(screen.getByRole('tab', { name: 'Attach JD' }));
  for (const name of ['Platform Engineer Aeris', 'Product Designer AVIA'])
    await user.click(screen.getByLabelText(name));
  await user.click(screen.getByRole('button', { name: 'Add to pipeline' }));
  const saved = JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2')).candidates.filter(
    (c) => c.name === 'Multi Sample',
  );
  expect(saved.map((c) => c.job)).toEqual(['j0', 'j1']);
  expect(saved[0].person).toBe(saved[1].person);
  expect(saved[1].cvSource).toBe(saved[0].id);
  const db = upgrade(JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2')));
  expect(db.candidates.find((x) => x.id === saved[1].id).cv.data).toBe(saved[0].cv.data);
  view.unmount();
  history.replaceState({}, '', '/candidates?lang=en&q=Multi&role='+role);
  render(<App />);
  await user.click(screen.getByRole('button', { name: /Multi Sample/ }));
  expect(document.querySelectorAll('.applicationChild')).toHaveLength(2);
});
it('keeps candidate names and JD text in job detail and scopes stages to this job', async () => {
  const db = seed();
  db.jobs[0].description = 'Private job description text';
  const other = addApplication(db, 'c0', 'j1');
  other.stage = 'Screening';
  localStorage.setItem('seta-workforce-sandbox-v2', JSON.stringify(db));
  history.replaceState({}, '', '/positions?role=ta_manager&lang=en');
  render(<App />);
  expect(screen.queryByText('Alex Le')).toBeNull();
  expect(screen.queryByText('Private job description text')).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Platform Engineer' }));
  expect(await screen.findByText('Private job description text', { selector: 'td' })).toBeTruthy();
  await userEvent.click(screen.getByRole('tab', { name: 'Candidates' }));
  const matches = [...document.querySelectorAll('.jobPipeline tbody tr')].filter((row) =>
    row.textContent.includes('Alex Le'),
  );
  expect(matches).toHaveLength(1);
  expect(matches[0].textContent).toContain('Interview');
});
it('lets admin retire a built-in value without changing its stored identifier', async () => {
  history.replaceState({}, '', '/settings?role=super_admin&lang=en&tab=catalog');
  render(<App />);
  await userEvent.click(screen.getAllByRole('button', { name: 'Edit' })[0]);
  await userEvent.type(screen.getByLabelText('Aliases, comma separated'), 'LI');
  await userEvent.click(screen.getByLabelText('Inactive'));
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  const db = JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2'));
  expect(choices(db, 'Source')).not.toContain('LinkedIn');
  expect(db.catalog.history.at(-1).value.aliases).toEqual(['LI']);
});

it('adds multiple positions to an existing candidate without carrying over interview data', async () => {
  history.replaceState({}, '', '/candidates?lang=en&role=ta_manager&modal=candidate&id=c0');
  render(<App />);
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Add JD' }));
  await user.click(screen.getByLabelText('Product Designer · AVIA'));
  await user.click(screen.getByLabelText('Frontend Engineer · Commerce Canal'));
  await user.click(screen.getByRole('button', { name: 'Attach another JD' }));
  const db = JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2'));
  const apps = db.candidates.filter(c => c.person === 'c0');
  expect(apps.map(c => c.job)).toEqual(['j0', 'j1', 'j2']);
  expect(apps.slice(1).every(c => c.stage === 'Attached' && !c.meeting)).toBe(true);
});

it.each([true,false])('requires the new HM after reassignment, including detach first (%s)',detach=>{
  const db=seed();
  prepareInterview(db,'c0');
  db.jobs[1].requesterId='hiring_manager';
  db.candidates[0].customerApproval={reference:'previous'};
  const next=structuredClone(db);
  const c=next.candidates[0], job=next.jobs[1];
  if(detach) attachJob(next,c.id,null);
  attachJob(next,c.id,job.id);
  expect(c.owner).toBe(job.owner);
  expect(c.customerApproval).toBeUndefined();
  expect(readyForOffer(c,job)).toBe(false);
  expect(()=>startOffer(next,c.id,terms,'TA Manager')).toThrow();
  assertWrite(db,next,policyFor(db,'ta_manager'));
  const bypass=structuredClone(next);
  delete bypass.candidates[0].requiresJobDecision;
  expect(()=>assertWrite(next,bypass,policyFor(next,'ta_manager'))).toThrow();
  expect(()=>decideInterview(c,job,'other','Hire','Review')).toThrow();
  const pending = structuredClone(next);
  const owner = job.decisionOwner || job.requesterId || 'hiring_manager';
  decideInterview(c,job,owner,'Hire','New JD reviewed');
  assertWrite(pending,next,policyFor(pending,owner));
  const outside=structuredClone(pending);
  delete outside.jobs[1].requesterId;
  expect(policyFor(outside,owner).data.candidates.some(x=>x.id===c.id)).toBe(false);
  expect(readyForOffer(c,job)).toBe(true);
  startOffer(next,c.id,terms,'TA Manager');
  expect(c.offer.state).toBe('Draft');
});
it('reopens only eligible sibling applications after a confirmed no-show',()=>{
  const {db,c,other}=example();
  const skipped=addApplication(db,c.id,'j3');
  startOffer(db,c.id,{...terms,start:date(),expires:date()},'TA Manager');
  c.offer.state='Sent';
  offerDecision(db,c.id,'Accepted',{},'TA Manager');
  db.jobs.find(j=>j.id===skipped.job).gate='Cancelled';
  const access=policyFor(db,'ta_manager');
  attendance(db,c.id,'verify','Not present',access);
  expect(other.stage).toBe('Withdrawn');
  const before=structuredClone(db);
  attendance(db,c.id,'confirmed','No start',access);
  assertWrite(before,db,policyFor(before,'ta_manager'));
  expect(other).toMatchObject({stage:'Attached',reconfirm:true});
  expect(skipped.stage).toBe('Withdrawn');
  expect(()=>advance(db,other.id,'Screening')).toThrow('Confirm continued interest');
});
it('counts people separately from applications and scopes job details by recruiter',()=>{
  const {db,c,other}=example();
  expect(metrics([c,other],db.jobs)).toMatchObject({people:1,applications:2});
  const visible=policyFor(db,'recruiter').data.candidates.map(x=>x.id);
  expect(visible).toContain(c.id);
  expect(visible).not.toContain(other.id);
});
it('reads both Vietnamese sample templates locally, including when AI is unavailable',async()=>{
  const disabled=vi.fn(async()=>{throw Error('offline')});
  const jd=await hybrid('jd',jdText,readJD(jdText),disabled);
  expect(jd.template).toBe(true);
  expect(jd.values).toMatchObject({title:'Platform Engineer',grade:'Senior',client:'Aeris'});
  expect(disabled).not.toHaveBeenCalled();
  const cv=await hybrid('cv',cvText,parseResume(cvText),disabled);
  expect(cv.values).toMatchObject({name:'Nguyễn Minh Demo',email:'minh.demo@example.test',years:'6'});
  expect(cv.unavailable).toBe(true);
  expect(disabled.mock.calls[0][0].fields).toEqual(['phone']);
});
it('keeps the saved location on an old offer without proposing it on new offers',()=>{
  const key='Work location';
  const db={catalog:{[key]:['Retired','New site'],metadata:{
    [JSON.stringify([key,'Retired'])]:{disabled:true},
    [JSON.stringify([key,'New site'])]:{order:0},
  }}};
  const props={name:'location',label:key,places:choices(db,key),catalogue:db};
  const wrapper = ({children}) => <Language.Provider value={language('en')}>{children}</Language.Provider>;
  const view=render(<Field {...props}/>,{wrapper});
  expect(screen.queryByRole('option',{name:'Retired'})).toBeNull();
  expect(screen.getByRole('combobox').options[1].value).toBe('New site');
  view.rerender(<Field key="old" {...props} defaultValue="Retired"/>);
  expect(screen.getByRole('combobox').value).toBe('Retired');
});

it('keeps the per-JD preview score when attaching a profile with skill levels', async () => {
  const db = seed(), c = db.candidates[0], j = db.jobs[3];
  c.levels = {AWS:2};
  j.skills = ['AWS'];
  j.minimum = {AWS:4};
  localStorage.setItem('seta-workforce-sandbox-v2', JSON.stringify(db));
  history.replaceState({}, '', '/candidates?lang=en&role=ta_manager&modal=candidate&id=c0');
  render(<App />);
  await userEvent.click(screen.getByRole('button', {name:'Add JD'}));
  const checkbox = screen.getByLabelText('Data Engineer · Motion Global');
  expect(checkbox.closest('label').textContent).toContain('50 / 100');
  expect(screen.getByLabelText('Product Designer · AVIA').closest('label').textContent).toContain('Unscored');
  await userEvent.click(checkbox);
  await userEvent.click(screen.getByRole('button',{name:'Attach another JD'}));
  const row = JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2')).candidates.at(-1);
  expect(row.fit.score).toBe(50);
});
