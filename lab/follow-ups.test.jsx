import React from 'react';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { it, expect, afterEach } from 'vitest';
import { Language, language } from './v2/i18n.js';
import { FollowUps } from './v2/Governance.jsx';

afterEach(cleanup);
function setup(role = 'hiring_manager', pending) {
  const jobs = ['Alpha', 'Bravo'].map((project, i) => ({
    id: 'j' + i,
    project,
    title: 'Engineer',
    questions: [],
    history: [],
  }));
  jobs[0].contractProposal = pending;
  const grant = { can: () => true, has: (r) => role === r };
  const d = {
    jobs,
    candidates: [],
    access: { ...grant, identity: role, forJob: () => grant },
    write: (_, fn, done) => {
      fn({ jobs });
      done();
    },
  };
  const page = (list) => (
    <Language.Provider value={language('vi')}>
      <FollowUps d={d} tasks={[]} jobs={list} />
    </Language.Provider>
  );
  return { jobs, page, ...render(page(jobs)) };
}
it('TC1 counts only actionable rows within the selected project', () => {
  const v = setup('cpo', { value: 'Signed', by: 'hiring_manager' });
  expect(v.queryAllByRole('row')).toHaveLength(2);
  expect(v.queryByRole('combobox')).toBeNull();
  v.rerender(v.page(v.jobs.slice(1)));
  expect(v.queryByRole('table')).toBeNull();
  expect(v.getByText('Không có việc đang chờ')).toBeTruthy();
});
it('TC2 proposes a status for the selected job only, including its reference', () => {
  const v = setup();
  const open = () => {
    fireEvent.click(v.getByText('Cập nhật hợp đồng'));
    const select = v.getByRole('combobox');
    fireEvent.change(select, { target: { value: select.options[2].value } });
  };
  open();
  fireEvent.click(v.getByLabelText('Đóng'));
  expect(v.jobs[1].contractProposal).toBeUndefined();
  open();
  fireEvent.change(v.getByLabelText('Trạng thái mới'), { target: { value: 'Signed' } });
  fireEvent.change(v.getByRole('textbox'), { target: { value: 'REF-2' } });
  fireEvent.click(v.getByText('Đề xuất cập nhật'));
  expect(v.jobs[1].contractProposal).toMatchObject({ value: 'Signed', reference: 'REF-2' });
  expect(v.jobs[0].contractProposal).toBeUndefined();
  expect(v.queryByRole('dialog')).toBeNull();
});
it('TC3 separates proposer from approver and requires the signed reference', () => {
  const proposal = { by: 'cpo', value: 'Signed' };
  const own = setup('cpo', proposal);
  expect(own.queryByRole('table')).toBeNull();
  own.unmount();
  const v = setup('ceo', proposal);
  fireEvent.click(v.getByText('Xem'));
  const field = v.getByRole('textbox');
  expect(field.required).toBe(true);
  fireEvent.change(field, { target: { value: 'REF-1' } });
  fireEvent.click(v.getByRole('button', { name: 'Xác nhận hợp đồng' }));
  expect(v.jobs[0].commercialStatus).toBe('Signed');
  expect(v.jobs[0].contractProposal).toBeUndefined();
});
