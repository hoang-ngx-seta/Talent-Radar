# Đối chiếu 55 tình huống tuyển dụng

> [Quyết định PO 22/12/2026](../../docs/po/16-quyet-dinh.md) thay thế quy định cũ về quyền, Offer, điều chuyển và ngân sách. Các mô tả demo trước ngày này chỉ dùng để đối chiếu lịch sử.

[PRD Recruitment R1](../../docs/po/06-prd.md) · [Ca kiểm thử](../../docs/po/12-stories.md) · [Hướng dẫn đổi vai trò và tự kiểm tra](./STATUS.md)

**Mẫu** nghĩa là có luồng để thử với dữ liệu giả trên cổng 5176. **Một phần** ghi rõ khác biệt hoặc bước còn thiếu. **Backend** ghi nhận kết quả kiểm thử dịch vụ trên PostgreSQL tạm. Đây là bảng đối chiếu hành vi, không phải biên bản nghiệm thu sản xuất. Một tình huống có thể cần nhiều kiểm thử và nhiều vai trò.

| Mã | Phạm vi | Hành vi và giới hạn |
| --- | --- | --- |
| QA-1 | Mẫu | Tạo yêu cầu có mô tả, duyệt rồi xem ở Vị trí. |
| QA-2 | Mẫu | Tạm dừng rồi tiếp tục, giữ hồ sơ ở vòng cũ. |
| QA-3 | Mẫu | Đổi bảng và danh sách, giữ bộ lọc. |
| QA-4 | Một phần | Member theo dõi và ứng tuyển. Còn có lịch hội đồng, năng lực và phân bổ cá nhân theo phạm vi Workforce. |
| QA-5 | Một phần | PDF có lớp chữ, DOCX, TXT. Trích trường có nhãn, chưa có OCR và chưa bảo đảm mọi bố cục. |
| QA-6 | Mẫu | Đặt lịch từ hồ sơ mới và kiểm tra lịch sử chuyển vòng. |
| QA-7 | Mẫu | Khóa chuyển vòng khi đã tuyển hoặc đã loại. |
| QA-8 | Mẫu | Loại có lý do, gắn nhãn. Xem thống kê nhãn ở vị trí đã đóng. |
| QA-9 | Mẫu | Trong hồ sơ cũ, chọn ghép lại theo kỹ năng, giữ hồ sơ gốc. |
| QA-10 | Mẫu | Meet hoặc Teams trả link phòng mô phỏng, lịch trực tiếp dùng địa điểm. API tạo phòng thật cần tài khoản. |
| QA-11 | Mẫu | Đặt lịch đưa hồ sơ mới sang phỏng vấn. Đã kiểm tra giao dịch máy chủ. |
| QA-12 | Mẫu | Chọn ít nhất một người phỏng vấn. Kiểm tra trùng giờ nội bộ. |
| QA-13 | Mẫu | Phiếu chấm lưu điểm, minh chứng, kết quả, đề xuất và nội dung phỏng vấn. |
| QA-14 | Mẫu | Đổi tiêu chí ở vị trí và so với phiên bản phiếu của lịch đã đặt. |
| QA-15 | Mẫu | Người tuyển soạn, CPO hoặc CEO duyệt trước khi gửi. |
| QA-16 | Mẫu | Chặn hai thư chấp nhận cùng người theo thông tin định danh hiện có. |
| QA-17 | Một phần | Giữ chỉ tiêu và tạo việc tiếp nhận sau khi đạt điều kiện. Hồ sơ nhân viên mẫu được tạo khi hoàn tất tiếp nhận. |
| QA-18 | Một phần | Chặn xử lý lặp trong bản mẫu. Chưa kiểm thử phát lại sự kiện giữa các dịch vụ. |
| QA-19 | Mẫu | Thành viên nộp đơn, quản lý thấy yêu cầu trong thông báo. |
| QA-20 | Mẫu | HM nhận đánh giá, HM nguồn đồng ý, CPO duyệt. CEO phân xử bất đồng. |
| QA-21 | Mẫu | Quá tải cần xác nhận của HM liên quan và phê duyệt có thời hạn. Lý do riêng lẻ chưa đủ. |
| QA-22 | Một phần | Duyệt ghi phân bổ cục bộ. Chưa tự chuyển giao dịch sang PM thật. |
| QA-23 | Mẫu | Khi lấp chỗ, chỉ hủy các hồ sơ cạnh tranh cùng chỉ tiêu. |
| QA-24 | Mẫu | Quá hạn vẫn hiển thị trong thông báo. Chưa gửi thông báo ra ngoài. |
| QA-25 | Một phần | Hiring Manager mô phỏng phạm vi khách hàng. Cần nghiệm thu danh tính Account Manager thật. |
| QA-26 | Mẫu | Báo cáo chỉ ra bước mất nhiều hồ sơ và bước chờ lâu. Dữ liệu cũ thiếu lịch sử dùng thứ tự vòng để ước tính. |
| QA-27 | Mẫu | Tổng hợp vòng đã hoàn tất, nhãn loại và đề xuất từ vị trí đã đóng. |
| QA-28 | Một phần | Giới hạn thông tin hiển thị theo vai trò. Người duyệt có thể xem lương. Dữ liệu cục bộ không phải ranh giới bảo mật. |
| QA-29 | Một phần | Ghi thời điểm, vai trò và thao tác. Bản mẫu không có danh tính cá nhân đã xác thực. |
| QA-30 | Backend | Qua các bài isolation, candidate-isolation, read-requisitions và rls-census trên PostgreSQL tạm. Bản mẫu chỉ có một tổ chức. |
| QA-31 | Một phần | Ask Seta có công cụ đọc và tạo nháp yêu cầu cần phê duyệt. Đã kiểm thử cấu hình quyền, chưa chạy phiên hội thoại thật. |
| QA-32 | Một phần | Tạo yêu cầu liên kết từ thiếu hụt sau khi xác nhận. Chưa có sự kiện PM tự cấp chỉ tiêu theo từng vị trí trống. |
| QA-33 | Mẫu | Hủy vị trí có lý do, dừng hồ sơ và lịch liên quan. |
| QA-34 | Mẫu | Mở vị trí để xem ứng viên nội bộ và trạng thái. |
| QA-35 | Mẫu | Đọc và rà CV trước khi lưu. Đóng biểu mẫu để bỏ thay đổi. |
| QA-36 | Mẫu | Xem hồ sơ, liên hệ, nguồn, CV, lịch phỏng vấn và nhật ký. |
| QA-37 | Mẫu | Nộp sang vị trí mới dùng lại thông tin và giữ hồ sơ trước đó. |
| QA-38 | Mẫu | Đổi lịch, hủy, ghi vắng mặt và kiểm tra lịch sử. |
| QA-39 | Mẫu | Đạt vòng, đề xuất tuyển và đủ phiếu để chuyển sang thư mời. |
| QA-40 | Mẫu | Từ chối thư không lấp chỗ, hồ sơ khác tiếp tục. |
| QA-41 | Mẫu | Kiểm tra hạn khi nạp hoặc cập nhật dữ liệu và hiện thông báo cho người tuyển. |
| QA-42 | Mẫu | Chỉ rút đơn trước quyết định cuối. |
| QA-43 | Một phần | TAM ghi nhận, HM xác nhận tiếp nhận. TA theo dõi theo phân công. |
| QA-44 | Mẫu | Hiệu suất người phụ trách và nguồn, tỷ lệ tuyển và chi phí nhập thủ công. |
| QA-45 | Mẫu | Tải CV và thư đã phát hành từ hồ sơ. Chỉ dùng dữ liệu giả trong trình duyệt. |
| QA-46 | Mẫu | Đối chiếu hồ sơ cũ khi tiếp nhận, giữ mã người và thêm kỳ làm việc. |
| QA-47 | Một phần | Ghi chức danh, bậc và ngày hiệu lực trên cùng hồ sơ. Chưa phát sự kiện People thật. |
| QA-48 | Mẫu | Kiểm tra hạn, tiến độ và cảnh báo hồ sơ dừng quá lâu. |
| QA-49 | Một phần | CPO chốt trần và duyệt khi đủ điều kiện. CEO duyệt ngoại lệ. Mã vị trí thay thế chưa nối sổ chỉ tiêu People. Bản kết nối theo HRM và CEO. |
| QA-50 | Mẫu | Thiếu một phiếu hội đồng sẽ chặn Offer. |
| QA-51 | Mẫu | Thương lượng, tạo phiên bản mới, duyệt lại và giữ thư trước. |
| QA-52 | Mẫu | Tạm giữ hồ sơ khi cần kiểm tra. Đạt hoặc miễn thì tiếp nhận, trượt thì dừng. |
| QA-53 | Mẫu | Rút trước khi bắt đầu và trả chỉ tiêu. |
| QA-54 | Mẫu | Tổng quan tuyển dụng, số đang tuyển, thời gian tuyển và tỷ lệ nhận lời theo phạm vi. |
| QA-55 | Một phần | CPO cấp và thu hồi quyền theo khách hàng trong mẫu. Chưa áp dụng quyền xuyên toàn bộ hệ thống. |
