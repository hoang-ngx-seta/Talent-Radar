# Nhận việc và Joined

[15 quyết định PO ngày 29/12/2026](../PO-V28-2026-12-29.md) được ưu tiên khi có khác biệt về Hiring và phạm vi sản phẩm.

[Danh sách 8 nhóm](README.md) · [V28](../Recruitment-V28.md) · [Quyết định PO](../V28-discussion.md) · [UAT](../../15-uat.md)

Đã review nghiệp vụ cả 3 bản nháp. Các liên kết Jira dưới đây dùng để đối chiếu phạm vi.

## JN1

**Xác nhận Joined theo loại yêu cầu**

V28 bước 16 · Epic đề xuất [TR-14](https://seta-talentradar.atlassian.net/browse/TR-14) · Phụ thuộc [OF5](OF.md#of5), [HC3](HC.md#hc3)

Bên tiếp nhận cần ghi ngày đi làm thực tế để đối chiếu HC.

**Quy tắc và phân quyền**

Có dự án do HM xác nhận, chưa có dự án do Recruiter xác nhận. Ghi nhận cả người điều chuyển đã bắt đầu làm việc.

**PO chốt phương án B.** Cho phép nhập ngày đi làm thực tế trong quá khứ, chặn ngày tương lai. Lưu riêng ngày đi làm, người xác nhận và thời điểm xác nhận. Chỉ khi xác nhận Joined thành công mới cập nhật HC và ghi KPI theo nguồn (Successful Hire cho tuyển ngoài hoặc Internal Placement cho điều chuyển nội bộ) một lần vào kỳ của ngày đi làm thực tế. Xem [UAT JN1a–JN1d](../../15-uat.md).

**Tiêu chí nghiệm thu**

1. Xác nhận một lần → giảm một cam kết, tăng một thực nhận. Ghi lặp không đổi số liệu và không tự đóng yêu cầu.
2. Đến ngày dự kiến hoặc mới nhận lời → chưa Joined. Người không có quyền không thể xác nhận.
3. Đi làm 30/11, xác nhận 05/12 → ghi KPI tháng 11, lưu người và thời điểm xác nhận tháng 12. Chặn ngày tương lai trước khi thay đổi HC hoặc KPI.

**Đối chiếu Jira** · [TR-59](https://seta-talentradar.atlassian.net/browse/TR-59), [TR-58](https://seta-talentradar.atlassian.net/browse/TR-58)

Thay quyền HR của TR-59, giữ kiểm tra lặp và ngày thực tế.

## JN2

**Bàn giao người đã Joined vào WorkVerity theo đúng nguồn**

V28 bước 16 · Epic đề xuất [TR-14](https://seta-talentradar.atlassian.net/browse/TR-14) · Phụ thuộc [JN1](JN.md#jn1)

Bên tiếp nhận cần người đã đi làm xuất hiện đúng nguồn, kể cả chưa có dự án.

**Quy tắc và phân quyền**

WorkVerity giữ hồ sơ nhân viên gốc. HR trong JN2 là người xác minh bên WorkVerity. Hiring lưu liên kết và trạng thái bàn giao theo TR-59. Chưa có dự án → vào nguồn nội bộ. Điều chuyển dùng nhân sự hiện có.

**PO chốt phương án B.** Khi nghi trùng nhân sự, vẫn ghi nhận Joined và cập nhật HC, KPI theo JN1. Tạm dừng tạo mới hoặc liên kết hồ sơ nhân viên tại WorkVerity cho đến khi HR xác minh. Nếu cùng người, liên kết hồ sơ hiện có. Nếu khác người, tiếp tục quy trình bàn giao theo nguồn. Không tính lại HC hoặc KPI khi hoàn tất bàn giao. Xem [UAT JN2a–JN2d](../../15-uat.md).

**Tiêu chí nghiệm thu**

1. Joined không có dự án → một hồ sơ trong nguồn nội bộ. Hủy phần nhu cầu còn lại không xóa người đã đi làm.
2. Nhận lại cùng xác nhận → không sinh thêm hồ sơ. Khi nghi trùng, chỉ HR xác minh. Trong lúc chờ, giữ Joined và không tự liên kết theo email hoặc số điện thoại.
3. Sau xác minh, bàn giao đúng một lần vào dự án hoặc nguồn nội bộ. Xử lý lặp không tạo thêm hồ sơ, không cộng lại HC hoặc KPI.

**Đối chiếu Jira** · [TR-59](https://seta-talentradar.atlassian.net/browse/TR-59), [TR-58](https://seta-talentradar.atlassian.net/browse/TR-58)

Chỉ bổ sung định tuyến và kiểm tra giữ hồ sơ. Bỏ phần tạo Employee và checklist đã có. Nếu đã định tuyến đúng, chỉ chạy hồi quy.

## JN3

**Xác minh rút hoặc vắng mặt trước khi trả chỗ**

V28 bước 24 · Epic đề xuất [TR-14](https://seta-talentradar.atlassian.net/browse/TR-14) · Phụ thuộc [OF5](OF.md#of5), [HC2](HC.md#hc2)

Recruiter cần kiểm tra nghĩa vụ sau khi ứng viên nhận lời rồi rút hoặc không đến.

**Quy tắc và phân quyền**

Recruiter xác minh, lưu bằng chứng và xử lý nghĩa vụ. Chỉ trả chỗ sau khi TAM xác nhận hoàn tất. TAM đối chiếu nhu cầu còn thiếu.

**PO chốt phương án B.** Nếu ứng viên vắng mặt và xin lùi ngày đi làm, Recruiter ghi ngày cũ, ngày đề nghị và lý do để TAM duyệt. Giữ nguyên một cam kết trong lúc chờ. Khi TAM duyệt, cập nhật ngày dự kiến và tính lại lịch nhắc theo ngày mới. Nếu TAM từ chối, Recruiter tiếp tục xác minh và xử lý nghĩa vụ trước khi trả chỗ. Việc dời lịch không tạo Joined hoặc Successful Hire. Xem [UAT JN3a–JN3d](../../15-uat.md).

**Tiêu chí nghiệm thu**

1. Báo vắng → cam kết vẫn còn. Recruiter xác minh không nhận việc, xử lý nghĩa vụ và được TAM xác nhận → trả đúng một chỗ. Không ghi Successful Hire.
2. Không tự mở lại đơn khác. Nếu chờ hủy → tiếp tục xử lý hủy và không gửi thêm Offer.
3. Chỉ đổi ngày và lịch nhắc sau khi TAM duyệt. Giữ lịch sử ngày cũ, ngày mới và lý do. Từ chối dời lịch không tự trả chỗ.

**Đối chiếu Jira** · [TR-60](https://seta-talentradar.atlassian.net/browse/TR-60), [TR-57](https://seta-talentradar.atlassian.net/browse/TR-57)

TR-60 tính lại ngay khi ghi vắng. Thêm bước xác minh và nhánh chờ hủy.
