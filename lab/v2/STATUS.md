# Nghiệm thu Workforce V2

Ngày 16/12/2026. Bản V2 chạy tại http://localhost:5176. Chưa đủ điều kiện xác nhận 100% trên môi trường thật.

Xem [kế hoạch nghiệm thu và kịch bản 5 vai](PLAN.md) để thử luồng yêu cầu và duyệt mới.

## Phân quyền trong bản mẫu

1. Vào [Vai trò](http://localhost:5176/settings?role=super_admin&lang=vi&access=1) để tạo vai trò mới. Có thể sao chép một bộ quyền. Bảy vai trò mặc định giữ tên và không thể xóa. Vai trò tùy chỉnh chỉ xóa được sau khi đã gỡ khỏi mọi người dùng.
2. Trong [Ma trận quyền](http://localhost:5176/settings?role=super_admin&lang=vi&access=2), chọn quyền xem trang và các thao tác rồi lưu. Ví dụ, cấp quyền xem ứng viên và bỏ quyền quản lý hồ sơ để thử chế độ chỉ đọc.
3. Trong [Quyền dữ liệu](http://localhost:5176/settings?role=super_admin&lang=vi&access=3), đặt mức Ẩn, Xem hoặc Chỉnh sửa. Biên lợi nhuận gộp do hệ thống tính nên chỉ có Ẩn và Xem. Tăng quyền dữ liệu nhạy cảm trực tiếp cho Super Admin phải ghi lý do. Dùng Phân nhóm khách hàng để khai báo khối và phòng ban.
4. Vào [Người dùng](http://localhost:5176/settings?role=super_admin&lang=vi), chọn nhiều vai trò và phạm vi áp dụng chung cho tài khoản. Quyền được cộng dồn, mỗi trường lấy mức cao nhất. Chọn khách hàng AVIA rồi bấm Thử quyền. Tìm Aeris để đối chiếu. Phạm vi dự án dùng tên dự án hoặc tên khách hàng nếu chưa khai báo dự án. Chọn lại Super Admin trên thanh công cụ để chỉnh sửa hoặc ngừng cấp quyền.
5. Vào [Lịch sử phân quyền](http://localhost:5176/settings?role=super_admin&lang=vi&access=4) xem người thay đổi, thời điểm, dữ liệu trước và sau. Nhật ký nằm trong bộ mẫu và sẽ mất khi đặt lại dữ liệu.

Các kiểm thử trong [access.test.jsx](../access.test.jsx) dùng bộ nhớ riêng. Trình chọn vai trò và đường dẫn thử chỉ phục vụ mô phỏng. Dữ liệu gốc vẫn nằm trong localStorage, chưa có xác thực danh tính hay kiểm tra chính sách mới ở máy chủ. Môi trường thật tiếp tục dùng quyền từ API.

## Luồng mới trên dữ liệu mẫu

- Chuông trên thanh công cụ thay cho trang thông báo. Trạng thái đã đọc và tùy chọn nhắc lịch lưu theo vai trò trong trình duyệt. Theo dõi lịch sử phê duyệt trong chi tiết yêu cầu.
- Biên từ 30% và trong ngân sách thì CPO tự duyệt. Biên dưới 30%, ngoài ngân sách hoặc CPO chủ động trình thì cần CEO duyệt. Chưa có thời hạn hợp đồng thì xét theo biên mỗi tháng. Offer vượt lương đã duyệt và yêu cầu đổi nguồn cũng theo mức 30% này. Đổi giá bán sau khi duyệt luôn qua CPO rồi CEO, trong lúc chờ không gửi được offer của vị trí đó. Có thể bổ sung loại nhu cầu và ngưỡng biên lợi nhuận. Chỉ tính biên khi có cả giá bán và chi phí. Trạng thái chưa ký không chặn Offer.
- Phê duyệt cuối cùng sẽ phân bổ toàn thời gian người đã chọn từ ngày yêu cầu. Chỉ phần còn thiếu mở tuyển. Các yêu cầu cũ giữ luồng cũ. Phân quyền ở bản mẫu chỉ áp dụng trên giao diện. Không dùng dữ liệu nhạy cảm thực tế.

## Kết quả đã kiểm tra

- Rà nội dung trên 15 trang với 7 vai trò, hai ngôn ngữ và 29 trạng thái bổ sung cho Super Admin. Tổng cộng 268 lượt hiển thị tự động, bao gồm chuyển hướng do giới hạn quyền. Kiểm tra cả nhãn hỗ trợ, gợi ý trong ô nhập và tiêu đề. Xem [kiểm thử nội dung](../copy.test.jsx).
- 114/114 kiểm thử V2 qua Vitest và Happy DOM. Lần chạy backend trước đợt sửa form đạt 177/177 kiểm thử gói Hiring qua Vitest với PostgreSQL tạm trong Docker cho các bài tích hợp. TypeScript của Hiring và bản dựng Vite thành công. Trình đọc CV tải theo nhu cầu có tệp lớn hơn 500 kB.
- [Đối chiếu 55 tình huống trong đặc tả](./ACCEPTANCE.md). Số kiểm thử bao gồm các trường hợp biên. Kết quả không thể quy đổi thành phần trăm nghiệp vụ đã triển khai trên máy chủ.
- Chạy lại từ thư mục agent-platform bằng `pnpm --filter @seta/hiring-app test --config lab/vitest.config.mjs` và `pnpm --filter @seta/hiring test`. Lệnh thứ hai cần Docker.
- Chrome đã hiển thị lịch thật ở chế độ chỉ đọc và biểu mẫu phân bổ tiếng Việt ở chế độ mẫu. Chưa ghi dữ liệu kinh doanh thật hay gửi lời mời bên ngoài khi kiểm thử.

## Đối chiếu biểu mẫu với Talent Radar dev

Đã xem bằng tài khoản HR Manager trên Chrome, không lưu dữ liệu dev. Các đường dẫn dưới đây dùng cổng 5176 và dữ liệu mẫu. Các tệp mẫu nằm ở đầu form. Chọn tệp rồi rà lại thông tin. Đổi CV sẽ xóa thông tin ứng viên trước, giữ vị trí tuyển và recruiter đã chọn.

| Biểu mẫu | Điểm cần thử | Giới hạn |
| --- | --- | --- |
| [Ứng viên](http://localhost:5176/candidates?modal=add&role=ta_manager&lang=vi) | Tải CV mẫu, nhập nguồn và thông tin liên hệ khác. Thử chỉ dùng điện thoại, thử số trùng cùng vị trí. Chọn tỉnh để tự điền vùng. Lưu rồi xem mức lương mong muốn, ngày sẵn sàng, người tìm thấy và recruiter. | Hồ sơ chờ đồng ý chỉ hiện với Recruiter, TA Manager và Super Admin trong phạm vi mẫu. Lưu hạn chưa tự xóa. Thư xác nhận chỉ xem trước. Không gửi dữ liệu đi. |
| [Yêu cầu và JD](http://localhost:5176/demand?modal=create&role=ta_manager&lang=vi) | Tải JD mẫu, chọn tỉnh, kiểm tra AM, hợp đồng, lương, ưu tiên, phúc lợi. Thử tuyển thay thế theo mã. | AM lấy từ bảng dự án mẫu, dự án mới nhập tay. JD dùng văn bản thuần, đọc theo nhãn, không có trình soạn thảo định dạng như dev. |
| [Kế hoạch](http://localhost:5176/positions?modal=job&id=j0&role=ta_manager&lang=vi) | Mở Kế hoạch tuyển dụng. Lưu bản Việt trước rồi thêm tiếng Anh. Thử ngày kết thúc trước ngày bắt đầu. Chuyển từ nháp sang nội bộ rồi kiểm tra dưới vai Member. | Dự án và số lượng kế thừa yêu cầu đã duyệt. Phạm vi công khai chỉ mô phỏng trong V2. Chưa đăng lên trang tuyển dụng. |
| [Phỏng vấn](http://localhost:5176/interviews?modal=schedule&lang=vi&role=ta_manager) | Chọn trực tiếp, nhập tên phòng, bật giữ phòng. Thử đặt lại cùng tên và khung giờ cho ứng viên, hội đồng khác. | Giữ phòng giữa các buổi trong dữ liệu mẫu. Tùy chọn thông báo, khảo sát và phiếu chấm chỉ lưu cấu hình. |
| [Thư mời](http://localhost:5176/offers?modal=candidate&id=c2&role=ta_manager&lang=vi) | Kiểm tra hợp đồng, địa điểm, lịch làm và quyền lợi trước khi trình duyệt. Xem thư đã ghi nhận gửi, chuyển sang tiếp nhận và kiểm tra năm đầu việc. | Thư và checklist nội bộ. Không đổi trạng thái ứng viên trên dev để mở form Offer. |
| [Quản trị](http://localhost:5176/settings?role=super_admin&lang=vi) | Thêm người dùng mẫu và nguồn CV. Mở form CV, kiểm tra lựa chọn vừa thêm. Có danh mục cấp bậc, liên hệ, loại phỏng vấn và phòng. | Không cấp quyền SSO. Dev có thêm các danh mục khác. |

Các màn Offer, Onboarding, Talent Pool, lịch, blacklist và quản trị đã được rà ở mức điều hướng hoặc danh sách. Chưa kiểm chứng toàn bộ nhánh chuyển trạng thái, nhập Excel, nhập nhiều CV bằng AI, mẫu thư và các quy tắc riêng của từng tài khoản dev.

Các form kết nối máy chủ chỉ gửi trường mà API hiện có hỗ trợ. Yêu cầu có bốn phần JD. Hồ sơ hỗ trợ ngày sinh, giới tính, trình độ, phân nhóm và ghi chú. Chưa thực hiện ghi thật trong đợt kiểm tra này.

## Ma trận chức năng

| Luồng | Dữ liệu mẫu | Dữ liệu thật |
| --- | --- | --- |
| Nhu cầu | HM có thể để trống giá bán. TA Manager rà soát bench và đề xuất khoảng lương. HRM dùng vai trò CPO để duyệt ngân sách. CEO duyệt ngoại lệ theo cấu hình của Super Admin. | Nhập kỹ năng từ kế hoạch PM và xác nhận lại số người. Lưu nháp, gửi duyệt, phê duyệt hoặc trả về, tạm dừng và tiếp tục. Theo quyền HRM rồi CEO của API. |
| Dự báo | Báo cáo 14, 42, 90 hoặc 180 ngày. Nhu cầu chưa duyệt nhân xác suất, đã duyệt tính 100%. USD/tháng tính trên phần còn trống. | Kịch bản nhập đơn giá và xác suất chung, không lưu và chưa lấy xác suất từ CRM. Chỉ dự báo các yêu cầu có hạn. |
| Nhân sự chờ dự án | Xét ngày rảnh và mức thành thạo, tránh xếp trùng nhân sự khi đề xuất. Ưu tiên hạn gần, có thể đổi người để đáp ứng nhiều vị trí hơn. | Đọc People và tải dự án. Chỉ đề xuất người có xác nhận bench tại thời điểm đọc. |
| Phân bổ | Chia công suất theo dự án và ngày. Chặn vượt 100%, kiểm tra cả các mốc bắt đầu giữa kỳ. Gắn nhu cầu để trừ FTE, thu hồi để trả lại. Đề xuất tự động chỉ xét vị trí trọn vẹn. | Dùng danh sách dự án có quyền quản lý của PM, kiểm tra tải trước khi tạo hoặc sửa. Người có quyền quản lý nhu cầu xác nhận đóng từng chỉ tiêu sau khi kiểm tra đủ công suất. Hai thao tác không nằm trong một giao dịch. |
| Kỹ năng | Thành viên đề xuất kỹ năng và mức 1–5 kèm minh chứng. CPO hoặc Super Admin duyệt hoặc trả về. Yêu cầu có mức tối thiểu thì chưa đánh giá không được tính là khớp. | Đọc cấp độ và sửa kỹ năng đã có theo quyền People. Chưa đồng bộ minh chứng. |
| Điều chuyển | Thành viên theo dõi vị trí, nộp đơn, rút đơn, xem lịch của mình. Hai bước quản lý xác nhận, CPO duyệt và ghi nhận phân bổ. | Chưa có chuỗi duyệt xuyên People và PM. |
| Tuyển dụng | Đọc CV PDF có chữ, DOCX hoặc TXT trong trình duyệt, yêu cầu xác nhận, tạo hồ sơ, điểm, đồng ý dữ liệu, ghi chú, chuyển vòng, loại có lý do, nộp lại từ nguồn ứng viên. | Tạo ứng viên, chuyển vòng hoặc vị trí, chấm điểm, loại và xác nhận tuyển với phiên bản bản ghi. Chưa có ghi nhận đồng ý xử lý dữ liệu như bản mẫu. |
| Phỏng vấn | Danh sách, lịch tuần và tháng, chọn hội đồng, phát hiện trùng giờ trong lịch hiển thị, thêm vòng, giữ lịch sử, đổi lịch, hủy, vắng mặt, chấm theo tiêu chí từng vòng và từng người. Kiểm tra kết quả trước khi lên Offer. | API đặt phòng, lịch tại văn phòng, liên kết tự nhập, chặn trùng lịch trong Hiring và chuyển giai đoạn. Cần kết nối tài khoản tổ chức để xác minh Meet và Teams. Chưa kiểm tra lịch cá nhân bên ngoài, gửi thư mời hay tự cập nhật phòng ngoài khi đổi hoặc hủy. |
| Thư mời | Nháp, phê duyệt, lập thư, thương lượng lại, lưu phiên bản, hết hạn, nhận lời, từ chối, kiểm tra trước tuyển và rút trước ngày nhận việc. Không gửi thư thật. | Người có quyền xác nhận ứng viên đã đồng ý trước khi ghi nhận tuyển. Chưa có ký số, gửi thư và lưu từng phiên bản đề nghị lương. |
| Tiếp nhận | Giữ chỉ tiêu khi tuyển, có thể đổi ngày, lưu tiến độ, rút và hoàn chỉ tiêu, kiểm tra hồ sơ, thiết bị, quyền, chỗ ngồi và hướng dẫn dự án trước khi tạo nhân viên. | Kiểm tra danh bạ, email công ty và mã HIRE-<application_id> trước khi tạo nhân viên People. Cần quyền đọc và tạo. Mã này là quy ước của V2, cần đối chiếu quy tắc mã nhân viên trước triển khai. Không tự cấp tài khoản hoặc thiết bị. |
| Phân quyền | 7 vai trò trên cùng dữ liệu mẫu của trình duyệt. Bản thiết kế trước dùng vùng lưu riêng để tránh làm hỏng dữ liệu mới. | API quyết định theo phiên đăng nhập và phạm vi dữ liệu. Chưa nghiệm thu bằng 7 tài khoản riêng. |

## Kịch bản tự kiểm tra

Dùng cùng một trình duyệt, cùng địa chỉ localhost và cùng hồ sơ trình duyệt khi đổi vai trò. Dữ liệu thử được lưu cục bộ. Chỉ dùng hồ sơ giả. Mở cửa sổ riêng tư mới để có bộ dữ liệu ban đầu mà vẫn giữ bản đang làm. So sánh ở http://localhost:5177/?design hoặc xem bản gốc tại http://localhost:5174/candidates.


1. Mở http://localhost:5176/demand?role=hiring_manager&lang=vi&modal=create. Tạo nhu cầu 2 người có kỹ năng Kubernetes, để trống giá bán. Chuyển sang TA Manager, bấm chuông và mở yêu cầu. Chọn một người nội bộ rồi đề xuất khoảng lương cho chỗ còn lại. Chuyển sang CPO để duyệt ngân sách. Thử chọn ngoài ngân sách để trình CEO hoặc duyệt một phần để kiểm tra chỗ còn lại. Mở Cài đặt bằng Super Admin để đổi quy tắc.
2. Mở http://localhost:5176/allocation?lang=vi&modal=assign. Phân 60% cho một dự án và 40% cho dự án khác với cùng người và thời gian. Thêm 1% để kiểm tra chặn trùng tải. Vào hồ sơ thu hồi một phân bổ và kiểm tra phần còn lại.
3. Mở http://localhost:5176/reports?lang=vi. Đổi khoảng dự báo và bật hoặc tắt nguồn nội bộ. Kiểm tra số vị trí còn thiếu và doanh thu kỳ vọng.
4. Mở http://localhost:5176/interviews?lang=vi&view=calendar. Chọn hội đồng và nền tảng họp, lưu lịch mẫu. Kiểm tra cùng buổi trên danh sách. Đổi sang Thành viên để xem phạm vi được phân công.
5. Mở http://localhost:5176/offers?lang=vi&modal=candidate&id=c2 trên bộ mẫu ban đầu. Nhập lương, đặt cả hạn trả lời và ngày nhận việc là hôm nay nếu muốn thử toàn bộ ngay. Lưu nháp bằng TA Manager. Đổi sang CPO, mở thông báo và duyệt thư. Về TA Manager, mở lại ứng viên, ghi nhận gửi và đồng ý. Nếu chọn kiểm tra trước tuyển, ghi nhận đạt hoặc miễn để tiếp nhận. Ở Tiếp nhận nhân viên thử lưu tiến độ, hoàn thành hoặc rút. Vào Phân bổ đối chiếu nhân viên sau khi hoàn thành.
6. Mở http://localhost:5176/mobility?role=member&lang=vi. Nộp đơn Platform Engineer. Chuyển sang TA Manager để đặt lịch. Về Member kiểm tra link trong Phỏng vấn. Đổi sang Hiring Manager tại Điều chuyển nội bộ, xác nhận lần lượt ở bên chuyển và bên nhận. Đối chiếu số chỗ trống, phân bổ và hồ sơ cũ.
7. Mở http://localhost:5176/skills?role=member&lang=vi&modal=worker&id=p0. Đề xuất kỹ năng mới kèm minh chứng. CPO mở Thông báo để xác minh. Kiểm tra lại mức kỹ năng trên hồ sơ.
8. Mở http://localhost:5176/interviews?modal=interview&id=c0&appointment=c0&lang=vi&role=ta_manager trên bộ mẫu mới. Chấm từng tiêu chí và chọn đạt, đề xuất tuyển, hoàn thành vòng rồi mở hồ sơ để chuyển sang thư mời.
9. http://localhost:5176/interviews?mode=live&lang=vi chỉ đọc. http://localhost:5176/interviews?mode=booking&lang=vi chỉ mở chức năng đặt lịch nếu có quyền. http://localhost:5176/demand?mode=operations&lang=vi mở chế độ chỉnh sửa thật. Mọi thao tác lưu trong chế độ chỉnh sửa gọi API thật.

## Cấu hình phòng thật trên máy chủ API

Đặt HIRING_ROOM_TENANT bằng ID tổ chức của tài khoản tổ chức họp. Chỉ cấu hình bí mật trong môi trường API. Không đưa token vào biến VITE, mã nguồn hoặc chat. Khởi động lại API khi thay cấu hình.

- HIRING_MEET_ACCESS_TOKEN cần quyền https://www.googleapis.com/auth/meetings.space.created theo [Google Meet Spaces](https://developers.google.com/workspace/meet/api/reference/rest/v2/spaces/create).
- HIRING_TEAMS_ACCESS_TOKEN cần quyền ủy quyền OnlineMeetings.ReadWrite của tài khoản công việc hoặc trường học theo [Microsoft Graph](https://learn.microsoft.com/en-us/graph/api/onlinemeeting-createorget?view=graph-rest-1.0).

Bản này dùng token có hạn của một tài khoản tổ chức cho mỗi dịch vụ. Chưa tự làm mới token. Khi tạo phòng thất bại, hệ thống không ghi lịch thiếu link. Nếu nhà cung cấp đã tạo phòng nhưng thao tác lưu DB hoặc kết nối bị lỗi, kiểm tra cả hai phía trước khi thử lại để tránh tạo trùng. Chưa thử bằng tài khoản nhà cung cấp thật.
