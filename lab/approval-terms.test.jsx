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

it('TC1 CPO review uses Yêu cầu / Nhân sự / Đề xuất tabs without a title subline', () => {
  const panel = open();
  const tabs = [...panel.querySelectorAll('.finTabs [role=tab]')].map((x) => x.textContent);
  expect(tabs.slice(0, 3)).toEqual(['Yêu cầu', 'Nhân sự', 'Đề xuất']);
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
  fireEvent.click(panel.querySelectorAll('.finTabs button')[2]);
  expect(panel.querySelector('[name=monthly]').value).toBe('4000');
  for (const text of [
    'HM đề xuất',
    'Giá bán cho khách',
    'Biên lợi nhuận tối thiểu',
    'Lương offer tối đa',
    'Chi phí ngoài lương',
    'Biên lợi nhuận dự kiến',
  ])
    expect(panel.textContent).toContain(text);
  for (const text of ['Trần tổng chi cả kỳ', 'Trần chi mỗi người', 'Lương tối đa bình quân'])
    expect(panel.textContent).not.toContain(text);
});

it('TC3 margins below 30% require CEO approval', () => {
  const panel = open();
  fireEvent.click(panel.querySelectorAll('.finTabs button')[2]);
  expect(panel.textContent).not.toContain('cần CEO duyệt');
  for (const input of panel.querySelectorAll('input[name^="high-"]'))
    fireEvent.change(input, { target: { value: '3500' } });
  fireEvent.change(panel.querySelector('[name=cost-0]'), { target: { value: '2400' } });
  expect(panel.textContent).toMatch(/thấp hơn 30%, cần CEO duyệt/);
  expect(panel.querySelector('[name=escalate]')).toBeNull();
  expect(panel.querySelector('[name=cpoNote]').required).toBe(true);
});
