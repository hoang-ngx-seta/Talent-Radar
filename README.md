# Talent Radar

Talent Radar giúp một công ty dịch vụ phần mềm trả lời hai câu hỏi cho mỗi dự án: cần thêm người nào, và lấy người đó từ đâu. Một yêu cầu nhân sự đi từ quản lý dự án tới người duyệt ngân sách; ứng viên đi từ hồ sơ tới ngày nhận việc. Ứng dụng có tiếng Việt và tiếng Anh.

Bản hiện tại (V2) chạy bằng dữ liệu mẫu trong trình duyệt để trình diễn và thử nghiệp vụ. Chưa nối với hệ thống thật.

## Ai dùng và để làm gì

| Vai trò | Việc chính | Thấy gì về tiền |
| --- | --- | --- |
| Hiring Manager | Tạo yêu cầu nhân sự cho dự án, theo dõi ứng viên của vị trí mình | Giá bán cho khách |
| TA Manager (TAM) | Tiếp nhận yêu cầu, đề xuất lấy người từ nguồn nào, trình duyệt | Lương ứng viên và mức đánh giá |
| Recruiter | Tìm và đưa ứng viên qua các bước tới offer | Lương ứng viên và mức đánh giá |
| CPO | Duyệt yêu cầu và offer khi biên lợi nhuận đạt | Toàn bộ: giá bán, chi phí, biên lợi nhuận |
| CEO | Duyệt các trường hợp biên lợi nhuận thấp | Toàn bộ |
| Member | Xem vị trí đang mở và xin điều chuyển nội bộ | Không |
| Super Admin | Phân quyền, cấu hình | Theo quyền được cấp |

## Hai luồng nghiệp vụ

### Yêu cầu nhân sự

```mermaid
flowchart LR
  HM[Hiring Manager tạo yêu cầu] --> TAM[TAM đề xuất nguồn người]
  R[Recruiter tạo hộ] --> TAM
  TAM --> CPO[CPO duyệt]
  CPO -- biên dưới 30% hoặc CPO chuyển lên --> CEO[CEO duyệt]
  CPO --> OK[Đã duyệt, mở tuyển]
  CEO --> OK
```

- TAM chọn nguồn cho từng chỗ: Nội bộ, Talent Pool hoặc Đã liên hệ; chỗ còn lại là tuyển mới.
- Biên lợi nhuận từ 30%: CPO duyệt, hoặc chuyển lên CEO kèm lý do. Dưới 30%: bắt buộc qua CEO.
- Recruiter tạo yêu cầu hộ thì yêu cầu sang thẳng TAM, Hiring Manager vẫn đứng tên.

### Ứng viên

Mới → Sàng lọc → Phỏng vấn → Offer → Đã tuyển. Chi tiết ở [luồng ứng viên](lab/v2/CANDIDATE-FLOW.md).

- Vị trí (JD) không bắt buộc cho tới Offer, nên tuyển dụng không phải chờ yêu cầu được duyệt mới bắt đầu làm việc với ứng viên.
- Vào Offer phải chọn một vị trí đã duyệt còn chỗ trống và nhập mức offer.
- Offer trong mức đã duyệt thì Recruiter gửi luôn. Vượt mức: CPO duyệt nếu biên còn từ 30%, CEO nếu dưới.
- Vị trí bị hủy hoặc đủ người thì ứng viên giữ nguyên bước và chờ vị trí khác, không bị loại.

## Đã có và chưa có

| Mảng | Đã có | Chưa có |
| --- | --- | --- |
| Yêu cầu nhân sự | Tạo, đề xuất nguồn, duyệt nhiều cấp, đổi số người, hủy | Thông báo cho Hiring Manager khi Recruiter tạo hộ |
| Ứng viên | Tạo từ CV, chấm khớp CV với JD, sàng lọc, phỏng vấn nhiều vòng có phiếu chấm, offer, tiếp nhận, bàn giao | Thử việc; mở lại hồ sơ đã loại mà giữ lịch sử |
| Nhân sự nội bộ | Bench, phân bổ theo dự án, điều chuyển nội bộ có hai quản lý xác nhận | |
| Quản trị | Phân quyền theo vai trò và theo trường dữ liệu, thông báo, báo cáo | Phễu tuyển dụng tính cả hồ sơ chưa có JD |
| Hệ thống | Đăng nhập Microsoft (giả lập), dữ liệu mẫu trong trình duyệt | Đăng nhập thật, máy chủ, lịch họp thật |

## Dùng thử

Chạy ứng dụng theo hướng dẫn ở cuối trang, bấm "Đăng nhập bằng Microsoft" (giả lập, không cần tài khoản), rồi vào theo vai trò:

| Vai trò | Màn hình thử |
| --- | --- |
| Hiring Manager | [Tạo yêu cầu tuyển dụng](http://localhost:5176/demand?role=hiring_manager&modal=create&lang=vi) |
| TA Manager | [Duyệt yêu cầu](http://localhost:5176/approvals?role=ta_manager&lang=vi) |
| CPO | [Thẩm định ngân sách](http://localhost:5176/approvals?role=cpo&lang=vi) |
| CEO | [Phê duyệt ngoại lệ](http://localhost:5176/approvals?role=ceo&lang=vi) |
| Recruiter | [Ứng viên](http://localhost:5176/candidates?role=recruiter&lang=vi) |
| Member | [Điều chuyển nội bộ](http://localhost:5176/mobility?role=member&lang=vi) |
| Super Admin | [Phân quyền](http://localhost:5176/settings?role=super_admin&lang=vi) |

Chỉ dùng hồ sơ giả khi thử. Dữ liệu nằm trong trình duyệt, các vai trò mở cùng địa chỉ sẽ thấy chung một bộ dữ liệu.

## Cho đội phát triển

### Chạy tại máy

Dùng Node.js 24 và npm. Chạy các lệnh sau từ thư mục chứa README này.

```sh
npm ci
npm run dev
```

Mở [Talent Radar](http://localhost:5176). Nếu cổng đang bận, chạy `npm run dev -- --port 5180` và thay 5176 bằng 5180 trong các liên kết dưới đây.

Xem [sơ đồ nghiệp vụ](http://localhost:5176/flows.html), [Bench](http://localhost:5176/bench?role=ta_manager&lang=vi), [phân bổ](http://localhost:5176/allocation?role=cpo&lang=vi) hoặc [thông báo](http://localhost:5176/overview?role=ta_manager&modal=notifications&lang=vi). Chỉ sử dụng hồ sơ giả khi thử. Liên kết họp trong dữ liệu mẫu là mô phỏng.

### Kiểm tra và so sánh

- `npm test` chạy toàn bộ test V2 và màn xem trước.
- `npm run build` tạo thư mục dist. Dùng `npm run preview` để xem bản build.
- Khi V2 đang chạy trên cổng 5176, chạy `npm run compare` trong terminal thứ hai và mở [so sánh hai bản V2](http://localhost:5177/?design). Các lựa chọn bản gốc và V1 cần ứng dụng nguồn chạy riêng ở cổng 5174 và 5175.
- [So sánh biểu mẫu](http://localhost:5176/requests/) và [bản V2 trước](http://localhost:5176/?design=previous) chạy cùng ứng dụng V2.

### Tích hợp

Mã giao diện chính nằm trong [lab/v2](lab/v2). Xem [luồng ứng viên](lab/v2/CANDIDATE-FLOW.md), [kịch bản thử](lab/v2/PLAN.md) và [ghi chú tích hợp](lab/v2/STATUS.md). Các lệnh pnpm trong ghi chú cũ áp dụng cho monorepo gốc.

Chế độ kết nối cần API, xác thực và quyền phía máy chủ. Vite chuyển tiếp /api đến localhost cổng 3000 trong lúc phát triển. Cấu hình Google Meet và Microsoft Teams ở phía máy chủ. Không lưu khóa hoặc token trong frontend.

[integration/hiring.patch](integration/hiring.patch) chứa các thay đổi V1, báo cáo, API và bài test tích hợp trên [Seta-International/agent-platform tại 00c0d81d](https://github.com/Seta-International/agent-platform/tree/00c0d81d15ab4854ca81e035ace96efc2df591f8). Để áp dụng, chạy trong một bản sao sạch của repo nguồn tại commit đó, thay đường dẫn bằng vị trí thực tế của bản vá.

```sh
git apply --check /path/to/Talent-Radar/integration/hiring.patch
git apply /path/to/Talent-Radar/integration/hiring.patch
```

Bản vá không cần thiết khi chạy V2 bằng dữ liệu mẫu.
