# 06. Yêu cầu sản phẩm theo từng đợt phát hành (PRD)

[15 quyết định PO ngày 29/12/2026](Requirement/PO-V28-2026-12-29.md) được ưu tiên khi có khác biệt về Hiring và phạm vi sản phẩm.

[Quyết định PO 01.1–09.4 và ca kiểm thử](18-recruitment.md) được ưu tiên nếu có khác biệt.

[Quyết định C01–C15 ngày 22/12/2026](16-quyet-dinh.md) được ưu tiên khi có khác biệt.

Cùng một mã yêu cầu, HM xem số người còn thiếu, TA xem việc tiếp theo, CPO kiểm tra ngân sách đã cam kết và CEO tra lại bản đã duyệt.

## R1. Từ yêu cầu tuyển dụng đến khi nhận việc

CPO duyệt yêu cầu và khoảng lương Offer khi GM và DM cùng đạt mục tiêu, trong ngân sách và không có ngoại lệ. CEO theo dõi từ TAM và chỉ quyết định ngoại lệ. Không cần giấy ủy quyền riêng từng job. Thiếu dữ liệu tài chính thì dừng duyệt.

```mermaid
flowchart TD
  A[TAM trình yêu cầu hoặc Offer] --> B[CPO kiểm tra ngân sách, GM và DM]
  A -.-> I[CEO theo dõi]
  B -->|Thiếu dữ liệu| X[Bổ sung và trình lại]
  X --> A
  B -->|Đạt cả hai mục tiêu và trong ngân sách| P[CPO duyệt]
  B -->|Ngoại lệ hoặc CPO phản đối| E{CEO quyết định}
  E -->|Từ chối| Z[Dừng và ghi lý do]
  E -->|Đồng ý| D{Loại hồ sơ}
  P --> D
  D -->|Yêu cầu| H[Xét số người tối thiểu trước khi mở tuyển]
  D -->|Offer| T[TA thương lượng và kiểm tra điều kiện gửi]
```

| Mã | Yêu cầu chức năng | Điều kiện bàn giao |
|---|---|---|
| P01 | Tạo và sửa bản nháp, nộp, trả về, bổ sung, lưu từng phiên bản | Xem được ai yêu cầu sửa gì, ai nộp lại và nội dung thay đổi |
| P02 | Duyệt nguồn, tài chính, số người, hiệu lực và mức tối thiểu | Chờ HM xác nhận nếu duyệt dưới mức tối thiểu. Sau đó mới mở tuyển theo số lượng đã duyệt |
| P03 | Lưu hồ sơ, CV, nguồn, đơn ứng tuyển và kết quả do HM hoặc khách hàng xác nhận | Mỗi đơn có kết quả riêng. Chỉ người được cấp quyền mở CV |
| P04 | Tạo và duyệt Offer theo Job và điều kiện được duyệt, lưu bằng chứng gửi và phản hồi | Tra được người gửi, ngày gửi và đúng bản ứng viên đã nhận |
| P05 | Hủy, thay đổi, hết hạn, giải phóng và đối chiếu cam kết | Hiện được lý do chặn, số tiền còn giữ và việc cần xử lý |
| P06 | Xác nhận ngày đi làm, cập nhật số người đã đi làm và báo cáo | Liên kết một người qua nhiều vai trò. Truy ngược từ số liệu đến hồ sơ theo quyền |

## Phần mở rộng

| Đợt | Nghiệp vụ | Điều kiện chính |
| --- | --- | --- |
| R2 | Nhập CV lẻ hoặc theo lô | Lưu bản gốc, nguồn, lỗi, kết quả AI và xác nhận của TA. Cho phép tách hồ sơ đã gộp nhầm |
| R2 | Tìm và liên hệ | Lọc theo kỹ năng, lương, nguồn và ngày. Tách người tìm, người phụ trách và người tuyển thành công |
| R2 | Chia sẻ | Tôn trọng lựa chọn liên hệ. Mỗi liên kết chỉ cho phép thao tác đã cấp. CV xuất theo mẫu phải che dữ liệu nhạy cảm và đối chiếu bản gốc |
| R3 | Lịch và đánh giá | HM/TAM cấu hình vòng, TA chọn lịch, ứng viên đổi lịch theo múi giờ. Nhắc phản hồi và chấm độc lập |
| R3 | Kết quả | HM quyết định có dùng lại kết quả đánh giá từng kỹ năng hay không. Giữ vòng khách hàng bắt buộc. AI soạn nháp, người phỏng vấn xác nhận |
| R3 | Gửi khách hàng | Lưu người nhận, bản CV, hạn, phản hồi. Thu hồi được liên kết |
| R4 | Offer | So sánh tổng thu nhập và chi phí theo kỳ dự án. Kiểm soát trần, thưởng, bản sửa và ứng viên dự phòng |
| R4 | Nhận việc | Bàn giao Joined sang WorkVerity. Chỉ đối chiếu kết quả thử việc khi nguồn đã xác minh |
| R5 | Thị trường | Chuẩn hóa vị trí, cấp, nơi làm, kỳ và tiền tệ. Hiện P25/P50/P75, mẫu, ngày khảo sát và nguồn đã duyệt |
| R5 | Báo cáo | So sánh riêng lương kỳ vọng, lương ứng viên đã đồng ý, lương nội bộ và mức khảo sát. Ghi rõ tỷ lệ hồ sơ có dữ liệu |

Sau MVP, AI có thể gợi ý ứng viên cho từng vị trí và ngược lại. Các đợt tiếp cận tự động, ghi âm và trợ lý trong buổi phỏng vấn cũng thuộc giai đoạn này.

[Chỉ số](11-metrics.md) · [Ca kiểm thử](12-stories.md)
