# Talent Radar · Rà soát trải nghiệm tuyển dụng

**Kết luận** — Thanh bên và khung trang đã ổn định. Điểm đứt nằm ở cách ứng dụng tổ chức công việc. Hai nơi đưa ra cùng danh sách cho hai mục đích khác nhau. Khi theo một ứng viên, người dùng phải tự nhớ mình đến từ đâu. Mỗi danh sách lại thay đổi vị trí công cụ.

[Xem bộ ảnh có chú thích](outputs/ux-review/index.html) · [Số đo theo màn](outputs/ux-review/screens.json)

## Phát hiện theo mức ưu tiên

**P1 · Giá trị nằm ngoài màn hình trên điện thoại** — [Xử lý yêu cầu](outputs/ux-review/m1.png) và [Nhu cầu](outputs/ux-review/m2.png) hiện nhãn Dự án, Thời hạn, Trạng thái nhưng phần giá trị nằm ngoài vùng nhìn. Bảng 900 px trong vùng 364 px, dù trang không tràn ngang. [Ứng viên](outputs/ux-review/m3.png) đã xếp đúng nhãn và giá trị. Trong lab/v2/components.css, bỏ kích thước cố định của bảng 7 cột khi chuyển sang thẻ. Kiểm tra cả tên dài, zoom 200%, 320–430 px và bàn phím. [Tiếp nhận](outputs/ux-review/m6.png) còn bảng rỗng rộng 438 px, nên thay bằng thông báo độc lập.

**P1 · Từ ứng viên sang phỏng vấn mất đường quay lại trực tiếp** — Lặp lại theo 5 bước sau.

1. [Lọc Platform Engineer](outputs/ux-review/t1.png) còn 3 ứng viên.
2. [Mở Alex Le](outputs/ux-review/t2.png) ở vị trí 1/3. Thao tác chính ghi “Mở lịch phỏng vấn” dù việc cần làm là ghi kết quả.
3. [Bấm nút](outputs/ux-review/t3.png) mở phiếu đánh giá ở trang Phỏng vấn. Khung đổi chiều rộng, mất vị trí 1/3 và đường dẫn về hồ sơ.
4. [Nhấn Esc](outputs/ux-review/t4.png) còn toàn bộ 5 buổi phỏng vấn của nhiều vị trí.
5. [Back của trình duyệt](outputs/ux-review/t5.png) khôi phục đúng Alex và bộ lọc. Dữ liệu chưa mất. Cách quay lại khó phát hiện.

Đổi nút theo tác vụ thực tế, ví dụ “Ghi kết quả”. Khi mở từ hồ sơ, hiển thị phiếu trong cùng khung hoặc có “Về hồ sơ Alex Le”. Đóng phiếu trả về đúng bộ lọc, hàng, vị trí cuộn và tiêu điểm. Mở từ lịch thì trả về lịch.

**P1 · Hai điểm vào cùng danh sách** — [Xử lý yêu cầu](outputs/ux-review/02.png) và [Nhu cầu tuyển dụng](outputs/ux-review/03.png) của TA Manager có cùng 10 dòng, gồm cả 8 dòng đang tuyển và 2 dòng chờ người khác duyệt. Không rõ việc nào đến lượt mình. Tách mục đích. “Việc của tôi” chỉ chứa việc đến lượt, lý do, hạn, thao tác. “Nhu cầu tuyển dụng” quản lý toàn bộ yêu cầu và vị trí. Khi không có việc, hiện trạng thái rõ ràng và liên kết tới danh sách đầy đủ.

**P1 · Điểm AI dễ bị đọc thành đạt đủ yêu cầu** — [Alex](outputs/ux-review/d1.png) có điểm 100/100 nhưng mới có bằng chứng cho 1/3 kỹ năng, hai tiêu chí còn thiếu. [Danh sách](outputs/ux-review/04.png) chỉ thấy điểm xanh. Hiển thị độ phủ ngay cạnh điểm, phân biệt chưa có bằng chứng với không đạt, giải thích mẫu số trước khi dùng màu thành công. Chưa đánh giá thuật toán tính điểm.

**P2 · Điều hướng Tổng quan tự thay đổi** — [Tổng quan](outputs/ux-review/01.png) có 3 mục. [Công việc](outputs/ux-review/10.png) thêm liên kết quay lại và một tầng tab. [Báo cáo](outputs/ux-review/11.png) lại nằm dưới Tổng quan → Kết quả tuyển dụng. Giữ ba mục ngang hàng ở cùng vị trí, highlight đúng mục, giữ bộ lọc khi đi vào chi tiết. Dùng một hàng tiêu đề, tránh lặp “Quản lý tuyển dụng” và “Điều phối tuyển dụng”.

**P2 · Công cụ đổi vị trí giữa các danh sách** — [So sánh cùng tỷ lệ](outputs/ux-review/bars.png). Ở 1440 px, bảng Nhu cầu, Ứng viên, Offer bắt đầu tại y=274. Phỏng vấn và Tiếp nhận tại 224, Talent Pool tại 294, Xử lý yêu cầu tại 268. Thay đổi dễ nhận ra nhất là tìm kiếm đổi phía, bộ lọc bung sẵn hoặc nằm trong dropdown, số kết quả và sắp xếp biến mất. Chuẩn hóa thứ tự và kích thước trong HiringTools, main.jsx, TA.jsx và Planning.jsx. Không chèn khoảng trắng để ép mọi màn trùng tọa độ. Lịch được phép chiếm trọn chiều cao.

**P2 · Hai phong cách Tổng quan, một số tiêu đề sai trọng tâm** — [Các vai trò](outputs/ux-review/roles.png). CEO và TA Manager dùng dải KPI gọn. Năm vai trò khác có bốn thẻ icon, nền chuyển sắc và donut. Super Admin ghi “Hoạt động hệ thống” nhưng nội dung là tuyển dụng. Giữ một mẫu KPI, biểu đồ và danh sách hành động. Đổi nội dung theo quyết định của vai trò. Nếu chưa có dữ liệu quản trị, đặt tên đúng theo dữ liệu đang hiển thị.

**P2 · Danh sách Offer và Talent Pool lặp cấu trúc Ứng viên** — [Offer](outputs/ux-review/06.png) ưu tiên điểm AI và ngày nộp, cả hai hàng đều ở bước Offer. [Talent Pool](outputs/ux-review/08.png) cũng lặp tên kho trong cột Bước. Giữ khung bảng chung, ưu tiên trạng thái duyệt, hạn phản hồi và người xử lý ở Offer. Kho ứng viên cần kỹ năng, lần liên hệ gần nhất và bước liên hệ tiếp. Chỉ hiển thị trường có dữ liệu và đúng quyền.

**P2 · Phân cấp Cài đặt** — [Cài đặt](outputs/ux-review/admin.png) đặt các mục lưu hồ sơ, hiệu lực phỏng vấn và thông báo giữa hai tầng tab phân quyền. Chuyển các chính sách về nhóm tương ứng. Đặt tác vụ Thêm người dùng sát danh sách người dùng.

## Hướng thiết kế chung

- **Theo dõi** — Tổng quan trả lời điều gì cần chú ý, vì sao và bấm đâu để xử lý. Báo cáo giữ phần phân tích sâu.
- **Làm việc** — Dùng Nhu cầu và Ứng viên làm mẫu cho trang danh sách. Tiêu đề và một hành động chính, chuyển dạng xem, tìm kiếm, lọc nhanh, dropdown Bộ lọc, số kết quả và sắp xếp. Trên điện thoại, tìm kiếm trước, các lựa chọn sau. Gọi bảng theo cột là Kanban để phân biệt với danh sách dạng bảng.
- **Chi tiết** — Một khung bên phải có tên, vị trí, dự án, trạng thái, việc tiếp theo và đường quay lại. [Bốn khung hiện tại](outputs/ux-review/details.png). Chiều rộng có thể thay đổi theo loại công việc nhưng phần nhận diện và điều hướng cần cố định.
- **Ngôn ngữ** — Quy ước rõ “yêu cầu” và “vị trí”, giải thích vì sao [10 yêu cầu](outputs/ux-review/03.png) chuyển thành [8 vị trí](outputs/ux-review/09.png). Dùng một cách gọi cho chuyên viên tuyển dụng. Giữ Offer nếu đây là thuật ngữ nội bộ.
- **Thị giác** — Giữ nền sáng, tiêu đề đậm và đường phân cách mảnh. Dùng một màu chính cho hành động và trạng thái đang chọn, màu cảnh báo kèm chữ. Dùng kiểu chữ chung của app, ưu tiên cỡ 14 px cho nội dung bảng, 12–13 px cho chú thích. Hạn chế các dải màu lớn cạnh dữ liệu. Giữ icon chuẩn và biểu đồ vector. Chưa thấy lỗi vỡ ảnh trong các vùng đã xem.

## Phạm vi và giới hạn

Chrome local, tiếng Việt, dữ liệu demo, giao diện sáng. 36 ảnh gốc, 1440×960 và 390×844 CSS px, DPR 1, kích thước PNG bằng CSS. Ảnh ghép thu nhỏ để so sánh. [Toàn luồng](outputs/ux-review/flow.png) · [Điện thoại](outputs/ux-review/mobile.png) · [Chế độ khác](outputs/ux-review/views.png) · [Chuyển màn liên tục](outputs/ux-review/journey.png). Đã kiểm tra thanh bên TA, các trang chính, hai chế độ nhu cầu, lịch, bốn khung chi tiết, tổng quan bảy vai trò và trang đầu Cài đặt. Không ghi nhận lỗi console mức error trong lần chụp. Chưa kiểm tra mọi tổ hợp quyền, biểu mẫu lưu dữ liệu, trạng thái lỗi, đọc màn hình, tương phản theo WCAG hoặc hệ thống thật.

**Đối chiếu bản thiết kế** — [Wireframe chữ CEO](outputs/design-qa/ceo-wireframe.txt) chỉ thể hiện ý tưởng. [Bản dựng](outputs/ux-review/r0.png) có bộ lọc tuần, thiếu lọc dự án và dùng số đã tuyển/chỉ tiêu thay cho phần trăm. Đây là khác biệt cần cân nhắc khi thống nhất lại dashboard. Không có ảnh nguồn độc lập hoặc kích thước gốc để xác nhận độ khớp font, màu, hình ảnh, khoảng cách hay nội dung theo từng pixel. Chưa sửa FE hoặc thực hiện vòng chụp sau sửa trong lượt review này. Trạng thái dưới đây áp dụng cho kiểm định độ khớp thiết kế.

final result: blocked

## Thứ tự triển khai đề xuất

1. Sửa thẻ mobile và đường quay lại từ phỏng vấn. Làm rõ điểm và độ phủ kỹ năng.
2. Chốt phạm vi Việc của tôi, Nhu cầu và Báo cáo. Thử xuyên suốt với một vị trí và một ứng viên.
3. Dùng chung thanh công cụ và khung chi tiết. Kiểm tra lại bằng chuỗi ảnh ở cùng kích thước.
4. Thống nhất biểu đồ, trạng thái, từ ngữ và bố cục cho bảy vai trò. Kiểm tra bàn phím, tiêu điểm sau đóng, zoom và tên dài.
