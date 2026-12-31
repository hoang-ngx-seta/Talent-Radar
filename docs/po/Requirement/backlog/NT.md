# Thông báo và nhắc việc

[15 quyết định PO ngày 29/12/2026](../PO-V28-2026-12-29.md) được ưu tiên khi có khác biệt về Hiring và phạm vi sản phẩm.

[Danh sách 8 nhóm](README.md) · [V28](../Recruitment-V28.md) · [Quyết định PO](../V28-discussion.md) · [UAT](../../15-uat.md)

Đã review nghiệp vụ cả 3 bản nháp. Các liên kết Jira dưới đây dùng để đối chiếu phạm vi.

## NT1

**Gom việc tuyển dụng theo đúng người nhận**

V28 bước 07–16, 24 · Epic đề xuất [TR-11](https://seta-talentradar.atlassian.net/browse/TR-11) · Phụ thuộc [CA2](CA.md#ca2)

Recruiter, HM và TAM cần thấy việc đến hạn trong Việc của tôi.

**Quy tắc và phân quyền**

Dùng bảng tám sự kiện của V28. Khi TAM duyệt Blacklist, báo các Recruiter phụ trách đơn bị tạm dừng và giao TAM xử lý cam kết. Khi thông tin chung thay đổi, báo các Recruiter khác đang phụ trách ứng viên theo CA2. Phản hồi và Future Pool cho Recruiter, Offer cho Recruiter và TAM, Blacklist cho TAM, quá hạn theo người phụ trách.

**PO chốt phương án B.** Ngay khi bàn giao có hiệu lực, toàn bộ việc chưa hoàn thành của Recruiter A trên từng đơn chuyển thành công xuất hiện trong Việc của tôi của Recruiter B, kể cả việc quá hạn. A ngừng nhận nhắc việc của đơn đó. Giữ nguyên hạn xử lý, thời gian SLA đã tính và lịch sử của A. TAM tiếp tục theo dõi việc quá hạn. Xem [bàn giao CA3](CA.md#ca3) và [UAT NT1a–NT1d](../../15-uat.md).

**Tiêu chí nghiệm thu**

1. Sắp đi làm có dự án → Recruiter và HM nhận. Không dự án → chỉ Recruiter. Việc trễ xuất hiện ngay dù chưa đến mốc báo riêng.
2. Không hiện việc ngoài phạm vi. Hoàn thành liên hệ → bỏ khỏi danh sách quá hạn.
3. B nhận ngay việc đang mở với hạn và trạng thái quá hạn ban đầu. Nhắc việc chưa gửi chuyển sang B. Không mở lại việc đã xong hoặc đổi người nhận của đơn chưa chuyển thành công.

**Đối chiếu Jira** · [TR-28](https://seta-talentradar.atlassian.net/browse/TR-28), [TR-49](https://seta-talentradar.atlassian.net/browse/TR-49), [TR-168](https://seta-talentradar.atlassian.net/browse/TR-168)

Dùng kiểm tra quyền và dashboard cũ, bổ sung danh sách sự kiện V28.

## NT2

**Cấu hình lịch nhắc và cảnh báo TAM**

V28 bước 07–16 · Epic đề xuất [TR-11](https://seta-talentradar.atlassian.net/browse/TR-11) · Phụ thuộc [NT1](NT.md#nt1)

Super Admin cần cấu hình mốc theo từng sự kiện và lịch nghỉ.

**Quy tắc và phân quyền**

Phản hồi 24 và 48 giờ, Future Pool đúng hẹn và quá 2 ngày, Blacklist trước 7 ngày và đúng hạn theo ngày làm việc. Offer trước 48 và 24 giờ, ngày nhận việc trước 3 và 1 ngày theo thời gian thực.

**PO chốt phương án B.** Khi Super Admin đổi mốc nhắc hoặc cảnh báo TAM, áp dụng cho việc mới và việc đang mở thuộc loại sự kiện đó. Tính lại từ mốc gốc của sự kiện theo lịch tương ứng. Nếu đã đến hoặc vượt mốc mới, kích hoạt nhắc ngay. Không gửi trùng thông báo đã gửi, không thay đổi việc đã hoàn thành, hạn Offer hoặc ngày nhận việc. Lưu mốc cũ, mốc mới, người thay đổi và thời điểm. Xem [UAT NT2a–NT2d](../../15-uat.md).

**Tiêu chí nghiệm thu**

1. Kết thúc phỏng vấn thứ Sáu 16h, nghỉ cuối tuần và thứ Hai → nhắc thứ Ba 16h, báo TAM thứ Tư 16h. Offer hết hạn thứ Hai vẫn nhắc cuối tuần.
2. Chỉ cảnh báo việc còn mở. Báo TAM khi Offer hết hạn hoặc thiếu xác nhận đúng hạn. Đổi một mốc không đổi loại khác.
3. Tính lại lịch nhắc chưa gửi từ mốc gốc, bỏ lịch cũ đã thay thế. Nếu mốc mới đã qua, nhắc ngay một lần theo cấu hình kênh NT3. Giữ lịch sử gửi và lịch sử cấu hình.

**Đối chiếu Jira** · [TR-48](https://seta-talentradar.atlassian.net/browse/TR-48), [TR-49](https://seta-talentradar.atlassian.net/browse/TR-49)

Giữ nhắc hạn kế hoạch hiện tại. Bổ sung cấu hình năm loại sự kiện, UAT TB5–TB14.

## NT3

**Chọn kênh Teams và email cho từng sự kiện**

V28 bước 07–16 · Epic đề xuất [TR-11](https://seta-talentradar.atlassian.net/browse/TR-11) · Phụ thuộc [NT1](NT.md#nt1), [NT2](NT.md#nt2)

Người nhận cần nhận nhắc nội bộ đúng kênh và quyền.

**Quy tắc và phân quyền**

Hiện ngay trong Talent Radar. Cấu hình riêng Teams và email, bật tắt và gửi ngay hoặc tổng hợp. Áp dụng cùng quyền dữ liệu ở mọi kênh.

**PO chốt phương án B.** Nếu gửi Teams thất bại, thử lại tối đa 3 lần tại các mốc 1, 5 và 15 phút sau lần gửi đầu. Trước mỗi lần gửi, kiểm tra quyền người nhận, cấu hình kênh và trạng thái công việc. Dừng khi đã gửi thành công, công việc đã hoàn thành, người nhận mất quyền hoặc Teams bị tắt. Nếu cả 3 lần thử lại đều thất bại, ghi lỗi và cảnh báo Admin. Không tự chuyển sang email. Việc của tôi vẫn hiển thị ngay trong Talent Radar. Xem [UAT NT3a–NT3d](../../15-uat.md).

**Tiêu chí nghiệm thu**

1. Bật Teams ngay và email tổng hợp → chỉ Teams nhận ngay, email theo kỳ. Tắt cả hai vẫn thấy việc trong hệ thống.
2. Không gửi cho ứng viên. HM không thấy lương Offer. Chỉ dùng tài khoản thử khi UAT.
3. Teams lỗi liên tục → tối đa 4 lần gửi tính cả lần đầu, sau đó ghi lỗi và cảnh báo Admin. Dừng ngay khi gửi thành công hoặc không còn đủ điều kiện gửi. Lỗi Teams không làm gửi lại email đã thành công.

**Đối chiếu Jira** · [TR-28](https://seta-talentradar.atlassian.net/browse/TR-28), [TR-69](https://seta-talentradar.atlassian.net/browse/TR-69)

TR-69 gửi thư từ hồ sơ. Tách thông báo nội bộ, dùng lại kiểm tra quyền TR-28.
