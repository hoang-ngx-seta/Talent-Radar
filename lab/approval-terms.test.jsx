import React from 'react';
import { render, cleanup, fireEvent } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { seed } from './v2/model.js';
import { App } from './v2/main.jsx';

it('TC2 keeps project totals behind the decision tabs for fixed-price approval', () => {
  const panel = open(db => {
    db.jobs.find(j => j.id === 'j6').pricingModel = 'Fixed Price';
  });
  expect(panel.querySelector('.finHeader table')).toBeNull();
  const context = panel.querySelector('.finBody .decisionContext');
  expect(context.querySelector('.projectTotals:not([open]), [role=status]')).toBeTruthy();
});

const open = (change) => {
  window.scrollTo = vi.fn();
  localStorage.clear();
  const db = seed();
  change?.(db);
  localStorage.setItem('seta-workforce-sandbox-v2', JSON.stringify(db));
  cleanup();
  history.replaceState({}, '', '/approvals?role=cpo&modal=job&id=j6&lang=vi');
  render(<App />);
  return document.querySelector('dialog');
};

it('TC1 CPO review opens on the decision, then Nhân sự and Yêu cầu, without a title subline', () => {
  // A second person who fits but was not proposed.
  const panel = open((db) => {
    const j = db.jobs.find((x) => x.id === 'j6');
    db.people.push({ ...db.people.find((p) => p.id === j.selected[0]), id: 'pX', name: 'Khanh Ho', email: 'khanh.ho@example.com' });
  });
  const tabs = [...panel.querySelectorAll('.finTabs [role=tab]')].map((x) => x.textContent);
  expect(tabs.slice(0, 3)).toEqual(['Quyết định', 'Nhân sự', 'Yêu cầu']);
  expect(panel.querySelector('.finHeader span')).toBeNull();
  expect(panel.textContent).not.toContain('Bước hiện tại');
  fireEvent.click(panel.querySelectorAll('.finTabs button')[1]);
  const people = panel.querySelector('table[aria-label="Nhân sự phù hợp"]');
  expect([...people.querySelectorAll('thead th')].map((x) => x.textContent)).toEqual([
    'Tên',
    'Nguồn',
    'Điểm',
    'Vì sao phù hợp',
    'Sẵn sàng từ',
    'Lịch sử',
    'Đã chọn',
  ]);
  // One read-only table: source filter, the proposed person first, nobody to tick.
  expect([...panel.querySelectorAll('.sourceFilter button')].map((x) => x.textContent.replace(/\s*\d+$/, ''))).toEqual([
    'Tất cả',
    'Nội bộ',
    'Talent Pool',
    'Đã liên hệ',
  ]);
  const first = people.querySelector('tbody tr');
  expect(first.textContent).toContain('Liam Pham');
  expect(first.querySelector('.proposedTag').textContent).toBe('Được đề xuất');
  expect(first.lastElementChild.textContent).toContain('TAM');
  expect(people.querySelector('input')).toBeNull();
  const other = [...people.querySelectorAll('tbody tr')].find((r) => r.textContent.includes('Khanh Ho'));
  expect(other.querySelector('.proposedTag')).toBeNull();
  expect(other.querySelector('td:nth-of-type(3)').textContent).toContain('Phù hợp');
  expect(panel.textContent).not.toContain('TAM không chọn');
  expect(panel.querySelector('table[aria-label="Nhân sự được đề xuất"]')).toBeNull();
  expect(panel.textContent).not.toContain('Đối chiếu hồ sơ');
});

it('TC2 proposal tab prefills the HM client rate and uses the agreed finance terms', () => {
  const panel = open();
  expect(panel.querySelector('[name=monthly]').value).toBe('4000');
  for (const text of [
    'Giá bán cho khách',
    'Lương offer tối đa',
    'Lãi gộp',
  ])
    expect(panel.textContent).toContain(text);
  for (const text of ['Trần chi mỗi tháng', 'Trần tổng chi cả kỳ', 'Trần chi mỗi người', 'Lương tối đa bình quân'])
    expect(panel.textContent).not.toContain(text);
});

it('TC2b the TAM proposal sits on the people tab, not on the decision tab', () => {
  const panel = open();
  expect(panel.querySelector('table[aria-label="Đề xuất của TAM"]')).toBeNull();
  fireEvent.click(panel.querySelectorAll('.finTabs button')[1]);
  const table = panel.querySelector('table[aria-label="Đề xuất của TAM"]');
  expect(table.textContent).toContain('Nguồn nhân sự');
  expect(table.textContent).toContain('Dùng 1 người nội bộ, tuyển ngoài 2 người');
  expect(table.textContent).toContain('Chuyên viên tuyển dụng');
});

it('TC3 margins below 30% require CEO approval', () => {
  const panel = open();
  expect(panel.textContent).not.toContain('cần CEO duyệt');
  expect(panel.querySelector('[role=status]')).toBeNull();
  fireEvent.change(panel.querySelector('[name=budget]'), { target: { value: '3500' } });
  fireEvent.change(panel.querySelector('[name=cost-0]'), { target: { value: '2400' } });
  expect(panel.textContent).toContain('Dưới 30%, cần CEO duyệt');
  expect(panel.querySelector('[name=escalate]')).toBeNull();
  expect(panel.querySelector('[name=cpoNote]').required).toBe(true);
  // The suggestion resolves the margin warning, not the CEO step.
  fireEvent.click(panel.querySelector('.decHint button'));
  expect(panel.textContent).not.toContain('cần CEO duyệt');
  expect(panel.querySelector('[name=escalate]')).toBeTruthy();
});

it('TC7 request tab pairs short facts two to a row and gives long text the whole row', () => {
  const panel = open();
  fireEvent.click(panel.querySelectorAll('.finTabs button')[2]);
  const table = panel.querySelector('table.jobTable');
  const first = table.querySelector('tr');
  expect([...first.children].map((x) => x.tagName)).toEqual(['TH', 'TD', 'TH', 'TD']);
  expect(first.children[0].textContent).toBe('Dự án');
  expect(first.children[2].textContent).toBe('Cần trước ngày');
  expect(table.querySelector('tr.decGroup th').colSpan).toBe(4);
  for (const row of table.querySelectorAll('tr[data-wide=true]'))
    expect(row.querySelector('td').colSpan).toBe(3);
});

const cells = (row) => [...row.querySelectorAll('td')].map((x) => x.textContent);
it('TC9 revenue, cost and profit sit in one table and totals multiply by headcount', () => {
  const panel = open();
  const ledger = panel.querySelector('table[aria-label="Doanh thu, chi phí, lợi nhuận"]');
  expect([...ledger.querySelectorAll('thead th')].map((x) => x.textContent)).toEqual([
    'Khoản',
    'Lương / tháng',
    'Chi phí / tháng',
    'Số người',
    'Tổng / tháng',
    'Ghi chú',
  ]);
  // Client rate: 3 people at $4,000.
  expect(ledger.querySelector('[data-row=rate] [name=monthly]').value).toBe('4000');
  expect(ledger.querySelector('[data-row=rate] [name=funded]').value).toBe('3');
  expect(cells(ledger.querySelector('[data-row=rate]'))[2]).toBe('$12,000');
  // Two external hires at $2,050 with 20% overhead.
  const out = ledger.querySelector('[data-row=out]');
  expect(out.querySelector('[name=budget]').value).toBe('2050');
  expect(cells(out).slice(1, 4)).toEqual(['$2,460', '2', '$4,920']);
  expect(cells(ledger.querySelector('[data-row=cost]')).slice(2, 4)).toEqual(['3', '$6,320']);
  expect(ledger.querySelector('[data-row=profit]').textContent).toContain('$5,680');
  expect(panel.querySelector('details.decMore')).toBeNull();
  expect(panel.textContent).not.toContain('Đặt lương riêng cho từng người');
});

it('TC10 a salary set per person inside the table moves cost, profit and margin under it', () => {
  const panel = open();
  const ledger = panel.querySelector('table.ledger');
  fireEvent.click([...ledger.querySelectorAll('button')].find((b) => b.textContent === 'Đặt riêng từng người'));
  const highs = ledger.querySelectorAll('[name^=high-]');
  expect(highs.length).toBe(2);
  expect(ledger.querySelector('[name=budget]')).toBeNull();
  fireEvent.change(highs[1], { target: { value: '5000' } });
  const row = ledger.querySelectorAll('[name^=high-]')[1].closest('tr');
  expect(cells(row).slice(1, 4)).toEqual(['$6,000', '1', '$6,000']);
  expect(ledger.querySelector('[data-row=cost]').textContent).toContain('$9,860');
  expect(ledger.querySelector('[data-row=profit]').textContent).toContain('$2,140');
  expect(ledger.querySelector('[data-row=margin]').textContent).toContain('17,8%');
});

it('TC11 the CEO reads the same table without salary inputs', () => {
  const panel = open();
  fireEvent.click(panel.querySelector('[name=escalate]'));
  fireEvent.change(panel.querySelector('[name=cpoNote]'), { target: { value: 'Xin ý kiến' } });
  fireEvent.click(panel.querySelector('form button[type=submit]'));
  const saved = JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2'));
  expect(saved.jobs.find((x) => x.id === 'j6').gate).toBe('CEO');
  cleanup();
  history.replaceState({}, '', '/approvals?role=ceo&modal=job&id=j6&lang=vi');
  render(<App />);
  const dialog = document.querySelector('dialog');
  // No people tab for the CEO: the TAM and CPO proposals sit in the option table.
  expect([...dialog.querySelectorAll('.finTabs [role=tab]')].map((x) => x.textContent)).toEqual(['Quyết định', 'Yêu cầu', 'Lịch sử']);
  expect(dialog.querySelector('table[aria-label="Nhân sự phù hợp"]')).toBeNull();
  expect(dialog.querySelector('table.decPairs')).toBeNull();
  const lines = dialog.querySelectorAll('table.optionTable tr.proposalLine');
  expect([...lines].map((x) => x.dataset.by)).toEqual(['TAM', 'CPO']);
  expect(lines[0].previousElementSibling.textContent).toContain('TAM đề xuất');
  expect(lines[0].textContent).toContain('Liam Pham (nội bộ)');
  expect(lines[0].textContent).toContain('$1,700 – $2,050');
  for (const text of ['3/3', '$2,050', 'CPO chủ động trình', 'Xin ý kiến'])
    expect(lines[1].textContent).toContain(text);
  expect(dialog.textContent).not.toMatch(/(Trong|Ngoài|Nguồn) ngân sách/);
  const ledger = dialog.querySelector('table.ledger');
  expect(ledger.querySelectorAll('input').length).toBe(0);
  expect(ledger.querySelector('[data-row=rate]').textContent).toContain('$12,000');
  expect(cells(ledger.querySelector('[data-row=out]')).slice(0, 4)).toEqual(['$2,050', '$2,460', '2', '$4,920']);
  expect(ledger.querySelector('[data-row=margin]').textContent).toContain('47,3%');
});

it('TC3b headcount is typed in the money table and there is no separate terms table', () => {
  const panel = open();
  expect(panel.querySelector('table[aria-label="Điều khoản cần duyệt"]')).toBeNull();
  const ledger = panel.querySelector('table.ledger');
  fireEvent.change(ledger.querySelector('[name=funded]'), { target: { value: '2' } });
  expect(cells(ledger.querySelector('[data-row=rate]'))[2]).toBe('$8,000');
  expect(ledger.querySelector('[data-row=cost]').textContent).toContain('$3,860');
  expect(ledger.querySelector('[data-row=margin]').textContent).toContain('51,8%');
  expect(ledger.querySelector('[data-row=rate]').textContent).toContain('1 người còn lại cần phương án xử lý');
  // The CPO is not asked where the budget comes from.
  expect(panel.querySelector('[name=status]')).toBeNull();
  expect(panel.textContent).not.toContain('Nguồn ngân sách');
});

it('treats a request saved as unbudgeted like any other on the CPO screen', () => {
  const panel = open((db) => {
    db.jobs.find((j) => j.id === 'j6').status = 'Unbudgeted';
  });
  const submit = panel.querySelector('form button[type=submit]');
  expect(submit.textContent).toContain('Duyệt yêu cầu');
  expect(panel.querySelector('[name=cpoNote]').required).toBe(false);
  fireEvent.click(submit);
  const saved = JSON.parse(localStorage.getItem('seta-workforce-sandbox-v2')).jobs.find((x) => x.id === 'j6');
  expect(saved).toMatchObject({ gate: 'Approved', status: 'Budgeted' });
});

it('TC4b notes appear only when there is something to act on', () => {
  const panel = open();
  const ledger = panel.querySelector('table.ledger');
  const noteOf = (row) => ledger.querySelector(`[data-row=${row}] .decNote`).textContent;
  expect(noteOf('rate')).toBe('');
  expect(noteOf('in0')).toBe('');
  expect(noteOf('cost')).toBe('');
  expect(panel.textContent).not.toContain('HM đề xuất');
  fireEvent.change(ledger.querySelector('[name=monthly]'), { target: { value: '4200' } });
  expect(noteOf('rate')).toContain('HM đề xuất $4,000');
  fireEvent.change(ledger.querySelector('[name=budget]'), { target: { value: '3900' } });
  expect(noteOf('margin')).toContain('Dưới 30%, cần CEO duyệt');
  expect(panel.querySelector('form button[type=submit]').textContent).toContain('Trình CEO');
});

it('enforces the DM constraint when editing pay without a summary card', () => {
  const panel = open(db => { db.rules.targetDM = 45; });
  const submit = panel.querySelector('footer button.primary');
  const ledger = panel.querySelector('.ledger').closest('details');
  expect(ledger.open).toBe(false);
  expect(submit.textContent).toContain('Duyệt yêu cầu');
  ledger.open = true;
  const changePay = value => fireEvent.change(panel.querySelector('[name=budget]'), { target: { value } });
  changePay('2167');
  expect(submit.textContent).toContain('Trình CEO');
  changePay('2166');
  expect(submit.textContent).toContain('Duyệt yêu cầu');
  expect(ledger.open).toBe(true);
});
