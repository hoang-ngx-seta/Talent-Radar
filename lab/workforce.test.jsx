import {prepareInterview} from './offerFixture.js';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import { App } from './v2/main.jsx';
import { advance, allocate, coverage, date, offerDecision, seed } from './v2/model.js';

beforeEach(() => {
  localStorage.clear();
  history.replaceState({}, '', '/');
  window.scrollTo = vi.fn();
});
const button = (name) => screen.getByRole('button', { name });
const click = (name) => userEvent.click(button(name));
const role = (id) => userEvent.selectOptions(screen.getByLabelText('Test role'), id);
it('TC4 passes a new request from TA through both approvers and assigns exactly one available person', async () => {
  render(React.createElement(App));
  await click('Hiring');
  await userEvent.selectOptions(screen.getByLabelText('Group by'), 'positions');
  await click('New staffing request');
  for (const [key, v] of [
    ['Position title', 'UX researcher'],
    ['Required skills, separated by commas', 'Figma, Research'],
  ])
    await userEvent.type(screen.getByLabelText(key), v);
  await userEvent.selectOptions(screen.getByLabelText('Work location'), 'Hà Nội');
  await userEvent.selectOptions(screen.getByLabelText('Project'), 'AVIA');
  await userEvent.click(screen.getByRole('tab', { name: /Matching people/ }));
  await click('Send to hiring manager');
  expect(screen.queryByRole('button',{name:'Send to CPO'})).toBeNull();
  await click('Close');
  await role('hiring_manager');
  await click('Notifications');
  await click(/Confirm hiring request.*UX researcher/);
  await click('Confirm hiring request');
  await role('ta_manager');
  await click('Notifications');
  await click(/Review staffing request.*UX researcher/);
  await userEvent.click(screen.getByLabelText('I reviewed internal availability'));
  await userEvent.click(screen.getByRole('button', { name: /^(Choose|Chọn) Linh Pham$/ }));
  const reason = screen.getByLabelText('Reason');
  if (reason) await userEvent.type(reason, 'Client requires bilingual support');
  await userEvent.type(screen.getByLabelText('Proposed salary – min (USD)'), '1800');
  await userEvent.type(screen.getByLabelText('Proposed salary – max (USD)'), '2200');
  await click('Send to CPO');
  await role('cpo');
  await click(/^Approvals \d/);
  await click(/UX researcher/);
  await userEvent.click(screen.getByRole('tab',{name:'Decision'}));
  await userEvent.clear(screen.getByLabelText(/^Maximum offer salary/));
  await userEvent.type(screen.getByLabelText(/^Maximum offer salary/), '2250');
  expect(screen.getAllByText('$2,700')[0]).toBeTruthy();
  await userEvent.type(screen.getByLabelText(/^Client rate/), '3000');
  await userEvent.type(document.querySelector('[name=cpoNote]'), 'Strategic project');
  await click('Send to CEO');
  await role('ceo');
  await click(/^Approvals \d/);
  await click(/UX researcher/);
  expect(screen.queryByLabelText('Budget source')).toBeNull();
  expect(document.querySelector('tr.proposalLine[data-by=TAM]').textContent).toContain('Client requires bilingual support');
  expect(document.querySelector('tr.proposalLine[data-by=CPO]').textContent).toContain('Strategic project');
  expect(document.querySelector('[name=ceoReason], [name=partialReason]')).toBeNull();
  expect(screen.queryByText('Transfer fallback')).toBeNull();
  await click('Approve position');
  await role('ta_manager');
  await click('Hiring');
  await userEvent.selectOptions(screen.getByLabelText('Group by'), 'positions');
  await click('Next page');
  await click(/UX researcher/);
  await userEvent.click(screen.getByRole('tab', { name: 'People' }));
  await click('Allocate');
  const counts = document.querySelectorAll('.staffingDetail .profileMetrics > div');
  expect([...counts].map(el => [el.querySelector('dt').textContent, el.querySelector('dd').textContent]))
    .toEqual([['Required', '1'], ['Filled', '1'], ['Open', '0']]);
  await click('Close');
  await click('Allocation');
  expect(screen.getAllByText('AVIA').length).toBeGreaterThan(0);
});
it('keeps the interview panel in scope and isolates role-specific controls', async () => {
  render(React.createElement(App));
  await role('member');
  expect(screen.queryByText('Hiring')).toBeNull();
  await click(/Alex Le/);
  expect(screen.queryByText('Save rating')).toBeNull();
  await userEvent.type(screen.getByLabelText('Panel feedback'), 'Follow up on AWS');
  await click('Save feedback');
  await role('recruiter');
  await click('Candidates');
  await click(/Alex Le/);
  await openInterviews();
  expect(screen.getByText('Follow up on AWS')).toBeVisible();
  await click('Close');
  await role('hiring_manager');
  await click('Candidates');
  expect(screen.queryByText('Add candidate')).toBeNull();
  expect(screen.queryByText('Julio Vandervort')).toBeNull();
  await role('super_admin');
  await click('Settings');
  await userEvent.click(screen.getByRole('tab', { name: 'Activity log' }));
  expect(screen.getByText('Feedback recorded')).toBeTruthy();
});
it('avoids allocating the same worker twice and blocks hiring into a filled role', () => {
  const db = seed(),
    j = db.jobs[0];
  const jobs = coverage([j, { ...j, id: 'other' }], db.people);
  expect(jobs.flatMap((x) => x.options)).toHaveLength(1);
  allocate(db, j.id, 'p0');
  expect(() => allocate(db, j.id, 'p0')).toThrow();
  const applicant = db.candidates.find((c) => c.stage === 'Offer'),
    position = db.jobs.find((x) => x.id === applicant.job);
  position.qty = position.filled + 1;
  offerDecision(
    db,
    applicant.id,
    'Draft',
    { salary: 2000, start: date(7), expires: date(3) },
    'TA Manager',
  );
  offerDecision(db, applicant.id, 'Approved', {}, 'CPO');
  offerDecision(db, applicant.id, 'Sent', prepareInterview(db,applicant.id), 'Recruiter');
  offerDecision(db, applicant.id, 'Accepted', {}, 'Recruiter');
  expect(position.qty).toBe(position.filled);
  expect(() => advance(db, applicant.id, 'Hired')).toThrow();
});
it('displays the same active population as V1 and keeps rejected applications accessible', async () => {
  history.replaceState({}, '', '/candidates');
  render(React.createElement(App));
  expect(screen.getByText('16 applications')).toBeTruthy();
  await userEvent.selectOptions(screen.getByLabelText('Status'), 'Rejected');
  expect(screen.getByText('2 applications')).toBeTruthy();
  await click('Columns');
  await userEvent.click(screen.getByLabelText('Skills'));
  await click('Done');
  expect(screen.getByRole('columnheader', { name: 'Skills' })).toBeTruthy();
});
it('compares internal staffing to external need without allocating a person', async () => {
  render(React.createElement(App));
  await userEvent.click(document.querySelector('.dashboardTabs button'));
  await click('Staffing forecast');
  const label = screen.getByLabelText('Include bench');
  expect(screen.getByText('Still needed').parentElement.textContent).toContain('11');
  await userEvent.click(label);
  expect(screen.getByText('Still needed').parentElement.textContent).toContain('20');
  await userEvent.click(label);
  expect(screen.getByText('Still needed').parentElement.textContent).toContain('11');
});

it('switches both ways without losing a role, a filter, or a draft in the open drawer', async () => {
  history.replaceState({}, '', '/candidates?role=ta_manager&stage=Interview&lang=vi');
  const { unmount } = render(React.createElement(App));
  expect(screen.getByText(/^\d+ hồ sơ$/)).toBeTruthy();
  await click(/Alex Le/);
  const draft = screen.getByLabelText('Ghi chú nội bộ');
  await userEvent.type(draft, 'Giữ nguyên Review CV');
  await userEvent.click(screen.getAllByRole('button', { name: 'ENG' }).at(-1));
  expect(screen.getByLabelText('Team note').value).toBe('Giữ nguyên Review CV');
  expect(location.search).toContain('stage=Interview');
  expect(location.search).toContain('role=ta_manager');
  await click('Close');
  await click('VIE');
  unmount();
  history.replaceState({}, '', '/');
  render(React.createElement(App));
  expect(document.documentElement.lang).toBe('vi');
  expect(screen.getByRole('heading', { name: 'Quản lý tuyển dụng', level: 1 })).toBeTruthy();
});
it('offers a bilingual overview for all seven personas', async () => {
  render(React.createElement(App));
  for (const id of [
    'member',
    'super_admin',
    'ceo',
    'cpo',
    'recruiter',
    'hiring_manager',
    'ta_manager',
  ]) {
    await role(id);
    const h = screen.getByRole('heading', { level: 1 }).textContent;
    await click('VIE');
    expect(screen.getByLabelText('Vai trò thử nghiệm').value).toBe(id);
    expect(screen.getByRole('heading', { level: 1 }).textContent).not.toBe(h);
    await click('ENG');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(h);
  }
});
it('keeps interviews searchable across calendar and list and isolates sample room creation', async () => {
  history.replaceState({}, '', '/interviews');
  render(React.createElement(App));
  await click('Calendar');
  await userEvent.type(screen.getByLabelText('Search interviews'), 'Alex');
  expect(screen.getByRole('table')).toBeTruthy();
  await click('Next month');
  await click('Today');
  await click('List');
  expect(screen.getByDisplayValue('Alex')).toBeTruthy();
  await click('Reset');
  await click('Schedule interview');
  await userEvent.selectOptions(screen.getByLabelText('Meeting platform'), 'teams');
  await click('Save sample interview');
  expect(screen.getAllByText(/Microsoft Teams/).length).toBeGreaterThan(0);
  expect(screen.queryByRole('link', { name: 'Join room' })).toBeNull();
});
it('keeps scheduling out of member scope', async () => {
  history.replaceState({}, '', '/interviews?role=member&lang=vi&view=calendar');
  render(React.createElement(App));
  expect(screen.getByRole('table')).toBeTruthy();
  expect(screen.queryByText('Đặt lịch phỏng vấn')).toBeNull();
});
it('combines reports with overview and opens the recruitment breakdown', async () => {
  render(React.createElement(App));
  expect(screen.queryByRole('button', { name: 'Reports' })).toBeNull();
  await userEvent.click(document.querySelector('.dashboardTabs button'));
  await click('Hiring results');
  expect(screen.getByText('Recruitment by source')).toBeTruthy();
  await click('Staffing forecast');
  expect(screen.getByText('Demand forecast')).toBeTruthy();
});
it('opens the selected half hour and returns a reusable local room', async () => {
  history.replaceState({}, '', `/interviews?view=calendar&day=${date(2)}`);
  const app = render(React.createElement(App));
  await click(`${date(2)} 11:30`);
  expect(screen.getByLabelText('Local time').value).toBe(`${date(2)}T11:30`);
  await click('Save sample interview');
  const link = screen.getByLabelText('Room link').value;
  expect(new URL(link).origin).toBe(location.origin);
  app.unmount();
  history.replaceState({}, '', link);
  render(React.createElement(App));
  await click('Join simulation');
  await click('Leave room');
  expect(screen.getByText('Join simulation')).toBeTruthy();
});
it('keeps a room stable on reschedule, then invalidates it on cancellation', async () => {
  history.replaceState({}, '', '/interviews?lang=en');
  const view = render(React.createElement(App));
  await click('Schedule interview');
  await click('Save sample interview');
  const link = screen.getByLabelText('Room link').value;
  await click('View interview');
  await userEvent.selectOptions(screen.getByLabelText('Outcome'), 'reschedule');
  const input = screen.getByLabelText('Local time');
  await userEvent.clear(input);
  await userEvent.type(input, `${date(9)}T13:30`);
  await click('Save outcome');
  expect(screen.getByLabelText('Room link').value).toBe(link);
  expect(new URL(location.href).searchParams.get('day')).toBe(date(9));
  await click('View interview');
  await userEvent.selectOptions(screen.getByLabelText('Outcome'), 'cancel');
  await userEvent.type(screen.getByLabelText('Reason'), 'Unavailable');
  await click('Save outcome');
  view.unmount();
  history.replaceState({}, '', link);
  render(React.createElement(App));
  expect(screen.queryByText('Join simulation')).toBeNull();
  expect(screen.getByText(/This interview has ended/)).toBeTruthy();
});
it('lists rejected candidates when drilling into the full source total', async () => {
  history.replaceState({}, '', '/reports?lang=en');
  render(React.createElement(App));
  const total = seed().candidates.filter((c) => !c.pool).length;
  await click(`All sources, All, ${total}`);
  await userEvent.selectOptions(screen.getByLabelText('Rows per page'), '30');
  expect(screen.getAllByRole('row').length).toBe(total + 1);
});
it('preserves the application window on drilldown and return', async () => {
  history.replaceState({}, '', '/?section=hiring&lang=en');
  render(React.createElement(App));
  await userEvent.selectOptions(screen.getByLabelText('Application period'), '7');
  await click('All sources, All, 4');
  expect(screen.getAllByRole('row').length).toBe(5);
  await click('Back to hiring results');
  expect(screen.getByLabelText('Application period').value).toBe('7');
});
it('limits interview creation across seven calendar roles', () => {
  for (const id of [
    'member',
    'super_admin',
    'ceo',
    'cpo',
    'recruiter',
    'hiring_manager',
    'ta_manager',
  ]) {
    history.replaceState({}, '', `/interviews?view=calendar&role=${id}&lang=en`);
    const view = render(React.createElement(App));
    expect(!!screen.queryByText('Schedule interview')).toBe(
      ['ta_manager', 'recruiter'].includes(id),
    );
    view.unmount();
  }
});

it('keeps forecast totals, approval counts and vacancy facts readable without inline dots in either language', async () => {
  for (const lang of ['vi', 'en']) {
    history.replaceState({}, '', `/?lang=${lang}&role=ta_manager&section=capacity`);
    const view = render(React.createElement(App));
    expect(view.container.querySelector('.caption')).toBeNull();
    const totals = () => [...view.container.querySelectorAll('.chartKey b')].map(el => el.textContent);
    expect(view.container.querySelector('.breakdown summary').textContent).not.toMatch(/[·•]/);
    const toggle = screen.getByLabelText(
      lang === 'vi' ? 'Tính cả người chờ dự án' : 'Include bench',
    );
    const before = totals();
    expect(before).toHaveLength(4);
    await userEvent.click(toggle);
    expect(totals().slice(0, 2)).toEqual(before.slice(0, 2));
    expect(totals()[3]).not.toEqual(before[3]);
    view.unmount();
    history.replaceState({}, '', `/positions?modal=job&id=j1&lang=${lang}&role=ta_manager`);
    const job = render(React.createElement(App));
    expect(job.container.querySelector('.jobTable').textContent).toContain('AVIA');
    expect(job.container.querySelector('dialog').textContent).not.toMatch(/[·•]/);
    job.unmount();
  }
});

it('formats old log and note prefixes without changing punctuation inside a manually written note', async () => {
  const db = seed();
  db.log.push({ id: 'old', role: 'CPO', msg: 'Progress saved · AVIA' });
  db.candidates[0].notes = ['Recruiter · AWS · Go'];
  db.candidates[0].cards = { p0: { scores: [{ evidence: 'Alpha' }, { evidence: 'Beta' }] } };
  db.candidates[0].feedback = 'Alpha · Beta';
  db.candidates[0].status = 'Completed';
  localStorage.setItem('seta-workforce-sandbox-v2', JSON.stringify(db));
  history.replaceState({}, '', '/settings?role=super_admin&lang=vi');
  const view = render(React.createElement(App));
  expect(view.container.textContent).not.toContain(' · ');
  view.unmount();
  history.replaceState({}, '', '/candidates?modal=candidate&id=c0&role=ta_manager&lang=en');
  const profile = render(React.createElement(App));
  expect(profile.container.textContent).toContain('AWS · Go');
  expect(profile.container.textContent).not.toContain('Recruiter · ');
  profile.unmount();
  history.replaceState(
    {},
    '',
    '/interviews?modal=interview&appointment=c0&id=c0&role=ta_manager&lang=en',
  );
  const meeting = render(React.createElement(App));
  expect(meeting.container.textContent).not.toContain('Alpha · Beta');
  expect(JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2')).candidates[0].notes[0]).toBe(
    'Recruiter · AWS · Go',
  );
});

import { InterviewRounds } from './v2/InterviewRounds.jsx';
import { Language, language } from './v2/i18n.js';

const roundFixture = (id, overrides = {}) => ({
  id, round: 'Round ' + id, meeting: '2099-06-09T09:00', duration: 60,
  provider:'meet', roomId:'test-' + id, panel:[{user_id:'a', display_name:'Mai'}, {user_id:'b',display_name:'An'}],
  ...overrides,
});
const listOfRounds = appointments => (
  <Language.Provider value={language('en')}>
    <InterviewRounds appointments={appointments} role="recruiter" />
  </Language.Provider>
);
it('TC1 opens only the selected interview and handles an empty schedule', async () => {
  const view = render(listOfRounds([]));
  expect(screen.getByText('No interviews scheduled.')).toBeTruthy();
  view.rerender(listOfRounds(Array.from({length:5},(_,i)=>roundFixture(i))));
  const rows = screen.getAllByRole('button',{name:/Round [0-4]/});
  expect(rows).toHaveLength(5);
  expect(rows[0].textContent).toContain('09:00 – 10:00');
  rows[4].focus();
  await userEvent.keyboard('{Enter}');
  expect(rows[0].getAttribute('aria-expanded')).toBe('false');
  expect(screen.getByText('Mai, An')).toBeTruthy();
  expect(screen.getByRole('link',{name:/demo room/i}).href).toContain('test-4');
  await userEvent.click(rows[4]);
  expect(screen.queryByText('Mai, An')).toBeNull();
});
it('TC2 keeps room links compact and out of onsite and cancelled rounds', async () => {
  const user = userEvent.setup();
  render(listOfRounds([roundFixture(1), roundFixture(2,{provider:'onsite',location:'Hanoi'}),
    roundFixture(3,{status:'Cancelled'})]));
  expect(screen.queryByLabelText('Room link')).toBeNull();
  expect(screen.queryByText(/Demo link works/)).toBeNull();
  const url = screen.getByRole('link',{name:/demo room/i}).href;
  await user.click(button('Copy link'));
  expect(await navigator.clipboard.readText()).toBe(url);
  expect(decodeURIComponent(screen.getByRole('link',{name:'Download calendar'}).href)).toContain(url);
  await user.click(button(/Round 2/));
  expect(screen.getByText('Hanoi')).toBeTruthy();
  expect(screen.queryByText('Copy link')).toBeNull();
  await user.click(button(/Round 3/));
  expect(screen.queryByRole('link')).toBeNull();
});
it('TC3 shows individual scores on 100 and waits for every card before averaging', async () => {
  const past = {meeting:'2020-01-02T12:30',cards:{a:{rating:4,recommendation:'Hire',transcript:'Example'}}};
  render(listOfRounds([roundFixture(1),roundFixture(2,past),roundFixture(3,{...past,
    status:'Completed',cards:{...past.cards,b:{rating:5,recommendation:'Hire'}}})]));
  expect(screen.queryByRole('table')).toBeNull();
  await click(/Round 2/);
  expect(screen.getByText('80 / 100')).toBeTruthy();
  expect(screen.queryByText('Average')).toBeNull();
  await click(/Round 3/);
  expect(screen.getByText('100 / 100')).toBeTruthy();
  expect(screen.getByText('90 / 100')).toBeTruthy();
  await userEvent.click(screen.getAllByText('View comments')[0]);
  expect(screen.getByText('Example')).toBeVisible();
});

const openInterviews = async () => userEvent.click(screen.getByRole('tab',{name:'Interviews'}));
function candidateRounds(db, as = 'ta_manager') {
  localStorage.setItem('seta-workforce-sandbox-v2', JSON.stringify(db));
  history.replaceState({}, '', '/candidates?lang=en&modal=candidate&id=c0&role='+as);
  return render(<App/>);
}
const savedCandidate = () => JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2')).candidates[0];
it('TC4 returns to the selected application after moving, cancelling and rebooking a round', async () => {
  const db = seed();
  const view = candidateRounds(db);
  await openInterviews();
  await click('Options Technical Interview');
  await click('Reschedule');
  const start = screen.getByLabelText('Local time');
  await userEvent.clear(start);
  await userEvent.type(start, date(10)+'T12:00');
  await click('Save outcome');
  expect(button(/Technical.*12:00/)).toHaveAttribute('aria-expanded','true');
  await click('Options Technical Interview');
  await click('Cancel interview');
  await userEvent.type(screen.getByLabelText('Reason'),'Unavailable');
  await click('Save outcome');
  expect(button(/Technical.*Cancelled/)).toHaveAttribute('aria-expanded','true');
  await click('Options Technical Interview');
  await click('Book again');
  expect(screen.getByLabelText('Application')).toBeDisabled();
  await click('Save sample interview');
  expect(screen.getByRole('tab',{name:'Interviews'})).toHaveAttribute('aria-selected','true');
  expect(savedCandidate().previousMeetings.at(-1).status).toBe('Cancelled');
  expect(savedCandidate().scheduledBy).toBeTruthy();
  view.unmount();
  candidateRounds(db,'hiring_manager');
  await openInterviews();
  expect(screen.queryByRole('button',{name:'Options Technical Interview'})).toBeNull();
  expect(screen.queryByRole('button',{name:'+ Schedule interview'})).toBeNull();
});
it('TC5 saves feedback and a 100-point scorecard to the selected earlier round only', async () => {
  const db = seed(), c = db.candidates[0];
  c.notes = ['Keep this note'];
  c.feedback = 'Current round';
  c.previousMeetings = [{id:'earlier', round:'First round', status:'Scheduled',
    meeting:date(-5)+'T09:00', panel:c.panel, criteria:['React']}];
  candidateRounds(db);
  await openInterviews();
  await click(/^First round/);
  await click('Panel feedback');
  await userEvent.type(screen.getByLabelText('Panel feedback'),'Earlier feedback');
  await click('Save feedback');
  expect(button(/^First round/)).toHaveAttribute('aria-expanded','true');
  expect(screen.getByText('Earlier feedback')).toBeVisible();
  await click('Review scorecards');
  const rating = screen.getByLabelText('Overall rating');
  expect(rating.textContent).toContain('80');
  await userEvent.selectOptions(rating,'4');
  await userEvent.selectOptions(screen.getByLabelText('React'),'4');
  await userEvent.type(screen.getByLabelText('Evidence'),'Shared components');
  await userEvent.selectOptions(screen.getByLabelText('Result'),'pass');
  await userEvent.selectOptions(screen.getByLabelText('Recommendation'),'Hire');
  await click('Submit scorecard');
  expect(button(/^First round/)).toHaveAttribute('aria-expanded','true');
  expect([...document.querySelectorAll('.irCouncil td')].filter(cell=>cell.textContent==='80 / 100')).toHaveLength(2);
  const result = savedCandidate();
  expect(result.feedback).toBe('Current round');
  expect(result.notes).toEqual(c.notes);
  expect(result.previousMeetings[0].cards.p0.rating).toBe(4);
  expect(result.cards?.p0).toBeUndefined();
  await click('Complete round');
  await click('Complete round');
  expect(savedCandidate().previousMeetings[0].status).toBe('Completed');
  expect(savedCandidate().feedback).toBe('Current round');
  expect(button(/^First round/)).toHaveAttribute('aria-expanded','true');
});
it('TC4 adding a new interview preserves a scheduled round and its feedback', async () => {
  const db = seed(), c = db.candidates[0];
  c.meeting = date(8)+'T09:00';
  c.feedback = 'Existing round';
  candidateRounds(db);
  await openInterviews();
  await click('+ Schedule interview');
  await click('Save sample interview');
  const saved = savedCandidate();
  expect(saved.previousMeetings.at(-1)).toMatchObject({
    meeting:c.meeting, roomId:c.roomId, feedback:c.feedback, status:'Scheduled',
  });
  expect(saved.feedback).toBeNull();
  expect(saved.roomId).not.toBe(c.roomId);
  expect(screen.getByRole('tab',{name:'Interviews'})).toHaveAttribute('aria-selected','true');
});

it('edits a calendar meeting with recipients and keeps its room and history',async()=>{
  const db=seed();
  const x=db.candidates.find(c=>c.id==='c0');
  x.meeting=date(5)+'T11:00';
  x.roomId='stable-room';
  localStorage.setItem('seta-workforce-sandbox-v2',JSON.stringify(db));
  history.replaceState({},'', '/interviews?view=calendar&role=ta_manager&lang=en&day='+date(5));
  render(<App/>);
  await userEvent.click([...document.querySelectorAll('.appointment')].find(el=>el.textContent.includes(x.name)));
  const form=document.querySelector('.scheduleEditor');
  expect(form).toBeTruthy();
  await userEvent.clear(form.elements.subject);
  await userEvent.type(form.elements.subject,'English interview');
  await userEvent.type(form.elements.email,'one@example.org,two@example.org');
  await click('Save changes');
  const after=JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2')).candidates.find(c=>c.id===x.id);
  expect(after.roomId).toBe('stable-room');
  expect(after.invitation).toMatchObject({subject:'English interview',email:['one@example.org','two@example.org']});
  expect(after.previousMeetings.length).toBe(x.previousMeetings?.length||0);
  const files = document.querySelectorAll('.confirmation a[download="interview.ics"]');
  expect(files).toHaveLength(1);
  expect(decodeURIComponent(files[0].href)).toContain('UID:stable-room@talent-radar');
  await click('View interview');
  await userEvent.selectOptions(screen.getByLabelText('Outcome'), 'cancel');
  await userEvent.type(screen.getByLabelText('Reason'), 'Internal reason');
  await click('Save outcome');
  const cancel = screen.getByText('Download cancellation');
  const ics = decodeURIComponent(cancel.href);
  expect(ics).toContain('UID:stable-room@talent-radar');
  expect(ics).toContain('STATUS:CANCELLED');
  expect(ics).toContain('SEQUENCE:2');
  expect(ics).not.toContain('Internal reason');
  expect(screen.getByRole('button', {name:'Send cancellation email'})).toBeTruthy();
  expect(screen.queryByRole('button', {name:'Send invitation email'})).toBeNull();
});
