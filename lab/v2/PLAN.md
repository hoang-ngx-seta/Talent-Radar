# Nghiệm thu yêu cầu nhân lực V2

Phạm vi thực thi là bản mẫu cổng 5176. Giữ nguyên bản đối chiếu 5174. Các mục tích hợp cần nghiệm thu riêng trên môi trường có dữ liệu thật.

- [x] Gắn nguồn, trạng thái và điều kiện tài chính theo từng vị trí. Thử tuyển hỗn hợp, đổi nguồn, rút nhận việc, phân bổ và giải phóng.
- [x] Giao đúng hồ sơ cho recruiter, giới hạn dữ liệu, kiểm tra đồng ý và tránh trùng. Sửa trả về HM và tách yêu cầu duyệt một phần.
- [x] Hoàn thiện đầu vào HM, gợi ý theo kỹ năng, thời hạn, đơn vị giá, phương án thay thế. TA giải trình thay đổi, kiểm tra chi phí và phân công.
- [x] CPO và CEO so sánh phương án, ngân sách, chi phí, lợi nhuận, rủi ro chậm, lịch sử và thời gian chờ. Kiểm soát thay đổi sau duyệt.
- [x] Rà soát quyền, kiểm thử luồng và giao diện hai ngôn ngữ, build và cập nhật hướng dẫn.
- [ ] Kiểm tra trực quan trên trình duyệt thật ở các kích thước màn hình. Cầu nối điều khiển trình duyệt không phản hồi trong lần kiểm tra này.
- [ ] Tích hợp danh mục dự án, giá vốn, hợp đồng và ngân sách thật, phân quyền máy chủ và đồng bộ lịch. Chỉ xác nhận khi có bằng chứng trên hệ thống tích hợp.

## Tự thử trên một trình duyệt

Dùng một hồ sơ trình duyệt riêng nếu muốn giữ nguyên các yêu cầu đã thử trước đó. Bản mẫu lưu dữ liệu theo trình duyệt. Các bước dưới đây dùng bộ mẫu ban đầu.

1. [HM tạo yêu cầu](http://localhost:5176/demand?role=hiring_manager&modal=create&lang=vi). Chọn Aeris, Hà Nội, đặt tên vị trí riêng để dễ tìm. Cần 2 người có Figma. Nhập 4.000 USD mỗi tháng và 6 tháng tính phí. Chọn Talent Pool #c18, để TA đề xuất nguồn tuyển người còn lại.
2. [TA Manager](http://localhost:5176/approvals?role=ta_manager&lang=vi) chọn Mai Tran, đề xuất 1.700 đến 2.100 USD, ghi lý do bỏ qua gợi ý nội bộ và xác nhận đã kiểm tra. TA chỉ thấy kết luận về biên lợi nhuận.
3. [CPO](http://localhost:5176/approvals?role=cpo&lang=vi) xác nhận 2 người trong ngân sách, lương offer tối đa 2.083 USD, tương đương chi phí khoảng 2.500 USD mỗi người. Chọn Vẫn trình CEO duyệt và ghi lý do.
4. [CEO](http://localhost:5176/approvals?role=ceo&lang=vi) đối chiếu doanh thu 8.000 USD, chi phí, lợi nhuận gộp (khoảng 5.000 và 3.000 USD mỗi tháng), biên 37,5% và lợi nhuận khoảng 18.000 USD trong 6 tháng. Duyệt 2 người.
5. [Mai Tran mở chuông](http://localhost:5176/overview?role=sample-mai&modal=notifications&lang=vi). Mở yêu cầu, tạo hồ sơ Sam Pham. Quay lại yêu cầu để thử thêm ứng viên để tuyển người thứ hai. Mai Tran là tài khoản mẫu của vai Recruiter. Lựa chọn Recruiter mặc định dùng Linh Pham.

## Kiểm tra ngoại lệ

- [CPO trả yêu cầu về HM](http://localhost:5176/approvals?role=cpo&modal=job&id=j6&lang=vi). [HM mở lại](http://localhost:5176/demand?role=hiring_manager&modal=job&id=j6&lang=vi), chọn địa điểm nếu thiếu, sửa yêu cầu và gửi TA. Giá bán CPO chỉnh riêng được giữ lại.
- [CEO duyệt một phần](http://localhost:5176/approvals?role=ceo&modal=job&id=j7&lang=vi). Duyệt tuyển 1 trong 2 người. Yêu cầu con ở CPO không lặp lại người đã phân bổ hoặc ghi nhận duyệt nhầm.
- Thử lại với 1 ứng viên Talent Pool và chưa tạo hồ sơ. TA đổi nguồn, nâng lương tối đa lên 2.600 USD. Chi phí 3.120 USD trên giá bán 4.000 USD cho biên 22%, nên CPO phải ghi lý do và trình CEO. Offer 2.550 USD nằm trong giới hạn mới.
- CPO có thể giao cho tài khoản khác đã có quyền duyệt và đúng phạm vi dự án. Việc giao không cấp thêm quyền và không khóa những người duyệt hợp lệ khác.
- [Sơ đồ nghiệp vụ](http://localhost:5176/flows.html#demand) và [cấu hình](http://localhost:5176/settings?role=super_admin&lang=vi).

## Giả định dùng thử

Phụ trội 20% trên lương tối đa và giữ chỗ 48 giờ mỗi bước có thể đổi trong cài đặt. TA ước tính theo chi phí tuyển ngoài. CPO nhập chi phí đầy đủ. Khi chưa nhập chi phí nội bộ riêng, hệ thống áp cùng chi phí cho mỗi người. Giả định 22 ngày tính phí nếu không khai báo. Khi có kỹ năng ưu tiên, phần bắt buộc chiếm 80% điểm và ưu tiên chiếm 20%. Hồ sơ thiếu bằng chứng được đánh dấu cần xác minh. Trung vị lương chỉ lấy các mức lương đã duyệt cùng chức danh và cấp bậc trong dữ liệu mẫu.

Ngày 16/12/2026 kiểm thử bằng Vitest và happy-dom. Từ apps/hiring chạy `NODE_OPTIONS=--no-experimental-webstorage node_modules/.bin/vitest run --config lab/vitest.config.mjs`. Có thể xem các tình huống bổ sung ở [recheck.test.jsx](../recheck.test.jsx). Build bằng Vite từ lab/v2. Tệp pdfjs tải khi đọc PDF vượt 500 kB. Các giới hạn chạy thật vẫn được theo dõi riêng.

## Tổng quan tuyển dụng theo vai trò

- [x] [TA Manager](http://localhost:5176/overview?role=ta_manager&lang=vi) xem số người đã duyệt, đã bố trí, còn thiếu, các vị trí có cảnh báo, nhu cầu đang chờ xử lý, tiến độ và tải công việc. Dự báo nhân lực nằm ở tab riêng trong Tổng quan.
- [x] Bấm tên người phụ trách trong bảng tiến độ để bàn giao. Chọn TA Manager để tự nhận và kiểm tra [Việc của tôi](http://localhost:5176/overview?role=ta_manager&section=mine&lang=vi). Mỗi vị trí chỉ có một người phụ trách. Hồ sơ đang xử lý đi theo vị trí. Người tìm ra ứng viên được ghi nhận riêng.
- [x] [Linh Pham](http://localhost:5176/overview?role=recruiter&lang=vi) và [Mai Tran](http://localhost:5176/overview?role=sample-mai&lang=vi) xem việc cá nhân, phỏng vấn hôm nay, ứng viên, hạn, lương duyệt và KPI. Kiểm tra lại quyền sau khi bàn giao. Hồ sơ cũ thiếu dữ liệu lương hiển thị dấu gạch ngang.
- [x] [Chuyên viên tạo hộ](http://localhost:5176/demand?role=recruiter&lang=vi&modal=create), chọn HM, gửi xác nhận. [HM mở chuông](http://localhost:5176/overview?role=hiring_manager&lang=vi&modal=notifications), kiểm tra và gửi TA. Trước khi HM gửi, yêu cầu chưa nằm trong hàng đợi TA.
- [x] TA Manager chọn tháng và giao KPI cho từng người. Mặc định 40 CV, 6 hồ sơ đã gửi Offer, 3 người hoàn tất onboarding, tỷ lệ nhận Offer 80% và trung bình tối đa 30 ngày từ nộp hồ sơ đến chốt tuyển. Chỉ tính tỷ lệ trên các phản hồi nhận hoặc từ chối trong tháng. Số vị trí và CV đang xử lý là hiện trạng. Các chỉ tiêu mẫu có thể thay đổi.
- [x] [Super Admin](http://localhost:5176/settings?role=super_admin&lang=vi) chỉnh các ngưỡng cảnh báo. Mặc định 48 giờ từ duyệt chưa có CV, 24 giờ từ lúc kết thúc phỏng vấn chưa có đánh giá, 3 ngày không cập nhật ứng viên hoặc chỉ còn 7 ngày chưa có ứng viên đạt vòng cuối. Cảnh báo xuất hiện ở Tổng quan và chuông trong ứng dụng.
- [x] Kiểm thử tự động tại [recruiting.test.jsx](../recruiting.test.jsx) và các bộ kiểm thử hồi quy. Bản mẫu không gửi thư hay cập nhật hệ thống thật.
