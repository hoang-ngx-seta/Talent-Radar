# Luồng ứng viên

> [Quyết định PO 22/12/2026](../../docs/po/16-quyet-dinh.md) thay thế quy định cũ về quyền, Offer, điều chuyển và ngân sách. Các mô tả demo trước ngày này chỉ dùng để đối chiếu lịch sử.

Tài liệu này mô tả một hồ sơ ứng viên đi từ lúc được tạo tới lúc thành nhân viên trong V2. Quy tắc nằm trong [model.js](model.js), [candidateFlow.js](candidateFlow.js) và [hiringSteps.js](hiringSteps.js); màn hình nằm trong [HiringSteps.jsx](HiringSteps.jsx).

## Nguyên tắc

- Vị trí (JD) không bắt buộc cho tới bước Offer. Sàng lọc và phỏng vấn chạy được khi hồ sơ chưa có JD, hoặc gắn vào một JD chưa được duyệt.
- Một người có thể ứng tuyển nhiều JD trước Offer. Chọn nhiều JD lúc tạo hoặc mở một đơn và chọn **Thêm JD**. Mỗi đơn mới có điểm, lịch, phiếu và trạng thái riêng. **Đổi vị trí** cập nhật người phụ trách theo Job đích. Khi đã phỏng vấn, HM của Job mới phải xem lại phiếu và chốt tuyển trước Offer, kể cả khi đã gỡ JD cũ.
- Ở màn Ứng viên, bấm dòng có nhiều vị trí để xem từng đơn trong bộ lọc. Danh sách Job chỉ hiện số liệu tổng hợp. Mở Job để xem JD và tab Ứng viên.
- Từ khi lập Offer, hệ thống tạm dừng các đơn khác của người đó. Khi lùi bước, kết thúc Offer bị từ chối hoặc hủy Offer, cần xác nhận lại sự quan tâm trước khi tiếp tục. Khi Đã tuyển, các đơn được tạm dừng bởi Offer này chuyển sang Đã rút và vẫn giữ lịch sử. Xem [bảng trường dữ liệu](../../docs/po/21-recruitment-fields.md).
- Vào Offer phải chọn một JD đã duyệt còn có thể gửi Offer và nhập mức đề nghị.
- Hồ sơ chỉ đi tới bước liền sau. Lùi một bước phải ghi lý do.

- Khi xác nhận không đến làm, các đơn đủ điều kiện được mở lại và chờ TA xác nhận nguyện vọng sau khi hoàn tất đối soát. Lịch từng bị hủy vẫn giữ trạng thái hủy.

## Sơ đồ

```mermaid
flowchart LR
  new[Ứng viên mới, Nội bộ] --> A
  pool[Talent Pool, Đã liên hệ] -- không chọn JD --> kept[Lưu riêng, chưa vào luồng]
  kept -. tạo hồ sơ ứng tuyển, chọn JD .-> A

  A[Mới] -- đồng ý xử lý dữ liệu --> B[Sàng lọc]
  B -- đồng ý xử lý dữ liệu --> C[Phỏng vấn]
  C -- chọn JD, nhập mức offer, đủ vòng và đủ phiếu --> D[Offer]
  D -- offer được chấp nhận, lý lịch đạt --> E[Đã tuyển]

  B -. lùi, ghi lý do .-> A
  C -. lùi, ghi lý do .-> B
  D -. lùi khi offer chưa gửi .-> C
  D -. ứng viên từ chối, offer vị trí khác .-> C
```

## Năm bước

| Bước | Ai làm | Chuyện gì xảy ra | Để sang bước sau |
| --- | --- | --- | --- |
| Mới | Recruiter | Kiểm tra trùng theo email hoặc số điện thoại. Có JD thì chấm điểm khớp CV với JD | Ứng viên ngoài đã đồng ý xử lý dữ liệu. Người nội bộ được miễn |
| Sàng lọc | Recruiter | Lưu nhận xét, kỹ năng đã xác minh, ngày có thể đi làm, lương mong muốn, kết luận | Như trên. Hệ thống không bắt kết luận phải là đi tiếp |
| Phỏng vấn | Recruiter, hội đồng | 1 đến 3 vòng theo JD, một vòng khi chưa có JD. Mỗi người trong hội đồng nộp phiếu | Chọn JD đã duyệt còn có thể gửi Offer, nhập mức offer, đạt đủ số vòng của JD, đủ phiếu, vòng cuối có khuyến nghị tuyển |
| Offer | Recruiter, CPO, CEO | Xem phần Offer bên dưới | Offer được chấp nhận. Nếu có kiểm tra lý lịch thì kết quả đạt hoặc được miễn. Việc tuyển thêm người này vẫn nằm trong số lượng đã duyệt |
| Đã tuyển | Tuyển dụng, Hiring Manager, CPO | Tăng số đã tuyển một người và ngừng tính Offer của người đó trong số cam kết đang chờ. Bàn giao ba bước, rồi tiếp nhận năm việc | Hết luồng |

Tên bước trong code là `Attached`, `Screening`, `Interview`, `Offer`, `Hired`. `Attached` hiển thị là "Mới".

## Offer

Vị trí và mức offer được nhập ngay lúc chuyển sang Offer (`startOffer`), nên hồ sơ vào bước này là đã có bản offer.

| Điều kiện | Ai quyết |
| --- | --- |
| TAM trình lần đầu | CPO duyệt theo vai trò nếu GM và DM đạt mục tiêu, trong ngân sách. Không cần giấy ủy quyền riêng |
| Thương lượng trong khoảng đã duyệt | TA lưu phiên bản mới |
| Vượt khoảng nhưng còn trong quyền CPO | TAM trình lại CPO |
| Ngoài dự toán, vượt thẩm quyền hoặc GM hay DM dưới mục tiêu | CPO trình CEO |

Trước khi gửi, đối chiếu C06. Khi chưa xác minh hợp đồng, chờ ký hoặc dự án hoãn, chỉ giữ kết quả duyệt tài chính. Lưu bằng chứng gửi theo đúng phiên bản.

- Offer đã gửi còn hiệu lực và Offer đã nhận lời chưa chuyển Đã tuyển đều làm giảm số Offer có thể gửi thêm. Hệ thống kiểm tra khi chọn Job và kiểm tra lại khi gửi. Xem [cách tính và ví dụ](../../docs/po/recruitment-headcount.md).
- Giá bán cho khách đang chờ đổi thì offer đã duyệt chưa gửi được.
- Ứng viên từ chối: Recruiter đưa hồ sơ về bước Phỏng vấn và gỡ JD để xem xét vị trí khác, hoặc đóng hồ sơ. HM của JD mới phải xác nhận lại kết quả và các vòng còn thiếu phải được hoàn tất.

## Khi hồ sơ rời luồng hoặc mất vị trí

| Tình huống | Hồ sơ đi đâu |
| --- | --- |
| Recruiter loại, hoặc ứng viên rút | Ghi lý do, rồi chọn: Talent Pool, Đã liên hệ hoặc xóa dữ liệu cá nhân |
| JD bị hủy, giảm số người hoặc đủ người | Hồ sơ giữ nguyên bước và bị gỡ JD (`detach`). Đang ở Offer thì offer bị hủy và hồ sơ về Phỏng vấn |
| Hồ sơ đứng yên hơn 5 ngày | Nhắc Recruiter phụ trách |
| Hồ sơ đứng yên hơn 10 ngày | Nhắc TA Manager |

## Ai thấy gì

- Hồ sơ chưa có JD: Recruiter, TA Manager và người trong hội đồng phỏng vấn của hồ sơ đó. Recruiter tạo hồ sơ là người phụ trách; TA Manager đổi được.
- Hồ sơ có JD: theo quyền trên JD. Hiring Manager chỉ thấy hồ sơ gắn JD của mình.
- Tiền: chỉ CPO và CEO thấy biên lợi nhuận. TA Manager và Recruiter thấy lương ứng viên và mức đánh giá.

## Trên màn hình

Thanh trạng thái ở đầu hồ sơ là nơi điều khiển. Bước kế tiếp và bước liền trước là nút trên thanh. Cạnh thanh có "Chọn vị trí" và "Loại". Bấm sang Offer mở form chọn vị trí và nhập mức offer ngay dưới thanh. Nút "Sửa hồ sơ" mở lại các trường đã nhập lúc tạo; đổi kỹ năng thì điểm khớp được chấm lại.

## Chưa làm

- Mở lại hồ sơ đã loại từ bước Mới mà giữ nguyên lịch sử.
- Báo cáo phễu đếm cả hồ sơ chưa có JD.
- Thông báo cho Hiring Manager khi có hồ sơ vào Offer ở JD của họ.
- Thử việc sau khi nhận việc.
- Người nội bộ: xác nhận điều chuyển của hai quản lý vẫn chạy khi hồ sơ có JD đã duyệt, chưa gắn riêng vào bước Offer.

Test của luồng này nằm trong [lab/candidate-flow.test.jsx](../candidate-flow.test.jsx) và [lab/acceptance.test.jsx](../acceptance.test.jsx).
