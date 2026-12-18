# Talent Radar

Ứng dụng quản trị tuyển dụng và phân bổ nhân sự bằng tiếng Việt và tiếng Anh. Bản V2 chạy độc lập với dữ liệu mẫu cho bảy vai trò. Dữ liệu thử được lưu trong trình duyệt, có thể dùng chung giữa các vai trò khi mở cùng địa chỉ trong cùng hồ sơ trình duyệt.

## Chạy tại máy

Dùng Node.js 24 và npm. Chạy các lệnh sau từ thư mục chứa README này.

```sh
npm ci
npm run dev
```

Mở [Talent Radar](http://localhost:5176). Nếu cổng đang bận, chạy `npm run dev -- --port 5180` và thay 5176 bằng 5180 trong các liên kết dưới đây.

| Vai trò | Màn hình thử |
| --- | --- |
| Hiring Manager | [Tạo yêu cầu tuyển dụng](http://localhost:5176/demand?role=hiring_manager&modal=create&lang=vi) |
| TA Manager | [Duyệt yêu cầu](http://localhost:5176/approvals?role=ta_manager&lang=vi) |
| CPO | [Thẩm định ngân sách](http://localhost:5176/approvals?role=cpo&lang=vi) |
| CEO | [Phê duyệt ngoại lệ](http://localhost:5176/approvals?role=ceo&lang=vi) |
| Recruiter | [Ứng viên](http://localhost:5176/candidates?role=recruiter&lang=vi) |
| Member | [Điều chuyển nội bộ](http://localhost:5176/mobility?role=member&lang=vi) |
| Super Admin | [Phân quyền](http://localhost:5176/settings?role=super_admin&lang=vi) |

Xem [sơ đồ nghiệp vụ](http://localhost:5176/flows.html), [Bench](http://localhost:5176/bench?role=ta_manager&lang=vi), [phân bổ](http://localhost:5176/allocation?role=cpo&lang=vi) hoặc [thông báo](http://localhost:5176/overview?role=ta_manager&modal=notifications&lang=vi). Chỉ sử dụng hồ sơ giả khi thử. Liên kết họp trong dữ liệu mẫu là mô phỏng.

## Kiểm tra và so sánh

- `npm test` chạy toàn bộ test V2 và màn xem trước.
- `npm run build` tạo thư mục dist. Dùng `npm run preview` để xem bản build.
- Khi V2 đang chạy trên cổng 5176, chạy `npm run compare` trong terminal thứ hai và mở [so sánh hai bản V2](http://localhost:5177/?design). Các lựa chọn bản gốc và V1 cần ứng dụng nguồn chạy riêng ở cổng 5174 và 5175.
- [So sánh biểu mẫu](http://localhost:5176/requests/) và [bản V2 trước](http://localhost:5176/?design=previous) chạy cùng ứng dụng V2.

## Tích hợp

Mã giao diện chính nằm trong [lab/v2](lab/v2). Xem [luồng ứng viên](lab/v2/CANDIDATE-FLOW.md), [kịch bản thử](lab/v2/PLAN.md) và [ghi chú tích hợp](lab/v2/STATUS.md). Các lệnh pnpm trong ghi chú cũ áp dụng cho monorepo gốc.

Chế độ kết nối cần API, xác thực và quyền phía máy chủ. Vite chuyển tiếp /api đến localhost cổng 3000 trong lúc phát triển. Cấu hình Google Meet và Microsoft Teams ở phía máy chủ. Không lưu khóa hoặc token trong frontend.

[integration/hiring.patch](integration/hiring.patch) chứa các thay đổi V1, báo cáo, API và bài test tích hợp trên [Seta-International/agent-platform tại 00c0d81d](https://github.com/Seta-International/agent-platform/tree/00c0d81d15ab4854ca81e035ace96efc2df591f8). Để áp dụng, chạy trong một bản sao sạch của repo nguồn tại commit đó, thay đường dẫn bằng vị trí thực tế của bản vá.

```sh
git apply --check /path/to/Talent-Radar/integration/hiring.patch
git apply /path/to/Talent-Radar/integration/hiring.patch
```

Bản vá không cần thiết khi chạy V2 bằng dữ liệu mẫu.
