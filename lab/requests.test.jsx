import React from 'react';
import { cleanup, render, fireEvent, within } from '@testing-library/react';
import { it, expect } from 'vitest';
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
    if (!id) fireEvent.click(panel.getByRole('tab', { name: /Nhân sự phù hợp/ }));
    expect(panel.getByRole('table', { name: 'Nhân sự phù hợp' })).toBeTruthy();
    expect(panel.queryByText('Ngân sách · USD/tháng')).toBeNull();
  }
});
it('persists a declined CEO alternative and approves the remaining seat on reload', () => {
  localStorage.clear();
  let panel = open('ceo', 'j7');
  fireEvent.click(panel.getByRole('button', { name: 'Từ chối 2 vị trí' }));
  fireEvent.change(panel.getByPlaceholderText('Nhập lý do'), {
    target: { value: 'Chỉ cần một người' },
  });
  fireEvent.click(panel.getByRole('button', { name: 'Xác nhận' }));
  panel = open('ceo', 'j7');
  expect(panel.getByText('Chỉ cần một người')).toBeTruthy();
  fireEvent.click(panel.getByRole('button', { name: 'Duyệt 1 vị trí' }));
  fireEvent.click(panel.getByRole('button', { name: 'Xác nhận' }));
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
