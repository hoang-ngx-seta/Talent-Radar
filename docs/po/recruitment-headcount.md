# Recruitment | Số người cần tuyển và số Offer có thể gửi thêm

Một Job được duyệt tuyển 5 người, đã bố trí 2 người và còn 2 Offer đang có hiệu lực. Recruiter vẫn cần tuyển **3 người** nhưng chỉ có thể **gửi thêm 1 Offer** nếu mọi điều kiện duyệt còn hiệu lực.

## Đọc số liệu trên Job

| Chỉ số | Cách tính |
| --- | --- |
| Số người cần tuyển | Số lượng đang được phép tuyển theo Job sau khi duyệt và điều chỉnh. Nếu đề xuất 5 nhưng chỉ duyệt 3, tính theo 3 khi được phép mở tuyển. |
| Đã bố trí | Số người đã chuyển sang Đã tuyển (Hired) và nhân sự nội bộ đã được phân bổ cho nhu cầu này. Mỗi người chỉ tính một lần. |
| Còn cần tuyển | Số người cần tuyển trừ số đã bố trí, thấp nhất là 0. |
| Offer còn hiệu lực chưa chuyển Hired | Đếm Offer đã gửi (Sent) còn hạn và Offer đã nhận lời (Accepted) đang chờ hoàn tất tuyển dụng. Chỉ tính phiên bản hiện hành. |
| Có thể gửi thêm Offer | Lấy số còn cần tuyển trừ số Offer còn hiệu lực chưa chuyển Hired. Giới hạn kết quả theo số người còn được tuyển ngoài trong các nhóm đủ điều kiện. Nếu Job chưa mở tuyển, đang tạm dừng hoặc kết quả âm thì hiển thị 0. |

Số có thể gửi thêm là giới hạn cho cả Job. Với từng ứng viên, TA còn phải kiểm tra đúng nguồn tuyển, điều kiện tài chính, hạn phê duyệt, kết luận của HM, hợp đồng và phiên bản Offer.

## Một Job có nhiều mức lương

Danh sách vẫn hiển thị một dòng cho Job. Khi nguồn tuyển, hạn duyệt hoặc điều kiện tài chính khác nhau, mở chi tiết để xem từng nhóm. Nếu mọi điều kiện giống nhau, Recruiter chỉ cần xem tổng số lượng.

Ví dụ dưới đây giả định cả hai nhóm đều tuyển ngoài và còn hạn duyệt.

| Trần lương mỗi tháng | Được duyệt | Đã bố trí | Còn cần tuyển | Offer còn hiệu lực chưa chuyển Hired | Có thể gửi thêm |
| --- | ---: | ---: | ---: | ---: | ---: |
| 40 triệu đồng | 3 | 1 | 2 | 2 | 0 |
| 50 triệu đồng | 2 | 1 | 1 | 0 | 1 |
| **Cả Job** | **5** | **2** | **3** | **2** | **1** |

TA chỉ có thể gửi thêm theo điều kiện của nhóm 50 triệu đồng. Nếu nhóm này hết hạn duyệt, Job vẫn còn cần tuyển 3 người nhưng chưa thể gửi thêm Offer. Việc gia hạn cần đúng thẩm quyền. Các cam kết đã gửi vẫn được theo dõi.

## Khi hồ sơ thay đổi

| Sự kiện | Ảnh hưởng đến số lượng |
| --- | --- |
| Sàng lọc, phỏng vấn, soạn hoặc duyệt Offer nhưng chưa gửi | Chưa trừ vào số Offer có thể gửi thêm. Ngân sách dự kiến vẫn được theo dõi riêng. |
| TA gửi Offer | Kiểm tra lại số lượng khi ghi. Nếu chỉ còn được gửi thêm một Offer và hai TA cùng gửi, chỉ một lần gửi được ghi nhận. |
| Ứng viên nhận lời | Chuyển từ Sent sang Accepted. Số có thể gửi thêm giữ nguyên, kể cả khi đang chờ kiểm tra lý lịch. |
| Chuyển sang Hired | Tăng số đã bố trí và giảm số Offer đang tính cùng lúc. Không trừ hai lần cho cùng một người. |
| Ứng viên từ chối hoặc Offer hết hạn trước khi nhận lời | Loại Offer khỏi số đang tính. Kiểm tra lại hạn duyệt và nguồn tuyển trước khi gửi tiếp. |
| Ứng viên rút sau khi nhận lời | Ghi lý do và đối soát nghĩa vụ trước khi cập nhật. Không tự động gửi Offer cho ứng viên dự phòng. |
| Điều chuyển nội bộ | Đề xuất và đánh giá chưa làm tăng số đã bố trí. Khi phân bổ chính thức, cập nhật số người cho Job và giữ nguyên các cam kết tuyển ngoài còn hiệu lực. |

## Ai quyết định

HM xác nhận nhu cầu và kết luận chuyên môn. Nếu số được duyệt thấp hơn mức tối thiểu, chờ HM xác nhận trước khi mở tuyển. TA Manager trình phương án và Offer. CPO duyệt trong thẩm quyền, trình CEO khi ngoài dự toán, vượt quyền hoặc GM hay DM dưới mục tiêu. CEO quyết định ngoại lệ và phân xử tranh chấp điều chuyển chưa giải quyết được.
