# Recruitment · 36 quyết định PO

[15 quyết định PO ngày 29/12/2026](Requirement/PO-V28-2026-12-29.md) được ưu tiên khi có khác biệt về Hiring và phạm vi sản phẩm.

[Số người còn cần tuyển và số Offer có thể gửi thêm](recruitment-headcount.md)

Áp dụng cho bảy vai trò hiện có. Bảng này thay thế phần mâu thuẫn trong C01–C15. Mã 01.1–09.4 dùng chung cho PRD, code, ca QA và biên bản UAT. Kết quả trong bảng là kỳ vọng, chưa phải nghiệm thu.

```mermaid
flowchart TD
 H[HM gửi] --> T[TA kiểm tra, TAM lập phương án]
 T -->|Thiếu thông tin bắt buộc| H
 T -. Theo dõi .-> M[CEO]
 T --> F{Căn cứ tài chính}
 F -->|Doanh thu| R[GM, DM, ngân sách]
 F -->|Trọn gói| P[Dự báo toàn dự án]
 F -->|Vận hành hoặc đầu tư| I[Kế hoạch, định biên, ngân sách]
 R --> Q{CPO thẩm định}
 P --> Q
 I --> Q
 Q -->|Thiếu dữ liệu| T
 Q -->|Trong quyền| A[CPO duyệt]
 Q -->|Ngoại lệ| E{CEO quyết định}
 E -->|Từ chối| X[Ghi lý do, dừng]
 E -->|Duyệt| S{Đủ mức tối thiểu?}
 A --> S
 S -->|Không| B[Chờ HM xác nhận]
 B -->|Đồng ý| O[Mở tuyển theo số lượng duyệt]
 S -->|Có| O
 O --> N[HM nhận xác nhận từng người]
 N --> L[Kiểm tra ý kiến nhân viên và bàn giao]
 L --> C[CPO duyệt điều chuyển]
 O --> V[TA sàng lọc, HM kết luận]
 V --> D[TAM trình Offer theo cùng quy tắc tài chính]
 D --> G{Đã duyệt và đủ điều kiện gửi?}
 G -->|Chưa| W[Giữ chặn và ghi lý do]
 G -->|Có| Y[Gửi Offer và cập nhật số cam kết]
```


## 01 · Thay đổi JD

Điểm kiểm tra [amendments.js](../../lab/v2/amendments.js)

| Mã | Quyết định | QA và UAT |
|---|---|---|
| 01.1 | TA sửa lỗi chữ. HM quyết định nội dung chuyên môn. Đổi kỹ năng, cấp bậc hoặc ngày cần người thì TAM đánh giá lại. Nếu ảnh hưởng tài chính, CPO duyệt trong quyền, CEO quyết định ngoại lệ. | Sửa mô tả không đổi chi phí → HM xử lý, không trình CEO. |
| 01.2 | Lưu JD theo phiên bản. Chấm lại CV mới, TA rà hồ sơ đã lọc, giữ lịch và báo hội đồng. HM xem lại kết quả cũ, bổ sung phỏng vấn nếu cần. | Đổi cấp bậc → giữ phiếu cũ, chỉ rà người bị ảnh hưởng. |
| 01.3 | Trong lúc chờ, tiếp tục tuyển theo JD hiện hành. Chặn đăng bản mới và trình hoặc gửi Offer bị ảnh hưởng. Giữ cam kết đã gửi, báo TAM và CPO. | Một hồ sơ bị ảnh hưởng → hồ sơ khác vẫn tiếp tục. |
| 01.4 | Đổi khách hàng, dự án, nghề hoặc công nghệ chính thì tạo yêu cầu mới có liên kết. Tăng người chỉ duyệt phần tăng. Giảm người phải rà cam kết. Lưu lịch sử đổi hình thức tuyển. | Tăng 3 lên 5 → trình duyệt thêm 2 người. |

## 02 · Đổi nguồn và kiểm soát số lượng

Điểm kiểm tra [decision.js](../../lab/v2/decision.js)

| Mã | Quyết định | QA và UAT |
|---|---|---|
| 02.1 | TAM đổi Talent Pool ↔ tuyển ngoài trong phương án đã duyệt. Đổi giữa nội bộ và tuyển ngoài cần CPO rà chi phí, kể cả chi phí bench. Nhận người nội bộ áp dụng 07–08. CEO xử lý ngoại lệ. | Đổi nguồn trong ngân sách, GM và DM đạt → không ép trình CEO. |
| 02.2 | Cho phép tìm và phỏng vấn nhiều ứng viên. Khi ghi Offer hoặc điều chuyển, kiểm tra lại số lượng còn được cam kết theo Job và nhóm điều kiện. | Nếu chỉ còn được tuyển một người, hai TA gửi cùng lúc thì chỉ một lần gửi thành công. |
| 02.3 | Có người nội bộ phù hợp thì báo TAM, HM so sánh, CPO rà chi phí. Theo HC2, việc có ứng viên nội bộ hoặc giữ người tạm thời không tự chặn Offer đã đủ điều kiện và không yêu cầu TAM, HM xác nhận lại chỉ vì giữ người. | Offer đã gửi → giữ nguyên cam kết. |
| 02.4 | CPO chọn không dự phòng, dự phòng có điều kiện hoặc giữ sẵn ngân sách. Khi kích hoạt kiểm tra lại hạn, tiền khả dụng và biên lợi nhuận. | Kích hoạt phương án thay thế → chỉ tính chi phí một lần cho cùng nhu cầu. |

## 03 · Dự án trọn gói

Điểm kiểm tra [decision.js](../../lab/v2/decision.js)

| Mã | Quyết định | QA và UAT |
|---|---|---|
| 03.1 | Tính GM, DM toàn dự án. Theo dõi ngân sách từng job và chi phí từng người. Tính doanh thu từng hợp đồng một lần. | Hợp đồng 8.000, hai job cùng kỳ tốn 3.000 mỗi job → GM 25%. |
| 03.2 | Tách kế hoạch gốc, cam kết, thực chi và dự báo hoàn thành. Dùng dự báo để duyệt. Trong mỗi kỳ, tính thực chi trước, sau đó cộng cam kết chưa chi và dự toán cho số người còn thiếu. | Tuyển chưa đủ → vẫn tính dự toán cho số người còn thiếu. |
| 03.3 | CPO chỉ chuyển khoản tiết kiệm đã đối soát sau ngày đi làm trong quyền được giao. Giữ tổng tiền và định biên, kiểm tra hai biên, ghi nguồn, đích, lý do và báo CEO. | Chưa tuyển đủ hoặc ứng viên mới nhận Offer → không được dùng làm tiết kiệm. |
| 03.4 | Tách doanh thu xác nhận và đang đàm phán. Chỉ dùng phần xác nhận để duyệt. CEO xử lý ngoại lệ tài chính. Chặn gửi nếu phụ thuộc phụ lục chưa ký. | Hợp đồng 100.000, dự kiến thêm 20.000 → căn cứ vẫn là 100.000. |

## 04 · Ngân sách vận hành và đầu tư

Điểm kiểm tra [poPolicy.js](../../lab/v2/poPolicy.js)

| Mã | Quyết định | QA và UAT |
|---|---|---|
| 04.1 | Ba nhóm theo doanh thu, vận hành và đầu tư. Cấu hình mục đích riêng với hình thức tuyển mới hoặc thay thế. Hai nhóm sau hiển thị GM, DM không áp dụng. | Vị trí HR không cần đơn giá bán. |
| 04.2 | CPO duyệt trong kế hoạch, ngân sách và định biên. Vượt một điều kiện thì trình CEO. Thiếu căn cứ phải bổ sung. | Đủ tiền nhưng vượt định biên → CEO. |
| 04.3 | Theo dõi công ty → đơn vị hoặc dự án → Job → nhóm điều kiện. Tổng hợp chi phí từ dưới lên. Kiểm tra giới hạn từng cấp. | Đã tính dự toán cho một người → không cộng thêm khi ứng viên nhận lời. |
| 04.4 | Tuyển chiến lược phải có mục tiêu, HM, ngân sách và ngày rà soát. Nhắc trước hạn, đánh giá khi đến hạn, chuyển chi phí khi vào dự án. | Hết kỳ đầu tư → không tự chấm dứt việc làm. |

## 05 · Duyệt Offer

Điểm kiểm tra [candidateFlow.js](../../lab/v2/candidateFlow.js)

| Mã | Quyết định | QA và UAT |
|---|---|---|
| 05.1 | Dùng một quy trình. Mô hình gốc quyết định căn cứ. Theo doanh thu xét biên và ngân sách, trọn gói xét toàn dự án, vận hành và đầu tư theo 04. | Hợp đồng trọn gói đủ căn cứ → không đòi đơn giá người. |
| 05.2 | Duyệt theo trần thương lượng. Tính lại giá trị thực trước khi gửi. Hiển thị trần trong quyền CPO dựa trên mọi giới hạn áp dụng. | Giá bán 4.500, hệ số 1,2, GM 30% → riêng GM cho phép tối đa 2.625. |
| 05.3 | Kiểm soát từng khoản và tổng chi phí. TA trong hạn mức. Thay đổi ngoài khoảng trong dự toán trình CPO. Khoản ngoài dự toán trình CEO. Lưu phiên bản. | Giảm lương để thêm thưởng ngoài dự toán → trình CEO. |
| 05.4 | So sánh với căn cứ đã duyệt. Thay đổi chưa xác nhận thì tạm chặn. Còn trong phạm vi thì giữ hiệu lực và báo CPO. Vượt quyền phải duyệt lại. | Giảm giá bán làm GM dưới mục tiêu → chặn gửi. Đã gửi thì giữ cam kết và báo CPO, CEO. |

## 06 · Trả yêu cầu và thời gian xử lý

Điểm kiểm tra [workflow.js](../../lab/v2/workflow.js)

| Mã | Quyết định | QA và UAT |
|---|---|---|
| 06.1 | TA được phân công và TAM trong phạm vi quản lý được trả trực tiếp HM. Ghi lý do, phần cần sửa, lịch sử và báo TAM. Chỉ TAM chốt nguồn và trình CPO. | TA ngoài phạm vi hoặc thiếu lý do → chặn. Không có quyền từ chối. |
| 06.2 | Hỏi làm rõ giữ nguyên trạng thái. Khi thiếu thông tin bắt buộc có thể chuyển sang trả về để HM sửa và gửi lại. | Hỏi kỹ năng ưu tiên → vẫn tiếp tục xử lý. |
| 06.3 | TA trao đổi HM, TAM đề xuất phương án, CPO xử lý bất đồng, CEO quyết định ngoại lệ. Giữ yêu cầu gốc và ý kiến các bên. | HM giữ yêu cầu → không trả vòng lặp. |
| 06.4 | Tính liên tục từ lúc HM gửi. Tách thời gian xử lý và chờ theo từng bên, đếm lượt trả, tỷ lệ trả và SLA. Chỉ loại thời gian thực sự bị chặn. | HM gửi lại → không đặt lại thời gian tổng. |

## 07 · Lựa chọn nhân sự nội bộ

Điểm kiểm tra [workflow.js](../../lab/v2/workflow.js)

| Mã | Quyết định | QA và UAT |
|---|---|---|
| 07.1 | HM nhận xác nhận từng người, có thể miễn phỏng vấn. Đề xuất đích danh chỉ tính nếu đã xác nhận đủ căn cứ. | TAM chọn người khớp 100% → chưa tự phân bổ. |
| 07.2 | Phân công thông thường ghi nhận đã nhận tin. Điều chuyển cần xác nhận trước khi liên hệ HM nguồn. Khi nhân viên từ chối điều chuyển, ghi nhận lý do để TAM trao đổi lại. CPO xem xét phương án khác nếu vẫn chưa đồng thuận. Giữ nguyên phân bổ hiện tại và không tính cam kết HC. Nếu điều kiện thay đổi, cần nhân viên đồng ý lại trước khi tiếp tục. | Đã nhận thông tin không thay cho đồng ý. |
| 07.3 | Xét cam kết, hợp đồng, tiến độ, JD, tài chính, khả năng thay thế, nguyện vọng và ưu tiên công ty. CPO quyết định, CEO phân xử tranh chấp. | Hai HM cùng đánh giá được, không cam kết trùng công suất. |
| 07.4 | Gợi ý và đánh giá chưa giữ chỗ. TAM đề nghị giữ, mặc định 3 ngày làm việc, nhắc trước hạn. TAM xin gia hạn kèm lý do, CPO duyệt. | Hết hạn → giải phóng, giữ kết quả đánh giá. |

## 08 · Bàn giao giữa các dự án

Điểm kiểm tra [model.js](../../lab/v2/model.js)

| Mã | Quyết định | QA và UAT |
|---|---|---|
| 08.1 | Mỗi HM nguồn bị ảnh hưởng xác nhận tỷ lệ, ngày, tác động và nhu cầu thay thế. Cùng HM thao tác một lần, ghi cả hai trách nhiệm. Chỉ bỏ qua khi hoàn toàn rảnh và không thuộc dự án. | Thiếu HM nguồn → chặn. Còn rảnh 50% vẫn cần xác nhận. |
| 08.2 | Cho phép bàn giao toàn bộ, một phần, đổi lịch, yêu cầu thay thế hoặc phản đối có lý do. TAM điều phối, CPO đánh giá, CEO phân xử nếu chưa thống nhất. | Tranh chấp → giữ phân bổ hiện tại. |
| 08.3 | Liên kết yêu cầu thay thế. Tính tác động hai dự án và chi phí bàn giao. Chỉ mở tuyển khi có ngân sách. HM nguồn xác nhận đáp ứng điều kiện trước khi chuyển. | Yêu cầu người thay thế đi làm → nhận Offer chưa đủ. |
| 08.4 | Theo ngày làm việc, mặc định ngày 1 nhắc HM nguồn, ngày 2 báo TAM và HM nhận, ngày 3 chuyển CPO. Cấu hình theo ưu tiên. Chưa giải quyết thì trình CEO. | Quá hạn phản hồi hoặc giữ chỗ → không tự quyết định. |

## 09 · CEO theo dõi và truy vết

Điểm kiểm tra [journal.js](../../lab/v2/journal.js)

| Mã | Quyết định | QA và UAT |
|---|---|---|
| 09.1 | Tách Cần quyết định, Đang theo dõi và Cảnh báo. Ghi các sự kiện từ HM, báo ngay khi TAM trình, CPO quyết định, đổi ngân sách, điều chuyển hoặc phát sinh rủi ro. | CPO trình ngoại lệ Offer còn ở Draft → có nhật ký và việc chờ CEO. |
| 09.2 | CPO duyệt có hiệu lực ngay. CEO có thể hỏi, yêu cầu giải trình, xem lại, tạm dừng, điều chỉnh hoặc yêu cầu hủy kèm lý do. Giữ cam kết cũ. | Hỏi không chặn. Yêu cầu xem lại chặn cam kết mới. |
| 09.3 | Cấu hình người nhận và kênh theo từng loại sự kiện. Việc của tôi hiển thị ngay trong Talent Radar. Microsoft Teams và email có thể gửi ngay hoặc tổng hợp theo cấu hình. Tesa dùng API theo cùng quyền vai trò và phạm vi. | Không được xem tiền trên web → Tesa cũng không được trả về. |
| 09.4 | Lưu người, vai trò, thời gian, phiên bản, thay đổi, căn cứ, lựa chọn, tài chính, chính sách, thông báo, nguồn và liên kết. Đính chính bằng bản ghi mới. Tuân thủ hạn lưu dữ liệu cá nhân. | Kể cả Super Admin không được sửa trực tiếp quyết định cũ. |

## Đối chiếu các quy tắc giao nhau

| Mã | Cách xử lý |
|---|---|
| 01.3, 05.4, 09.2 | Hỏi thêm vẫn tiếp tục. Giữ chặn trong phạm vi ảnh hưởng cho tới khi mọi lý do chặn đã được xử lý. |
| 02.1, 02.4, 05.3 | Dự phòng đủ điều kiện chỉ cho phép đổi nguồn. Offer từng người vẫn cần duyệt. |
| 03.3, 04.2 | CPO duyệt trong kế hoạch theo vai trò. Riêng chuyển tiết kiệm cần quyền điều chuyển. |
| 03.4, 05.1 | O02 · PO chốt ngày 29/12/2026. Khi ngân sách yêu cầu tuyển dụng đã được duyệt và còn đủ, hợp đồng chính chưa ký vẫn cho phép gửi Offer và xác nhận điều chuyển chính thức nếu đủ các điều kiện khác. Không cần CEO duyệt riêng vì chưa ký. Giữ quy định 03.4 nếu phụ thuộc phụ lục chưa ký. |
| 05.2, 05.4 | Khi duyệt tính theo trần, khi gửi tính theo giá trị thực và kiểm tra còn trong phạm vi duyệt. |
| 07.1, 08.1 | Không có dự án nguồn vẫn cần HM nhận. Trùng HM lưu cả hai trách nhiệm. CPO duyệt phải khác người. |
| 07.4, 08.4 | Hạn giữ người, hạn phê duyệt tuyển dụng và hạn phản hồi độc lập. Không tự gia hạn khi chuyển bước. |
| 09.1, 09.3 | Sự kiện xuất hiện ngay trong Talent Radar. Microsoft Teams, Tesa và email có thể tổng hợp theo cấu hình. Với các nhắc việc V28, áp dụng [bảng người nhận](Requirement/V28-discussion.md). |

Ghi kết quả UAT theo mã, phiên bản build, vai trò, dữ liệu thử, kết quả thực tế, bằng chứng đã che thông tin cá nhân và người xác nhận.
