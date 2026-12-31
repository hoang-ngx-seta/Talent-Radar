import React from 'react';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { App } from './v2/main.jsx';
import { ExecutiveMonitor } from './v2/requests/Approval.jsx';
import { seed } from './v2/model.js';
import { policyFor, assertWrite } from './v2/access.js';
import { executiveReview } from './v2/workflow.js';

const key = 'seta-workforce-sandbox-v2';
afterEach(() => { cleanup(); localStorage.clear(); });
function open(section='monitor', role='ceo') {
  window.scrollTo = vi.fn();
  const db = seed();
  db.jobs[6].reviewHold = {time:1};
  localStorage.setItem(key, JSON.stringify(db));
  history.replaceState({}, '', '/approvals?role='+role+'&lang=vi&section='+section);
  return render(<App/>);
}

it('separates approvals and history, searches monitored requests and asks without changing gates', () => {
  const view = open();
  const panel = document.querySelector('.ceoMonitor');
  expect(panel.textContent).toContain('Chờ tôi duyệt (1)');
  expect(panel.textContent).toContain('Theo dõi (1)');
  expect(panel.textContent).not.toContain('Business Analyst');
  expect(panel.querySelector('form,textarea,select')).toBeNull();
  const input = panel.querySelector('input');
  fireEvent.change(input,{target:{value:'abcxyz'}});
  expect(panel.textContent).toContain('Không tìm thấy');
  fireEvent.change(input,{target:{value:'Aeris'}});
  fireEvent.click(view.getByText('Backend Engineer'));
  const dialog = document.querySelector('dialog');
  expect(dialog.textContent).not.toMatch(/Yêu cầu CPO xem lại|Cho phép tiếp tục/);
  fireEvent.click(dialog.querySelector('.ceoDiscussion summary'));
  fireEvent.change(view.getByLabelText('Người nhận'),{target:{value:'TAM'}});
  fireEvent.change(view.getByLabelText('Câu hỏi'),{target:{value:'Ngày bắt đầu?'}});
  fireEvent.click(view.getByText('Gửi câu hỏi'));
  const job = JSON.parse(localStorage.getItem(key)).jobs[6];
  expect(job.gate).toBe('CPO');
  expect(job.questions.at(-1)).toMatchObject({recipient:'TAM',reason:'Ngày bắt đầu?'});
  expect(job.history.at(-1)).toMatchObject({action:'question'});
  expect(job.reviewHold).toEqual({time:1});
});

it('counts changes and offers once and scopes the English table and financial fields', () => {
  const db = seed();
  const jobs = db.jobs.slice(0,6);
  jobs.forEach(j => j.workflow=true);
  jobs[0].amendment={gate:'CEO'};
  jobs[1].changeSource={gate:'CEO'};
  jobs[2].gate='TA Manager';
  const access=policyFor(db,'ceo');
  const d={db,jobs,route:{section:'monitor'},pending:[...jobs.slice(0,2),db.jobs[7]],offersPending:[{}],
    access:{...access,includesJob:j=>j!==jobs[5],forJob:j=>j===jobs[3]?{can:()=>true,field:()=>0}:access.forJob(j)},
    search:()=>true,query:()=>null,open:vi.fn()};
  for(const j of jobs.slice(3,5)) Object.assign(j,{monthly:4000,cost:4000,funded:1,qty:1});
  const view=render(<ExecutiveMonitor d={d} l={{lang:'en'}}/>);
  expect(view.getByText('Awaiting my approval (4)')).toBeTruthy();
  expect(view.getByText('Monitoring (3)')).toBeTruthy();
  expect(view.queryByText(jobs[5].title)).toBeNull();
  expect(view.getByText('Pending TAM review')).toBeTruthy();
  const rows=document.querySelectorAll('tbody tr');
  expect(rows[1].cells[3].textContent).toBe('—');
  expect(rows[2].cells[3].textContent).toBe('0%');
  fireEvent.click(rows[2]);
  expect(d.open).toHaveBeenCalledWith('job',jobs[4].id);
});

it('rejects unsupported recipients, obsolete actions and direct changes to legacy flags',()=>{
  const db=seed(), j=db.jobs[6], a=policyFor(db,'ceo'), before=structuredClone(db);
  expect(()=>executiveReview(db,j.id,'question','test',a,'CEO')).toThrow();
  for(const action of ['review','resume']) expect(()=>executiveReview(db,j.id,action,'test',a)).toThrow();
  expect(db).toEqual(before);
  j.reviewHold={time:1};
  expect(()=>assertWrite(before,db,a)).toThrow();
});

it('keeps the history route and switches back to the decision queue',()=>{
  const view=open('decisions');
  expect(view.getByText('Lịch sử quyết định',{selector:'button'}).getAttribute('aria-pressed')).toBe('true');
  expect(document.querySelector('.ceoMonitor table')).toBeNull();
  fireEvent.click(view.getByText('Chờ tôi duyệt (1)'));
  expect(document.body.textContent).toContain('Business Analyst');
  fireEvent.click(view.getByText('Theo dõi (1)'));
  expect(document.querySelector('.ceoMonitor tbody')).toBeTruthy();
});

it.each(['cpo','ta_manager'])('keeps monitoring out of the %s queue', role=>{
  open('',role);
  expect(document.querySelector('.ceoMonitor')).toBeNull();
});

it('opens the CEO queue without a bar above it and links to the other views from its header',()=>{
  const view=open('');
  expect(document.querySelector('.ceoMonitor')).toBeNull();
  expect(view.queryByText('Chờ tôi duyệt (1)')).toBeNull();
  const links=document.querySelector('.reviewMode .monitorLinks');
  expect([...links.children].map(x=>x.textContent)).toEqual(['Theo dõi (1)','Lịch sử quyết định']);
  fireEvent.click(links.children[0]);
  expect(document.querySelector('.ceoMonitor tbody')).toBeTruthy();
});
