# 07. Quy tắc nghiệp vụ và ngoại lệ

[15 quyết định PO ngày 29/12/2026](Requirement/PO-V28-2026-12-29.md) được ưu tiên khi có khác biệt về Hiring và phạm vi sản phẩm.

[Số người còn cần tuyển và số Offer có thể gửi thêm](recruitment-headcount.md)

[Quyết định PO 01.1–09.4 và ca kiểm thử](18-recruitment.md) được ưu tiên nếu có khác biệt.

[Quyết định C01–C15 ngày 22/12/2026](16-quyet-dinh.md) được ưu tiên khi có khác biệt.

| Mã | Quy tắc | Cách xử lý |
|---|---|---|
| BR01 | TA và TAM được trả yêu cầu cho HM để bổ sung | Bắt buộc ghi lý do. Không cho từ chối hẳn |
| BR02 | CEO theo dõi từ bước TAM. CPO duyệt trong ngân sách khi GM và DM cùng đạt mục tiêu | GM hoặc DM dưới mục tiêu, ngoài ngân sách hoặc CPO phản đối thì trình CEO. Thiếu dữ liệu thì dừng duyệt |
| BR03 | Khi duyệt một phần, người duyệt ghi số người được duyệt và hướng xử lý phần còn lại | Nếu dưới mức tối thiểu, chỉ mở tuyển sau khi HM xác nhận |
| BR04 | Kiểm tra số người đã bố trí và Offer còn hiệu lực chưa chuyển Đã tuyển theo Job và nhóm điều kiện | Chặn cam kết vượt số lượng kể cả khi hai TA thao tác cùng lúc |
| BR05 | TAM đề xuất Offer. CPO duyệt trong hạn mức | Trình CEO khi vượt trần, thưởng ngoài dự toán hoặc GM hay DM dưới mục tiêu. Tăng số người phải duyệt lại yêu cầu |
| BR06 | Trước khi gửi, kiểm tra số lượng còn có thể cam kết, thời hạn, phiên bản, ngân sách, kết quả HM, hợp đồng và yêu cầu của khách hàng | Kiểm tra theo O02. Khi ngân sách yêu cầu tuyển dụng đã được duyệt và còn đủ, hợp đồng chính chưa ký vẫn cho phép gửi Offer và xác nhận điều chuyển chính thức nếu đủ các điều kiện khác. Không cần CEO duyệt riêng vì chưa ký. |
| BR07 | CPO chỉ điều chuyển khoản tiết kiệm đã xác nhận trong phạm vi CEO cho phép | Ghi chênh lệch và lý do. Không dùng ngân sách dành cho số người chưa tuyển. Vượt quyền thì trình CEO |
| BR08 | TA thương lượng trong giới hạn đã duyệt. Đổi điều khoản phải lưu bản mới | Kiểm tra lại thẩm quyền. Sau khi ứng viên nhận lời, xử lý riêng việc sửa cam kết |
| BR09 | Đánh giá tác động trước khi hủy hoặc giảm nhu cầu | Giữ nghĩa vụ đến khi có bằng chứng xử lý. Không tự thu hồi Offer đã gửi, xóa hồ sơ hay chấm dứt việc làm |
| BR10 | Nhắc HM và TAM rà soát từng nhóm điều kiện theo mức rủi ro | Hết hạn thì chặn cam kết mới, tiếp tục xử lý cam kết cũ. Không tự gia hạn |
| BR11 | HM tiếp nhận đánh giá, HM/PM hiện tại đồng ý bàn giao, CPO duyệt | Nếu CPO và HM/PM bất đồng, chờ CEO quyết định |
| BR12 | HM/PM xác minh kỹ năng của nhân viên được phân công | Không tự duyệt, không giao cho CPO. Kết quả phỏng vấn chỉ là căn cứ |
| BR13 | Theo dõi riêng tỷ lệ phân bổ, giờ thực tế và tỷ lệ tính phí | Phân bổ quá 100% trong cùng thời gian cần duyệt ngoại lệ. Kiểm tra cam kết độc quyền và tách giờ làm thêm |
| BR14 | Giới hạn quyền theo doanh nghiệp, phạm vi, trường và thao tác | Áp dụng cả khi tìm kiếm, xuất báo cáo, gọi API hoặc dùng Tesa |
| BR15 | Lưu chính sách, tỷ giá và căn cứ tại thời điểm duyệt | Khi điều chỉnh, tạo bản mới và giữ nguyên lịch sử |

## Xung đột lịch phỏng vấn

Khi đặt hoặc đổi lịch, kiểm tra cả các Job khác. Chặn nếu ứng viên hoặc phòng họp đã được đặt trùng giờ, kể cả khi chỉ trùng một phần. Nếu chỉ trùng người phỏng vấn, cảnh báo và cho Recruiter tiếp tục sau khi nhập lý do ngoại lệ. Hiển thị khung giờ trống thay thế.

## Dùng lại kết quả phỏng vấn giữa các Job

Với Job có dự án, hệ thống đề xuất cho HM của Job đích những vòng ứng viên đã đạt ở Job khác, phù hợp với yêu cầu và còn hạn theo cấu hình. Đề xuất chưa làm thay đổi kết quả của Job đích.

Với Job có dự án, HM quyết định dùng lại từng vòng. Với Job chưa có dự án, CPO hoặc người được CPO chỉ định phụ trách chuyên môn cho Job đó quyết định từng vòng. TAM và Recruiter được đề xuất, không mặc nhiên có quyền công nhận. Nếu đồng ý, chỉ công nhận vòng tương ứng và vẫn tổ chức các vòng bắt buộc còn thiếu. Nếu người có thẩm quyền từ chối dùng lại hoặc kết quả đã hết hạn, ứng viên cần phỏng vấn vòng đó tại Job đích. Việc từ chối dùng lại không loại ứng viên.

Super Admin cấu hình thời hạn riêng cho từng loại vòng. Khi xét dùng lại kết quả, áp dụng các giá trị mặc định sau nếu chưa thay đổi cấu hình.

| Loại vòng | Hiệu lực mặc định |
| --- | --- |
| HR Screening | 90 ngày |
| Technical Interview | 90 ngày |
| English / Japanese | 180 ngày |
| Culture Fit | 180 ngày |
| Customer Interview | Customer Interview có hiệu lực mặc định 90 ngày, Super Admin có thể cấu hình. Chỉ dùng lại cho cùng khách hàng, vị trí tương đương và có bằng chứng khách hàng đồng ý. Nếu tiêu chí thay đổi đáng kể, phải phỏng vấn lại. |

## Future Pool và lịch liên hệ lại

Khi ứng viên phù hợp nhưng chưa sẵn sàng nhận việc, Recruiter ghi lý do và chọn ngày liên hệ lại. Hồ sơ vẫn có thể được đề xuất cho Job phù hợp theo quyền và lựa chọn liên hệ của ứng viên.

Đến ngày hẹn, hệ thống nhắc Recruiter phụ trách xác nhận lại tình trạng ứng viên. Giữ nguyên Future Pool và trạng thái tiếp cận. Nếu qua ngày hẹn mà chưa xác nhận, TAM thấy lịch hẹn trong danh sách quá hạn. Lời nhắc chỉ gửi nội bộ.

Recruiter ghi nhận “Đã liên hệ, chưa phản hồi” để hoàn tất lịch cũ và có thể đặt lịch mới. Lưu người thực hiện, thời điểm, kênh và kết quả từng lần. Nếu liên hệ đúng hạn, không tính là trễ việc và không báo TAM quá hạn cho lịch cũ. Sau 3 lần không nhận được phản hồi, hệ thống đề xuất Tạm dừng. Chỉ chuyển trạng thái khi Recruiter xác nhận.

## Đề xuất đưa ứng viên vào Blacklist

Loại một đơn ứng tuyển không tự đưa ứng viên vào Blacklist. Recruiter phải cung cấp cả lý do và bằng chứng trước khi gửi đề xuất cho TAM. Trong khi chờ duyệt hoặc nếu TAM từ chối, giữ nguyên phân loại hồ sơ. Chỉ khi TAM duyệt mới chuyển hồ sơ ứng viên vào Blacklist.

Khi TAM duyệt Blacklist, chặn hoạt động tuyển mới cho ứng viên, tạm dừng các đơn đang mở và thông báo cho các Recruiter phụ trách theo quyền. Giữ lịch sử từng đơn. TAM xử lý riêng từng cam kết. Không tự hủy Offer đã gửi, cam kết đã nhận lời hoặc giải phóng HC chỉ vì duyệt Blacklist.

### Thời hạn và rà soát Blacklist

Lý do phải khách quan, liên quan trực tiếp đến tuyển dụng và có bằng chứng. Recruiter đề xuất mức độ. TAM quyết định mức độ khi duyệt. Hệ thống tính ngày rà soát từ ngày duyệt, theo mức TAM chọn và thời hạn do Super Admin cấu hình.

| Mức TAM duyệt | Thời hạn rà soát mặc định |
| --- | --- |
| Nhẹ | 3 tháng |
| Trung bình | 6 tháng |
| Nghiêm trọng | 12 tháng |

Đến hạn, hồ sơ chuyển sang “Chờ TAM rà soát”. Hệ thống không tự gỡ hoặc tự gia hạn. TAM xem lại căn cứ và quyết định gỡ kèm lý do hoặc gia hạn có căn cứ và ngày rà soát tiếp theo. Lịch sử giữ từng quyết định, người thực hiện, thời điểm, lý do và các mốc thời hạn.

### Gỡ Blacklist trước hạn

Bất kỳ Recruiter nào có quyền truy cập hồ sơ đều có thể đề nghị TAM xem xét lại, kể cả khi người khác đã đề xuất đưa ứng viên vào Blacklist. Đề nghị phải có lý do và có thể kèm bằng chứng mới.

Chỉ TAM quyết định gỡ hoặc từ chối. Trong khi chờ hoặc khi bị từ chối, giữ nguyên Blacklist và ngày rà soát. Lưu người đề nghị, thời điểm, lý do, bằng chứng bổ sung nếu có và quyết định của TAM cùng lịch sử trước đó.

Sau khi TAM gỡ Blacklist, các đơn bị tạm dừng vẫn giữ nguyên trạng thái. Recruiter phụ trách xác nhận khôi phục từng đơn sau khi kiểm tra Job còn mở, không bị khóa, còn nhu cầu và ứng viên vẫn quan tâm. Giữ lịch sử và kết quả phỏng vấn còn hiệu lực. Không tự đặt lại lịch hoặc khôi phục Offer đã hết hạn.

## Một ứng viên ứng tuyển nhiều Job

Khi nhiều Job cùng quyết định tuyển một ứng viên, TAM chọn một Job để lập Offer và ghi lý do sau khi đối chiếu nguyện vọng ứng viên, ưu tiên dự án, mức độ phù hợp và ngân sách. Nếu các HM không thống nhất, CPO phân xử trước khi lập Offer. Giữ các đơn khác mở cho đến khi ứng viên nhận lời, trừ khi có lý do kết thúc riêng.

Khi ứng viên không đạt ở một Job, hệ thống soạn email nêu rõ vị trí đó. Recruiter phụ trách kiểm tra nội dung và xác nhận gửi. Ghi kết quả không tự gửi email. Các đơn khác giữ nguyên trạng thái, lịch và kết quả.

Khi Offer của Job A đã gửi và còn hiệu lực, Recruiter vẫn được xếp lịch, phỏng vấn và ghi kết quả cho Job B nếu Job B đang mở và không bị khóa. Chặn lập Offer thứ hai cho cùng ứng viên trên mọi Job.

- Nếu ứng viên nhận lời A, đóng các đơn khác còn mở với lý do “Hired for another Job” và giữ lịch sử phỏng vấn.
- Nếu ứng viên từ chối A hoặc Offer A hết hạn trước khi nhận lời, Job B được lập Offer khi đủ điều kiện. Không tự tạo Offer.

## Đổi Job khi Offer còn ở bản nháp

Khi đổi Job trước khi trình duyệt, hủy Draft cũ và giữ lịch sử. Không sửa trực tiếp Job trên Draft hoặc tạo hai Draft song song. TAM xác nhận lại Job đích theo AP5. Recruiter hoặc TAM chỉ tạo Draft mới khi Job đích đủ điều kiện, dùng ngân sách, lương và điều kiện duyệt của Job đích. Hủy Draft không đóng đơn ứng tuyển và không làm thay đổi HC cam kết.

## Trình lại Offer sau khi CPO trả sửa

Khi CPO trả Offer cho Recruiter sửa trước khi gửi, hệ thống so sánh bản trình lại với bản CPO đã trả. Nếu chỉ sửa lỗi hành chính, chuyển thẳng CPO xét lại. Nếu thay đổi bất kỳ khoản chi phí, trần thương lượng hoặc điều kiện tuyển dụng nào, chuyển TAM rà lại trước khi trình CPO, kể cả khi đồng thời sửa lỗi hành chính hoặc tổng chi phí không đổi. Recruiter không tự chọn tuyến duyệt.

## Đối soát kết quả gửi Offer

Nếu dịch vụ gửi thư chưa trả kết quả, chuyển Offer sang Chờ xác minh và tự động đối soát lần gửi đó. Chặn gửi lại và tạm khóa đúng một chỗ cho cả hai nguồn. Khi xác nhận thành công, chuyển chỗ tạm khóa thành một cam kết. Khi xác nhận thất bại, giải phóng khóa tạm và kiểm tra lại điều kiện trước khi gửi lại. Kết quả lặp không làm thay đổi HC lần thứ hai.

## Khi phiên bản thương lượng bị từ chối duyệt

Khi V2 chưa gửi bị từ chối duyệt, V1 vẫn khóa nhận lời. TAM có thể tiếp tục thương lượng hoặc mở lại quyền nhận lời V1 sau khi kiểm tra V1 còn hạn và vẫn đủ điều kiện. Giữ một chỗ trong lúc xử lý, không tự gửi lại, không tự gia hạn. Lưu quyết định của TAM và lịch sử các phiên bản.

## Offer hết hạn khi chờ duyệt thu hồi

Nếu Offer chưa được nhận lời hết hạn trong lúc chờ duyệt thu hồi, hệ thống chuyển Offer sang Expired, trả chỗ đúng một lần và đóng đề nghị thu hồi. Lưu lý do hết hạn và lịch sử xử lý. Nếu yêu cầu tuyển dụng đang chờ hủy, quay lại bước 22, không tự mở lại yêu cầu.

## Giữ ngân sách khi thương lượng

Ví dụ ngân sách lương cho mỗi người là 55 triệu đồng/tháng.

| Mốc | Tiền lương mỗi tháng | Thưởng một lần |
| --- | --- | --- |
| Ủy quyền | Tối đa 50 triệu | Tối đa 20 triệu |
| Đề nghị 47 triệu | Giữ 50 triệu, còn 3 triệu để thương lượng | Giữ 20 triệu |
| Ứng viên đồng ý mức 48 triệu, không thưởng | Cam kết 48 triệu | Giải phóng khi hết nghĩa vụ |
| Sau khi đi làm | Xét điều chuyển phần chênh 7 triệu sau đối soát và kiểm tra quyền | Không cộng vào chi định kỳ |

Vị trí có doanh thu trực tiếp xét theo biên lợi nhuận. Dự án trọn gói xét trên toàn dự án. Vị trí nội bộ xét ngân sách và mục tiêu. [Công thức chờ Finance](14-open.md)
