# Ứng tuyển và phỏng vấn

[15 quyết định PO ngày 29/12/2026](../PO-V28-2026-12-29.md) được ưu tiên khi có khác biệt về Hiring và phạm vi sản phẩm.

[Danh sách 8 nhóm](README.md) · [V28](../Recruitment-V28.md) · [Quyết định PO](../V28-discussion.md) · [UAT](../../15-uat.md)

Đã review nghiệp vụ AP1–AP5. Chưa tạo Jira, chưa chạy UAT. Các liên kết Jira dưới đây dùng để đối chiếu phạm vi.

## AP1

**Sơ tuyển trước khi chọn Job**

V28 bước 08–09 · Epic đề xuất [TR-15](https://seta-talentradar.atlassian.net/browse/TR-15) · Phụ thuộc [CA2](CA.md#ca2), [HC1](HC.md#hc1)

Recruiter cần đánh giá CV, lương mong muốn và ngày có thể bắt đầu trước khi có vị trí.

**Quy tắc và phân quyền**

Theo [đặc tả Application](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3638540), A01 và A02 có thể chưa gắn Job hoặc có nhiều liên kết. Chỉ gắn Job S09 đang mở và không bị khóa. Recruiter đối chiếu CV, lương mong muốn và ngày nhận việc. Nếu không đạt, ghi lý do và thông báo cho ứng viên.

**PO chốt phương án B.** Khi ứng viên không đạt ở một Job, hệ thống soạn email nêu rõ vị trí đó. Recruiter phụ trách kiểm tra nội dung và xác nhận gửi. Ghi kết quả không tự gửi email. Các đơn khác giữ nguyên trạng thái, lịch và kết quả. Kiểm tra theo [UAT AP1a–AP1c](../../15-uat.md).

**Tiêu chí nghiệm thu**

1. Gắn A và B → theo dõi điểm và bước riêng. Loại ở A có lý do, B giữ nguyên.
2. Job bị khóa hoặc đã có đơn đang xử lý cho cùng Job → không gắn trùng.

**Đối chiếu Jira** · [TR-61](https://seta-talentradar.atlassian.net/browse/TR-61), [TR-62](https://seta-talentradar.atlassian.net/browse/TR-62)

Giữ pipeline độc lập đã có, tập trung vào giai đoạn chưa chọn Job và điều kiện gắn.

## AP2

**Phỏng vấn song song khi có Offer khác**

V28 bước 09 · Epic đề xuất [TR-16](https://seta-talentradar.atlassian.net/browse/TR-16) · Phụ thuộc [AP1](AP.md#ap1)

Recruiter cần duy trì lịch ở B khi chờ ứng viên phản hồi Offer A.

**Quy tắc và phân quyền**

Theo [đặc tả Interview](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3605345), Recruiter chọn vòng và người phỏng vấn, gửi lịch để ứng viên xác nhận. Mỗi vòng có lịch và kết quả riêng. Buổi đã diễn ra nhưng chưa có kết luận thì đơn vẫn ở A02. Nếu ứng viên vắng mặt, Recruiter xác minh rồi hẹn lại hoặc hủy lịch kèm lý do. Hủy lịch không loại ứng viên.

**PO chốt phương án B.** Khi đặt hoặc đổi lịch, kiểm tra cả các Job khác. Chặn nếu ứng viên hoặc phòng họp đã được đặt trùng giờ, kể cả khi chỉ trùng một phần. Nếu chỉ trùng người phỏng vấn, cảnh báo và cho Recruiter tiếp tục sau khi nhập lý do ngoại lệ. Hiển thị khung giờ trống thay thế.

**Tiêu chí nghiệm thu**

1. Offer A còn hiệu lực → đặt lịch và lưu kết quả B được. Khi A được nhận lời → OF5 đóng B và giữ kết quả.
2. Job B đang khóa → không tạo lịch mới, vẫn ghi kết quả đã có.

**Đối chiếu Jira** · [TR-63](https://seta-talentradar.atlassian.net/browse/TR-63), [TR-65](https://seta-talentradar.atlassian.net/browse/TR-65)

Dùng lịch và cảnh báo của TR-65. Bổ sung kiểm tra liên Job, phân biệt trường hợp chặn với ngoại lệ có lý do và gợi ý giờ trống. Xem [UAT AP2a–AP2d](../../15-uat.md).

## AP3

**Cấu hình hạn dùng kết quả theo vòng**

V28 bước 09 · Epic đề xuất [TR-16](https://seta-talentradar.atlassian.net/browse/TR-16) · Phụ thuộc không có trong danh sách

Super Admin cần đặt thời hạn để loại kết quả cũ khỏi đề xuất.

**Quy tắc và phân quyền**

HR Screening và Technical Interview mặc định 90 ngày. English, Japanese và Culture Fit 180 ngày. Customer Interview có hiệu lực mặc định 90 ngày, Super Admin có thể cấu hình. Chỉ dùng lại cho cùng khách hàng, vị trí tương đương và có bằng chứng khách hàng đồng ý. Nếu tiêu chí thay đổi đáng kể, phải phỏng vấn lại.

**Tiêu chí nghiệm thu**

1. Sau 100 ngày, các vòng ngoại ngữ và Culture Fit còn hạn. Đổi riêng kỹ thuật thành 120 ngày → kỹ thuật còn hạn, HR vẫn quá hạn.
2. Khác khách hàng → loại Customer Interview dù vừa đạt. Cùng khách hàng nhưng thiếu bằng chứng đồng ý, quá hạn hoặc tiêu chí thay đổi đáng kể → không công nhận.
3. Đủ điều kiện → lưu bằng chứng đồng ý và chuyển HM Job đích xét công nhận theo AP4. Kiểm tra [UAT AP3a–AP3d](../../15-uat.md).

**Đối chiếu Jira** · [TR-64](https://seta-talentradar.atlassian.net/browse/TR-64), [TR-65](https://seta-talentradar.atlassian.net/browse/TR-65)

Tận dụng kết quả scorecard, không thay thang điểm.

## AP4

**Công nhận từng vòng phỏng vấn theo loại nhu cầu**

V28 bước 09 · Epic đề xuất [TR-16](https://seta-talentradar.atlassian.net/browse/TR-16) · Phụ thuộc [AP2](AP.md#ap2), [AP3](AP.md#ap3)

Người phụ trách chuyên môn của Job đích cần chọn vòng có thể dùng lại để tránh phỏng vấn trùng.

**Quy tắc và phân quyền**

Chỉ đề xuất vòng phù hợp đã đạt và còn hạn. HM quyết định từng vòng ở Job có dự án. Với Customer Interview, kiểm tra điều kiện AP3 trước khi cho phép công nhận.

**PO chốt phương án B.** Với Job chưa có dự án, CPO hoặc người được CPO chỉ định phụ trách chuyên môn cho Job đó quyết định từng vòng. TAM và Recruiter được đề xuất, không mặc nhiên có quyền công nhận. Xem [UAT AP4a–AP4c](../../15-uat.md).

**Tiêu chí nghiệm thu**

1. A đạt kỹ thuật, B cần kỹ thuật và tiếng Anh → sau khi HM B đồng ý chỉ còn vòng tiếng Anh.
2. Từ chối dùng lại → vẫn phỏng vấn vòng đó, không loại ứng viên hoặc sửa kết quả nguồn.

**Đối chiếu Jira** · [TR-64](https://seta-talentradar.atlassian.net/browse/TR-64)

Thêm quyết định của người có thẩm quyền trên kết quả có sẵn, không tạo scorecard mới chỉ để sao chép.

## AP5

**Chọn đúng một Job trước khi lập Offer**

V28 bước 10–11 · Epic đề xuất [TR-15](https://seta-talentradar.atlassian.net/browse/TR-15) · Phụ thuộc [AP1](AP.md#ap1), [AP4](AP.md#ap4)

Bên tuyển cần chốt vị trí và quyết định tuyển theo loại nhu cầu.

**Quy tắc và phân quyền**

HM quyết định khi có dự án. Không có dự án thì CPO hoặc người được chỉ định quyết định. Có thể hẹn lại hoặc yêu cầu thêm vòng. Công nhận một vòng không tự tạo quyết định tuyển. Kiểm tra đủ vòng bắt buộc của Job được chọn trước khi lập Offer.

**PO chốt phương án B.** Khi nhiều Job cùng quyết định tuyển một ứng viên, TAM chọn một Job để lập Offer và ghi lý do sau khi đối chiếu nguyện vọng ứng viên, ưu tiên dự án, mức độ phù hợp và ngân sách. Nếu các HM không thống nhất, CPO phân xử trước khi lập Offer. Giữ các đơn khác mở cho đến khi ứng viên nhận lời, trừ khi có lý do kết thúc riêng. Xem [UAT AP5a–AP5d](../../15-uat.md).

**Tiêu chí nghiệm thu**

1. Chọn B và có quyết định tuyển B → chỉ B đủ điều kiện sang lập Offer. Giữ kết quả A.
2. Chưa chọn, chọn nhiều hoặc chỉ có quyết định A → chặn Offer B.

**Đối chiếu Jira** · [TR-61](https://seta-talentradar.atlassian.net/browse/TR-61), [TR-55](https://seta-talentradar.atlassian.net/browse/TR-55)

Bổ sung điều kiện vào Offering, dùng lại bước chuyển của TR-61.

## Quy tắc bổ sung ngày 29/12/2026

- TAM đặt trọng số mặc định khi lập kế hoạch. Mỗi Job kế thừa khi mở tuyển. Được chỉnh riêng trọng số trong tiêu chí đã duyệt, lưu phiên bản gắn với kết quả, không cần duyệt lại. Đổi tiêu chí đã duyệt phải qua Request Change.
- Trước nhận lời, từ chối hoặc thu hồi vì không phù hợp thì đóng đơn tại Job đó. Hết hạn thì đóng đơn, có thể đề nghị mở lại đơn. Thu hồi thành công do sai thông tin thì giữ đơn để lập Offer mới. Trả chỗ đúng một lần khi Offer mất hiệu lực. Giữ lịch sử và đơn khác. Xét Job khác dùng đơn riêng. Sau nhận lời áp dụng JN3.
