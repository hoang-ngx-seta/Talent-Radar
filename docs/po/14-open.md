# 14. Các vấn đề cần xác nhận

[15 quyết định PO ngày 29/12/2026](Requirement/PO-V28-2026-12-29.md) được ưu tiên khi có khác biệt về Hiring và phạm vi sản phẩm.

[Quyết định PO 01.1–09.4 và ca kiểm thử](18-recruitment.md) được ưu tiên nếu có khác biệt.

[Quyết định C01–C15 ngày 22/12/2026](16-quyet-dinh.md) được ưu tiên khi có khác biệt.

O02 đã chốt ngày 29/12/2026. Khi ngân sách yêu cầu tuyển dụng đã được duyệt và còn đủ, hợp đồng chính chưa ký vẫn cho phép gửi Offer và xác nhận điều chuyển chính thức nếu đủ các điều kiện khác. Không cần CEO duyệt riêng vì chưa ký.

Còn 12 vấn đề chờ xác nhận. Người phụ trách dưới đây là đề xuất.

| ID | Cần xác nhận | Đầu mối | Hạn xác nhận | Trong khi chờ |
|---|---|---|---|---|
| O01 | Danh mục chi phí DM/GM, ngưỡng, phân bổ chi phí chờ dự án, OT, chi phí chung, kỳ và tỷ giá | Finance, CPO, CEO | UAT tài chính R1 | Chỉ dùng dữ liệu minh họa. Chưa áp dụng trần lương vào tuyển dụng |
| O03 | Pháp nhân tham gia đợt đầu, ngôn ngữ mặc định, đơn vị tiền báo cáo | PO, Finance | Cấu hình R1 | Hỗ trợ Anh/Việt và VND/USD. Đề xuất mặc định tiếng Anh |
| O04 | SSO, tài khoản, tổ chức và người có quyền xác nhận trạng thái hợp đồng | IT, PO, phụ trách thương mại | Pilot R1 | Xác minh quyền từng người trước khi cấp tài khoản |
| O05 | Kiểm kê yêu cầu đang tuyển, ngân sách, Offer, CV gốc, OneDrive/SharePoint và công cụ HR dùng trên máy cá nhân | HR, TAM, IT | Chuyển dữ liệu R1–R2 | Đánh dấu hồ sơ cần xác minh và đối soát số lượng từng nhóm trước khi chuyển |
| O06 | Quyền truy cập CV, thời hạn giữ, sử dụng AI, chia sẻ, yêu cầu xóa và trường hợp giữ lại | HR, IT, pháp chế | Trước khi dùng CV thật ở R1 | Chỉ thử dữ liệu giả lập nếu chưa đủ kiểm soát |
| O07 | Mốc tính đúng hạn, cách tính phần nhu cầu đã hủy, kỳ đánh giá và mục tiêu cho vị trí nội bộ | PO, Finance | Trước khi chốt KPI và các mốc ngày ở R1 | Lưu đủ các mốc. Kỳ 90 ngày là đề xuất |
| O08 | Số ngày hiệu lực, giới hạn quá tải và phạm vi ủy quyền cho CPO | CPO, CEO | UAT R1 | Không tự gia hạn. 14/30/60/90 ngày là minh họa |
| O09 | Số CV, lịch sử liên hệ, dữ liệu trùng, khả năng xuất, bàn giao giữa các TA và mẫu CV gửi khách hàng | HR, TA | R2 | Chạy mẫu nhỏ, giữ nguồn, chưa nhập hàng loạt |
| O10 | Mẫu phỏng vấn, nơi lưu nhận xét, Microsoft 365/Outlook/Teams, quyền tạo lịch | HM, HR, IT | R3 | R1 ghi nhận kết quả thủ công |
| O11 | Dữ liệu từ Workverity, ngày bắt đầu tính phí, người xác nhận và kỳ chi phí | Finance, HR, IT | R4–R5 | Đối soát thủ công, công bố mức độ đầy đủ |
| O12 | Báo giá dự kiến 22/12, điều khoản của nhà cung cấp, phạm vi phân phối dữ liệu | PO, mua hàng | Trước khi nhập hoặc công bố số liệu | Chưa rõ báo giá đã về chưa. Chỉ dùng dữ liệu nội bộ được phép |
| O13 | Báo cáo đang có, tần suất, nguồn, dữ liệu lịch sử và chủ sở hữu A–P | TAM, HR, Finance | Trước khi đo số liệu ban đầu | Đối chiếu từng mục với báo cáo thực tế |

## Khác biệt với bản demo

| Tham chiếu | Việc cần làm |
| --- | --- |
| [Demo 22/12](../../lab/v2/WORKFLOW-UPDATE.vi.md) | Kiểm tra xác thực, nhiều người dùng, thông báo nền, dữ liệu HRM và nhập chi phí |
| [Thiết kế cũ](../../lab/v2/WORKFLOW-DECISIONS.vi.md) | Dùng Q05 và BR11 thay phân công COO/Resource Manager |

## Xác minh trước tích hợp Hiring

Nguồn nhân viên và dự án đã chốt là WorkVerity. IT xác minh dữ liệu, bàn giao và kết quả thử việc. Nhóm AI kiểm tra API theo câu 11. Pháp chế xác nhận chính sách câu 13 theo O06.
