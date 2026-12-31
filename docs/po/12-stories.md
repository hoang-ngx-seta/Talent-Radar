# 12. Tình huống kiểm thử và tiêu chí nghiệm thu

[15 quyết định PO ngày 29/12/2026](Requirement/PO-V28-2026-12-29.md) được ưu tiên khi có khác biệt về Hiring và phạm vi sản phẩm.

[Quyết định PO 01.1–09.4 và ca kiểm thử](18-recruitment.md) được ưu tiên nếu có khác biệt.

[Quyết định C01–C15 ngày 22/12/2026](16-quyet-dinh.md) được ưu tiên khi có khác biệt.

Chưa chạy UAT. Dùng dữ liệu giả lập. Ghi kết quả vào [biên bản](15-uat.md).

| ID | Mục tiêu | Khi thực hiện | Điều kiện đạt |
|---|---|---|---|
| US01 | HM muốn hoàn thiện JD | TA trả về với lý do trống rồi nhập lý do hợp lệ | Lần đầu bị chặn, lần sau HM thấy lý do và nộp phiên bản mới. TA không có quyền từ chối hẳn |
| US02 | CEO muốn theo dõi từ TAM | Hồ sơ 1 có GM 42% đạt mục tiêu, DM đạt và trong ngân sách. CPO phản đối hồ sơ 2 | CEO thấy cả hai từ TAM. CPO duyệt hồ sơ 1, chỉ hồ sơ 2 chờ CEO |
| US03 | HM cần ít nhất 3 trong 5 người | CEO chỉ duyệt 2 | Duyệt tuyển 2 người và ghi cách xử lý nhu cầu còn thiếu 3 người. Chờ HM xác nhận trước khi mở tuyển |
| US04 | HR tìm người song song TA | CPO muốn chuyển người, PM dự án hiện tại không đồng ý | Trình CEO. Không chuyển người trước quyết định, TA thấy đúng số người cần đáp ứng |
| US05 | TA muốn gửi Offer đúng hạn | Hợp đồng chính chưa ký, các điều kiện khác đều đạt | Cho gửi khi ngân sách yêu cầu đã duyệt và còn đủ. Nếu chưa duyệt ngân sách thì chặn, không giữ chỗ. |
| US06 | TAM đề xuất thêm thưởng | Lương trong trần, thưởng ngoài dự toán | Trình CEO sau thẩm định CPO. Không gửi bằng phiên bản cũ để lách duyệt |
| US07 | Hai TA cùng gửi Offer | Job chỉ còn được gửi thêm một Offer | Chỉ một cam kết hiệu lực, phiên sau phải tải trạng thái mới |
| US08 | HR xử lý hủy yêu cầu | Một người đã đi làm, một Offer đã nhận, một Offer đã gửi | Nhân viên còn trong WorkVerity. Hai cam kết có người xử lý và bằng chứng trước giải phóng |
| US09 | HM xác nhận ngày đi làm, Recruiter xác nhận nếu chưa có dự án | Đi làm 01/03, vào dự án 05/03, bắt đầu tính phí 15/03 | Lưu riêng ba ngày, ghi chi phí trước khi tính phí khách hàng. Chỉ tính người này một lần cho Job |
| US10 | CPO đối chiếu chi phí | Cùng bảng công được nhập lại và sau đó có bản sửa | Không cộng trùng. Lưu được bản trước, OT chỉ tính một lần |
| US11 | TA tìm ứng viên | Trùng email nhưng thông tin mâu thuẫn | Không tự hợp nhất. Người có quyền so sánh, hợp nhất và hoàn tác, giữ hai đơn và nguồn |
| US12 | HM tái dùng đánh giá | Java còn hạn, AWS thấp hơn yêu cầu và có vòng khách hàng bắt buộc | Duyệt dùng lại Java, bổ sung AWS, giữ vòng khách hàng |
| US13 | TA thương lượng | Gửi 47, trần 50, sau đó nhận 48 triệu/tháng | Giữ 50, chuyển cam kết 48, không cộng tiền theo phiên bản. Không thể nhận lời trên bản cũ |
| US14 | TA không có quyền xem biên lợi nhuận | Xem chi tiết, lọc, xuất, hỏi Tesa hoặc truy cập ngoài tenant | Không lộ dữ liệu vượt quyền qua bất kỳ kênh nào đã mở |
| US15 | CEO đối chiếu báo cáo | Mở cùng kỳ, bộ lọc, phiên bản ở dashboard và bản xuất | Khớp số người, tiền và ngày chốt. Nhóm chưa đủ kỳ hiển thị riêng |
| US16 | HR nhập hồ sơ chuyển tiếp | Thiếu bằng chứng duyệt, trạng thái hợp đồng trống | Đánh dấu cần xác minh, không tạo phê duyệt giả. Lần nhập lại không tạo bản ghi trùng |
| US17 | TA ghi nhận ứng viên rút sau khi nhận lời | Phê duyệt đã hết hạn | Đối soát nghĩa vụ trước khi cập nhật số lượng, không tự mở hoặc gia hạn |
| US18 | TA gửi CV cho khách hàng | Người nhận mở liên kết đã thu hồi hoặc cố xem CV khác | Chặn truy cập. Bản đúng chỉ có thông tin cho phép và lưu lịch sử |
