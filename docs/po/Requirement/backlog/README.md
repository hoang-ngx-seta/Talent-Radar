# Recruitment V28 · Đã review nghiệp vụ 34/34 bản nháp

[15 quyết định PO ngày 29/12/2026](../PO-V28-2026-12-29.md) được ưu tiên khi có khác biệt về Hiring và phạm vi sản phẩm.

Ngày 29/12/2026. [Luồng gốc](../Recruitment-V28.md) · [Quyết định PO](../V28-discussion.md) · [Ca UAT](../../15-uat.md) · [Kế hoạch R1](https://seta-talentradar.atlassian.net/browse/TR-259)

Các mã dưới đây chỉ dùng trong repo. Tám mục A–H cũ là nhóm yêu cầu gốc. Bảng này thay thế cách chia ticket cũ. Epic và phụ thuộc là đề xuất. Chưa tạo Jira, chưa gán người, hạn hoặc ưu tiên.

| Duyệt | Nhóm | Số bản | Mục gốc | Điểm cần kiểm tra |
| --- | --- | ---: | --- | --- |
| Đã review nghiệp vụ | [Yêu cầu tuyển dụng](RQ.md) | 5 | A, H | Quyền tạo, hai tuyến duyệt, khóa và hủy |
| Đã review nghiệp vụ | [Chỉ tiêu và điều chuyển nội bộ](HC.md) | 4 | A, B | Cùng một chỗ chỉ tính một lần |
| Đã review nghiệp vụ | [Hồ sơ ứng viên](CA.md) | 6 | C | Quyền theo đơn, lịch sử và Blacklist |
| Đã review nghiệp vụ | [Ứng tuyển và phỏng vấn](AP.md) | 5 | C | Phạm vi dùng lại kết quả phỏng vấn |
| Đã review nghiệp vụ | [Quản lý Offer](OF.md) | 5 | D, E | Ngân sách, phiên bản, gửi đồng thời |
| Đã review nghiệp vụ | [Nhận việc và Joined](JN.md) | 3 | F, G | Người xác nhận và xử lý vắng mặt |
| Đã review nghiệp vụ | [Thông báo và nhắc việc](NT.md) | 3 | C, E, F | Lịch công ty và quyền trên từng kênh |
| Đã review nghiệp vụ | [KPI và báo cáo](KP.md) | 3 | B, C, F, H | Ghi công khi Joined, tách hủy khỏi hoàn thành |

## Cách rà trùng

Đã quét tiêu đề và trạng thái 172 mục trong dự án TR và đọc mô tả 37 mục liên quan. Bảng dưới liệt kê 32 ticket được dẫn trực tiếp. Done là trạng thái trên Jira. Chưa xác minh bản chạy hoặc nghiệm thu. Chỉ tạo việc cho phần khác biệt đã nêu sau khi PO duyệt. Nếu hành vi đã đủ thì chỉ giữ ca kiểm thử, đặc biệt [JN2](JN.md#jn2).

- [CA2](CA.md#ca2) và [AP1](AP.md#ap1) dùng chung cơ chế nhiều đơn. CA2 kiểm soát người sửa, AP1 kiểm soát trạng thái.
- [HC2](HC.md#hc2) chịu trách nhiệm tính số chỗ. [OF3](OF.md#of3) kiểm tra tại thời điểm gửi. [KP3](KP.md#kp3) dùng kết quả để báo cáo.
- [NT3](NT.md#nt3) đề xuất đặt dưới dashboard TR-11 vì thông báo nội bộ dùng Việc của tôi. [KP2](KP.md#kp2) cần xác nhận nguồn dữ liệu thử việc từ WorkVerity.

## Ticket Jira liên quan

| Jira | Trạng thái | Tiêu đề | Bản nháp |
| --- | --- | --- | --- |
| [TR-22](https://seta-talentradar.atlassian.net/browse/TR-22) | Done | Vai trò & ma trận phân quyền 4 vai trò (Super Admin, Recruiter, Hiring Manager + cờ AM, Member) | [OF1](OF.md#of1) |
| [TR-25](https://seta-talentradar.atlassian.net/browse/TR-25) | Done | Audit log | [CA3](CA.md#ca3), [CA6](CA.md#ca6) |
| [TR-26](https://seta-talentradar.atlassian.net/browse/TR-26) | Done | Event log cho KPI | [KP1](KP.md#kp1), [KP2](KP.md#kp2) |
| [TR-28](https://seta-talentradar.atlassian.net/browse/TR-28) | Done | Thông báo theo phạm vi quyền | [NT1](NT.md#nt1), [NT3](NT.md#nt3) |
| [TR-33](https://seta-talentradar.atlassian.net/browse/TR-33) | Done | Chống trùng ứng viên theo email/SĐT chuẩn hóa | [CA1](CA.md#ca1) |
| [TR-34](https://seta-talentradar.atlassian.net/browse/TR-34) | Done | Gộp hồ sơ trùng | [CA1](CA.md#ca1) |
| [TR-35](https://seta-talentradar.atlassian.net/browse/TR-35) | Done | Trường mới trên Candidate: Recruiter phụ trách, Khu vực/Tỉnh thành | [CA2](CA.md#ca2), [CA3](CA.md#ca3), [KP1](KP.md#kp1) |
| [TR-37](https://seta-talentradar.atlassian.net/browse/TR-37) | Done | Danh mục mới: lý do Fail/Cancel, từ chối offer, Blacklist, checklist onboarding, chỉ tiêu tháng | [CA5](CA.md#ca5) |
| [TR-44](https://seta-talentradar.atlassian.net/browse/TR-44) | Done | Hiring Manager/AM tạo yêu cầu tuyển dụng | [RQ1](RQ.md#rq1) |
| [TR-45](https://seta-talentradar.atlassian.net/browse/TR-45) | Done | Duyệt / từ chối yêu cầu và gán Recruiter phụ trách | [RQ2](RQ.md#rq2), [RQ3](RQ.md#rq3), [HC1](HC.md#hc1), [HC3](HC.md#hc3), [OF2](OF.md#of2) |
| [TR-46](https://seta-talentradar.atlassian.net/browse/TR-46) | Done | Vòng đời kế hoạch tự động (NEW/RECRUITING/SUCCESS/INCOMPLETE/DONE/CLOSE) | [RQ4](RQ.md#rq4), [HC1](HC.md#hc1), [HC2](HC.md#hc2), [HC3](HC.md#hc3), [HC4](HC.md#hc4), [OF3](OF.md#of3), [KP3](KP.md#kp3) |
| [TR-47](https://seta-talentradar.atlassian.net/browse/TR-47) | Done | Gia hạn, đóng kế hoạch & lịch sử trạng thái | [RQ3](RQ.md#rq3), [RQ4](RQ.md#rq4), [RQ5](RQ.md#rq5), [HC4](HC.md#hc4) |
| [TR-48](https://seta-talentradar.atlassian.net/browse/TR-48) | Done | Cảnh báo kế hoạch sắp hết hạn | [NT2](NT.md#nt2) |
| [TR-49](https://seta-talentradar.atlassian.net/browse/TR-49) | Done | Trang Tổng quan vận hành & danh sách Overdue | [NT1](NT.md#nt1), [NT2](NT.md#nt2), [KP3](KP.md#kp3) |
| [TR-50](https://seta-talentradar.atlassian.net/browse/TR-50) | Done | Chỉ số báo cáo & sửa công thức | [HC2](HC.md#hc2), [KP2](KP.md#kp2), [KP3](KP.md#kp3) |
| [TR-52](https://seta-talentradar.atlassian.net/browse/TR-52) | Done | Báo cáo theo Recruiter phụ trách | [KP1](KP.md#kp1), [KP2](KP.md#kp2) |
| [TR-55](https://seta-talentradar.atlassian.net/browse/TR-55) | Done | Tạo Offer & duyệt 1 cấp bởi HRM | [AP5](AP.md#ap5), [OF1](OF.md#of1), [OF2](OF.md#of2), [OF3](OF.md#of3) |
| [TR-56](https://seta-talentradar.atlassian.net/browse/TR-56) | Done | Đàm phán offer nhiều vòng | [OF4](OF.md#of4) |
| [TR-57](https://seta-talentradar.atlassian.net/browse/TR-57) | Done | Đồng bộ kết quả Offer với Application | [OF3](OF.md#of3), [OF5](OF.md#of5), [JN3](JN.md#jn3) |
| [TR-58](https://seta-talentradar.atlassian.net/browse/TR-58) | Done | Onboarding tự sinh & checklist HR/IT/Admin/Project | [OF5](OF.md#of5), [JN1](JN.md#jn1), [JN2](JN.md#jn2) |
| [TR-59](https://seta-talentradar.atlassian.net/browse/TR-59) | Done | Xác nhận JOINED tạo hồ sơ nhân sự (idempotent) | [JN1](JN.md#jn1), [JN2](JN.md#jn2), [KP2](KP.md#kp2) |
| [TR-60](https://seta-talentradar.atlassian.net/browse/TR-60) | Done | Ứng viên không đến nhận việc | [RQ5](RQ.md#rq5), [JN3](JN.md#jn3) |
| [TR-61](https://seta-talentradar.atlassian.net/browse/TR-61) | Done | Pipeline Kanban & luồng trạng thái Application | [CA2](CA.md#ca2), [AP1](AP.md#ap1), [AP5](AP.md#ap5), [OF1](OF.md#of1) |
| [TR-62](https://seta-talentradar.atlassian.net/browse/TR-62) | Done | Candidate 360 (5 khu vực) & Comment riêng tư | [CA1](CA.md#ca1), [AP1](AP.md#ap1) |
| [TR-63](https://seta-talentradar.atlassian.net/browse/TR-63) | Done | Tạo buổi phỏng vấn/test, nhiều interviewer, bộ lọc & xuất Excel | [AP2](AP.md#ap2) |
| [TR-64](https://seta-talentradar.atlassian.net/browse/TR-64) | Done | Scorecard 7 tiêu chí theo từng interviewer | [AP3](AP.md#ap3), [AP4](AP.md#ap4) |
| [TR-65](https://seta-talentradar.atlassian.net/browse/TR-65) | Done | Calendar phỏng vấn & cảnh báo trùng | [AP2](AP.md#ap2), [AP3](AP.md#ap3) |
| [TR-69](https://seta-talentradar.atlassian.net/browse/TR-69) | Done | Email template & gửi email từ hồ sơ ứng viên | [NT3](NT.md#nt3) |
| [TR-73](https://seta-talentradar.atlassian.net/browse/TR-73) | Done | Talent Pool: TA chuyển ứng viên không trúng vì lý do khách quan vào pool để theo dõi (bản demo 14/12) | [CA4](CA.md#ca4) |
| [TR-74](https://seta-talentradar.atlassian.net/browse/TR-74) | Done | Blacklist: thêm, gỡ & cảnh báo trùng | [CA5](CA.md#ca5), [CA6](CA.md#ca6) |
| [TR-168](https://seta-talentradar.atlassian.net/browse/TR-168) | Done | UI demo · Tổng quan: Bản tin theo vai trò + Dashboard báo cáo chia tab – dữ liệu minh họa, demo CEO 27/11 | [NT1](NT.md#nt1) |
| [TR-177](https://seta-talentradar.atlassian.net/browse/TR-177) | Done | CR: Yêu cầu tuyển dụng – tải tệp JD và AI đọc JD điền sẵn form | [RQ1](RQ.md#rq1) |
