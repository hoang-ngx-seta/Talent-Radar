import React from 'react';
import { render, fireEvent, screen } from '@testing-library/react';
import { it, expect } from 'vitest';
import { Preview, Old, sample } from './Preview.jsx';
for (const role of ['hm', 'tam', 'cpo', 'ceo'])
  it(role + ' legacy form', () => {
    const { container } = render(<Old db={sample(role)} lang="vi" />);
    expect(container.querySelector('form')).toBeTruthy();
  });
it('TC7 CPO approves without CEO at target', () => {
  render(<Preview />);
  fireEvent.click(screen.getByText('Gửi TAM'));
  fireEvent.click(screen.getByLabelText('Đã kiểm tra nhân sự nội bộ'));
  proposal('2300');
  click('Trình CPO');
  expect(screen.queryByLabelText('Trình CEO duyệt')).toBeNull();
  click('Mô phỏng HM xác nhận nhân sự');
  change('Lý do của CPO', 'Khách hàng chiến lược');
  click('Duyệt yêu cầu');
  expect(screen.getByText('Đã phê duyệt')).toBeTruthy();
});
it('returns to CPO with a reason and prevents CPO from declining', () => {
  render(<Preview />);
  fireEvent.click(screen.getByRole('button', { name: 'CEO' }));
  for (const label of ['Trả về CPO']) {
    fireEvent.click(screen.getByText(label));
    fireEvent.change(screen.getByPlaceholderText('Nhập lý do'), {
      target: { value: 'Kiểm tra lại ngân sách' },
    });
    fireEvent.click(screen.getByText('Xác nhận'));
  }
  expect(screen.queryByText('Từ chối')).toBeNull();
});
function proposal(high = '2350') {
  for (const [name, value] of Object.entries({ owner: 'Linh Pham', low: '1800', high })) {
    fireEvent.change(document.querySelector('.reviewProposal [name="' + name + '"]'), {
      target: { value },
    });
  }
}
const click = (text) => fireEvent.click(screen.getByRole('button', { name: text }));
const change = (key, value) => fireEvent.change(screen.getByLabelText(key), { target: { value } });
const chooseRemainder = (role = 'CPO') => {
  change('Xử lý phần dư', 'TA Manager');
  if (role === 'CPO') change('Lý do duyệt một phần', 'Rà soát nhu cầu');
  else {
    expect(screen.queryByLabelText('Lý do duyệt một phần')).toBeNull();
    expect(screen.queryByText('Dự phòng khi điều chuyển thất bại')).toBeNull();
  }
};
it('imports and preserves a JD between roles', async () => {
  render(<Preview />);
  const file = new File(
    ['Vị trí: QA Lead\nKỹ năng: Selenium\nTrách nhiệm: Review tests'],
    'qa.txt',
    { type: 'text/plain' },
  );
  fireEvent.change(screen.getByLabelText('Tải JD'), { target: { files: [file] } });
  await screen.findByText('qa.txt');
  click('Áp dụng JD');
  expect(screen.getByDisplayValue('QA Lead')).toBeTruthy();
  click('CEO');
  click('HM');
  expect(screen.getByDisplayValue('QA Lead')).toBeTruthy();
  click('Gửi TAM');
  expect(screen.getByText('qa.txt')).toBeTruthy();
  expect(screen.getAllByText('Review tests').some((el) => !el.closest('.approvalLog'))).toBe(true);
  expect(screen.getByLabelText('Đã kiểm tra nhân sự nội bộ').checked).toBe(false);
});
it('uses TA cap and internal cost on partial approval', () => {
  render(<Preview />);
  click('CPO');
  expect(screen.getByLabelText('Lương offer được duyệt – đến').value).toBe('2050');
  change('Số người được duyệt', '1');
  chooseRemainder();
  expect(screen.getByText('40%')).toBeTruthy();
  click('Duyệt yêu cầu');
  click('Xem 2 vị trí còn lại');
  expect(screen.getByLabelText('Đã kiểm tra nhân sự nội bộ')).toBeTruthy();
});
it('returns to HM and preserves reason', () => {
  render(<Preview />);
  click('CPO');
  click('Trả về HM');
  fireEvent.change(screen.getByPlaceholderText('Nhập lý do'), { target: { value: 'Cần JD mới' } });
  click('Xác nhận');
  expect(screen.getByText('Cần JD mới')).toBeTruthy();
});
it('blocks unchecked reviews, then carries the actual TAM cap', () => {
  render(<Preview />);
  click('TAM');
  click('Trình CPO');
  expect(screen.getByText('Đề xuất nhân sự')).toBeTruthy();
  proposal('2300');
  fireEvent.click(screen.getByLabelText('Đã kiểm tra nhân sự nội bộ'));
  click('Trình CPO');
  expect(screen.getByLabelText('Lương offer được duyệt – đến').value).toBe('2300');
});
it('delegates with a reason and preserves the budget draft', () => {
  render(<Preview />);
  click('CPO');
  change('Lương offer được duyệt – đến', '2150');
  click('Giao người khác duyệt');
  change('Người duyệt', 'demo-cpo');
  fireEvent.change(screen.getByPlaceholderText('Nhập lý do'), {
    target: { value: 'Rà soát độc lập' },
  });
  click('Xác nhận');
  expect(screen.getByText(/Người duyệt Bình/)).toBeTruthy();
  expect(screen.getByLabelText('Lương offer được duyệt – đến').value).toBe('2150');
});
it('routes two remaining seats back to TAM after partial CEO approval', () => {
  render(<Preview />);
  click('CEO');
  click('Xem 1 vị trí');
  expect(screen.getByText('40%')).toBeTruthy();
  chooseRemainder('CEO');
  click('Duyệt 1 vị trí');
  click('Xác nhận');
  click('Xem 2 vị trí còn lại');
  expect(screen.getByLabelText('Đã kiểm tra nhân sự nội bộ')).toBeTruthy();
});
it('accepts a negative recommendation with a rationale and returns to TAM', () => {
  render(<Preview />);
  click('CPO');
  change('Số người được duyệt', '1');
  chooseRemainder();
  fireEvent.click(screen.getByLabelText('Không đồng ý và trình CEO'));
  change('Lý do của CPO', 'Duyệt ngoại lệ');
  click('Trình CEO');
  expect(screen.getByText('Duyệt đề xuất')).toBeTruthy();
  for (const r of ['CPO', 'TAM']) {
    click('Trả về ' + r);
    fireEvent.change(screen.getByPlaceholderText('Nhập lý do'), {
      target: { value: 'Rà soát lại' },
    });
    click('Xác nhận');
  }
  expect(screen.getByText('Đề xuất nhân sự')).toBeTruthy();
});
it('keeps typed JD fields on fill blanks, removes file and rejects oversize files', async () => {
  render(<Preview />);
  const upload = (file) =>
    fireEvent.change(screen.getByLabelText('Tải JD'), { target: { files: [file] } });
  upload(new File(['Title: Tester\nRequirements: SQL'], 'sample.txt'));
  await screen.findByText('sample.txt');
  click('Chỉ điền ô trống');
  expect(screen.getByDisplayValue('Backend Engineer')).toBeTruthy();
  expect(screen.getByDisplayValue('SQL')).toBeTruthy();
  click('Gỡ tệp, giữ nội dung');
  expect(screen.queryByText('sample.txt')).toBeNull();
  upload(new File([new Uint8Array(1048577)], 'big.txt'));
  expect(await screen.findByRole('alert')).toBeTruthy();
});
it('shows the submitted HM values when inspecting earlier roles', () => {
  render(<Preview />);
  change('Vị trí', 'Cloud Developer');
  click('Gửi TAM');
  click('HM');
  expect(screen.getByDisplayValue('Cloud Developer')).toBeTruthy();
  click('TAM');
  expect(screen.getByRole('heading', { name: 'Cloud Developer' })).toBeTruthy();
  expect(document.querySelector('.jobSummary').textContent).toContain('Senior');
  expect(document.querySelector('.jobTable').textContent).toContain('3 người');
});
it('compares staffing sources live on the TAM screen', () => {
  render(<Preview />);
  click('TAM');
  const mix = screen.getByLabelText('Cơ cấu nguồn');
  const external = () => [...mix.rows].find((x) => x.cells[0].textContent === 'Tuyển ngoài');
  expect(external().cells[2].textContent).toBe('2');
  fireEvent.click(screen.getByRole('checkbox', { name: 'Liam Pham' }));
  expect(external().cells[2].textContent).toBe('3');
});
it('presents the monthly P&L and approval basis without status banners', () => {
  render(<Preview />);
  click('CPO');
  expect(screen.getByRole('table', { name: 'Hiệu quả mỗi tháng' }).textContent).toContain('$4,200');
  expect(document.querySelector('main blockquote')).toBeNull();
  click('CEO');
  const decision = screen.getByRole('table', { name: 'So sánh phương án' });
  expect(decision.textContent).toContain('$7,800');
  click('Xem 1 vị trí');
  expect(decision.textContent).toContain('$2,400');
  expect(document.querySelector('main blockquote')).toBeNull();
});
it('uses the same match table for HM, TAM and CPO', () => {
  render(<Preview />);
  for (const role of ['HM', 'TAM', 'CPO']) {
    click(role);
    const table = screen.getByRole('table', { name: 'Nhân sự phù hợp' });
    expect(Array.from(table.rows[0].cells, (x) => x.textContent)).toEqual([
      'Tên',
      'Nguồn',
      'Điểm',
      'Vì sao phù hợp',
      'Sẵn sàng từ',
      'Lịch sử',
      'Đã chọn',
    ]);
    expect(table.rows[1].textContent).toContain('Liam Pham');
    expect(table.querySelector('input') === null).toBe(role === 'CPO');
  }
});
it('rejecting a plan does not reject other plans', () => {
  render(<Preview />);
  click('CEO');
  click('Từ chối 3 vị trí');
  fireEvent.change(screen.getByPlaceholderText('Nhập lý do'), {
    target: { value: 'Vượt hạn mức' },
  });
  click('Xác nhận');
  expect(screen.getByText('Vượt hạn mức')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Duyệt 3 vị trí' })).toBeNull();
  chooseRemainder('CEO');
  click('Duyệt 2 vị trí');
  click('Xác nhận');
  expect(screen.getByText('Đã phê duyệt')).toBeTruthy();
  expect(screen.getByText('Xem 1 vị trí còn lại')).toBeTruthy();
});
it('requires reasons for all rejections and warns at the last option', () => {
  render(<Preview />);
  click('CEO');
  for (const n of [1, 2, 3]) {
    click('Từ chối ' + n + ' vị trí');
    if (n === 3) expect(screen.getByText(/Sẽ từ chối toàn bộ/)).toBeTruthy();
    fireEvent.change(screen.getByPlaceholderText('Nhập lý do'), {
      target: { value: 'Lý do ' + n },
    });
    click('Xác nhận');
  }
  expect(screen.getByRole('heading', { name: 'Đã từ chối' })).toBeTruthy();
  expect(screen.getByText(/Lý do 1.*Lý do 2.*Lý do 3/)).toBeTruthy();
});
