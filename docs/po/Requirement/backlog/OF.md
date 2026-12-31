# Quản lý Offer

[15 quyết định PO ngày 29/12/2026](../PO-V28-2026-12-29.md) được ưu tiên khi có khác biệt về Hiring và phạm vi sản phẩm.

[Danh sách 8 nhóm](README.md) · [V28](../Recruitment-V28.md) · [Quyết định PO](../V28-discussion.md) · [UAT](../../15-uat.md)

Đã review nghiệp vụ cả 5 bản nháp. Các liên kết Jira dưới đây dùng để đối chiếu phạm vi.

## OF1

**Lập một Offer cho mỗi ứng viên và bảo vệ mức lương**

V28 bước 11 · Epic đề xuất [TR-13](https://seta-talentradar.atlassian.net/browse/TR-13) · Phụ thuộc [AP5](AP.md#ap5)

Recruiter cần lập Offer đúng Job mà không tạo hai cam kết song song.

**Quy tắc và phân quyền**

Recruiter hoặc TAM lập sau AP5. Kiểm tra theo mã người khi lưu. HM chỉ xem lương mong muốn và trạng thái phù hợp ngân sách của Job mình phụ trách.

**Tiêu chí nghiệm thu**

1. TAM đã chọn B. Hai Recruiter cùng lập ở A và B → chỉ B được tạo Offer, kể cả khi thao tác ở A đến trước. HM không thấy số tiền trên hồ sơ, lịch sử, thông báo và bản xuất.
2. Offer khác đang xử lý hoặc thương lượng → chặn lập mới, vẫn cho phỏng vấn theo AP2.

**Đối chiếu Jira** · [TR-55](https://seta-talentradar.atlassian.net/browse/TR-55), [TR-61](https://seta-talentradar.atlassian.net/browse/TR-61), [TR-22](https://seta-talentradar.atlassian.net/browse/TR-22)

Dùng form cũ. Thêm kiểm tra liên Job và quyền theo trường.

**PO chốt phương án B.** Khi đổi Job trước khi trình duyệt, hủy Draft cũ và giữ lịch sử. Không sửa trực tiếp Job trên Draft hoặc tạo hai Draft song song. TAM xác nhận lại Job đích theo AP5. Recruiter hoặc TAM chỉ tạo Draft mới khi Job đích đủ điều kiện, dùng ngân sách, lương và điều kiện duyệt của Job đích. Hủy Draft không đóng đơn ứng tuyển và không làm thay đổi HC cam kết. Xem [UAT OF1a–OF1d](../../15-uat.md).

## OF2

**Duyệt Offer theo hạn mức và loại đầu tư**

V28 bước 11–12, 19 · Epic đề xuất [TR-13](https://seta-talentradar.atlassian.net/browse/TR-13) · Phụ thuộc [OF1](OF.md#of1), [RQ2](RQ.md#rq2)

TAM cần kiểm soát chi phí và trần thương lượng trước khi trình.

**Quy tắc và phân quyền**

Theo [đặc tả Offer](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3507092) và [quyết định 05.1–05.4](../../18-recruitment.md), TAM rà soát chi phí và trần thương lượng. Khi TAM lập, chuyển CPO mà không qua bước TAM tự duyệt. CPO duyệt trong quyền và báo CEO. Dự án theo doanh thu kiểm tra GM, DM. Trọn gói xét toàn dự án. Đầu tư chưa có doanh thu dùng ngân sách và định biên, GM và DM là N/A.

Duyệt theo trần thương lượng, kiểm tra từng khoản và tổng chi phí. Khoản ngoài dự toán phải trình CEO kể cả khi giảm lương để giữ nguyên tổng chi phí. Trước khi gửi, Recruiter hoặc TAM sửa theo quyền. Sau khi gửi, chỉ TAM sửa.

**PO chốt phương án B.** Khi CPO trả Offer cho Recruiter sửa trước khi gửi, hệ thống so sánh bản trình lại với bản CPO đã trả. Nếu chỉ sửa lỗi hành chính, chuyển thẳng CPO xét lại. Nếu thay đổi bất kỳ khoản chi phí, trần thương lượng hoặc điều kiện tuyển dụng nào, chuyển TAM rà lại trước khi trình CPO, kể cả khi đồng thời sửa lỗi hành chính hoặc tổng chi phí không đổi. Recruiter không tự chọn tuyến duyệt. Xem [UAT OF2a–OF2e](../../15-uat.md).

**Tiêu chí nghiệm thu**

1. Đầu tư chưa có doanh thu → dùng ngân sách và định biên. Vượt quyền hoặc ngoài dự toán → trình CEO.
2. Trả sửa phải có lý do và người nhận. Không cho gửi khi còn chờ duyệt.

**Đối chiếu Jira** · [TR-55](https://seta-talentradar.atlassian.net/browse/TR-55), [TR-45](https://seta-talentradar.atlassian.net/browse/TR-45)

Thay duyệt một cấp HRM của TR-55. Không làm lại form.

## OF3

**Kiểm tra điều kiện và giữ chỗ khi gửi**

V28 bước 13 · Epic đề xuất [TR-13](https://seta-talentradar.atlassian.net/browse/TR-13) · Phụ thuộc [OF2](OF.md#of2), [HC2](HC.md#hc2), [RQ4](RQ.md#rq4)

Recruiter cần gửi đúng phiên bản mà không vượt HC khi thao tác đồng thời.

**Quy tắc và phân quyền**

Kiểm tra S09, khóa, hai nguồn, hạn, phiên bản, tài chính và chấp thuận khách hàng nếu cần. Áp dụng O02 cho hợp đồng chính chưa ký khi ngân sách yêu cầu đã duyệt và còn đủ.

**Tiêu chí nghiệm thu**

1. Hai người cùng gửi cho chỗ cuối → một lần thành công. Chỉ ghi cam kết chính thức khi xác nhận gửi thành công. Gửi lại không trừ thêm.
2. Chặn khi hết hạn, thiếu ngân sách, phụ thuộc phụ lục chưa ký hoặc Job khóa. Khi xác nhận gửi thất bại, không giữ chỗ.

**PO chốt phương án B.** Nếu dịch vụ gửi thư chưa trả kết quả, chuyển Offer sang Chờ xác minh và tự động đối soát lần gửi đó. Chặn gửi lại và tạm khóa đúng một chỗ cho cả hai nguồn. Khi xác nhận thành công, chuyển chỗ tạm khóa thành một cam kết. Khi xác nhận thất bại, giải phóng khóa tạm và kiểm tra lại điều kiện trước khi gửi lại. Kết quả lặp không làm thay đổi HC lần thứ hai. Nếu Offer đã có cam kết từ phiên bản trước, không trừ thêm chỗ. Xem [UAT OF3a–OF3d](../../15-uat.md).

**Đối chiếu Jira** · [TR-55](https://seta-talentradar.atlassian.net/browse/TR-55), [TR-46](https://seta-talentradar.atlassian.net/browse/TR-46), [TR-57](https://seta-talentradar.atlassian.net/browse/TR-57)

Bổ sung kiểm tra tại thời điểm ghi nhận gửi, không thay mẫu thư.

## OF4

**Thương lượng theo trần và khóa bản cũ**

V28 bước 14 · Epic đề xuất [TR-13](https://seta-talentradar.atlassian.net/browse/TR-13) · Phụ thuộc [OF3](OF.md#of3)

TAM cần sửa Offer đã gửi mà không để ứng viên nhận lời sai phiên bản.

**Quy tắc và phân quyền**

Chỉ TAM sửa sau gửi. Khi tạo V2, ghi lý do, tạm khóa nhận lời V1 và so sánh từng khoản, từng điều kiện. Trong trần và không đổi điều khoản khác → tự duyệt rồi qua OF3.

**Tiêu chí nghiệm thu**

1. Đổi lương trong trần → bản cũ không nhận lời được. Gửi lại bản mới vẫn chỉ giữ một chỗ.
2. Vượt trần hoặc đổi điều khoản khác → quay về OF2, không tự gửi.

**Đối chiếu Jira** · [TR-56](https://seta-talentradar.atlassian.net/browse/TR-56)

**PO chốt phương án B.** Khi V2 chưa gửi bị từ chối duyệt, V1 vẫn khóa nhận lời. TAM có thể tiếp tục thương lượng hoặc mở lại quyền nhận lời V1 sau khi kiểm tra V1 còn hạn và vẫn đủ điều kiện. Giữ một chỗ trong lúc xử lý, không tự gửi lại, không tự gia hạn. Lưu quyết định của TAM và lịch sử các phiên bản. Xem [UAT OF4a–OF4d](../../15-uat.md).

TR-56 đã lưu nhiều vòng. Chỉ thêm khóa phiên bản và điều kiện duyệt lại.

## OF5

**Đồng bộ nhận lời, từ chối, hết hạn và thu hồi**

V28 bước 15, 23 · Epic đề xuất [TR-13](https://seta-talentradar.atlassian.net/browse/TR-13) · Phụ thuộc [OF3](OF.md#of3), [AP2](AP.md#ap2)

TAM cần đồng bộ các đơn và chỗ đã giữ khi Offer kết thúc.

**Quy tắc và phân quyền**

Nhận lời → Hired, giữ một cam kết, đóng đơn khác còn mở với lý do Hired for another Job. Theo [đặc tả Offer](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3507092), TAM ghi lý do và trình cấp duyệt cuối để thu hồi Offer đã gửi. Tạm khóa phản hồi trong khi chờ.

**PO chốt phương án B.** Nếu Offer chưa được nhận lời hết hạn trong lúc chờ duyệt thu hồi, hệ thống chuyển Offer sang Expired, trả chỗ đúng một lần và đóng đề nghị thu hồi. Lưu lý do hết hạn và lịch sử xử lý. Nếu yêu cầu tuyển dụng đang chờ hủy, quay lại bước 22, không tự mở lại yêu cầu. Xem [UAT OF5a–OF5d](../../15-uat.md).

**Tiêu chí nghiệm thu**

1. Từ chối hoặc hết hạn trước nhận lời → trả chỗ một lần, Job khác được lập Offer nếu đủ điều kiện. Khi chờ hủy yêu cầu, quay lại bước 22.
2. Từ chối thu hồi → chỉ mở lại nếu còn hạn. Không tự hủy cam kết đã nhận lời. Giữ lịch sử các vòng.
3. Sau khi hết hạn, xử lý lặp hoặc quyết định thu hồi đến muộn không làm đổi trạng thái hay trả chỗ lần nữa.

**Đối chiếu Jira** · [TR-57](https://seta-talentradar.atlassian.net/browse/TR-57), [TR-58](https://seta-talentradar.atlassian.net/browse/TR-58)

Tận dụng đồng bộ và onboarding cũ. Bổ sung tác động lên các đơn khác và thu hồi.

## Quy tắc bổ sung ngày 29/12/2026

- Giữ tạm chỗ cuối ngay khi bắt đầu gửi, chặn cả Offer và điều chuyển cạnh tranh. Gửi thành công chuyển thành một cam kết. Lỗi đã xác định thì trả chỗ. Chưa rõ kết quả thì giữ khóa, đối soát trước khi gửi lại.
- Trước nhận lời, từ chối hoặc thu hồi vì không phù hợp thì đóng đơn tại Job đó. Hết hạn thì đóng đơn, có thể đề nghị mở lại đơn. Thu hồi thành công do sai thông tin thì giữ đơn để lập Offer mới. Trả chỗ đúng một lần khi Offer mất hiệu lực. Giữ lịch sử và đơn khác. Xét Job khác dùng đơn riêng. Sau nhận lời áp dụng JN3.
