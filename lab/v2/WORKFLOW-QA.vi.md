# Kiểm thử luồng Talent Radar V2

> [Quyết định PO 22/12/2026](../../docs/po/16-quyet-dinh.md) thay thế quy định cũ về quyền, Offer, điều chuyển và ngân sách. Các mô tả demo trước ngày này chỉ dùng để đối chiếu lịch sử.

> Ưu tiên [quy tắc cập nhật ngày 22/12](WORKFLOW-UPDATE.vi.md) khi có khác biệt. Các tình huống nghiệm thu bao gồm cả phần chưa triển khai.

Đối chiếu với [32 tình huống nghiệm thu](WORKFLOW-DECISIONS.vi.md). Các số dưới đây trỏ đến mục 7. Mỗi dòng ghi phạm vi có kiểm thử liên quan và bước cần thử thêm trên trình duyệt. Kết quả tự động chưa xác nhận toàn bộ 32 tình huống.

Chạy từ thư mục gốc bằng `npm test -- --maxWorkers=4` và `npm run build`. Lần chạy ngày 21/12/2026 có 442 test qua trong 33 tệp, build thành công. Xem [bộ test bổ sung](../workflow-decisions.test.jsx). Các tệp kiểm thử trong bảng nằm trong thư mục lab.

| Mã | Phạm vi kiểm thử liên quan | Nghiệm thu thêm |
|---|---|---|
| 01–03, 11 | approval-routing, approval-finance, approval-terms, recruitment-r1. GM, DM và chi phí phát sinh | Thử cả hai chỉ số bằng mục tiêu và trong ngân sách. CPO duyệt, CEO chỉ theo dõi. Hạ riêng từng chỉ số, thử vượt trần và kiểm tra chuyển CEO. Bỏ dữ liệu chi phí phải chặn duyệt. |
| 05–10, 13 | workflow, workflow-decisions, requests. Quyền trả hồ sơ, số lượng tối thiểu, đổi cơ cấu FTE, hạn giữ và câu hỏi của CEO | Thử cả bốn cách xử lý nhu cầu còn thiếu hai người khi duyệt 3/5. Đối chiếu báo cáo, lịch nghỉ và lịch sử sau khi gửi lại. |
| 12, 18–19, 31 | candidate-flow, workflow-decisions. Ngoại lệ pipeline, kiểm soát số lượng, mở lại và khôi phục đơn liên quan | Hai tab cùng gửi khi chỉ được gửi thêm một Offer. Kiểm tra chỉ một lần gửi được lưu và thử lại khi có hai ứng viên đã nhận lời. |
| 14–17 | recruiting, workflow-decisions, workforce. Sửa JD, xử lý phân bổ khi hủy, phiếu đánh giá và chủ đơn | Đổi Primary, xem lại chủ từng đơn và số người được tính. Thử thêm kỹ năng bắt buộc và trường hợp toàn bộ phiếu No Hire. Cần hoàn thiện giao diện chọn người đánh giá độc lập và phân loại phiếu bắt buộc. |
| 20–23 | ta, candidate-flow, workflow-decisions. Quyền dùng CV, điểm cũ và xử lý dữ liệu liên quan | Chưa tái hiện chính xác lỗi Jamie ở #22. So sánh ID giữa danh sách gợi ý và Pool dưới cùng tài khoản, dự án, bộ lọc Contacted và thời hạn đồng ý. Chưa kiểm chứng tích hợp gửi CV ra ngoài. |
| 24–26 | handoff, workflow-decisions. SLA theo giai đoạn, ngày gia nhập, PM xác nhận và Billing | Đổi ngày thực tế, kiểm tra CPO đối soát theo chứng từ Finance cho từng phân bổ. Kiểm tra việc IT còn mở khi thiếu laptop. |
| 04, 27–30 | workforce, access, workflow-decisions. Định danh nhân viên, quyền PM, ngày giao nhau, tổng tải và tranh chấp | Thử cả ba đường vào với cùng Employee ID. Đổi vai PM giao và nhận ở hai dự án có quyền khác nhau, thử đổi grade và chuyển tranh chấp lên CEO. |
| 32 | access, skills, workflow-decisions. Phạm vi và hạn ủy quyền, tuổi bằng chứng năng lực | Chọn 1, 3, 7, 14 hoặc 30 ngày ở hai màn hình duyệt. Mặc định 7 ngày. Thử xử lý sau hạn và ngoài dự án. |

## Giới hạn bản thử nghiệm

V2 dùng localStorage. Kiểm tra phiên bản và Web Locks khi trình duyệt hỗ trợ chỉ phối hợp các tab cùng vùng lưu trữ. Cần kiểm tra quyền và khóa giao dịch ở máy chủ trước khi vận hành nhiều thiết bị.

Offer đã gửi hoặc được chấp nhận cần người có thẩm quyền xử lý khi hủy. Chưa có quy trình thu hồi đầy đủ qua HR và Legal. Bản sao hồ sơ liên quan được đánh dấu để rà soát, chưa có xác nhận xóa trên toàn hệ thống. Chưa kiểm thử trên trình duyệt thật hoặc dịch vụ HRM, thông báo và Billing bên ngoài.
