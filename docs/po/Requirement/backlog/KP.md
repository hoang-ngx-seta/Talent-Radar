# KPI và báo cáo

[15 quyết định PO ngày 29/12/2026](../PO-V28-2026-12-29.md) được ưu tiên khi có khác biệt về Hiring và phạm vi sản phẩm.

[Danh sách 8 nhóm](README.md) · [V28](../Recruitment-V28.md) · [Quyết định PO](../V28-discussion.md) · [UAT](../../15-uat.md)

Đã review nghiệp vụ cả 3 bản nháp. Các liên kết Jira dưới đây dùng để đối chiếu phạm vi.

## KP1

**Ghi nhận người tìm nguồn độc lập với người nhập**

V28 bước 07–08 · Epic đề xuất [TR-11](https://seta-talentradar.atlassian.net/browse/TR-11) · Phụ thuộc [CA2](CA.md#ca2), [CA3](CA.md#ca3)

TAM cần phân biệt nguồn, người tìm và người xử lý đơn.

**Quy tắc và phân quyền**

Ghi Sourcing cho người tìm. Lưu riêng người tạo hồ sơ, nguồn ban đầu và từng người phụ trách.

**PO chốt phương án B.** Khi ghi sai người tìm nguồn, Recruiter đề nghị sửa kèm lý do. Chỉ khi TAM duyệt, hệ thống trừ 1 Sourcing của người cũ và cộng 1 cho người mới trong kỳ ghi nhận ban đầu. Mỗi đề nghị được duyệt chỉ điều chỉnh một lần. Lưu người cũ, người mới, lý do và người duyệt. Giữ nguyên Successful Hire và lịch sử người nhập hồ sơ. Xem [UAT KP1a–KP1d](../../15-uat.md).

**Tiêu chí nghiệm thu**

1. A tìm, B nhập và bổ sung CV → A có một Sourcing, B không được tính chỉ vì nhập. Hai đơn vẫn một ứng viên.
2. Chuyển đơn hoặc tải lại CV không cộng thêm Sourcing cho cùng hồ sơ.
3. Thiếu lý do → không cho gửi đề nghị. Chờ duyệt hoặc bị từ chối → giữ nguyên người tìm nguồn và KPI. Duyệt ở kỳ sau → chỉ điều chỉnh kỳ gốc, tổng Sourcing toàn công ty không đổi.

**Đối chiếu Jira** · [TR-26](https://seta-talentradar.atlassian.net/browse/TR-26), [TR-35](https://seta-talentradar.atlassian.net/browse/TR-35), [TR-52](https://seta-talentradar.atlassian.net/browse/TR-52)

Dùng sự kiện KPI và báo cáo nguồn cũ, thêm phân biệt đóng góp.

## KP2

**Ghi nhận Successful Hire hoặc Internal Placement khi Joined**

V28 bước 15–16, 24 · Epic đề xuất [TR-11](https://seta-talentradar.atlassian.net/browse/TR-11) · Phụ thuộc [KP1](KP.md#kp1), [JN1](JN.md#jn1), [JN3](JN.md#jn3)

TAM cần ghi công đúng Recruiter khi ứng viên đi làm.

**Quy tắc và phân quyền**

Tách Offer Accepted, Successful Hire và Passed Probation. Chốt Recruiter phụ trách đơn khi xác nhận Joined. Giữ riêng Sourcing.

**PO chốt phương án B.** Khi xác nhận Joined, mỗi lượt nhận việc tăng HC thực nhận đúng một lần. Tuyển ngoài ghi 1 Successful Hire, điều chuyển nội bộ ghi 1 Internal Placement. Không ghi cả hai KPI cho cùng lượt nhận việc. Xem [UAT KP2a–KP2d](../../15-uat.md).

**Tiêu chí nghiệm thu**

1. A tìm, B phụ trách khi Joined → A có một Sourcing, B có một Successful Hire. Công ty tính một người. Ghi lặp hoặc đạt thử việc không tăng lại.
2. Nhận lời rồi không đến → Accepted 1, Successful Hire 0. Không suy ra đạt thử việc từ Joined.
3. Điều chuyển đã xác nhận nhưng chưa bắt đầu chỉ giữ chỗ. Khi Joined, chuyển một cam kết thành một thực nhận và ghi một Internal Placement. Gửi lặp không tăng HC hoặc KPI.

**Đối chiếu Jira** · [TR-26](https://seta-talentradar.atlassian.net/browse/TR-26), [TR-50](https://seta-talentradar.atlassian.net/browse/TR-50), [TR-52](https://seta-talentradar.atlassian.net/browse/TR-52), [TR-59](https://seta-talentradar.atlassian.net/browse/TR-59)

Giữ tỷ lệ Accepted cũ. Bổ sung các mốc độc lập. Cần nguồn kết quả thử việc từ WorkVerity, chờ IT xác nhận.

## KP3

**Báo cáo hoàn thành, dừng một phần và hủy toàn bộ**

V28 bước 17–18, 22 · Epic đề xuất [TR-11](https://seta-talentradar.atlassian.net/browse/TR-11) · Phụ thuộc [HC4](HC.md#hc4), [RQ5](RQ.md#rq5)

TAM cần biết bao nhiêu người thực nhận khi kết thúc yêu cầu.

**Quy tắc và phân quyền**

Dùng HC2 và lưu số thực nhận theo Job. Phân biệt Closed S10, Cancelled S11 có người đi làm và S11 chưa nhận ai.

**PO chốt phương án B.** Hiển thị song song tỷ lệ theo kế hoạch gốc (Joined / HC gốc) và theo nhu cầu còn hiệu lực (Joined / HC còn hiệu lực). Giữ nguyên HC gốc và KPI đã ghi nhận. Tách số vị trí đã hủy khỏi số còn cần tuyển. Chỉ trừ phần hủy khi việc hủy hoàn tất, không trừ khi còn Pending Cancellation. Tỷ lệ theo nhu cầu còn hiệu lực đạt 100% không làm S11 chuyển thành S10. Xem [UAT KP3a–KP3d](../../15-uat.md).

**Tiêu chí nghiệm thu**

1. HC 5, hủy sau khi nhận 3 → hiển thị dừng ở 3/5. Hủy khi chưa nhận ai → hủy toàn bộ. Đủ 5 và TAM đóng → hoàn thành.
2. Pending Cancellation chưa tính là đã hủy. Không cộng cam kết vào số thực nhận.
3. Khi dừng ở 3/5, hiển thị 60% theo kế hoạch gốc và 100% theo nhu cầu còn hiệu lực (3/3), đã hủy 2, còn cần tuyển 0. Nếu HC còn hiệu lực bằng 0, đề xuất hiển thị “Không áp dụng” cho tỷ lệ tương ứng.

**Đối chiếu Jira** · [TR-46](https://seta-talentradar.atlassian.net/browse/TR-46), [TR-49](https://seta-talentradar.atlassian.net/browse/TR-49), [TR-50](https://seta-talentradar.atlassian.net/browse/TR-50)

Bổ sung phân loại đầu ra cho báo cáo hiện hữu, không xây lại dashboard.
