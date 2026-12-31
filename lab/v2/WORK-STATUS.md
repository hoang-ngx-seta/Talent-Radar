# Tình hình công việc Talent Radar / HUMORA V2

## Bàn giao 23/12/2026 · Recruitment

**Ưu tiên tiếp theo** — PO kiểm tra demo local trước khi chốt luồng với TA, dev và QA. Bản demo có cả thay đổi chưa commit. Hai PR CEO vẫn mở. Chưa có yêu cầu merge trong lần bàn giao này.

| Phần việc | Trạng thái đã kiểm tra | Bước tiếp theo |
|---|---|---|
| [#11](https://github.com/hoang-ngx-seta/Talent-Radar/pull/11) · Việc chờ HM và quyền 7 vai trò | Đã merge vào `main` | Giữ đúng 7 vai trò |
| [#12](https://github.com/hoang-ngx-seta/Talent-Radar/pull/12) · Duyệt CEO | OPEN, MERGEABLE vào `main`. Gọn phần giải trình, bỏ tạo dự phòng điều chuyển | Khi được yêu cầu merge, xử lý trước #13 |
| [#13](https://github.com/hoang-ngx-seta/Talent-Radar/pull/13) · Theo dõi CEO | OPEN, MERGEABLE vào `fix/ceo-recruitment-approval` của #12. Nhánh `fix/ceo-recruitment-monitor`, commit `f487047`, 10 file | Sau #12 kiểm tra lại đích, đổi sang `main` nếu cần, xem diff và CI trước khi merge |
| Effort và đánh giá nội bộ | Chỉ có ở local. Gồm form yêu cầu, FTE, bảng điểm từng tiêu chí, hồ sơ và danh sách nhân sự | Review với PO, chạy lại test, tách PR riêng. Nhớ cả `ScoreTable.jsx` và `scoreTable.css` chưa track |
| Tài liệu | `docs/po/11-metrics.md` đang sửa, `docs/po/20-recruitment-formulas.md` chưa track. Có thêm PDF, sơ đồ và HTML local | Đối chiếu bản Confluence trước khi cập nhật. Chỉ trong Product, ưu tiên sơ đồ và bảng ngắn. Chưa xác minh đồng bộ lần cuối |

### Các quyết định cần giữ

- CPO duyệt khi đạt điều kiện GM, DM và không có ngoại lệ. CEO theo dõi từ TAM tới CPO và duyệt khi chính sách yêu cầu. Không áp dụng lại đề xuất cũ bắt mọi yêu cầu qua CEO.
- **Chờ tôi duyệt** gồm cả Offer, đổi nguồn và sửa đổi cần CEO. **Theo dõi** hiển thị yêu cầu ở TAM, CPO hoặc đã duyệt, loại yêu cầu đang chờ CEO. GM/DM thiếu dữ liệu hoặc thiếu quyền hiện dấu gạch ngang.
- CEO hỏi HM, TAM hoặc CPO trong chi tiết. Giữ lịch sử và quyền trả lời. Cờ xem lại cũ không chặn phân bổ hay Offer. Vẫn kiểm tra hợp đồng, nội dung, suất và tài chính.
- TA trả về HM kèm lý do. Giữ hình thức tuyển mới/thay thế. Việc mở chặn Offer khi dự án chưa ký còn chờ PO xác nhận với anh Hùng.

### Demo và kiểm thử

- [Demo](http://127.0.0.1:5195/) · [CEO theo dõi](http://127.0.0.1:5195/approvals?role=ceo&lang=vi&section=monitor). Đã xác minh server trả đúng bản build. Nếu server dừng, chạy từ gốc workspace bên dưới.
- Nhánh local `feat/recruitment-follow-up`, HEAD `9bf83b2`. Cùng thay đổi CEO với #13 nhưng lịch sử nhánh khác. Không push nguyên nhánh này vào main vì kéo theo thay đổi cũ. Kiểm tra `git status --short` trước khi làm tiếp. Giữ nguyên file chưa commit, bao gồm cấu hình và tài liệu ngoài phạm vi PR.
- Kiểm tra lại 23/12 trên workspace bằng `npm test -- --maxWorkers=2` đạt 540/540 test trong 41 file. Build đạt. Trang CEO theo dõi ở cổng 5195 trả HTML khớp bản build mới tại `/private/tmp/tr-check.zuNN8M/build`. Các lệnh bên dưới dùng để dựng lại nếu server dừng.
- Đã sửa local nhãn Ngày sẵn sàng bị trùng Cấp bậc trong `fitProfile` và thêm test cho trường hợp đúng cấp bậc nhưng bắt đầu muộn. Giữ nguyên công thức điểm.
- Test giữ chỗ trong `lab/resources.test.jsx` từng dùng khoảng 26–27/12 chỉ có cuối tuần. Đã chọn ngày làm việc cho phần giao nhau và kiểm tra đúng lỗi giữ chỗ. Không đổi quy tắc phân bổ. Tách thay đổi test này khỏi PR Effort.
- Kết quả từ lần bàn giao trước trên nhánh sạch #13 là 89/89 test liên quan và 6/6 integration. Trên workspace khi đó đã thử mở chi tiết và gửi câu hỏi ở 390 và 1366 px.

```sh
npm run build -- --outDir /private/tmp/tr-monitor-build
npm run preview -- --outDir /private/tmp/tr-monitor-build --host 127.0.0.1 --port 5195 --strictPort
```

### Ghi chú lưu trữ từ 18/12

Các mục dưới đây là ảnh chụp trạng thái cũ. Kiểm tra lại trước khi dùng làm backlog.

Cập nhật 18/12/2026. Nhánh `chore/v2-content-review`, HEAD `0fbdf21`. **Toàn bộ thay đổi chưa commit.** Thư mục `.claude/` chưa track và `stash@{0}` để nguyên.

## Bối cảnh
Sau đợt rà UI/UX 7 vai trò (202 phát hiện), kế hoạch 78 mục chia 9 phần A–I đã được duyệt và đang làm nốt.

## Đã xong (chưa commit)
- Phần A–G: màn duyệt CPO/CEO, tóm tắt vị trí, đề xuất của TAM, Recruiter, offer (có "Rút lại để sửa"), đặt lịch, phiếu đánh giá, Cài đặt tách tab thật.
- H (75–76) Hiring Manager: tóm tắt vị trí hiện Trạng thái + Giá bán cho khách ở mọi bước; lý do TAM trả về; "Chờ HM xác nhận" cho yêu cầu soạn thay; form tạo yêu cầu báo lỗi bằng tên ô (hết bong bóng tiếng Anh của trình duyệt); kỹ năng gộp không phân biệt hoa thường (`split` trong `model.js`); trang Điều chuyển thành thẻ có nút Từ chối và bảng Đã xử lý.
- 77 Thành viên: "Việc của tôi", "Kỹ năng của tôi", "Lịch dự án của tôi"; bỏ mục Ứng viên khỏi menu; đề xuất kỹ năng có nhãn "Chờ xác nhận".
- 78 Super Admin: ma trận quyền cuộn theo trang; lịch sử chỉ ghi mục đã đổi; chặn mất quản trị viên cuối; danh mục sửa/xóa được; thuật ngữ quyền đúng; HM mặc định xem giá bán (`rate: 1` trong `access.js`); khôi phục dữ liệu mẫu xóa cả danh mục.
- 71 (một phần): xóa dữ liệu ứng viên hỏi lại lần hai; hồ sơ đã loại hiện nơi chuyển đến.
- 73 (một phần): nút đặt lịch bị khóa có dòng nói còn thiếu gì.

Kiểm tra lần cuối: 333/333 test qua, build qua, ảnh chụp không tràn ngang (1440 và 390px).

## Còn lại
- 76: bản nháp yêu cầu hiện trong danh sách.
- 72: lưu nháp offer (cần trạng thái mới trước "chờ duyệt").
- 73: tách Đổi lịch / Hủy lịch khỏi ô kết quả (chưa tìm ra ô đó trong code).
- 71: xác nhận khi chuyển vị trí.
- 78: người dùng mẫu trong danh bạ (thêm vào sẽ đổi danh sách chuyên viên và ô chọn vai trò).
- 77: ẩn ô đổi vai trò / ô dữ liệu mẫu (đang giữ vì dùng để xem từng vai trò).
- Chưa đụng: 37, 55, 63, 66, 68, phần tick người Talent Pool của 64.
- `candidateFlow.js` dòng ~32: CV tự sinh còn chữ "Skills:" tiếng Anh, chưa sửa vì chưa kiểm tra ảnh hưởng tới chấm điểm CV.

## Đã chốt 18/12/2026
- Chuyên viên hỗ trợ cho mỗi vị trí: không cần.
- Hiện mức Đạt / Cần xem xét / Không đạt ngay khi gõ lương offer: đã làm (`payLevelOf` trong `main.jsx`, form Offer trong `Planning.jsx`).
- "Ngoài ngân sách" bắt buộc qua CEO: code đã đúng sẵn (`reasons` trong `decision.js`).
- TAM/Recruiter không thấy "Chi phí nguồn": code đã đúng sẵn (chỉ hiện khi có quyền xem biên lợi nhuận).
- Recruiter được đổi số người và nhập phiếu đánh giá thay: code đã đúng sẵn (quyền `plan`, `manage`).
- Admin cấp quyền xem biên lợi nhuận cho vai trò đang có phải ghi lý do: đã làm (`needsReason` trong `access.js`). Vai trò tạo mới chưa bắt lý do vì form tạo vai trò chưa có ô nhập.
- Giá trị hệ thống: đã thêm vào Cài đặt > Quy tắc phê duyệt (tỷ giá, số ngày tính phí mỗi tháng, ngày nghỉ lễ). Tỷ giá điền sẵn vào form yêu cầu; số ngày tính phí dùng khi quy đổi giá theo ngày cho yêu cầu mới; ngày nghỉ lễ bị bỏ qua khi tính hạn giờ làm việc của TAM, gợi ý giờ phỏng vấn và ngày rảnh của nhân sự.

## Chờ quyết định
- Ẩn ô đổi vai trò với Thành viên (bạn chưa rõ câu hỏi, cần giải thích lại).

## Lưu ý khi làm tiếp
- Chạy test bằng `npm test -- --maxWorkers=2` từ gốc repo: chạy mặc định khi máy tải cao sẽ quá giờ ở hai test duyệt mọi trang (`money-visibility`, `copy`), từng treo hơn 20 phút. Chạy riêng thì mỗi test chỉ ~5 giây, nên đó không phải lỗi code.
- Quy tắc "HM thấy giá bán" đã thắng một test cũ trong `recheck.test.jsx` (HM không được thấy `monthly`); test đó đã sửa.
