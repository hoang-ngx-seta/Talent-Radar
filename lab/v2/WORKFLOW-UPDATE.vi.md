# Talent Radar V2 · Quy tắc tuyển dụng ngày 22/12/2026

## Nghiệm thu trên bản local

Áp dụng [C01–C15](../../docs/po/16-quyet-dinh.md). Nếu duyệt dưới mức tối thiểu, chỉ mở tuyển khi HM xác nhận.

1. HM tạo yêu cầu ở [màn yêu cầu](http://localhost:5176/requests/). Giữ hình thức tuyển mới hoặc thay thế để thống kê riêng. Chọn mức kỹ năng L1–L5 và ghi chi tiết trong mô tả hoặc JD.
2. TA/TAM trả hồ sơ cho HM kèm lý do hoặc trình phương án. Thử trả với lý do trống và thử từ chối hẳn. Cả hai thao tác đều phải bị chặn.
3. CPO duyệt yêu cầu và khoảng lương Offer khi GM và DM cùng đạt mục tiêu, trong ngân sách và không có ngoại lệ. CEO theo dõi từ TAM và chỉ quyết định ngoại lệ. Thử GM 42% và DM đạt mục tiêu, sau đó hạ riêng DM xuống dưới mục tiêu. Chỉ lần sau mới có việc chờ CEO.
4. CEO có thể yêu cầu làm rõ, trả về, từ chối hoặc duyệt. Khi duyệt một phần, kiểm tra số người theo nhóm điều kiện, chi phí và phương án xử lý phần còn lại. Nếu số người dưới mức tối thiểu, chờ HM xác nhận khả năng thực hiện.
5. Ở [ứng dụng chính](http://localhost:5176/), thử gửi Offer cho dự án chưa ký. Hệ thống chặn gửi kể cả khi có ngoại lệ cũ. Xác nhận đã ký rồi kiểm tra lại các điều kiện về số lượng, lương và thời hạn. Offer vượt trần hoặc có thưởng ngoài dự toán cần CPO kiến nghị rồi CEO duyệt.
6. Đổi nguồn nội bộ sang bên ngoài và kiểm tra ngân sách dự phòng. Khoản dự phòng có điều kiện chỉ tính vào ngân sách sử dụng khi kích hoạt. Đối chiếu để mỗi người chỉ được tính lương một lần.

## Phạm vi và giả định

- Bản demo dùng dữ liệu cục bộ. Quyền và lịch sử được kiểm tra trong ứng dụng. Chưa kiểm chứng trên máy chủ hay dữ liệu HRM thật.
- Hồ sơ cũ có loại nhu cầu Pipeline hoặc Backfill và thiếu trạng thái hợp đồng được giữ chờ xác nhận. Hình thức tuyển thay thế là trường riêng.
- PO và anh Hùng còn chốt điều kiện mở chặn Offer trước ký. Chưa tự động mở chặn.
- CPO khai báo nguồn được phép sử dụng. TAM có thể dán tối đa 500 dòng từ bảng tính theo thứ tự vị trí, cấp bậc, thành phố, ngày khảo sát YYYY-MM-DD, P25, P50, P75, số mẫu. Cột cách nhau bằng Tab, lương gross tháng theo USD. CPO khác người nhập mới được công bố. Chưa có kết nối nhà cung cấp.
- Trên bản mẫu, Tổng quan và Kỹ năng đã mở. HM/PM dùng vai trò hiring_manager để xác minh kỹ năng, trong phạm vi nhân sự được phân công. Người tự đánh giá không duyệt chính mình. Dữ liệu cũ cần có liên kết managerId hoặc phân công dự án hợp lệ.
- Báo cáo hình thức tuyển đếm số người được duyệt theo quyết định của CPO hoặc CEO, kể cả yêu cầu đã đóng theo phạm vi được xem. Bộ lọc dùng tháng quyết định, BU và dự án. Không suy diễn loại tuyển hoặc ngày duyệt cho dữ liệu thiếu thông tin.
- HM hoặc CPO đề xuất trạng thái hợp đồng, CPO hoặc CEO khác người đề xuất xác nhận. Chờ ký là trạng thái hiển thị của Offer đã duyệt. Bản ghi vẫn giữ kết quả duyệt ngân sách. Không được gửi trước ký.
- Khi hủy nhu cầu còn Offer đã gửi hoặc đã được nhận lời, TAM nhập mã hồ sơ xử lý ngoài hệ thống. CPO độc lập ghi nhận kết quả thu hồi. Cả hai bước ở Tổng quan. Việc xử lý với ứng viên do HR và pháp chế thực hiện riêng.
- Tại Tổng quan, CPO nhập theo chứng từ của Finance tổng giờ thường, OT, chi phí kế hoạch và thực tế theo từng yêu cầu và tháng. Chi phí thực tế phải gồm OT. Mã bảng công mới tạo một lần điều chỉnh, không cộng trùng. Chưa đồng bộ tự động với hệ thống chấm công.
- Nhắc việc trong ứng dụng áp dụng cho nhóm có phê duyệt sắp hết hạn trong bảy ngày và lịch liên hệ lại khi chờ ký. Chưa có dịch vụ gửi thông báo nền hay tự động gia hạn quyền tuyển.

## Kiểm tra và tích hợp

Chạy `npm test -- --maxWorkers=4`, `node --test integration/workflow-store.test.mjs` và `npm run build`. Với Chrome và playwright-core, khởi động `npm run preview -- --port 5176` rồi chạy `node lab/ui-audit/recruitment.cjs`. Có thể đặt AUDIT_PLAYWRIGHT thành đường dẫn tới gói playwright-core.

Bộ lưu trữ `integration/workflow-store.mjs` dành cho máy chủ Node 24. Mỗi tổ chức dùng một tệp SQLite riêng. Ứng dụng chủ xác thực người dùng và truyền ID từ phiên đăng nhập, không lấy ID từ nội dung yêu cầu. Hàm run kiểm tra phiên bản và quyền trong giao dịch cho review, send, settle. Các thay đổi ở trình duyệt vẫn lưu cục bộ. Chưa kết nối bộ lưu trữ với API Hiring hoặc dữ liệu HRM thật.
