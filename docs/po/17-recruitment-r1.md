# Recruitment R1 · Bàn giao cho dev, QA và TA

[15 quyết định PO ngày 29/12/2026](Requirement/PO-V28-2026-12-29.md) được ưu tiên khi có khác biệt về Hiring và phạm vi sản phẩm.

> Cập nhật 29/12/2026. [Quyết định O02](18-recruitment.md) thay thế quy tắc chặn do hợp đồng chính chưa ký trong bản này. Khi ngân sách yêu cầu tuyển dụng đã được duyệt và còn đủ, hợp đồng chính chưa ký vẫn cho phép gửi Offer và xác nhận điều chuyển chính thức nếu đủ các điều kiện khác. Không cần CEO duyệt riêng vì chưa ký.

[Quyết định PO 01.1–09.4 và ca kiểm thử](18-recruitment.md) được ưu tiên nếu có khác biệt.

[Biên bản UAT](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3309761) · [Quyết định PO](16-quyet-dinh.md) · [Phân quyền](08-access.md)

## Chạy demo

Từ thư mục gốc, dùng Node 24 và cài các gói theo lockfile. Chỉ tạo trang demo trong thư mục tạm. Không đưa thư mục này lên production.

```sh
npm ci
demo_dir=$(mktemp -d)
npm run build -- --outDir "$demo_dir"
node lab/demo-r1.mjs "$demo_dir"
npm run preview -- --outDir "$demo_dir" --host 127.0.0.1 --port 5176 --strictPort
```

Mở [trang demo](http://127.0.0.1:5176/demo-r1.html) trong cửa sổ riêng tư. Bấm **Bắt đầu** một lần cho mỗi tình huống. Đăng nhập demo, giữ trang chọn tình huống mở và quay lại bấm từng vai. Tình huống mới thay dữ liệu mẫu tại địa chỉ này. Đóng tab thao tác và dùng **Khôi phục dữ liệu trước buổi demo** khi kết thúc. Chạy lại lệnh tạo trang nếu đổi ngày demo.

```mermaid
flowchart TD
  H[HM gửi yêu cầu] --> T[TAM xem JD và hai nguồn]
  T -->|Thiếu thông tin và có lý do| H
  T -.-> CEO[CEO theo dõi]
  T --> P[CPO kiểm tra GM, DM và ngân sách]
  P -->|Thiếu căn cứ| T
  P -->|Đạt| AP[CPO duyệt]
  P -->|Ngoại lệ| E{CEO quyết định}
  AP --> QTY{Số người được duyệt}
  E -->|Duyệt| QTY
  E -->|Từ chối| X[Lưu lý do và dừng]
  QTY -->|Dưới số tối thiểu| M[HM xác nhận phương án]
  M --> S[Mở tuyển theo số lượng duyệt]
  QTY -->|Đủ mức tối thiểu| S[Mở tuyển theo số lượng duyệt]
  S --> I[HM nhận đánh giá nhân viên]
  I -->|Có HM nguồn khác| N[Nhân viên xác nhận] --> R{HM nguồn}
  R -->|Tranh chấp| D{CEO xử lý}
  D -->|Đổi lịch| R
  D -->|Dừng| X
  R -->|Đồng ý| C[CPO chốt điều chuyển]
  I -->|Hoàn toàn rảnh, không thuộc dự án| C
  I -->|Cùng HM| H[HM xác nhận cả hai trách nhiệm] --> C
  I -->|Thiếu HM nguồn| WAIT[Chờ bổ sung HM nguồn]
  S --> A[TA sàng lọc và đặt lịch] --> B[Phiếu phỏng vấn và kết luận HM]
  B --> O[TAM trình Offer] --> F{GM và DM đạt mục tiêu, trong ngân sách?}
  F -->|Thiếu dữ liệu| O
  F -->|Có| G[CPO duyệt khoảng]
  F -->|Không| L[CPO trình CEO quyết định]
  G --> V{Đủ điều kiện gửi?}
  L --> V
  V -->|Chưa| W[Chờ hợp đồng hoặc xử lý điều kiện thiếu]
  W --> V
  V -->|Đủ| Y[Ghi bằng chứng gửi và nhận lời]
  Y --> U[HM xác nhận Joined, Recruiter xác nhận nếu chưa có dự án] --> J[TAM đối chiếu và bàn giao WorkVerity]
  J --> K[CPO ghi ngày tính phí]
  K --> Q[Đối soát số lượng và nghĩa vụ trước khi đóng]
  C --> Q
```

Có thể tìm song song từ hai nguồn. Mỗi người chỉ được tính một lần trong số lượng đã cam kết của Job. CPO duyệt yêu cầu và khoảng lương Offer khi GM và DM cùng đạt mục tiêu, trong ngân sách và không có ngoại lệ. CEO theo dõi từ TAM và chỉ quyết định ngoại lệ. Không cần ủy quyền riêng từng job. Chưa ký hợp đồng thì chặn gửi.

| QA thử trên cả yêu cầu và Offer | Mong đợi |
|---|---|
| GM và DM bằng đúng mục tiêu, không vượt ngân sách | CPO duyệt. CEO thấy lịch sử, không có việc chờ duyệt |
| Một chỉ số thấp hơn mục tiêu dù còn trên mức tối thiểu | CPO trình CEO. So sánh trước khi làm tròn |
| Ngoài ngân sách, vượt trần hoặc thưởng ngoài dự toán | CEO quyết định ngoại lệ |
| Thiếu mục tiêu, tỷ lệ chi phí hoặc dữ liệu tính biên | Dừng duyệt và yêu cầu bổ sung |
| Sai dự án hoặc tự duyệt | Từ chối thao tác |
| Duyệt dưới số người tối thiểu | Chưa mở tuyển cho đến khi HM xác nhận |
| Offer đổi phiên bản, hết hạn hoặc chờ ký | Giữ chặn gửi |

## Kịch bản ngồi cùng TA

| Tình huống | Thao tác khi demo | QA kiểm tra |
|---|---|---|
| 01 · Yêu cầu | HM nhập JD, kỹ năng, số người và hình thức tuyển. TAM chọn nguồn và đề xuất lương. CPO duyệt khi đạt mục tiêu trong ngân sách. CEO duyệt ngoại lệ. | GM 42%, DM đạt và trong ngân sách thì CPO duyệt. Phản đối thì trình CEO. Kiểm tra lịch sử, người duyệt và thời điểm. |
| 02 · Bổ sung | TAM trả Backend Engineer về HM. HM sửa địa điểm và trình lại. | Không có nút từ chối ở bước TAM. Thiếu lý do phải dừng. HM không có quyền giá bán vẫn sửa được JD. |
| 03 · Duyệt một phần | Cần 5, tối thiểu 3, CEO duyệt 2. HM ghi phương án và xác nhận. | Trước khi HM xác nhận chưa mở tuyển. Sau xác nhận được tuyển đúng 2 người. Phần còn lại về TAM. |
| 04 · Nội bộ | Quang Le đã đồng ý. HM nguồn từ chối có lý do → CEO yêu cầu đổi lịch → HM nguồn đồng ý → CPO chốt. | Chưa chuyển người khi có tranh chấp. Chỉ hiện yêu cầu cho HM nguồn sau khi nhân viên xác nhận. Cùng HM thì ghi nhận cả hai trách nhiệm một lần. Thiếu HM nguồn thì chờ bổ sung. Chỉ bỏ qua khi nhân viên hoàn toàn rảnh và không thuộc dự án. |
| 05 · Tuyển ngoài | Alex Le → sàng lọc → phỏng vấn theo lịch mẫu. Chấm 4/5, nhập căn cứ, chọn đạt và tuyển. Kết thúc vòng rồi trình 1.500 USD. | Thiếu đồng ý xử lý CV thì dừng sàng lọc. Thiếu phiếu bắt buộc thì dừng trình Offer. HM chốt tuyển trước khi gửi. |
| 06 · Chờ ký | CPO duyệt khoảng lương của Ben Vu. TAM mở Offer. | Hiện chờ ký, không cho ghi nhận gửi. Thiếu mã hợp đồng phải chờ xác minh. |
| 07 · Đã ký | CPO duyệt 1.900–2.000 USD. TAM ghi mã gửi DEMO-01 rồi ghi nhận ứng viên đồng ý. | Kiểm tra phiên bản, thời hạn và số lượng. Khi chỉ còn được gửi thêm một Offer, hai tab gửi đồng thời thì chỉ một lần gửi được ghi. Chưa đến ngày thì không cho xác nhận đi làm. |
| 08 · Nhận việc | HM xác nhận Joined ngày 01/03 theo chứng từ HR-01. Ngày vào dự án 05/03. CPO tính phí từ 15/03 theo chứng từ Finance. | Liên kết mã nhân viên khi WorkVerity xác nhận bàn giao. Ba ngày được lưu độc lập. Kiểm tra kỳ công và bản sửa. |

## Đối chiếu kỹ thuật

Đường dẫn tính từ `lab/v2`. Hệ thống có 7 vai trò. PM dùng quyền HM theo dự án. HR và Finance cung cấp chứng từ. Super Admin không mặc nhiên được duyệt hay xem biên lợi nhuận.

| Phần việc | Mã nguồn | Ca cần chạy |
|---|---|---|
| Yêu cầu và ngân sách | requests/IntakePanel.jsx, workflow.js, approvalFinance.js | US01–03 · trả về, CEO, duyệt một phần |
| Hai nguồn cùng tuyển | Flows.jsx, model.js, hiringGroups.js, hiringLimits.js, commitments.js | US04, US07 · kiểm tra số lượng, tranh chấp và trùng cam kết |
| CV và phỏng vấn | CandidateReview.jsx, candidateFlow.js, Flows.jsx | Đồng ý, trùng hồ sơ, bằng chứng, phiếu bắt buộc và kết luận HM |
| Offer và đóng yêu cầu | Planning.jsx, requests/OfferReview.jsx, poPolicy.js, model.js | US05–08, US17 · hợp đồng, vượt quyền, hủy và rút sau khi nhận lời |
| Nhận việc và báo cáo | HiringSteps.jsx, candidateFlow.js, reportPeriods.js | US09–10 · ngày thực tế, vào dự án, tính phí, trùng bảng công |
| Phân quyền và dữ liệu | access.js, ../../integration/workflow-store.mjs | US14, US16 · màn hình, Excel, SQLite, nhập thử và chống trùng |

```sh
npm test -- --maxWorkers=2
node --test integration/workflow-store.test.mjs
```

### Khi có lỗi

Ghi mã ca, mã yêu cầu, số lượng theo nhóm, phiên bản Offer, người thao tác, dự án, mốc thời gian, kết quả mong đợi và ảnh đã che dữ liệu cá nhân. Khi hủy, TAM đối chiếu từng nghĩa vụ, CPO xác nhận. Phê duyệt hết hạn không tự mở lại.

### Giới hạn bản demo

Dữ liệu giả lập, lịch phỏng vấn mẫu, lưu cục bộ. Mỗi tình huống có điểm bắt đầu riêng. Kiểm tra xuyên suốt hai nguồn trên một yêu cầu nằm trong `lab/recruitment-r1.test.jsx`. Không gửi thư thật. Cần nghiệm thu riêng quyền API, đồng thời nhiều thiết bị, dữ liệu thật, tham số tài chính và tích hợp Workverity. Chưa có ngoại lệ gửi Offer khi chưa ký.
