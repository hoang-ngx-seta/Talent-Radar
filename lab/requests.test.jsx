import React from 'react';
import { cleanup, render, fireEvent, within, waitFor } from '@testing-library/react';
import { it, expect, vi } from 'vitest';
import { seed } from './v2/model.js';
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
    expect(panel.getByRole('table', { name: id ? 'Nhân sự được đề xuất' : 'Nhân sự phù hợp' })).toBeTruthy();
    expect(panel.queryByText('Ngân sách · USD/tháng')).toBeNull();
  }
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
  // TC3: the person drawer shows the score, the reasons and the history as tables.
  fireEvent.click(row.querySelector('.jdName'));
  const drawer = document.querySelector('dialog.jdDrawer');
  const heads = (name) =>
    [...drawer.querySelectorAll(`table[aria-label="${name}"] thead th`)].map((x) => x.textContent);
  expect(drawer.querySelector('.personDetail h3').textContent).toMatch(/Điểm phù hợp \d+%/);
  expect(heads('Đối chiếu yêu cầu')).toEqual(['Phù hợp', 'Chưa phù hợp', 'Cần xác minh']);
  expect(drawer.querySelector('.personChecks').textContent).toContain('Thiếu Go');
  expect(heads('Kỹ năng')).toEqual(['Kỹ năng', 'Mức', 'Số năm', 'Yêu cầu']);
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
    await answer(true);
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
  fireEvent.click(panel.getByRole('radio', { name: /^1 người/ }));
  fireEvent.click(panel.getByRole('button', { name: 'Duyệt 1 người' }));
  const saved = JSON.parse(localStorage.getItem(key));
  expect(saved.jobs.find((x) => x.id === 'j7')).toMatchObject({ gate: 'Approved', qty: 1 });
  expect(saved.jobs.find((x) => x.parent === 'j7')).toMatchObject({ gate: 'CPO', qty: 1 });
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
