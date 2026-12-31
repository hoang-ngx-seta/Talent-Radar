import React from 'react';
import { cleanup, render, fireEvent, within, waitFor } from '@testing-library/react';
import { it, expect, vi } from 'vitest';
import { seed, date, upgrade } from './v2/model.js';
import { App } from './v2/main.jsx';
const key = 'seta-workforce-sandbox-v2';
function open(role, id) {
  cleanup();
  history.replaceState(
    {},
    '',
    (id ? '/approvals?modal=job&id=' + id : '/demand?modal=create') + '&lang=vi&role=' + role,
  );
  render(<App />);
  return within(document.querySelector('dialog'));
}
it('uses the same shortlist in the actual create and approval dialogs', () => {
  localStorage.clear();
  for (const [role, id] of [['hiring_manager'], ['cpo', 'j6']]) {
    const panel = open(role, id);
    if (!id) {
      for (const [key, value] of Object.entries({title:'Developer', city:'Hà Nội', client:'Aeris'}))
        fireEvent.change(document.querySelector('dialog [name='+key+']'), {target:{value}});
      fireEvent.change(document.querySelector('dialog [name=skills]'), { target: { value: 'Go' } });
      fireEvent.click(panel.getByRole('button', { name: 'Lưu nháp' }));
      fireEvent.click(panel.getByRole('tab', { name: /Nhân sự phù hợp/ }));
    }
    if(id){fireEvent.click(panel.getByRole('tab',{name:'Nhân sự'}));}
    expect(panel.getByRole('table', { name: 'Nhân sự phù hợp' })).toBeTruthy();
    expect(panel.queryByText('Ngân sách · USD/tháng')).toBeNull();
  }
});
it('TC1 keeps return available without a separate discussion in CEO approval', () => {
  localStorage.clear();
  const panel = open('ceo', 'j7');
  const body = panel.getByRole('tabpanel');
  expect(body.querySelector('.ceoDiscussion')).toBeNull();
  expect(panel.getByLabelText('Trả về')).toBeTruthy();
  fireEvent.change(panel.getByLabelText('Số người được duyệt'), { target: { value: '1' } });
  expect(body.contains(panel.getByLabelText('Xử lý phần dư'))).toBe(true);
  expect(panel.getAllByText('Biên dự kiến dưới 30%, cần CEO duyệt.')).toHaveLength(1);
  // The CEO has no people tab: both proposals are on the decision tab.
  expect(panel.getAllByRole('tab').map((x) => x.textContent)).toEqual(['Quyết định', 'Yêu cầu', 'Lịch sử']);
  fireEvent.click(panel.getByRole('tab', { name: 'Yêu cầu' }));
  expect(body.querySelector('.decisionContext').hidden).toBe(true);
  fireEvent.click(panel.getByRole('tab', { name: 'Quyết định' }));
  expect(panel.getByLabelText('Số người được duyệt').value).toBe('1');
  expect(body.contains(panel.getByRole('button', {name:'Duyệt 1 người'}))).toBe(false);
});
const answer = async (yes) => {
  const box = await waitFor(() => {
    const el = document.querySelector('.askBox');
    if (!el) throw Error('no question');
    return el;
  });
  // TC1: the question is a modal dialog, so it sits above the builder popup.
  expect(box.closest('dialog.askBack').open).toBe(true);
  fireEvent.click(box.querySelectorAll('button')[yes ? 1 : 0]);
  await waitFor(() => expect(document.querySelector('.askBox')).toBeNull());
};
it('TC7 separates gaps from unknowns and clears only the confirmed draft group', async () => {
  localStorage.clear();
  const data = seed();
  data.people[1].levels = { AWS: 4, Terraform: 3 };
  data.people[1].experience = {};
  data.people[1].assignments = [{ project: 'Atlas', pct: 50, start: '2026-01-01', end: '2026-06-30' }];
  localStorage.setItem(key, JSON.stringify(data));
  const other = 'seta-hiring-draft-v3/recruiter/new';
  localStorage.setItem(other, 'other draft');
  const panel = open('hiring_manager');
  const form = document.querySelector('.jdBuilder');
  const button = (name) => fireEvent.click(panel.getByRole('button', { name }));
  const set = (name, value) =>
    fireEvent.change(form.elements.namedItem(name), { target: { value } });
  expect(form.querySelector('.jdDescriptions summary').textContent).toBe('Mô tả chi tiết');
  set('title', 'Cloud');
  set('skills', 'AWS, Go');
  set('years0', '3');
  button('Lưu nháp');
  fireEvent.click(form.querySelector('#part-tab-2'));
  const row = form.querySelector('[aria-label="Tuan Vu"]').closest('tr');
  expect(row.querySelector('[data-kind=met]').textContent).toContain('AWS');
  expect(row.querySelector('[data-kind=gap]').textContent).toContain('Thiếu Go');
  expect(row.querySelector('[data-kind=verify]').textContent).toContain('Kinh nghiệm AWS');
  // TC3: keep gaps visible and disclose the score calculation on demand.
  fireEvent.click(row.querySelector('.jdName'));
  const drawer = document.querySelector('dialog.jdDrawer');
  const heads = (name) =>
    [...drawer.querySelectorAll(`table[aria-label="${name}"] thead th`)].map((x) => x.textContent);
  expect(drawer.querySelector('.personDetail h3').textContent).toMatch(/Điểm phù hợp \d+%/);
  expect(drawer.querySelector('.personFit details').open).toBe(false);
  expect(drawer.querySelector('.personChecks').textContent).toContain('Kinh nghiệm AWS');
  expect(drawer.querySelector('.personChecks').textContent).toContain('Thiếu Go');
  expect(heads('Kỹ năng')).toEqual(['Kỹ năng', 'Mức hiện tại', 'Mức yêu cầu', 'Số năm']);
  expect(drawer.querySelector('table[aria-label="Kỹ năng"] tbody').textContent).toContain('Bắt buộc');
  expect(heads('Lịch sử phân bổ')).toEqual(['Dự án', '%', 'Từ', 'Đến']);
  expect(drawer.querySelector('table[aria-label="Lịch sử phân bổ"] tbody').textContent).toBe(
    'Atlas50%01/01/202630/06/2026',
  );
  expect(drawer.querySelector('.personFacts').textContent).toContain('Nội bộ');
  fireEvent.click(drawer.querySelector('.jdHead button'));
  fireEvent.click(form.querySelector('#part-tab-0'));
  button('Thêm vị trí');
  set('title', 'Second');
  // TC2: the footer no longer counts positions and people.
  expect(form.querySelector('.jdFoot b')).toBeNull();
  expect(form.querySelector('.jdFoot').textContent).not.toContain('vị trí /');
  expect(form.querySelector('.jdFoot').textContent).not.toContain('Chờ đề xuất');
  try {
    button('Xóa tất cả thông tin');
    await answer(false);
    expect(form.elements.title.value).toBe('Second');
    button('Xóa tất cả thông tin');
    const reason = await waitFor(()=>{const el=document.querySelector('.askBox input');expect(el).toBeTruthy();return el;});
    expect(reason.closest('.askBox').querySelector('button.primary').disabled).toBe(true);
    fireEvent.change(reason,{target:{value:'Dừng tuyển'}});
    await answer(true);
    expect(JSON.parse(localStorage.getItem('seta-hiring-draft-v3/hiring_manager/new/history'))[0])
      .toMatchObject({reason:'Dừng tuyển',count:2,state:'Cancelled',by:'hiring_manager'});
    expect(form.querySelector('.jdSwitch')).toBeNull();
    expect(form.elements.title.value).toBe('');
    expect(form.querySelector('.jdPeople')).toBeNull();
    expect(localStorage.getItem('seta-hiring-draft-v3/hiring_manager/new')).toBeNull();
    expect(localStorage.getItem(other)).toBe('other draft');
    expect(JSON.parse(localStorage.getItem(key)).jobs).toEqual(data.jobs);
    open('hiring_manager');
    expect(document.querySelector('.jdBuilder [name=title]').value).toBe('');
  } finally {
    vi.unstubAllGlobals();
  }
});
it('lets the CEO approve fewer people, or decline the whole request, and keeps the remaining seat on reload', () => {
  localStorage.clear();
  let panel = open('ceo', 'j7');
  fireEvent.click(panel.getByRole('button', { name: 'Từ chối' }));
  fireEvent.change(panel.getByPlaceholderText('Nhập lý do'), {
    target: { value: 'Chỉ cần một người' },
  });
  fireEvent.click(panel.getByRole('button', { name: 'Xác nhận' }));
  expect(JSON.parse(localStorage.getItem(key)).jobs.find((x) => x.id === 'j7').gate).toBe('Declined');
  localStorage.clear();
  panel = open('ceo', 'j7');
  fireEvent.change(panel.getByLabelText('Số người được duyệt'), { target: { value: '1' } });
  fireEvent.change(panel.getByLabelText('Xử lý phần dư'),{target:{value:'TA Manager'}});
  expect(panel.queryByLabelText('Lý do duyệt một phần')).toBeNull();
  expect(panel.queryByLabelText('Giải trình của CEO khi có ngoại lệ')).toBeNull();
  // One table: both proposals sit under an option row, none in a table of their own.
  expect(document.querySelectorAll('table.decPairs')).toHaveLength(0);
  const [tam, cpo] = document.querySelectorAll('table.optionTable tr.proposalLine');
  expect(tam.dataset.by).toBe('TAM');
  expect(tam.textContent).toContain('(nội bộ)');
  // The CPO line keeps the submitted headcount while the CEO tries one person.
  expect(cpo.dataset.by).toBe('CPO');
  expect(cpo.textContent).toContain('2/2');
  expect(cpo.textContent).toContain('Biên lợi nhuận gộp dưới mức yêu cầu 30%');
  expect(panel.getByRole('tabpanel').textContent).not.toMatch(/(Trong|Ngoài|Nguồn) ngân sách/);
  fireEvent.click(panel.getByRole('button', { name: 'Duyệt 1 người' }));
  const saved = JSON.parse(localStorage.getItem(key));
  expect(saved.jobs.find((x) => x.id === 'j7')).toMatchObject({ gate: 'Approved', qty: 1 });
  const remaining = saved.jobs.find((x) => x.parent === 'j7');
  expect(remaining).toMatchObject({ gate: 'TA Manager', qty: 1 });
  open('ta_manager', remaining.id);
  expect(document.querySelector('dialog')).toBeTruthy();
  expect(JSON.parse(localStorage.getItem(key)).jobs.find(x => x.id === remaining.id))
    .toMatchObject({ parent: 'j7', gate: 'TA Manager', qty: 1 });
});
it('stores the original JD and the extracted fields across a real HM to TAM reload', async () => {
  localStorage.clear();
  const hm = open('hiring_manager');
  const text =
    'Vị trí: Cloud Architect\nKỹ năng: Docker\nDự án: Aeris\nTrách nhiệm: Rà soát kiến trúc';
  const file = new File([text], 'cloud.txt', { type: 'text/plain' });
  fireEvent.change(document.querySelector('dialog [name=title]'), { target: { value: 'Draft' } });
  fireEvent.change(hm.getByLabelText('Tải JD'), { target: { files: [file] } });
  fireEvent.click(await hm.findByRole('button', { name: 'Áp dụng JD' }));
  fireEvent.change(document.querySelector('[name=city]'), { target: { value: 'Hà Nội' } });
  fireEvent.click(hm.getByRole('tab', { name: /Nhân sự phù hợp/ }));
  fireEvent.click(document.querySelector('dialog form button[type=submit]'));
  const job = JSON.parse(localStorage.getItem(key)).jobs.at(-1);
  expect(job.title).toBe('Cloud Architect');
  expect(Buffer.from(job.attachment.bytes, 'base64').toString()).toBe(text);
  const ta = open('ta_manager', job.id);
  expect(ta.getByRole('link', { name: 'cloud.txt' })).toBeTruthy();
  expect(ta.getByRole('table', { name: 'Nhân sự phù hợp' })).toBeTruthy();
  expect(ta.getByText('Rà soát kiến trúc')).toBeTruthy();
});
it('TC4 TAM people tab filters three sources and lists partial matches with the reason', () => {
  localStorage.clear();
  const data = seed();
  const j = {
    id: 'ta4',
    title: 'Cloud',
    client: 'Aeris',
    skills: ['AWS', 'Go'],
    workflow: true,
    gate: 'TA Manager',
    qty: 2,
    filled: 0,
    requesterId: 'hiring_manager',
    monthly: 4000,
    due: date(20),
    history: [{ role: 'Hiring Manager', time: Date.now() }],
  };
  data.jobs.push(j);
  upgrade(data);
  localStorage.setItem(key, JSON.stringify(data));
  const panel = open('ta_manager', j.id);
  fireEvent.click(panel.getByRole('tab', { name: 'Nhân sự' }));
  const filter = document.querySelector('dialog .sourceFilter');
  expect([...filter.querySelectorAll('button')].map((x) => x.textContent.replace(/\s*\d+$/, ''))).toEqual([
    'Tất cả',
    'Nội bộ',
    'Talent Pool',
    'Đã liên hệ',
  ]);
  const table = panel.getByRole('table', { name: 'Nhân sự phù hợp' });
  expect([...table.rows[0].cells].map((x) => x.textContent)).toEqual([
    'Tên',
    'Nguồn',
    'Điểm',
    'Vì sao phù hợp',
    'Sẵn sàng từ',
    'Lịch sử',
    'Đã chọn',
  ]);
  // Tuan Vu knows AWS but not Go: listed with the gap, not selectable.
  const row = table.querySelector('[aria-label="Tuan Vu"]').closest('tr');
  expect(row.querySelector('[aria-label="Tuan Vu"]').disabled).toBe(true);
  expect(row.querySelector('.taBlocked').textContent).toBe('Thiếu kỹ năng bắt buộc');
  expect(row.querySelector('[data-kind=gap]').textContent).toContain('Thiếu Go');
  expect(row.querySelector('[data-kind=met]').textContent).toContain('AWS');
  // The source filter narrows the list and its count matches the rows.
  const staff = filter.querySelectorAll('button')[1];
  fireEvent.click(staff);
  expect(table.querySelectorAll('tbody tr').length).toBe(+staff.querySelector('b').textContent);
  expect([...table.querySelectorAll('tbody tr')].every((r) => r.cells[1].textContent === 'Nội bộ')).toBe(true);
  fireEvent.click(filter.querySelectorAll('button')[3]);
  if (!+filter.querySelectorAll('button')[3].querySelector('b').textContent)
    expect(table.querySelector('tbody').textContent).toBe('Chưa có ứng viên đã liên hệ khớp kỹ năng yêu cầu.');
});
it('TC8 request list card shows the title, one status tag, project with headcount and a short date', () => {
  localStorage.clear();
  const data = seed();
  data.jobs.push({
    id: 'ta8',
    title: 'Cloud',
    client: 'Aeris',
    skills: ['AWS'],
    workflow: true,
    gate: 'TA Manager',
    qty: 2,
    filled: 0,
    requesterId: 'hiring_manager',
    monthly: 4000,
    due: '2027-01-07',
    history: [{ role: 'Hiring Manager', time: Date.now() }],
  });
  upgrade(data);
  localStorage.setItem(key, JSON.stringify(data));
  cleanup();
  history.replaceState({}, '', '/approvals?lang=vi&role=ta_manager');
  render(<App />);
  const card = [...document.querySelectorAll('.reviewRows button')].find((x) =>
    x.textContent.includes('Cloud'),
  );
  expect(card.querySelector('.railJob').textContent).toBe('Cloud');
  expect(card.querySelectorAll('.railState').length).toBe(1);
  expect(card.querySelector('.railState').textContent).toBe('Chờ TAM xem xét');
  expect(card.querySelector('.railMeta span').textContent).toBe('Aeris, 2 người');
  expect(card.querySelector('time').textContent).toBe('07/01/27');
  expect(card.querySelector('.pendingEdit')).toBeNull();
});
