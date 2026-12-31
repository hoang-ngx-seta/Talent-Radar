# Đối chiếu Talent Radar FE với Recruitment V28

Ngày 30/12/2026 · Nhánh `feat/recruitment-follow-up` tại `f73badd` cùng thay đổi cục bộ. Đã đối chiếu `origin/main` tại `2f2da52`. Hai nhánh khác lịch sử. Không merge hoặc triển khai.

## Phạm vi và kết luận

Đã sửa và kiểm tra bản mẫu trong `lab/v2` cùng bộ tích hợp SQLite. Chưa đủ căn cứ nghiệm thu toàn bộ 36 story. Các phần cần tiếp tục được ghi theo từng ticket bên dưới.

- [Quy trình Confluence V28](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3507170) và Jira theo nhãn Recruitment-V28. Lần kiểm tra cuối đọc được 35 story có thêm ghi chú kỹ thuật, giữ nguyên phần yêu cầu đã đọc. TR-272 trả 404, đối chiếu lại bằng [Candidate](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3507070) và bản đã đọc trước đó.
- 604/604 ca Vitest trong 45 tệp, gồm 29 ca trong `lab/v28.test.jsx` và 10 ca trong `lab/controls-v28.test.jsx`. Đã cập nhật một số kỳ vọng cũ theo V28 về phân quyền, đồng ý điều chuyển, phỏng vấn song song, từ chối Offer và lưu hồ sơ. 13/13 ca tích hợp cục bộ đạt.
- Build Vite thành công với cảnh báo về kích thước gói và directive. Chrome sau đăng nhập demo ở 390 và 1366 px đã kiểm tra tổng quan, ứng viên, nhu cầu, phê duyệt CPO và CEO, điều chuyển, tiếp nhận, Offer, phỏng vấn, cài đặt và Talent Pool. Cả 22 lượt đúng tiêu đề, không tràn ngang toàn trang, không có lỗi JavaScript chưa xử lý. Đã thao tác thêm luồng TAM đổi hạn, CPO duyệt qua cửa sổ chi tiết và xác minh hạn mới được lưu ở cả hai kích thước. Chưa thao tác hết mọi biểu mẫu.
- Dữ liệu demo lưu trong trình duyệt. Phân quyền thật, tính duy nhất giữa nhiều thiết bị, gửi thư và xác nhận bàn giao cần kiểm chứng ở máy chủ. Không dùng dữ liệu ứng viên thật để thử trên bản mẫu.

## Ranh giới tích hợp

- [TR-310](https://seta-talentradar.atlassian.net/browse/TR-310) ghi nhận các phần thiết kế API và dữ liệu còn thiếu. Trong bản mẫu, nhóm Job dùng tổng hạn mức theo từng quyết định đã duyệt. Chỉ chuyển suất tuyển ngoài còn trống, dùng trần của Job nhận, giữ hạn sớm hơn và chặn nếu vượt ngân sách giải phóng. Job cũ không bị tự động đóng khi nâng cấp.
- `integration/workflow-store.mjs` cung cấp `worker.tick(providers, {now, digest})`. Máy chủ cần truyền các hàm đã xác thực, gọi theo lịch và đặt digest khi đến kỳ. `notify` nhận mã người dùng nội bộ, kênh và danh sách sự kiện. `offerStatus` chỉ đối soát lần gửi đã có mã. `workVerity` nhận yêu cầu tra cứu kết quả HR hoặc bàn giao. Đích nhận phải hỗ trợ chống lặp theo mã. `worker.failures(identity)` dành cho Admin. Các hàm này chưa nối với dịch vụ thật hay giao diện production.
- [TR-288](https://seta-talentradar.atlassian.net/browse/TR-288) chờ giao thức WorkVerity. [TR-294](https://seta-talentradar.atlassian.net/browse/TR-294) cần quyền Microsoft Graph. [TR-284](https://seta-talentradar.atlassian.net/browse/TR-284) phụ thuộc nhà cung cấp thư. [TR-276](https://seta-talentradar.atlassian.net/browse/TR-276) chờ xác nhận giao diện AI Service. Chưa kiểm thử liên hệ người thật.

## Đối chiếu từng story

| Jira | Nghiệp vụ | Kết quả và phần còn mở |
|---|---|---|
| [TR-262](https://seta-talentradar.atlassian.net/browse/TR-262) | [RQ1] Tạo yêu cầu theo loại dự án | Đã kiểm tra tuyến Recruiter qua HM và TAM lập kế hoạch trước khi HM xác nhận. Cần UAT với tài khoản kiêm nhiệm. |
| [TR-263](https://seta-talentradar.atlassian.net/browse/TR-263) | [RQ2] Lập phương án và phân tuyến CPO, CEO | Có chặn trình CPO khi thiếu xác nhận HM. Cần thử thêm ngưỡng duyệt với dữ liệu tài chính thật. |
| [TR-264](https://seta-talentradar.atlassian.net/browse/TR-264) | [RQ3] Trả đúng bước và gửi lại phiên bản mới nhất | HM trả đúng người lập JD, chỉ người đó được gửi lại. Ghi phiên bản và lý do. Chưa đối chiếu toàn bộ danh sách đích trả do API cung cấp. |
| [TR-265](https://seta-talentradar.atlassian.net/browse/TR-265) | [HC1] Phân bổ HC và ngân sách cho nhiều Job | TAM mở từng Job của nhóm mới sau phê duyệt. Đã thử trần HC, ngân sách, chuyển suất tuyển ngoài kèm hạn mức, từ chối khi thiếu tiền và đọc lại dữ liệu đã lưu. Chưa hỗ trợ chuyển riêng tiền khi không chuyển HC. |
| [TR-266](https://seta-talentradar.atlassian.net/browse/TR-266) | [HC2] Tính chỗ còn lại trên cả hai nguồn | Tách chỗ đang gửi, đã cam kết và đã nhận. Đã thử hai phiên tranh suất cuối ở SQLite. |
| [TR-267](https://seta-talentradar.atlassian.net/browse/TR-267) | [HC3] Xác nhận điều chuyển nội bộ | Có xác nhận của nhân viên và bên tiếp nhận. Điều chuyển trong sandbox vẫn dùng dữ liệu mô phỏng. |
| [TR-268](https://seta-talentradar.atlassian.net/browse/TR-268) | [RQ4] Thay đổi yêu cầu và giảm chỉ tiêu đã duyệt | Đổi hạn không tự duyệt bản cha. Giảm HC hoặc chuyển chỗ phải kiểm tra lại cam kết khi trình và khi duyệt. Còn thiếu ủy quyền CEO và đối soát khi chuyển một phần nhu cầu sang dự án. |
| [TR-269](https://seta-talentradar.atlassian.net/browse/TR-269) | [CA1] Đối chiếu CV trùng và giữ phiên bản | Kiểm tra email và số điện thoại trên dữ liệu đầy đủ, hiển thị theo quyền. Trùng chéo chặn thêm CV, TAM ghi kết quả xác minh. Cần sửa liên hệ sai trước khi nhập lại. Không tự gộp hai người. |
| [TR-270](https://seta-talentradar.atlassian.net/browse/TR-270) | [CA2] Dùng chung hồ sơ và phân quyền từng đơn | Tách quyền trên đơn và dữ liệu dùng chung. Cần kiểm tra quyền tại API thật. |
| [TR-271](https://seta-talentradar.atlassian.net/browse/TR-271) | [CA3] Bàn giao từng đơn và hàng loạt | Recruiter đề nghị, TAM duyệt hoặc giao trực tiếp. Đã thử chia 45/50 đơn, từ chối và bỏ qua đơn đổi chủ. |
| [TR-272](https://seta-talentradar.atlassian.net/browse/TR-272) | [CA4] Theo dõi Future Pool và lịch liên hệ lại | Dùng bản Jira đầu phiên và trang Candidate. Kiểm tra quyền liên hệ, hẹn lại và lưu lịch sử. Jira hiện trả 404. |
| [TR-273](https://seta-talentradar.atlassian.net/browse/TR-273) | [CA5] Duyệt đề nghị Blacklist theo mức độ | Có đề nghị, phân mức và quyết định TAM. Chặn tính điểm với hồ sơ bị chặn. |
| [TR-274](https://seta-talentradar.atlassian.net/browse/TR-274) | [CA6] Rà soát và gỡ Blacklist trước hạn | Có xem lại, gia hạn, gỡ chặn. Không tự khôi phục mọi đơn. |
| [TR-275](https://seta-talentradar.atlassian.net/browse/TR-275) | [CA7] Quản lý thời hạn lưu, ẩn và xóa hồ sơ ứng viên | Kiểm tra ngày 30/31, 24 tháng và rút đồng ý. Duyệt xóa chỉ ẩn dữ liệu cục bộ, cần quy trình xóa trên máy chủ. |
| [TR-276](https://seta-talentradar.atlassian.net/browse/TR-276) | [AI1] Lọc hồ sơ trước tìm kiếm AI và tính điểm theo trọng số của Job | Đổi trọng số phải có lý do, giữ phiên bản điểm cũ. Mẫu đạt 71,79 điểm với 60% dữ liệu. Chưa chạy AI Service hoặc mô hình Ollama thật. |
| [TR-277](https://seta-talentradar.atlassian.net/browse/TR-277) | [AP1] Sơ tuyển trước khi chọn Job | Có sơ tuyển và chọn vị trí. Cần UAT đường đi từ hồ sơ chưa gắn Job đến Offer. |
| [TR-278](https://seta-talentradar.atlassian.net/browse/TR-278) | [AP2] Phỏng vấn song song khi có Offer khác | Cho phỏng vấn song song, kiểm tra trùng lịch cùng người trên các đơn. |
| [TR-279](https://seta-talentradar.atlassian.net/browse/TR-279) | [AP3] Cấu hình hạn dùng kết quả theo vòng | Có cấu hình hạn theo vòng và kiểm tra lại khi công nhận. |
| [TR-280](https://seta-talentradar.atlassian.net/browse/TR-280) | [AP4] Công nhận từng vòng phỏng vấn theo loại nhu cầu | Có quyền công nhận từng vòng và điều kiện tương đương. Đang so khớp chặt theo cấu hình vị trí. |
| [TR-281](https://seta-talentradar.atlassian.net/browse/TR-281) | [AP5] Chọn đúng một Job trước khi lập Offer | Kiểm tra đơn và người trước khi lập Offer. Đã thử hai phiên tạo Offer cho cùng người. |
| [TR-282](https://seta-talentradar.atlassian.net/browse/TR-282) | [OF1] Lập một Offer cho mỗi ứng viên và bảo vệ mức lương | Có hạn chế trường lương và lịch sử gửi theo quyền. Dữ liệu mẫu trong trình duyệt không phải ranh giới bảo mật. |
| [TR-283](https://seta-talentradar.atlassian.net/browse/TR-283) | [OF2] Duyệt Offer theo hạn mức và loại đầu tư | Kiểm tra trần và tuyến duyệt, có kiểm tra hồ sơ được duyệt khi chưa ký. Cần UAT với danh mục đầu tư thật. |
| [TR-284](https://seta-talentradar.atlassian.net/browse/TR-284) | [OF3] Kiểm tra điều kiện và giữ chỗ khi gửi | Đã thử SQLite đối soát theo đơn, phiên bản và mã gửi. Bỏ qua bằng chứng sai và kết quả lặp. Chưa có nhà cung cấp email thật. |
| [TR-285](https://seta-talentradar.atlassian.net/browse/TR-285) | [OF4] Thương lượng theo trần và khóa bản cũ | TAM sửa, giữ một chỗ. Sau khi V2 bị trả, TAM có thể mở lại V1 đủ điều kiện, không đổi hạn hoặc gửi lại. |
| [TR-286](https://seta-talentradar.atlassian.net/browse/TR-286) | [OF5] Đồng bộ nhận lời, từ chối, hết hạn và thu hồi | Có từ chối, hết hạn, thu hồi do sai thông tin hoặc không phù hợp. Cần kiểm thử callback ngoài hệ thống. |
| [TR-287](https://seta-talentradar.atlassian.net/browse/TR-287) | [JN1] Xác nhận Joined theo loại yêu cầu | Có dự án do HM nhận người xác nhận, không dự án do Recruiter phụ trách. Kiểm tra ngày thực nhận và thao tác lặp. |
| [TR-288](https://seta-talentradar.atlassian.net/browse/TR-288) | [JN2] Bàn giao người đã Joined vào WorkVerity theo đúng nguồn | Worker kiểm tra kết quả HR khi trùng, nhận liên kết từ WorkVerity và giữ Joined khi lỗi. Đã thử lại cùng mã bằng dịch vụ giả. Giao thức thật đang chờ IT. |
| [TR-289](https://seta-talentradar.atlassian.net/browse/TR-289) | [JN3] Xác minh rút hoặc vắng mặt trước khi trả chỗ | Có xác minh rút, vắng mặt hoặc lùi ngày. TAM độc lập trả chỗ sau xác minh. |
| [TR-290](https://seta-talentradar.atlassian.net/browse/TR-290) | [HC4] Đóng yêu cầu khi đã đủ người thực nhận | TAM đối chiếu thực nhận, lịch và cam kết. Chỉ hoàn tất S10 khi đủ điều kiện của nhóm Job. |
| [TR-291](https://seta-talentradar.atlassian.net/browse/TR-291) | [RQ5] Hủy yêu cầu sau khi xử lý cam kết | Hủy nháp đã lưu yêu cầu lý do. Có trả bổ sung, rút và duyệt hủy trước hoặc sau duyệt. Chờ hết cam kết và đối soát mới vào S11. Chưa có luồng bàn giao trách nhiệm khi người tạo nghỉ. |
| [TR-292](https://seta-talentradar.atlassian.net/browse/TR-292) | [NT1] Gom việc tuyển dụng theo đúng người nhận | Gom việc theo vai trò trong ứng dụng. Cần kiểm tra đủ ma trận người nhận khi đổi quyền. |
| [TR-293](https://seta-talentradar.atlassian.net/browse/TR-293) | [NT2] Cấu hình lịch nhắc và cảnh báo TAM | Tính mốc nhắc, ngày nghỉ, giờ thực và tính lại từ mốc gốc. Worker chạy theo lần gọi từ máy chủ. Chưa cài lịch chạy thật. |
| [TR-294](https://seta-talentradar.atlassian.net/browse/TR-294) | [NT3] Chọn kênh Teams và email cho từng sự kiện | Có cấu hình kênh, thử gửi ngay và tổng hợp qua dịch vụ giả. Teams thử lại sau 1, 5, 15 phút, báo lỗi qua danh sách dành cho Admin. Kiểm tra lại chủ đơn và quyền. Chưa có quyền gửi Graph hay email thật. |
| [TR-295](https://seta-talentradar.atlassian.net/browse/TR-295) | [KP1] Ghi nhận người tìm nguồn độc lập với người nhập | Giữ người tìm nguồn khi chuyển đơn và lưu lịch sử hiệu chỉnh. |
| [TR-296](https://seta-talentradar.atlassian.net/browse/TR-296) | [KP2] Ghi nhận Successful Hire hoặc Internal Placement khi Joined | Tách Successful Hire và Internal Placement theo ngày thực nhận. Đã thử ghi nhận lặp. |
| [TR-297](https://seta-talentradar.atlassian.net/browse/TR-297) | [KP3] Báo cáo hoàn thành, dừng một phần và hủy toàn bộ | Phân biệt đang hủy, dừng một phần và hủy toàn bộ theo Job. Cần đối chiếu báo cáo tổng nhiều Job với dữ liệu thật. |

## Chạy lại

```sh
TZ=Asia/Ho_Chi_Minh npm test -- --maxWorkers=4
node --test integration/*.test.mjs
npm run build -- --outDir /private/tmp/tr28-preview
git diff --check -- lab integration
```

