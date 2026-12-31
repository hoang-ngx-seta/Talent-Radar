# Chỉ tiêu và điều chuyển nội bộ

[15 quyết định PO ngày 29/12/2026](../PO-V28-2026-12-29.md) được ưu tiên khi có khác biệt về Hiring và phạm vi sản phẩm.

[Danh sách 8 nhóm](README.md) · [V28](../Recruitment-V28.md) · [Quyết định PO](../V28-discussion.md) · [UAT](../../15-uat.md)

Đã review nghiệp vụ HC1–HC4. Chưa tạo Jira, chưa chạy UAT. Các liên kết Jira dưới đây dùng để đối chiếu phạm vi.

## HC1

**Phân bổ HC và ngân sách cho nhiều Job**

V28 bước 04 · Epic đề xuất [TR-10](https://seta-talentradar.atlassian.net/browse/TR-10) · Phụ thuộc [RQ2](RQ.md#rq2)

TAM cần mở các Job từ một yêu cầu đã duyệt mà không nhân đôi chỉ tiêu.

**Quy tắc và phân quyền**

TAM xác nhận đủ tiêu chí trước S09. Phân bổ theo Job, nguồn, hạn duyệt và điều kiện tài chính.

**Tiêu chí nghiệm thu**

| Ca | Điều kiện | Kết quả |
| --- | --- | --- |
| HC1a | Duyệt 5 người và 250 triệu đồng một tháng. Phân Job A 3 người, 150 triệu và B 2 người, 100 triệu | Tổng 5 người và 250 triệu. Mỗi Job chỉ nhận phần được giao. Không cộng dự phòng vào HC. |
| HC1b | Giữ ngân sách trong hạn nhưng phân 3 và 3 người. Thử lại với 5 người nhưng tổng 260 triệu một tháng | Chặn cả hai lần, chỉ rõ lần lượt vượt 1 người và 10 triệu đồng một tháng. Giữ phân bổ cũ. |
| HC1c | Một Job có hai nhóm khác trần lương hoặc hạn duyệt | Danh sách chỉ một dòng cho Job. Chi tiết giữ giới hạn từng nhóm. Không dùng suất nhóm khác để vượt trần. |
| HC1d | Yêu cầu chưa duyệt cuối, đang khóa hoặc Job chưa đủ tiêu chí đánh giá | Chặn mở tuyển và nêu điều kiện còn thiếu. |
| HC1e | Java đủ tiêu chí, QA chưa đủ. Đã duyệt Java 3 người và 150 triệu, QA 2 người và 100 triệu mỗi tháng | TAM mở riêng Java. QA chưa mở, giữ nguyên 2 chỉ tiêu và 100 triệu. Java không được dùng phần QA. |
| HC1f | TAM muốn chuyển 1 chỉ tiêu hoặc một phần ngân sách từ QA sang Java | Chặn sử dụng phần chuyển khi chưa duyệt điều chỉnh. Sau duyệt, kiểm tra lại số liệu từng Job và tổng yêu cầu. |

**PO chốt phương án B.** TAM mở riêng từng Job đủ điều kiện. Job chưa mở giữ nguyên chỉ tiêu và ngân sách đã phân bổ. Muốn chuyển chỉ tiêu hoặc ngân sách giữa các Job phải duyệt điều chỉnh trước khi sử dụng.

**Đối chiếu Jira** · [TR-45](https://seta-talentradar.atlassian.net/browse/TR-45), [TR-46](https://seta-talentradar.atlassian.net/browse/TR-46)

Mở rộng từ kế hoạch đơn sang nhóm điều kiện duyệt.

## HC2

**Tính chỗ còn lại trên cả hai nguồn**

V28 bước 05, 13, 17 · Epic đề xuất [TR-10](https://seta-talentradar.atlassian.net/browse/TR-10) · Phụ thuộc [HC1](HC.md#hc1)

TAM và Recruiter cần biết còn thiếu người và có thể gửi bao nhiêu Offer.

**Quy tắc và phân quyền**

Còn cần nhận là HC duyệt trừ Joined. Trừ tiếp cam kết còn hiệu lực để tính chỗ gửi, tối thiểu 0 và giới hạn theo nguồn. Job khóa hoặc chưa mở → 0.

**Tiêu chí nghiệm thu**

| Ca | Điều kiện | Kết quả |
| --- | --- | --- |
| HC2a | HC 5, Joined 2, Hired 1 và 1 điều chuyển đã xác nhận. Đủ điều kiện tuyển ngoài | Còn cần nhận 3, gửi tối đa 1. Khi người điều chuyển bắt đầu làm, còn cần nhận 2, vẫn gửi tối đa 1. |
| HC2b | Ứng viên nội bộ mới được đề xuất, chưa xác nhận điều chuyển | Không trừ chỉ tiêu. Vẫn có thể phỏng vấn ngoài khi Job mở và không bị khóa. |
| HC2c | Gửi lại cùng Offer rồi chuyển sang Hired | Vẫn chỉ một cam kết. Khi Joined, giảm một cam kết và tăng một thực nhận. |
| HC2d | Java đã nhận 2 và cam kết 1 trên HC 3. QA chưa mở và còn 2 chỉ tiêu | Cả hai Job đều không được gửi thêm Offer. Tổng yêu cầu còn cần nhận 3 người. |
| HC2e | Còn một chỗ, đang giữ người nội bộ 3 ngày làm việc, Offer đủ điều kiện gửi trước | Gửi thành công giữ chỗ cuối. Không cho xác nhận điều chuyển vào cùng chỗ. |
| HC2f | Điều chuyển xác nhận trước khi Recruiter gửi Offer cho chỗ cuối | Chặn gửi, hiển thị hết chỉ tiêu. Nếu hai thao tác đồng thời, chỉ một cam kết được ghi nhận. |
| HC2g | Hết hạn giữ người khi chưa xác nhận điều chuyển | Giải phóng phần công suất giữ tạm, giữ kết quả đánh giá. Không cộng thêm HC hoặc thay đổi cam kết đã có. |

**PO chốt phương án B.** Giữ người nội bộ tạm thời bảo vệ phần công suất dự kiến, không trừ HC hoặc chặn gửi Offer chỉ vì đang giữ người. Khi còn chỉ tiêu và đủ điều kiện khác, Recruiter được gửi Offer. Kiểm tra lại chỗ cuối khi ghi nhận gửi thành công hoặc xác nhận điều chuyển. Chỉ một trong hai nguồn được cam kết chỗ đó. Xem [02.3 và 07.4](../../18-recruitment.md).

**Đối chiếu Jira** · [TR-46](https://seta-talentradar.atlassian.net/browse/TR-46), [TR-50](https://seta-talentradar.atlassian.net/browse/TR-50)

Thay cách dùng Accepted làm số đã đủ, dùng chung phép tính với OF3 và KP3.

## HC3

**Xác nhận điều chuyển nội bộ**

V28 bước 05–06 · Epic đề xuất [TR-10](https://seta-talentradar.atlassian.net/browse/TR-10) · Phụ thuộc [HC2](HC.md#hc2)

TAM cần biết khi nào nhân sự nội bộ chính thức chiếm một chỗ.

**Quy tắc và phân quyền**

HM nhận xác nhận từng người, có thể miễn phỏng vấn. Nhân viên đồng ý trước khi liên hệ HM nguồn. Mỗi HM nguồn bị ảnh hưởng xác nhận tỷ lệ, ngày, tác động và nhu cầu thay thế. TAM điều phối, CPO quyết định và CEO phân xử tranh chấp. Khi chưa thống nhất, giữ phân bổ hiện tại. Xem [07.1–08.4](../../18-recruitment.md).

**Tiêu chí nghiệm thu**

| Ca | Điều kiện | Kết quả |
| --- | --- | --- |
| HC3a | HM nhận đồng ý, nhân viên đồng thuận, các HM nguồn xác nhận, CPO duyệt | Kiểm tra công suất, HC và ngân sách. Đủ điều kiện thì giữ một chỗ dù hợp đồng chính chưa ký. Khi xác nhận bắt đầu làm việc thì chuyển sang thực nhận. |
| HC3b | Nhân viên chỉ xác nhận đã nhận tin hoặc thiếu ngân sách duyệt | Không coi đã nhận tin là đồng ý. Chưa đủ đồng thuận thì chưa liên hệ HM nguồn. Thiếu ngân sách thì không cam kết. |
| HC3c | So sánh người hoàn toàn rảnh ngoài dự án và người còn rảnh 50% trong dự án | Chỉ trường hợp đầu được bỏ HM nguồn. Vẫn cần HM nhận. Nếu hai vai trò cùng người, thao tác một lần và lưu cả hai trách nhiệm. |
| HC3d | HM nguồn chưa phản hồi hoặc phản đối | Ngày làm việc 1 nhắc HM nguồn, ngày 2 báo TAM và HM nhận, ngày 3 chuyển CPO theo mặc định. Tranh chấp chưa giải quyết thì trình CEO. Quá hạn không tự duyệt. |
| HC3e | Điều kiện bàn giao là người thay thế đã đi làm | Chỉ nhận lời Offer chưa đủ. HM nguồn xác nhận điều kiện đã đáp ứng trước khi chuyển. |
| HC3f | Nhân viên từ chối và vẫn chưa đồng ý sau khi TAM trao đổi | Lưu lý do. CPO xem xét phương án khác. Không chuyển sang bước HM nguồn, không thay đổi phân bổ và không giữ HC. |
| HC3g | TAM đề xuất ngày bắt đầu khác và nhân viên đồng ý với điều kiện mới | Giữ lịch sử từ chối và đồng thuận mới. Tiếp tục kiểm tra HM nguồn nếu áp dụng. Chỉ ghi cam kết khi điều chuyển được xác nhận chính thức. |

**PO chốt phương án B.** Khi nhân viên từ chối điều chuyển, ghi nhận lý do để TAM trao đổi lại. CPO xem xét phương án khác nếu vẫn chưa đồng thuận. Giữ nguyên phân bổ hiện tại và không tính cam kết HC. Nếu điều kiện thay đổi, cần nhân viên đồng ý lại trước khi tiếp tục. Phân xử tranh chấp giữa các bên bàn giao không thay thế sự đồng ý của nhân viên.

**Đối chiếu Jira** · [TR-45](https://seta-talentradar.atlassian.net/browse/TR-45), [TR-46](https://seta-talentradar.atlassian.net/browse/TR-46)

Thêm luồng nội bộ bên cạnh tuyển ngoài. Không làm lại phê duyệt yêu cầu.

## HC4

**Đóng yêu cầu khi đã đủ người thực nhận**

V28 bước 17–18 · Epic đề xuất [TR-10](https://seta-talentradar.atlassian.net/browse/TR-10) · Phụ thuộc [HC2](HC.md#hc2), [JN1](JN.md#jn1)

TAM cần đối chiếu từng Job trước khi đóng tuyển.

**Quy tắc và phân quyền**

Khi một Job đủ Joined, chặn gắn mới và lập Offer cho Job đó. TAM rà soát từng đơn, có thể chuyển ứng viên phù hợp sang Talent Pool hoặc đề xuất Job khác. Khi đóng Job, đóng các đơn còn mở của riêng Job đó với lý do Position Filled và giữ lịch sử phỏng vấn.

**Tiêu chí nghiệm thu**

| Ca | Điều kiện | Kết quả |
| --- | --- | --- |
| HC4a | Java đã Joined 3/3, QA đã Joined 1/2 và người cuối mới nhận lời | Chặn gắn mới và lập Offer cho Java. Yêu cầu vẫn mở vì QA mới thực nhận 1 người. |
| HC4b | Cả hai Job đủ Joined nhưng còn lịch phỏng vấn chưa xử lý | Chưa đóng yêu cầu. TAM xử lý lịch và rà lại cam kết trước khi xác nhận. |
| HC4c | TAM xác nhận đóng Job cuối cùng sau khi đủ thực nhận, hết lịch và cam kết | Tự chuyển yêu cầu sang S10, không yêu cầu TAM xác nhận lần nữa. Giữ lịch sử phỏng vấn. Nhu cầu mới cần yêu cầu mới. |
| HC4d | Đã duyệt hủy, cam kết cuối chuyển sang Joined | Đi theo RQ5, tự chuyển S11 sau khi hết cam kết. Không chuyển S10 hoặc mở lại tuyển. |
| HC4e | Java đủ 3/3, còn 4 đơn phỏng vấn. QA mới nhận 1/2. | TAM xử lý lịch, rà soát 4 đơn và đóng Java. Các đơn Java còn mở chuyển Position Filled. Giữ kết quả, không đóng đơn QA của cùng người. QA và yêu cầu tổng vẫn mở. |

**PO chốt phương án B.** TAM xác nhận đóng riêng từng Job sau khi đủ Joined và xử lý hết lịch, cam kết. Khi tất cả Job đã đóng đủ người, hệ thống tự chuyển yêu cầu sang S10, không cần xác nhận lần hai.

**Đối chiếu Jira** · [TR-46](https://seta-talentradar.atlassian.net/browse/TR-46), [TR-47](https://seta-talentradar.atlassian.net/browse/TR-47)

Thay điều kiện đóng tự động cũ bằng xác nhận TAM sau đối chiếu.

## Quy tắc bổ sung ngày 29/12/2026

- Chỉ điều chuyển vào dự án có HM nhận. Release về nguồn dự phòng thuộc WorkVerity. Người hoàn toàn chưa thuộc dự án được bỏ bước HM bàn giao, vẫn cần HM nhận, nhân viên đồng ý và CPO duyệt. Nếu nhân viên từ chối, TAM trao đổi và CPO xét phương án khác, không ép chuyển.
- Dùng HC nhu cầu chính thức được duyệt để giới hạn cam kết và xét đóng. Nhu cầu 5, dự phòng 1 thì tối đa 5. Đủ 5 thực nhận và đối chiếu xong mới đóng.
