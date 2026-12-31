# 09. Vòng đời và chuyển trạng thái

[15 quyết định PO ngày 29/12/2026](Requirement/PO-V28-2026-12-29.md) được ưu tiên khi có khác biệt về Hiring và phạm vi sản phẩm.

[Quyết định PO 01.1–09.4 và ca kiểm thử](18-recruitment.md) được ưu tiên nếu có khác biệt.

[Quyết định C01–C15 ngày 22/12/2026](16-quyet-dinh.md) được ưu tiên khi có khác biệt.

| Đối tượng | Luồng chính | Nhánh riêng |
|---|---|---|
| Yêu cầu | Nháp → TAM xem xét → CPO duyệt hoặc trình CEO quyết định ngoại lệ → Đã duyệt | Bổ sung rồi nộp lại, làm rõ, từ chối, duyệt một phần, tạm dừng, hủy |
| Số lượng theo Job | Tính lại khi gửi Offer, ứng viên phản hồi hoặc có người được bố trí | Hired vẫn giữ chỗ đến khi Joined hoặc hoàn tất đối soát rút hồ sơ |
| Đơn ứng tuyển | Sàng lọc → Phỏng vấn → HM kết luận → Xét Offer | Phỏng vấn lại, rút, không đạt, đề xuất vị trí khác |
| Phê duyệt khách hàng | Chưa gửi → Đã gửi → Đang xem → Đạt | Không yêu cầu, yêu cầu bổ sung, từ chối, hết hạn, chờ phản hồi |
| Tài chính Offer | Nháp → Trình duyệt → Đã duyệt | Từ chối, cần chỉnh sửa, duyệt lại, bị thay thế |
| Chờ xác minh kết quả gửi | Chưa rõ kết quả → tự đối soát → Đã gửi hoặc Gửi thất bại | Trong lúc chờ, chặn gửi lại và khóa tạm một chỗ. Không ghi thêm cam kết. |
| Gửi và phản hồi | Chưa gửi → Đã gửi → Chấp nhận | Từ chối, đề nghị sửa điều khoản, hết hạn, rút sau chấp nhận |
| Nhận việc | Chờ nhận việc → Xác nhận ngày → Đã đi làm | Dời lịch, không đến, rút. Cờ rủi ro và checklist độc lập |
| Xin lùi ngày sau khi vắng mặt | Recruiter ghi đề nghị → Chờ TAM duyệt → Chờ nhận việc theo ngày mới nếu duyệt, quay lại Recruiter xác minh nếu từ chối | Giữ cam kết, chưa Joined. Chỉ tính lại lịch nhắc khi duyệt. |
| Nhân viên (WorkVerity) | Chờ kích hoạt → Đang làm việc → Nghỉ việc | Tái tuyển dùng cùng Person ID và kỳ làm việc mới |

## Cách xử lý theo trạng thái

| Sự kiện | Kết quả cần thấy |
| --- | --- |
| Offer đã duyệt, hợp đồng chính chưa ký | Cho gửi nếu ngân sách yêu cầu đã duyệt, còn đủ và mọi điều kiện khác đạt. Nếu thiếu ngân sách, giữ kết quả duyệt Offer và nêu lý do chặn. |
| Một khách hàng từ chối | Chỉ cập nhật đơn tương ứng. Tôn trọng yêu cầu ngừng liên hệ |
| Ứng viên đề nghị sửa Offer | TAM tạo V2 và tạm khóa nhận lời V1 ngay. Khi phát hành V2, vô hiệu hóa V1 và kiểm tra phiên bản lúc nhận lời |
| V2 bị từ chối duyệt trước khi gửi | Khi V2 chưa gửi bị từ chối duyệt, V1 vẫn khóa nhận lời. TAM có thể tiếp tục thương lượng hoặc mở lại quyền nhận lời V1 sau khi kiểm tra V1 còn hạn và vẫn đủ điều kiện. Giữ một chỗ trong lúc xử lý, không tự gửi lại, không tự gia hạn. Lưu quyết định của TAM và lịch sử các phiên bản. |
| Ứng viên rút sau khi nhận lời | Ghi lý do, đối soát và cập nhật số lượng một lần. Chỉ cho phép gửi thêm Offer nếu yêu cầu đang mở, không bị khóa và phê duyệt còn hạn, không tự gửi cho người dự phòng |
| Đã đi làm, chưa vào dự án | Ghi nhận tuyển thành công. Theo dõi riêng ngày vào dự án, ngày bắt đầu tính phí và chi phí trước đó |

## Hủy yêu cầu tuyển dụng theo V28

Người tạo được đề nghị hủy. Khi người tạo nghỉ việc và tài khoản đã bị vô hiệu hóa, chỉ người đã nhận bàn giao trách nhiệm của chính yêu cầu đó được đề nghị thay. Khi gửi, hệ thống khóa yêu cầu tại bước hiện tại. Dừng gắn Job, đặt lịch mới, tạo, duyệt và gửi Offer. Vẫn ghi nhận kết quả, phản hồi và ngày đi làm thực tế.

| Quyết định | Trạng thái và hành động |
| --- | --- |
| Trả để bổ sung | Giữ khóa và chờ người tạo bổ sung. |
| Từ chối hoặc người tạo rút đề nghị trước khi duyệt | Bỏ khóa hủy, khôi phục trạng thái trước đề nghị và giữ lịch sử. |
| Duyệt hủy, không còn cam kết | Dừng tuyển và chuyển ngay sang Cancelled (S11). |
| Duyệt hủy, còn cam kết | Giữ khóa và hiển thị Pending Cancellation (Đang xử lý hủy). Kiểm tra lại sau mỗi lần xử lý. Khi hết cam kết, tự chuyển S11, không duyệt lại và không mở tuyển lại. |

### Xử lý sau khi duyệt hủy

Hệ thống dừng tuyển các vị trí còn trống, dừng các đơn liên quan và tự hủy Offer chưa gửi. Recruiter hủy lịch phỏng vấn, giữ hồ sơ và kết quả. Người đã đi làm tiếp tục được quản lý tại WorkVerity.

Trên yêu cầu, hiển thị tổng số cam kết còn mở. Mỗi dòng ghi tên người, tình trạng, người phụ trách và thao tác xử lý theo quyền.

| Cam kết | Người xử lý và kết quả cần ghi nhận |
| --- | --- |
| Offer đã gửi, chưa nhận lời | TAM trình cấp duyệt cuối khi cần thu hồi. Theo dõi phản hồi, hết hạn hoặc kết quả thu hồi. |
| Chờ duyệt thu hồi, chưa nhận lời và đến hạn | Nếu Offer chưa được nhận lời hết hạn trong lúc chờ duyệt thu hồi, hệ thống chuyển Offer sang Expired, trả chỗ đúng một lần và đóng đề nghị thu hồi. Lưu lý do hết hạn và lịch sử xử lý. Nếu yêu cầu tuyển dụng đang chờ hủy, quay lại bước 22, không tự mở lại yêu cầu. |
| Offer đã nhận lời | Recruiter xử lý và TAM xác nhận hoàn tất nghĩa vụ với ứng viên. Giữ cam kết đến khi xác nhận đi làm hoặc hoàn tất xử lý nghĩa vụ. |
| Điều chuyển đã xác nhận | TAM phối hợp với các HM liên quan để xác nhận kết quả điều chuyển trước khi tất toán cam kết. |

### Phân biệt kết quả trên báo cáo

Change điều chỉnh nhu cầu còn tiếp tục tuyển. TAM xác nhận đóng riêng từng Job sau khi đủ Joined và xử lý hết lịch, cam kết. Khi tất cả Job đã đóng đủ người, hệ thống tự chuyển yêu cầu sang S10, không cần xác nhận lần hai. Cancelled (S11) chấm dứt toàn bộ phần còn lại. Giữ số thực nhận để phân biệt hủy khi chưa nhận ai với dừng sau khi đã nhận một phần.
