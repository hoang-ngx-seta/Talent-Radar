# Quyết định PO ngày 22/12/2026

[15 quyết định PO ngày 29/12/2026](Requirement/PO-V28-2026-12-29.md) được ưu tiên khi có khác biệt về Hiring và phạm vi sản phẩm.

> Cập nhật 29/12/2026. [Quyết định O02](18-recruitment.md) thay thế quy tắc chặn do hợp đồng chính chưa ký trong bản này. Khi ngân sách yêu cầu tuyển dụng đã được duyệt và còn đủ, hợp đồng chính chưa ký vẫn cho phép gửi Offer và xác nhận điều chuyển chính thức nếu đủ các điều kiện khác. Không cần CEO duyệt riêng vì chưa ký.

[Quyết định PO 01.1–09.4 và ca kiểm thử](18-recruitment.md) được ưu tiên nếu có khác biệt.

C08 chọn C. Những mục còn lại chọn D. Bảng ghi yêu cầu đã chốt. Trạng thái UAT được ghi riêng trong biên bản, sau khi có bằng chứng kiểm thử.

```mermaid
flowchart TD
  A[HM gửi yêu cầu] --> B[TAM lập phương án]
  B --> C[CPO thẩm định]
  B -.-> Z[CEO theo dõi]
  C -->|Thiếu dữ liệu| B
  C -->|Đạt GM và DM, trong ngân sách| P[CPO duyệt]
  C -->|Ngoại lệ| Q{CEO quyết định}
  Q -->|Từ chối| X[Dừng]
  Q -->|Duyệt| D{Số lượng}
  P --> D
  D -->|Đạt mức tối thiểu| F[Mở tuyển theo số lượng duyệt]
  D -->|Duyệt dưới mức tối thiểu| E[Chờ HM xác nhận]
  E -->|HM đồng ý| F
  E -->|Cần thay đổi| A
  F --> G[TAM trình Offer]
  G --> H{GM và DM đạt mục tiêu, trong ngân sách?}
  H -->|Thiếu dữ liệu| G
  H -->|Có| I[CPO duyệt khoảng]
  H -->|Không| J[CPO trình CEO duyệt]
  I --> K[TA thương lượng]
  J --> K
  K --> L{Đủ điều kiện gửi?}
  L -->|Có| M[TA gửi và lưu bằng chứng]
  L -->|Không| N[Chặn gửi và nêu lý do]
```

| Mã | Nghiệp vụ | Quyết định | Điểm đối chiếu trong lab/v2 |
|---|---|---|---|
| C01 | Quyền theo dự án | Chỉ CEO, CPO, TA Manager, Recruiter, Hiring Manager, Super Admin và Member. Một người có thể kiêm nhiệm. Xét từng thao tác theo dự án, cấm tự duyệt. | [access.js](../../lab/v2/access.js) |
| C02 | Hợp đồng | HM hoặc CPO cập nhật → CPO hoặc CEO khác người cập nhật xác nhận. Chưa rõ, đang đàm phán hoặc chờ ký vẫn được tìm người, phỏng vấn và duyệt tài chính. Chặn gửi đến khi đã ký hoặc xác nhận vị trí nội bộ. | [poPolicy.js](../../lab/v2/poPolicy.js) |
| C03 | Nhận việc | HM xác nhận ngày thực tế nếu có dự án, Recruiter xác nhận nếu chưa có dự án. TAM đối chiếu và đóng Job. Bàn giao WorkVerity. Tách ngày nhận Offer, dự kiến, thực tế, vào dự án và tính phí. |
| C04 | Duyệt Offer | TAM trình từng ứng viên → CPO duyệt khoảng thương lượng → TA thương lượng trong khoảng. Vượt khoảng trình lại CPO, vượt thẩm quyền trình CEO. Lưu từng phiên bản và thông báo CEO. | [model.js](../../lab/v2/model.js) |
| C05 | Thưởng và phụ cấp | Tách lương và phụ cấp định kỳ, thưởng ký, đi làm sớm, di chuyển, phí giới thiệu và săn đầu người. Kiểm tra từng hạn mức và tổng hiệu quả. Ngoài dự toán, vượt quyền hoặc GM hay DM dưới mục tiêu thì trình CEO. | [candidateFlow.js](../../lab/v2/candidateFlow.js) |
| C06 | Gửi Offer | Kiểm tra lại quyết định của CPO hoặc CEO, số lượng có thể gửi thêm theo phê duyệt còn hạn, kết luận HM và khách nếu cần, thẩm quyền, tiền, hợp đồng, phiên bản, hạn Offer và cam kết khác của ứng viên. Hiện lý do và người xử lý. | [Planning.jsx](../../lab/v2/Planning.jsx) |
| C07 | Điều chuyển | HM nhận đánh giá → HM nguồn xác nhận tỷ lệ và ngày bàn giao → CPO duyệt tác động hai dự án. CEO phân xử bất đồng. Chỉ bỏ qua HM nguồn khi nhân sự hoàn toàn rảnh và không thuộc dự án. | [model.js](../../lab/v2/model.js) |
| C08 | Duyệt một phần | CPO hoặc CEO duyệt dưới mức tối thiểu → lưu quyết định → chờ HM xác nhận → mới mở tuyển theo số đã duyệt. Đạt mức tối thiểu thì mở tuyển theo số đã duyệt. | [workflow.js](../../lab/v2/workflow.js) |
| C09 | Hoãn hoặc hủy dự án | Chặn cam kết mới. TA xử lý lịch, giữ CV theo quyền, tìm vị trí khác. CPO rà từng nghĩa vụ. Khi mở lại kiểm tra ngày, ngân sách và hạn của từng nhóm điều kiện. | [poPolicy.js](../../lab/v2/poPolicy.js) |
| C10 | Quyền tài chính | CEO và CPO xem tài chính theo phạm vi. TAM xem khoảng đề xuất. TA được giao xem khoảng sau khi CPO xác nhận. TAM và TA xem kỳ vọng và Offer. HM xem giá bán khi được cấp theo dự án. Member xem lương mình nếu bật. Admin mặc định không xem tiền. | [access.js](../../lab/v2/access.js) |
| C11 | GM và DM | Công ty → loại hình → khách hàng → dự án → ngoại lệ CEO. Kế thừa từng tham số và lưu phiên bản. GM hoặc DM dưới mục tiêu thì CPO giải trình và trình CEO. Thiếu dữ liệu thì chưa kết luận. O01 chờ số thực tế. | [approvalFinance.js](../../lab/v2/approvalFinance.js) |
| C12 | Điều chuyển ngân sách | CPO chỉ dùng tiết kiệm sau đi làm và đối soát, trong ủy quyền, đủ GM và DM, giữ tổng ngân sách và số người. Ghi nguồn, đích, lý do, báo CEO. Tách tiền định kỳ và một lần. | [commitments.js](../../lab/v2/commitments.js) |
| C13 | Hiệu lực và quá tải | Tách ngày cần người và hạn của từng nhóm điều kiện. Nhắc HM, TAM trước 7 ngày, thêm CPO trước 3 ngày. Không tự gia hạn. CPO gia hạn trong quyền nếu điều kiện giữ nguyên, thay đổi tài chính hoặc số lượng trình CEO. | [poPolicy.js](../../lab/v2/poPolicy.js) |
| C14 | Báo cáo A–P | Tách số hiện tại, phát sinh và số chốt kỳ. Giữ quyết định của CPO hoặc CEO kể cả khi yêu cầu đã đóng. Tách tuyển mới, thay thế và chưa phân loại. Lưu nguồn, công thức, thời điểm và lý do sửa kỳ. | [HiringReport.jsx](../../lab/v2/HiringReport.jsx) |
| C15 | Nghiệm thu | Quyết định PO → quy tắc và tài chính → PRD → thiết kế, API → code và test → UAT và hướng dẫn. Giữ lịch sử phần bị thay thế. Các trang vẫn là bản nháp. | [ACCEPTANCE.md](../../lab/v2/ACCEPTANCE.md) |

## Nghiệm thu

| Mã | Tình huống cần kiểm tra |
|---|---|
| C01 | Thử cùng người là HM dự án A và Member dự án B. Từ chối duyệt ở B và tự duyệt ở A. |
| C02 | Thử tự xác nhận và gửi khi chưa ký. Cả hai đều bị chặn. O02 vẫn mở. |
| C03 | Nhận việc | HM xác nhận ngày thực tế nếu có dự án, Recruiter xác nhận nếu chưa có dự án. TAM đối chiếu và đóng Job. Bàn giao WorkVerity. Tách ngày nhận Offer, dự kiến, thực tế, vào dự án và tính phí. |
| C04 | Khoảng 45–48, trần 50. Thử 47, 49 và 52 lần lượt qua TA, CPO và CEO. |
| C05 | Thưởng trong hạn mức được thương lượng. Không tự đổi lương tiết kiệm sang thưởng. |
| C06 | Chặn gửi trùng. Chỉ cảnh báo khi đi làm muộn, sát trần, phê duyệt sắp hết hạn hoặc đang ứng tuyển nơi khác trong công ty. |
| C07 | Thử bàn giao một phần, thay đổi lương và nhu cầu thay thế. Không cam kết trùng khi tuyển song song. |
| C08 | Yêu cầu 5, tối thiểu 3, duyệt 2. Trước khi HM xác nhận chưa mở tuyển. Sau khi xác nhận được tuyển đúng 2 người. |
| C09 | Không tự thu hồi Offer, giải phóng tiền đang ràng buộc hoặc chấm dứt việc làm. |
| C10 | Kiểm tra cùng quyền trên giao diện, tìm kiếm, xuất file, API và Tesa. |
| C11 | So sánh quyết định cũ khi đổi chính sách. Đánh giá dự án trọn gói trên tổng dự án, nội bộ theo ngân sách và mục tiêu. |
| C12 | Không tính khoản tiết kiệm từ số người chưa tuyển hoặc Offer đã nhận lời nhưng chưa đi làm. Chặn dùng hai lần cùng khoản tiết kiệm. |
| C13 | Tách phân bổ, giờ thực tế, OT và tỷ lệ tính phí. Quá 100% cần HM liên quan xác nhận và ngoại lệ còn hạn do CPO hoặc CEO duyệt. Chặn xung đột độc quyền. |
| C14 | Một người có hai đơn vẫn tính một người. Tuyển thành công theo ngày đi làm. Tách điều chuyển, số người và FTE. |
| C15 | Gắn mã C với kịch bản và bằng chứng. Chỉ đánh dấu đạt sau khi kiểm thử. |

## Phạm vi còn mở

- O01 cần bộ tham số SETA, tỷ giá và số liệu đối soát. Giá trị minh họa chỉ phục vụ demo.
- O02 vẫn chặn gửi Offer khi chưa ký. PO và anh Hùng quyết định ngoại lệ.
- O04 và O08 cần danh sách phân công, thời hạn và giới hạn ủy quyền thực tế.
- Các mục khác giữ ở [sổ vấn đề](14-open.md) đến khi có bằng chứng xác nhận.
