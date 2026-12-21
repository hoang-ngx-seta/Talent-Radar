# Talent Radar V2 · Quy tắc tuyển dụng ngày 21/12/2026

## Nghiệm thu trên bản local

1. HM tạo yêu cầu ở [màn yêu cầu](http://localhost:5176/requests/). Giữ hình thức tuyển mới hoặc thay thế để thống kê riêng. Chọn mức kỹ năng L1–L5 và ghi chi tiết trong mô tả hoặc JD.
2. TA/TAM trả hồ sơ cho HM kèm lý do hoặc trình phương án. Thử trả với lý do trống và thử từ chối hẳn. Cả hai thao tác đều phải bị chặn.
3. CPO kiến nghị đồng ý hoặc phản đối kèm giải trình. Thử cả hồ sơ GM 42% trong ngân sách. Sau khi trình, hồ sơ vẫn chờ CEO. CEO theo dõi từ TAM và quyết định cuối. Ngưỡng GM dùng để yêu cầu giải trình.
4. CEO có thể yêu cầu làm rõ, trả về, từ chối hoặc duyệt. Khi duyệt một phần, kiểm tra mã suất, chi phí và phương án xử lý phần còn lại. Nếu số người dưới mức tối thiểu, chờ HM xác nhận khả năng thực hiện.
5. Ở [ứng dụng chính](http://localhost:5176/), thử gửi Offer cho dự án chưa ký. Hệ thống chặn gửi kể cả khi có ngoại lệ cũ. Xác nhận đã ký rồi kiểm tra lại các điều kiện về suất, lương và thời hạn. Offer vượt trần hoặc có thưởng ngoài dự toán cần CPO kiến nghị rồi CEO duyệt.
6. Đổi nguồn nội bộ sang bên ngoài và kiểm tra ngân sách dự phòng. Khoản dự phòng có điều kiện chỉ tính vào ngân sách sử dụng khi kích hoạt. Đối chiếu để một suất không bị tính lương hai lần.

## Phạm vi và giả định

- Bản demo dùng dữ liệu cục bộ. Quyền và lịch sử được kiểm tra trong ứng dụng. Chưa kiểm chứng trên máy chủ hay dữ liệu HRM thật.
- Hồ sơ cũ có loại nhu cầu Pipeline hoặc Backfill và thiếu trạng thái hợp đồng được giữ chờ xác nhận. Hình thức tuyển thay thế là trường riêng.
- PO và anh Hùng còn chốt điều kiện mở chặn Offer trước ký. Chưa tự động mở chặn.
- Dữ liệu thị trường hiện nhập thủ công, tách người nhập và người công bố. Chờ báo giá nguồn chính thống ngày 22/12. Chưa kết nối nhà cung cấp.
- Duyệt kỹ năng nhân viên thuộc module B, dự kiến chuyển về HM/PM. Việc chọn mức kỹ năng trong JD thuộc yêu cầu tuyển dụng.
- Chưa tích hợp timesheet, OT, nhắc việc theo lịch hoặc tự động gia hạn suất. Báo cáo chi phí dùng dữ liệu kế hoạch và cam kết hiện có.

Kiểm thử hồi quy bằng `npm test -- --maxWorkers=4`. Dựng lại bằng `npm run build`. Xem [các ca kiểm thử quyền và ngân sách](../governance.test.jsx).
