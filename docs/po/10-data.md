# 10. Thuật ngữ và trường dữ liệu

[15 quyết định PO ngày 29/12/2026](Requirement/PO-V28-2026-12-29.md) được ưu tiên khi có khác biệt về Hiring và phạm vi sản phẩm.

[21. Từ điển trường JD, CV, đơn ứng tuyển và Offer](21-recruitment-fields.md)

[Số người còn cần tuyển và số Offer có thể gửi thêm](recruitment-headcount.md)

[Quyết định PO 01.1–09.4 và ca kiểm thử](18-recruitment.md) được ưu tiên nếu có khác biệt.

[Quyết định C01–C15 ngày 22/12/2026](16-quyet-dinh.md) được ưu tiên khi có khác biệt.

| Đối tượng | Khóa và trường cần giữ | Quy ước |
|---|---|---|
| Tổ chức | tenant_id, legal_entity_id, office_id | Mỗi doanh nghiệp có vùng dữ liệu riêng (tenant). Pháp nhân chịu trách nhiệm chi phí có thể khác đơn vị hưởng doanh thu |
| Demand | demand_id, version, reason, hiring_type, required_date, min_count, requested_count | Hình thức tuyển mới hoặc thay thế. Nếu hồ sơ cũ thiếu thông tin, ghi “Chưa phân loại” |
| Project | project_id, client_id, contract_status, billing_model | Chưa rõ, chưa ký, đã ký, mất hợp đồng, không áp dụng có căn cứ |
| Nhóm điều kiện duyệt | demand_id, group_id, approval_id, quantity, valid_until, source | Gộp số người cùng nguồn, hạn và điều kiện tài chính trong một Job. Tổng số người của các nhóm phải khớp quyết định duyệt |
| Person | person_id, tenant_id, tên, liên hệ, lựa chọn liên hệ, người tạo hồ sơ ứng viên, người tìm nguồn, nguồn ban đầu | Giữ người tạo và nguồn ban đầu khi thêm đơn mới. Mã ổn định trong tenant. Email và điện thoại là tín hiệu nhận diện |
| CV | cv_id, person_id, version, source, received_at | Tách bản gốc, dữ liệu trích xuất và bản gửi khách hàng |
| Application | application_id, person_id, demand_id, owner_id, source | Nhiều đơn độc lập. Giữ nguồn đầu và nguồn chuyển đổi |
| Lịch sử bàn giao đơn | Mã đơn, Recruiter cũ và mới, người đề nghị nếu có, TAM quyết định, kết quả, thời điểm quyết định và thời điểm bàn giao nếu có | Giữ các lần xử lý trước, người tìm nguồn và nguồn ban đầu. Phân biệt đề nghị bị từ chối với bàn giao có hiệu lực. |
| Assessment | assessment_id, skill_id, level, evidence, assessor_id, assessed_at, valid_until | Mức L1–L5, mô tả trong JD và bằng chứng. Ghi riêng tự khai, AI suy luận và người xác minh |
| Offer | offer_id, version, application_id, group_id, valid_until, approval_id | Ứng viên chỉ có thể nhận lời trên bản còn hiệu lực. Lưu loại chi phí, kỳ và nguyên tệ cho từng khoản |
| Budget | group_id, event_id, amount, currency, period, policy_version | Tách định kỳ và một lần. Sự kiện điều chỉnh tham chiếu bản trước |
| Employment | employment_id, person_id, expected_start, actual_start, probation_end | WorkVerity quản lý bản gốc. Hiring liên kết sau Joined theo JN2, giữ lịch sử tái tuyển |
| Assignment | assignment_id, project_id, start, end, allocation_pct, billing_pct, billing_start | So sánh tỷ lệ phân bổ, giờ làm thực tế và tỷ lệ tính phí trong cùng kỳ |
| Actual | reference_id, revision, period, regular_hours, ot_hours, total_cost | Mỗi lần sửa tạo bản mới. Tổng chi phí đã gồm giờ làm thêm (OT) thì không cộng lại |
| Market sample | provider, survey_date, job, level, city, currency, basis, sample_size, p25, p50, p75 | Ghi điều kiện cấp phép và duyệt dữ liệu trước khi công bố |

## Quy ước

| Dữ liệu | Cách lưu |
| --- | --- |
| Tiền | Tiền gốc, mã tiền, tỷ giá, ngày và nguồn quy đổi |
| Thời gian | Múi giờ sự kiện và ngày nghiệp vụ địa phương |
| Thiếu dữ liệu | Ghi chưa rõ, không quy về 0 |
| Thông tin nhạy cảm | Áp dụng quyền trên cả lịch sử và báo cáo |

[Công thức DM, GM và KPI](11-metrics.md)
