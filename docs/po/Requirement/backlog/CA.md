# Hồ sơ ứng viên

[15 quyết định PO ngày 29/12/2026](../PO-V28-2026-12-29.md) được ưu tiên khi có khác biệt về Hiring và phạm vi sản phẩm.

[Danh sách 8 nhóm](README.md) · [V28](../Recruitment-V28.md) · [Quyết định PO](../V28-discussion.md) · [UAT](../../15-uat.md)

Đã review nghiệp vụ CA1–CA6. Chưa tạo Jira, chưa chạy UAT. Các liên kết Jira dưới đây dùng để đối chiếu phạm vi.

## CA1

**Đối chiếu CV trùng và giữ phiên bản**

V28 bước 07 · Epic đề xuất [TR-7](https://seta-talentradar.atlassian.net/browse/TR-7) · Phụ thuộc không có trong danh sách

Recruiter cần nhận diện cùng người mà không mất hồ sơ cũ.

**Quy tắc và phân quyền**

Dùng đối chiếu email hoặc số điện thoại chuẩn hóa. Hiện trường trùng theo quyền. Chọn cập nhật hoặc chỉ thêm CV.

**Tiêu chí nghiệm thu**

1. Chọn thêm CV → giữ email, phiên bản cũ, đơn và kết quả. Hủy → không ghi thay đổi.
2. Chỉ trùng tên → cảnh báo nhẹ, vẫn cho tạo. Email của nhân viên đang hoạt động → luồng nội bộ.

**Đối chiếu Jira** · [TR-33](https://seta-talentradar.atlassian.net/browse/TR-33), [TR-34](https://seta-talentradar.atlassian.net/browse/TR-34), [TR-62](https://seta-talentradar.atlassian.net/browse/TR-62)

Tái dùng phát hiện và gộp trùng. Bổ sung lựa chọn chỉ thêm CV và cảnh báo tên. Kiểm thử theo [UAT 07a–07d](../../15-uat.md).

**PO chốt phương án B.** Quy tắc này ưu tiên hơn lựa chọn gộp hoặc tạo mới của TR-34 khi xung đột định danh. Khi email khớp hồ sơ A và số điện thoại khớp hồ sơ B của người khác, hiển thị cả hai kết quả theo quyền và chuyển TAM xác minh. Không tự gộp, không cho Recruiter ghi đè, gắn CV vào một trong hai hồ sơ hoặc tạo mới để bỏ qua xác minh.

[Form nhập](../../../../lab/v2/Intake.jsx) gọi [duplicateOf](../../../../lab/v2/candidateFlow.js) dùng find, chỉ trả một kết quả. Kiểm tra cả hai thứ tự hồ sơ và quyền xem theo UAT CA1a–CA1c.

## CA2

**Dùng chung hồ sơ và phân quyền từng đơn**

V28 bước 07–08 · Epic đề xuất [TR-7](https://seta-talentradar.atlassian.net/browse/TR-7) · Phụ thuộc [CA1](CA.md#ca1)

Recruiter B cần dùng lại ứng viên A đã tìm cho Job khác.

**Quy tắc và phân quyền**

Trong phạm vi quyền, B tạo đơn riêng mà không xin duyệt TAM. Tách người tạo, người tìm nguồn, nguồn ban đầu và người phụ trách đơn.

**Tiêu chí nghiệm thu**

1. Hai đơn dùng một mã người. B sửa đơn B, A vẫn phụ trách đơn A. Thêm CV không đổi nguồn ban đầu.
2. B không có quyền sửa đơn A → từ chối kể cả khi truy cập trực tiếp.
3. Đối chiếu [UAT 07e–07g](../../15-uat.md). Không yêu cầu TAM duyệt khi dùng hồ sơ đã xác định đúng người. Nếu xung đột định danh thì áp dụng CA1.

**PO chốt phương án B.** Mỗi Recruiter đang phụ trách ít nhất một đơn của ứng viên được sửa thông tin chung như email và số điện thoại theo quyền trên từng trường. Không được sửa dữ liệu riêng của đơn khác. Nếu thông tin mới trùng hồ sơ khác, giữ nguyên dữ liệu và chuyển TAM xác minh theo CA1. Khi lưu thành công, ghi giá trị cũ và mới, người sửa, thời điểm và thông báo cho các Recruiter khác đang cùng phụ trách ứng viên theo phạm vi quyền. Kiểm tra theo UAT CA2a–CA2c.

**Đối chiếu Jira** · [TR-35](https://seta-talentradar.atlassian.net/browse/TR-35), [TR-61](https://seta-talentradar.atlassian.net/browse/TR-61)

TR-35 gán người ở cấp Candidate cho báo cáo. Dùng lại nhiều đơn của TR-61 và bổ sung quyền theo đơn.

## CA3

**Bàn giao từng đơn và hàng loạt**

V28 bước 07–10 · Epic đề xuất [TR-15](https://seta-talentradar.atlassian.net/browse/TR-15) · Phụ thuộc [CA2](CA.md#ca2)

TAM cần phân công lại khi Recruiter nghỉ việc mà không gián đoạn tuyển.

**Quy tắc và phân quyền**

Recruiter đề nghị, TAM duyệt hoặc trực tiếp giao. Lọc theo Job, trạng thái và nhóm người nhận. Xem trước số đơn, lịch, Offer theo nhóm và tổng.

**Tiêu chí nghiệm thu**

1. Chọn 45 trong 50 đơn → B nhận 30, C nhận 15, còn 5 giữ nguyên. Lưu người cũ, mới, TAM, thời điểm và lịch sử từng đơn. Giữ bước, lịch, Offer, nguồn và KPI cũ.
2. Chờ, từ chối hoặc hủy xem trước → không chuyển. Một đơn không giao hai người.
3. Sau bàn giao, xét lại quyền CA2 theo các đơn còn phụ trách. Nếu A vẫn giữ một đơn khác của cùng ứng viên, A còn quyền sửa thông tin chung nhưng không được sửa đơn đã chuyển.

**PO chốt phương án B.** Khi TAM xác nhận, hệ thống kiểm tra lại người phụ trách từng đơn so với bản xem trước. Chỉ chuyển các đơn còn hợp lệ. Nếu người phụ trách đã đổi, giữ nguyên phân công hiện tại và liệt kê đơn xung đột để TAM xử lý riêng. Báo cáo tổng số đã chọn, thành công, chưa chuyển và lý do từng trường hợp. Xem [UAT BG7–BG9](../../15-uat.md).

**Đối chiếu Jira** · [TR-35](https://seta-talentradar.atlassian.net/browse/TR-35), [TR-25](https://seta-talentradar.atlassian.net/browse/TR-25)

Dùng nhật ký chung. Thêm luồng chuyển trách nhiệm theo đơn.

## CA4

**Theo dõi Future Pool và lịch liên hệ lại**

V28 bước 07 · Epic đề xuất [TR-20](https://seta-talentradar.atlassian.net/browse/TR-20) · Phụ thuộc [CA2](CA.md#ca2)

Recruiter cần hẹn ứng viên chưa sẵn sàng mà vẫn tìm được họ cho Job phù hợp.

**Quy tắc và phân quyền**

Ghi lý do, ngày hẹn và người theo dõi. Tôn trọng lựa chọn liên hệ. TAM xem lịch quá hạn.

**Tiêu chí nghiệm thu**

1. Đến hẹn → vẫn Future Pool. Quá hẹn chưa xác nhận → hiện trên danh sách TAM. Xác nhận xong → loại khỏi danh sách trễ.
2. Không tự chuyển sang Talent Pool hoặc Đang tiếp cận, không tự nhắn ứng viên.
3. Nhắc Recruiter đúng ngày hẹn. TAM thấy việc trễ ngay khi quá hạn và nhận cảnh báo riêng khi quá 2 ngày làm việc mà chưa xác nhận. Kiểm tra theo [UAT FP1–FP6 và TB8](../../15-uat.md).

**PO chốt phương án B.** Recruiter ghi nhận “Đã liên hệ, chưa phản hồi” để hoàn tất lịch cũ và có thể đặt lịch mới. Lưu người thực hiện, thời điểm, kênh và kết quả từng lần. Nếu liên hệ đúng hạn, không tính là trễ việc và không báo TAM quá hạn cho lịch cũ. Sau 3 lần không nhận được phản hồi, hệ thống đề xuất Tạm dừng. Chỉ chuyển trạng thái khi Recruiter xác nhận.

**Đối chiếu Jira** · [TR-73](https://seta-talentradar.atlassian.net/browse/TR-73)

Giữ Talent Pool hiện hữu, chỉ thêm Future Pool và mốc hẹn. NT2 gửi nhắc.

## CA5

**Duyệt đề nghị Blacklist theo mức độ**

V28 bước 07 · Epic đề xuất [TR-21](https://seta-talentradar.atlassian.net/browse/TR-21) · Phụ thuộc [CA1](CA.md#ca1)

Recruiter cần chuyển bằng chứng cho TAM xét trước khi đổi phân loại.

**Quy tắc và phân quyền**

Recruiter đề xuất mức độ, lý do khách quan liên quan tuyển dụng và bằng chứng. TAM quyết định mức cuối. Super Admin cấu hình nhẹ 3, trung bình 6, nghiêm trọng 12 tháng.

**Tiêu chí nghiệm thu**

1. Đề xuất nghiêm trọng, duyệt nhẹ → áp dụng Blacklist và tính hạn 3 tháng từ ngày duyệt.
2. Thiếu lý do hoặc bằng chứng → chặn gửi. Recruiter không tự duyệt. Chờ hoặc bị từ chối → giữ phân loại cũ.
3. Kiểm tra quyền duyệt và thời hạn theo [UAT BL1–BL3, BL7–BL9](../../15-uat.md). Tạm dừng liên hệ ở CA4 không tự chuyển sang Blacklist.

**PO chốt phương án B.** Khi TAM duyệt Blacklist, chặn hoạt động tuyển mới cho ứng viên, tạm dừng các đơn đang mở và thông báo cho các Recruiter phụ trách theo quyền. Giữ lịch sử từng đơn. TAM xử lý riêng từng cam kết. Không tự hủy Offer đã gửi, cam kết đã nhận lời hoặc giải phóng HC chỉ vì duyệt Blacklist. Xử lý theo [OF5](OF.md#of5) và [JN3](JN.md#jn3) khi áp dụng. Kiểm tra theo UAT BL13–BL15.

**Đối chiếu Jira** · [TR-74](https://seta-talentradar.atlassian.net/browse/TR-74), [TR-37](https://seta-talentradar.atlassian.net/browse/TR-37)

Dùng danh mục và hồ sơ Blacklist cũ. Bổ sung duyệt và thời hạn.

## CA6

**Rà soát và gỡ Blacklist trước hạn**

V28 bước 07 · Epic đề xuất [TR-21](https://seta-talentradar.atlassian.net/browse/TR-21) · Phụ thuộc [CA5](CA.md#ca5)

TAM cần xem lại căn cứ và lưu quyết định từng kỳ.

**Quy tắc và phân quyền**

Đến hạn → Chờ TAM rà soát. Recruiter có quyền xem hồ sơ được xin gỡ trước hạn kèm lý do, bằng chứng mới tùy chọn. TAM quyết định.

**Tiêu chí nghiệm thu**

1. Gỡ có lý do → lưu người, ngày và lịch sử. Gia hạn → có căn cứ và ngày rà soát tiếp theo.
2. Không tự gỡ hoặc gia hạn. Từ chối đề nghị sớm → giữ hạn cũ. Thiếu quyền hoặc lý do → chặn gửi.

**Đối chiếu Jira** · [TR-74](https://seta-talentradar.atlassian.net/browse/TR-74), [TR-25](https://seta-talentradar.atlassian.net/browse/TR-25)

**PO chốt phương án B.** Sau khi TAM gỡ Blacklist, các đơn bị tạm dừng vẫn giữ nguyên trạng thái. Recruiter phụ trách xác nhận khôi phục từng đơn sau khi kiểm tra Job còn mở, không bị khóa, còn nhu cầu và ứng viên vẫn quan tâm. Giữ lịch sử và kết quả phỏng vấn còn hiệu lực. Không tự đặt lại lịch hoặc khôi phục Offer đã hết hạn. Xem [UAT BL16–BL18](../../15-uat.md).

Giữ thao tác gỡ của TR-74, thêm kiểm soát và lịch sử từng lần xét.

## Quy tắc bổ sung ngày 29/12/2026

- Backend giới hạn tập hồ sơ theo quyền và điều kiện sử dụng AI trước khi tìm kiếm. AI trả kết luận, giá trị thực tế và bằng chứng từng tiêu chí. Backend tính điểm theo phiên bản trọng số của Job.
- Recruiter đề nghị xóa kèm lý do, Super Admin duyệt và ghi lịch sử. PENDING quá 30 ngày chuyển chờ xóa. Thời hạn lưu mặc định 24 tháng. Khi hết hạn hoặc rút đồng ý, ẩn ngay và chuyển chờ xóa. Super Admin cấu hình các mốc. Chỉ xóa vĩnh viễn theo chính sách Pháp chế phê duyệt.
