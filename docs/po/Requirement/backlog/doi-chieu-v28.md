# Đối chiếu 34 bản nháp với Requirement V28 · 29/12/2026

**20 giữ, 14 chỉnh.** Có 2 phần chưa có bản nháp riêng cần rà Jira trước khi quyết định tạo mới. Chưa đề xuất gộp hay bỏ bản nào. Đây là bản để PO duyệt, chưa thay đổi 34 bản gốc, chưa xác minh phần mềm hay trạng thái Jira hiện tại.

Đối chiếu [24 bước](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3507170), [15 quyết định PO](../PO-V28-2026-12-29.md) và các trang chi tiết bên dưới. “Giữ” nghĩa là giữ phạm vi nghiệp vụ. “Chỉnh” gồm cả quy tắc đã chốt nhưng mới nằm ở cuối tệp nhóm, dễ bị bỏ sót khi tách ticket.

## Ba điểm cần xử lý trước

1. **HC2 và OF3** cần dùng cùng thời điểm khóa. Với 5 HC chính thức, 1 dự phòng, 2 Joined và 2 cam kết, còn 1 chỗ. Ngay khi bắt đầu gửi Offer cho chỗ này, số chỗ khả dụng của cả hai nguồn về 0. Nếu chưa rõ kết quả gửi, vẫn là 2 cam kết và 1 khóa tạm.
2. **RQ1, RQ4 và OF1** cần tách quyền xem giá bán khỏi quyền xem lương Offer. HM được cấp quyền trên dự án có thể xem giá bán nhưng vẫn không được xem số lương Offer.
3. **OF5 và AP1** cần thống nhất kết quả theo lý do kết thúc Offer. Thu hồi vì sai thông tin vẫn giữ đơn. Thu hồi vì không phù hợp thì đóng đơn tại Job đó.

## 01 · Yêu cầu tuyển dụng

[Có dự án](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3638343) · [Chưa có dự án](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3506992) · [Trả lại](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3638365) · [Sửa](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3638387) · [Hủy](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3638409)

| Nháp | Kết luận | Đối chiếu và nội dung đề nghị |
|---|---|---|
| [RQ1](RQ.md#rq1) | Chỉnh | Bước 01, PO 10. Ghi rõ chỉ CPO, CEO và HM có quyền trên dự án được xem Bill Rate. Recruiter và TAM từng nhập vẫn bị ẩn số tiền. Giữ các ca thiếu giá ở RQ1i. |
| [RQ2](RQ.md#rq2) | Chỉnh | Bước 02–03, PO 6. TAM đặt trọng số mặc định khi lập phương án ở S04 cho cả hai nhánh. Giữ kiểm tra 5 chính thức và 1 dự phòng ở RQ2g. |
| [RQ3](RQ.md#rq3) | Giữ | Bước 19, PO 4–5. RQ3g–i và bảng người nhận đã tách trả trước duyệt cuối, HM xác nhận lại và người tạo sửa JD. Sau S06 hoặc S08 dùng RQ4. |
| [RQ4](RQ.md#rq4) | Chỉnh | Bước 20–21, PO 6, 8, 10. Đổi tiêu chí đã duyệt phải trình lại, chỉ đổi trọng số thì theo HC1. Che giá bán ở cả hai bản so sánh. Thêm ba ca RR-N4 dưới bảng. Giữ khóa và chống tự duyệt theo RQ4a–j. |
| [RQ5](RQ.md#rq5) | Giữ | Bước 22, PO 14. Nháp chưa gửi do người tạo tự hủy. Đã bị trả thì người trả gần nhất duyệt, chuyển cấp nếu trùng. Hủy đã duyệt chỉ về S11 khi hết cam kết. |

**RR-N4 khi phát sinh dự án** thuộc RQ4. Nhận toàn bộ nhu cầu thì duyệt thay đổi trên cùng mã. Nhận một phần thì tạo yêu cầu có dự án liên kết bản gốc, đối chiếu Joined và cam kết, chỉ giảm HC gốc qua Request Change. Ví dụ đã nhận 2/5 và chuyển 3 vị trí còn lại vẫn là chuyển một phần. Nếu yêu cầu gốc đã đóng thì tạo mới. Mỗi vị trí tính một lần.

## 02 · Chỉ tiêu và điều chuyển

[Vòng đời yêu cầu](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3638321) · [Mở tuyển](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3638343) · [Gửi Offer](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3507092)

| Nháp | Kết luận | Đối chiếu và nội dung đề nghị |
|---|---|---|
| [HC1](HC.md#hc1) | Chỉnh | Bước 04, PO 6. Job kế thừa trọng số khi mở. Chỉnh riêng trọng số thì lưu phiên bản, không duyệt lại, không đổi kết quả đã ghi theo bản cũ. |
| [HC2](HC.md#hc2) | Chỉnh | Bước 05 và 13, PO 3, 15. Sửa công thức và HC2e–f. Chỗ khả dụng = max(0, HC chính thức − Joined − cam kết hai nguồn − chỗ tạm khóa khi gửi). Áp hạn mức Job, nguồn và trạng thái khóa. Giữ công suất nhân sự 3 ngày không trừ HC. |
| [HC3](HC.md#hc3) | Chỉnh | Bước 06, PO 9, 12. Đưa điều kiện có dự án và HM nhận vào ticket. Chặn chuyển vào nhu cầu chưa có dự án. WorkVerity quản lý phân bổ và release. Chỉ bỏ HM nguồn khi hoàn toàn chưa thuộc dự án. Giữ HC3f–g về quyền từ chối. |
| [HC4](HC.md#hc4) | Giữ | Bước 17–18, PO 1, 15. TAM đối chiếu thực nhận, lịch, cam kết rồi đóng từng Job. Job cuối đóng thì tự chuyển S10. Nếu đã duyệt hủy, đi theo RQ5 kể cả khi người cuối đã Joined. |

## 03 · Hồ sơ ứng viên

[Candidate](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3507070) · Bước 07

| Nháp | Kết luận | Đối chiếu và nội dung đề nghị |
|---|---|---|
| [CA1](CA.md#ca1) | Giữ | Email và điện thoại trỏ đến hai người thì TAM xác minh. Chặn ghi đè, gắn CV, tự gộp và tạo mới để bỏ qua. |
| [CA2](CA.md#ca2) | Giữ | Quyền sửa trường chung theo đơn đang phụ trách. Kiểm tra trùng theo CA1 và báo thay đổi qua NT1. |
| [CA3](CA.md#ca3) | Giữ | Chuyển các đơn còn hợp lệ khi xác nhận. Báo riêng xung đột, giữ lịch sử và SLA qua NT1. |
| [CA4](CA.md#ca4) | Chỉnh | Bổ sung vòng đời liên hệ. Chỉ tạm dừng khi hết đơn đang xử lý. Từ Đang tiếp cận phải qua Tạm dừng trước khi lưu trữ. Chọn một nơi lưu, khôi phục được khi chưa có Job. Ba lần không phản hồi chỉ gợi ý tạm dừng. |
| [CA5](CA.md#ca5) | Giữ | TAM duyệt mức Blacklist, chặn tuyển mới và tạm dừng đơn. Cam kết phải xử lý riêng, không tự trả HC. |
| [CA6](CA.md#ca6) | Giữ | Đến hạn phải rà soát. Gỡ Blacklist không tự mở đơn. Recruiter xác nhận từng đơn sau khi kiểm tra điều kiện. |

## 04 · Ứng tuyển và phỏng vấn

[Application](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3638540) · [Interview](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3605345)

| Nháp | Kết luận | Đối chiếu và nội dung đề nghị |
|---|---|---|
| [AP1](AP.md#ap1) | Chỉnh | Bước 08–09, PO 7, 11. Giữ sơ tuyển khi chưa có Job. Khi có Job, dùng kết quả đúng phiên bản trọng số. Nhận trạng thái đơn từ OF5, không tự mở đơn hết hạn hoặc thay đổi đơn khác. |
| [AP2](AP.md#ap2) | Giữ | Bước 09. Chặn trùng ứng viên hoặc phòng, trùng riêng người phỏng vấn cần lý do. Hủy lịch không loại ứng viên. |
| [AP3](AP.md#ap3) | Giữ | Bước 09. Kiểm tra hạn từng vòng. Vòng khách hàng cần cùng khách hàng, vị trí tương đương và bằng chứng đồng ý. |
| [AP4](AP.md#ap4) | Giữ | Bước 09. HM đích hoặc CPO/người được chỉ định khi chưa có dự án quyết định công nhận từng vòng đạt và còn hạn. |
| [AP5](AP.md#ap5) | Giữ | Bước 10–11. Chỉ lập Offer khi đã chọn đúng một Job đủ vòng và có quyết định tuyển. TAM chốt khi nhiều Job cùng chọn. |

## 05 · Offer

[Offer](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3507092) · [Application](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3638540)

| Nháp | Kết luận | Đối chiếu và nội dung đề nghị |
|---|---|---|
| [OF1](OF.md#of1) | Chỉnh | Bước 11, PO 10. Kiểm thử riêng Bill Rate theo RQ1 và lương Offer. HM xem lương mong muốn và kết quả phù hợp ngân sách, không thấy lương Offer ở giao diện, lịch sử, thông báo hay bản xuất. |
| [OF2](OF.md#of2) | Giữ | Bước 11–12, 19. Kiểm tra từng khoản, trần và thẩm quyền. Tách sửa hành chính khỏi thay đổi tài chính hoặc điều kiện tuyển dụng. |
| [OF3](OF.md#of3) | Chỉnh | Bước 13, PO 3. Khóa một chỗ qua HC2 ngay khi bắt đầu gửi. Thành công chuyển khóa thành cam kết. Lỗi chắc chắn giải phóng khóa. Chưa rõ thì giữ khóa, chặn gửi lại và đối soát. Bản thay thế đã có cam kết không giữ thêm. |
| [OF4](OF.md#of4) | Giữ | Bước 14. V2 bị từ chối không tự mở V1. Chỉ TAM mở lại khi V1 còn hạn và đủ điều kiện. Giữ một cam kết. |
| [OF5](OF.md#of5) | Chỉnh | Bước 15, 23, PO 7. Trước nhận lời, từ chối hoặc thu hồi vì không phù hợp thì đóng đơn đó. Hết hạn thì đóng, cho phép đề nghị mở lại. Thu hồi do sai thông tin thì giữ đơn để lập lại. Trả chỗ một lần, giữ đơn khác. Khi nhận lời mới đóng các cơ hội khác. Sau nhận lời xử lý rút hoặc vắng qua JN3. |

## 06 · Nhận việc

[Application](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3638540) · [KPI](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3639471)

| Nháp | Kết luận | Đối chiếu và nội dung đề nghị |
|---|---|---|
| [JN1](JN.md#jn1) | Chỉnh | Bước 16, PO 1. Ghi rõ HM tiếp nhận xác nhận khi có dự án, chỉ Recruiter phụ trách xác nhận khi chưa có dự án. Thử bằng Recruiter khác và người đã bàn giao đơn. TAM đóng Job theo HC4. |
| [JN2](JN.md#jn2) | Giữ | Bước 16, PO 2, 12. Hiring ghi nhận Joined và bàn giao, WorkVerity giữ hồ sơ gốc. Nghi trùng thì HR bên WorkVerity xác minh, không cộng lại HC hay KPI. Chờ xác minh tích hợp trước khi quyết định có cần làm thêm ngoài TR-59. |
| [JN3](JN.md#jn3) | Giữ | Bước 24, PO 2. Recruiter xác minh nghĩa vụ, TAM xác nhận mới trả chỗ một lần. Đề nghị lùi ngày giữ cam kết, từ chối lùi ngày vẫn cần xác minh. |

## 07 · Thông báo

[Thông báo và nhắc việc](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3508007)

| Nháp | Kết luận | Đối chiếu và nội dung đề nghị |
|---|---|---|
| [NT1](NT.md#nt1) | Giữ | Tám sự kiện và người nhận theo quyền. Khi bàn giao, chuyển việc còn mở, giữ hạn và số giờ đã tính. Người cũ ngừng nhận nhắc. |
| [NT2](NT.md#nt2) | Giữ | Tách lịch làm việc với thời gian thực. Tính lại việc còn mở khi đổi cấu hình, tính lại nhắc nhận việc khi TAM duyệt dời ngày. |
| [NT3](NT.md#nt3) | Giữ | Teams thử lại ở phút 1, 5, 15 tính từ lần đầu, kiểm tra lại quyền và trạng thái trước mỗi lần. Không tự chuyển email. |

## 08 · KPI và báo cáo

[KPI và báo cáo tuyển dụng](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3639471)

| Nháp | Kết luận | Đối chiếu và nội dung đề nghị |
|---|---|---|
| [KP1](KP.md#kp1) | Giữ | Sourcing theo người tìm. TAM duyệt sửa thì điều chỉnh kỳ gốc một lần, giữ tổng và Successful Hire. |
| [KP2](KP.md#kp2) | Chỉnh | Bước 16, PO 12. Lấy người phụ trách lúc xác nhận, kỳ theo ngày thực tế. Tuyển ngoài và điều chuyển ghi hai loại KPI loại trừ nhau. Thiếu kết quả thử việc từ WorkVerity thì để chưa xác định, không suy ra trượt hoặc đạt. |
| [KP3](KP.md#kp3) | Chỉnh | Bước 17–18, 22, PO 15. Tách dự phòng. Chờ hủy vẫn 3/5 ở cả hai tỷ lệ. Hủy xong 2 thì 3/5 và 3/3. Hủy hết khi chưa nhận ai thì tỷ lệ hiệu lực không có mẫu số. Đã duyệt hủy và người cuối Joined vẫn là S11 khi hết cam kết. |

## Hai phần cần tìm ticket hiện có ở bước 5

- **Lưu giữ và xóa hồ sơ** · [Candidate](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3507070), PO 13. Hiện chỉ có ghi chú cuối CA. Tra TR-29, TR-31 và TR-176. Kiểm tra đề nghị có lý do của Recruiter, Super Admin duyệt và lưu lịch sử, mốc PENDING quá 30 ngày, lưu mặc định 24 tháng và cấu hình mốc. Hết hạn hoặc rút đồng ý phải ẩn ngay và chuyển chờ xóa. Chỉ xóa vĩnh viễn theo chính sách được Pháp chế duyệt. Tách khỏi thao tác lưu trữ ở CA4.
- **Lọc hồ sơ và tính điểm AI** · [Đặc tả kỹ thuật](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3507509), [Rule Engine](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3572764), PO 6, 11. Tìm ticket AI Service và backend. Kiểm tra backend lọc quyền và điều kiện dùng AI trước tìm kiếm, AI trả kết luận, giá trị thực tế và bằng chứng từng tiêu chí, backend tính điểm theo phiên bản trọng số Job. RQ2 và HC1 quản lý cấu hình, AP1 sử dụng kết quả.

Chỉ đề xuất ticket cho phần thiếu sau khi kiểm tra Jira. Cần IT xác nhận dữ liệu WorkVerity và cách bàn giao Joined, Pháp chế xác nhận chính sách xóa và đội AI kiểm thử kết quả theo từng tiêu chí trước khi nghiệm thu.
