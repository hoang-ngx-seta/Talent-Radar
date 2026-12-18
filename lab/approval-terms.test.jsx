import React from 'react';
import { render, cleanup, fireEvent } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { seed } from './v2/model.js';
import { App } from './v2/main.jsx';

const open = () => {
  window.scrollTo = vi.fn();
  localStorage.clear();
  localStorage.setItem('seta-workforce-sandbox-v2', JSON.stringify(seed()));
  cleanup();
  history.replaceState({}, '', '/approvals?role=cpo&modal=job&id=j6&lang=vi');
  render(<App />);
  return document.querySelector('dialog');
};

it('TC1 CPO review opens on the decision, then Nhân sự and Yêu cầu, without a title subline', () => {
  const panel = open();
  const tabs = [...panel.querySelectorAll('.finTabs [role=tab]')].map((x) => x.textContent);
  expect(tabs.slice(0, 3)).toEqual(['Quyết định', 'Nhân sự', 'Yêu cầu']);
  expect(panel.querySelector('.finHeader span')).toBeNull();
  expect(panel.textContent).not.toContain('Bước hiện tại');
  fireEvent.click(panel.querySelectorAll('.finTabs button')[1]);
  const people = panel.querySelector('table[aria-label="Nhân sự được đề xuất"]');
  expect([...people.rows[0].cells].map((x) => x.textContent)).toEqual([
    'Tên',
    'Nguồn',
    'Kỹ năng khớp',
    'Cấp bậc',
    'Sẵn sàng từ',
    'Điểm',
    'Đã chọn',
  ]);
  expect(panel.textContent).not.toContain('Đối chiếu hồ sơ');
});

it('TC2 proposal tab prefills the HM client rate and uses the agreed finance terms', () => {
  const panel = open();
  expect(panel.querySelector('[name=monthly]').value).toBe('4000');
  for (const text of [
    'Đề xuất',
    'CPO duyệt',
    'Giá bán cho khách',
    'Lương offer tối đa',
    'Lãi gộp',
    'Đề xuất của TAM',
  ])
    expect(panel.textContent).toContain(text);
  for (const text of ['Trần chi mỗi tháng', 'Trần tổng chi cả kỳ', 'Trần chi mỗi người', 'Lương tối đa bình quân'])
    expect(panel.textContent).not.toContain(text);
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
  // The suggested salary brings the request back within CPO authority.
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
