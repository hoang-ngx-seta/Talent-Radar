# Kiểm kê giao diện HUMORA

Chạy từ thư mục gốc với Node 24 và Playwright có Chromium. Kịch bản dùng máy chủ tĩnh loopback, chặn yêu cầu ra ngoài, tạo dữ liệu mẫu riêng trong từng ngữ cảnh và không gọi API thật.

```sh
npm run build
export AUDIT_OUTPUT="$(mktemp -d)"
node --test lab/ui-audit/audit.mjs
AUDIT_JOURNEYS=1 node --test lab/ui-audit/audit.mjs
node --test lab/ui-audit/verify.mjs
node lab/ui-audit/report.mjs "$AUDIT_OUTPUT"
```

Để đối chiếu hai lần chạy, giữ cả hai thư mục ảnh và đặt `AUDIT_BASELINE` trỏ tới thư mục trước sửa, `AUDIT_OUTPUT` trỏ tới thư mục sau sửa.

```sh
AUDIT_RETRY=1 AUDIT_REFRESH=candidates,talent,offers node --test lab/ui-audit/audit.mjs
AUDIT_JOURNEYS=1 node --test lab/ui-audit/audit.mjs
node --test lab/ui-audit/verify.mjs
node lab/ui-audit/report.mjs "$AUDIT_OUTPUT"
node lab/ui-audit/compare.mjs
```

TC4 đối chiếu từng đường dẫn và quyền, kiểm tra tràn ngang, nhãn giai đoạn, số lượt thao tác và tệp ảnh. Mở comparison.html để xem ảnh cạnh nhau. Nhãn được ghép theo đường dẫn, nội dung và thứ tự xuất hiện. Nhãn đổi tên, đổi ngày hoặc đổi số lượng cũng có thể không ghép được. Sai khác tệp ảnh không tự chứng minh lỗi giao diện. Khi có nhiều bản build, đặt AUDIT_DIST trỏ đến thư mục bản build muốn kiểm tra. Mặc định dùng dist.

TC8 thử hai vị trí trên sáu tài khoản có quyền tạo yêu cầu. Luồng kiểm tra chọn dự án, lưu nháp, chuyển vị trí, tải lại, sửa kỹ năng, hủy xóa và xác nhận xóa. Riêng Quản lý bộ phận gửi thêm một yêu cầu mẫu trước khi thử, để kiểm tra bản ghi đã gửi không bị xóa. Lượt quét chung luôn hủy hộp xác nhận xóa nhóm.

Với bản hỗ trợ phân bổ tháng, chạy thêm `AUDIT_MONTHLY=1 AUDIT_JOURNEYS=1 node --test lab/ui-audit/audit.mjs` trước khi lập báo cáo. Luồng này kiểm tra quyền chỉnh sửa và khoảng ngày theo tháng, điều hướng từ Bench sang vị trí, ngày tính phí mặc định, 22 ngày công và đóng tooltip bằng Escape. Đặt AUDIT_MONTHLY=1 khi chạy verify.mjs để kiểm tra ảnh của các bước này.

Có thể đặt AUDIT_PLAYWRIGHT thành đường dẫn tuyệt đối tới gói playwright đã cài và AUDIT_CHROME thành đường dẫn tới Chromium tương thích. Dùng thư mục mới cho mỗi phiên bản giao diện. Khi gặp lỗi môi trường, chạy lại lệnh đầu tiên của bộ kiểm kê với AUDIT_RETRY=1 trong cùng thư mục để thử lại các màn bị chặn hoặc báo lỗi.

Chạy verify.mjs để kiểm tra nhật ký và ảnh theo từng tổ hợp trong catalog.mjs. Bài kiểm tra này đọc kết quả đã lưu, không mở lại trình duyệt. Tìm “Giới hạn quyền” trong báo cáo để xem các lần thử truy cập hồ sơ ngoài phạm vi.

Mở index.html trong thư mục kết quả. Mỗi dòng ghi tài khoản, ngôn ngữ, bề rộng và đường dẫn. Lượt mở màn chính được đối chiếu với vai trò, ngôn ngữ, mục điều hướng đang chọn và tiêu đề. Các đường dẫn kiểm tra giới hạn truy cập có thể hiện hộp thoại Không khả dụng.

Kịch bản đầu dùng Playwright mở menu và kích hoạt các nút trong DOM, kể cả các ô lịch lặp. Một thay đổi trong DOM hoặc địa chỉ chưa chứng minh nghiệp vụ thành công. Kịch bản bổ sung dùng thao tác Playwright trực tiếp để thử các luồng như mở mô tả, chuyển tab, thiếu CV, gửi hồ sơ mẫu và chuyển giữa các đề xuất. Các bước đóng hộp thoại, đổi dữ liệu hoặc lọc có thể thay đổi danh sách nút. Các mục không còn hiện, mới hiện, bị vô hiệu hoặc chưa xác nhận được kết quả được ghi riêng. Số lượt không tương đương số nút duy nhất. Không suy ra kết quả trên môi trường thật từ các bài thử này.
