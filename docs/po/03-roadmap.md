# 03. Phạm vi và lộ trình phát hành

[15 quyết định PO ngày 29/12/2026](Requirement/PO-V28-2026-12-29.md) được ưu tiên khi có khác biệt về Hiring và phạm vi sản phẩm.

[Quyết định PO 01.1–09.4 và ca kiểm thử](18-recruitment.md) được ưu tiên nếu có khác biệt.

[Quyết định C01–C15 ngày 22/12/2026](16-quyet-dinh.md) được ưu tiên khi có khác biệt.

Từ R1, SETA có thể theo dõi yêu cầu tuyển dụng đến ngày nhân viên đi làm. [Điều kiện đưa vào sử dụng](15-uat.md)

## Nội dung từng đợt phát hành

| Nghiệp vụ | R1 bắt buộc | Phần mở rộng |
|---|---|---|
| Nền tảng | Đăng nhập, tổ chức, quyền theo trường và phạm vi, lịch sử, thông báo, cấu hình | Quản trị nhiều pháp nhân, bộ tạo quy trình và mô phỏng chính sách |
| Nhu cầu | JD, L1–L5, hình thức tuyển, trạng thái hợp đồng, ngân sách, DM/GM dự kiến, số lượng theo nhóm điều kiện, trả về, duyệt một phần, thay đổi, hủy, gia hạn | R5 đối chiếu xu hướng và kế hoạch |
| Ứng viên | Mã người, hồ sơ tối thiểu, CV gốc, nguồn, đơn ứng tuyển, người phụ trách | R2 quản lý kho ứng viên, trích xuất CV, tìm kiếm, kiểm tra hồ sơ trùng và theo dõi liên hệ |
| Phỏng vấn | Ghi nhận kết quả HM, yêu cầu khách hàng và bằng chứng xác nhận | R3 đặt lịch, lập bộ câu hỏi, chấm điểm từng kỹ năng và chia sẻ CV có kiểm soát |
| Offer | Tạo, duyệt, kiểm tra điều kiện gửi, giữ ngân sách, ghi nhận gửi ngoài hệ thống và lưu bằng chứng, cập nhật phản hồi | R4 so sánh gói thu nhập, lưu lịch sử thương lượng, gửi và nhận phản hồi trực tuyến |
| Nhận việc | HM xác nhận ngày thực tế, Recruiter xác nhận nếu chưa có dự án. TAM đối chiếu và đóng Job | Bàn giao WorkVerity, đối chiếu kết quả thử việc nếu có nguồn |
| Báo cáo | Việc chờ duyệt, số lượng được duyệt, tiến độ, cam kết và cảnh báo | R5 từ điển KPI, đối chiếu số liệu và dữ liệu thị trường được cấp phép |

| Khi nào | Quy tắc chuyển tiếp |
| --- | --- |
| Gửi thư mời | Duyệt đúng bản Offer trong hệ thống, lưu bằng chứng gửi ngoài |
| Đổi điều khoản | Giữ bản cũ. Duyệt lại khi thay đổi tài chính ngoài phạm vi ủy quyền |
| Nâng cấp | Tái sử dụng mã người, đơn ứng tuyển, Job và phiên bản |

## Nền tảng và chuyển đổi

| Mốc | Việc cần làm |
| --- | --- |
| Trước R1 | Tách dữ liệu từng doanh nghiệp, cấu hình tổ chức, quyền, khách hàng, dự án, Anh/Việt và VND/USD |
| R1 | Nhập yêu cầu đang tuyển, số người cần tuyển, ngân sách, Offer còn hiệu lực và mã ứng viên. Ghi nguồn, ngày nhập và kết quả xác minh |
| Đối soát | TAM xác nhận nhu cầu, CPO kiểm tra cam kết, CEO duyệt lại hồ sơ thiếu căn cứ |
| R2 → R5 | R2 nhập CV đủ điều kiện. R3 nhập kết quả đánh giá. R4 nhập Offer và hồ sơ nhận việc. R5 đối chiếu báo cáo |
| Sau MVP | Radar và mở rộng AI Service theo phạm vi được duyệt |

PO thử nghiệm với dữ liệu mẫu. Đội kỹ thuật đối chiếu yêu cầu và tiêu chí nghiệm thu trước khi dùng lại mã nguồn từ bản thử nghiệm. [Xem quyết định](13-decisions.md)

Danh sách ban đầu có 355 mục (R1–R5 lần lượt có 59, 103, 77, 74 và 42). Khi lập kế hoạch, loại mục trùng và tách phần sau MVP.

## Định hướng dài hạn

| Phạm vi | Nội dung |
|---|---|
| EMS | Ngoài phạm vi Talent Radar. WorkVerity quản lý nhân sự và phân bổ dự án |
| Công ty tuyển dụng | Tách hồ sơ ứng viên, giới thiệu thành công cho khách hàng và quan hệ lao động |
| Dữ liệu thị trường | Chỉ so sánh dữ liệu giữa các doanh nghiệp tự nguyện tham gia. Kiểm tra quyền sử dụng và rủi ro nhận diện lại. |
| Chính sách | Tách quyền cấu hình và ban hành. Lưu phiên bản, ngày hiệu lực và lịch sử |
