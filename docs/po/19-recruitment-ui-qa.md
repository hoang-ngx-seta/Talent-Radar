# Recruitment · Kiểm tra giao diện ngày 22/12/2026

Bản demo dùng dữ liệu mẫu. Chưa có biên bản nghiệm thu của TA.

## Luồng kiểm tra

```mermaid
flowchart LR
    H[HM gửi] --> T[TAM trình]
    T --> C{CPO}
    T -. Theo dõi .-> E[CEO]
    C -->|Đạt GM, DM và trong quyền| A[Đã duyệt]
    C -->|Ngoại lệ hoặc phản đối| E
    E -->|Duyệt| A
    A --> O[Tuyển và duyệt Offer]
    O --> K{Đủ điều kiện gửi?}
    K -->|Chưa| W[Chờ xác nhận]
    K -->|Có| S[Gửi và ghi nhận ứng viên đồng ý]
    S --> M[HM xác nhận Joined, Recruiter xác nhận nếu chưa có dự án]
    M --> R[HM xác nhận tiếp nhận]
```

## Kiểm tra theo vai trò

Mỗi đường dẫn được mở bằng Chromium ở ba cấu hình gồm tiếng Việt 1440 và 390 px, tiếng Anh 1440 px. Có 80 cặp vai trò và đường dẫn, tổng cộng 240 lượt. Bao gồm các đường dẫn bị khóa như Bench và Allocation chuyển về tổng quan. Không phát hiện tràn ngang toàn trang, nút bị tràn chữ theo kích thước DOM hay lỗi JavaScript trong lần chạy cuối.

| Vai trò | Đường dẫn | Trọng tâm |
|---|---:|---|
| HM | 9 | Lọc theo dự án, việc chờ, đề xuất hợp đồng và tiếp nhận |
| TA | 12 | Làm rõ thông tin, trả HM có lý do |
| TAM | 13 | Trình Offer, ghi nhận gửi và phản hồi |
| CPO | 13 | Xác nhận hợp đồng, duyệt trực tiếp hoặc trình CEO |
| CEO | 13 | Quyết định ngoại lệ do CPO phản đối |
| Super Admin | 14 | Kiểm tra hiển thị theo quyền và trang cấu hình |
| Member | 6 | Lịch, phỏng vấn và phạm vi cá nhân |

## Kết quả và cách kiểm tra lại

| Ca | Thao tác | Kết quả |
|---|---|---|
| TC1 | HM đổi bộ lọc dự án | Chỉ đếm việc cần xử lý. Trạng thái chưa xác nhận riêng lẻ không tạo việc |
| TC2 | HM chọn Cập nhật hợp đồng, chọn vị trí, nhập mã rồi gửi | Lưu đề xuất đúng vị trí. Đóng trước khi gửi không ghi dữ liệu |
| TC3 | CPO xác nhận đề xuất của HM | Không tự duyệt. Khi xác nhận đã ký phải có căn cứ |
| TC4 | Đổi vai trò và ngôn ngữ | Kiểm tra quyền cập nhật của 7 vai trò. CPO không còn thấy thông báo hết việc khi vẫn có yêu cầu chờ duyệt |
| TC5 | Gửi Offer trước và sau khi xác nhận hợp đồng | Chặn khi mới đề xuất. Gửi được sau khi xác nhận và đủ các điều kiện khác |

| Kiểm tra | Kết quả |
|---|---|
| npm test -- --maxWorkers=3 | 529 đạt trong 40 tệp, gồm một ca liên tục từ yêu cầu đến nhận việc |
| node --test integration/workflow-store.test.mjs | 6 đạt |
| Build và chạy thử | Vite build đạt. Dùng demo-r1.html và /overview?role=hiring_manager&lang=vi |
| Chromium | 18 lượt kiểm tra theo từng đoạn với dữ liệu mẫu độc lập. Có cả CPO duyệt trực tiếp, CEO duyệt ngoại lệ, hợp đồng thiếu căn cứ, vượt khoản thưởng, duyệt một phần, nhận việc và màn hẹp |

Hai kỳ vọng cũ trong kịch bản Chromium local đã được sửa theo PRD. Hết hạn giấy ủy quyền riêng từng job không buộc trình CEO khi vẫn trong quyền dự án. Ca CEO duyệt một phần phải có bước CPO trình ngoại lệ trước. Không thay đổi chính sách để xử lý hai ca này.

Nội dung người dùng nhập, gồm ghi chú tiếng Việt của CPO trong dữ liệu mẫu, được giữ nguyên khi chuyển sang tiếng Anh. Chưa kiểm tra tài khoản thật hay gửi thông báo ra ngoài.

Đối chiếu [phân quyền](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3244083), [PRD](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3211290), [36 quyết định](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3212513) và [Offer](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3244254).
