# Yêu cầu tuyển dụng

[15 quyết định PO ngày 29/12/2026](../PO-V28-2026-12-29.md) được ưu tiên khi có khác biệt về Hiring và phạm vi sản phẩm.

[Danh sách 8 nhóm](README.md) · [V28](../Recruitment-V28.md) · [Quyết định PO](../V28-discussion.md) · [UAT](../../15-uat.md)

Đã review nghiệp vụ RQ1–RQ5. Chưa tạo Jira, chưa chạy UAT. Các liên kết Jira dưới đây dùng để đối chiếu phạm vi.

## RQ1

**Tạo yêu cầu theo loại dự án**

V28 bước 01–02 · Epic đề xuất [TR-10](https://seta-talentradar.atlassian.net/browse/TR-10) · Phụ thuộc không có trong danh sách

**Trạng thái** · Đã review nghiệp vụ. [Có dự án](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3638343) · [Chưa có dự án](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3506992) · [Quyết định 04.1 và 05.1](../../18-recruitment.md)

**User Story**

Người tạo muốn lưu nháp và gửi nhu cầu tuyển dụng đến đúng người xử lý ngay lần đầu, kể cả khi dự án chưa hình thành.

**Phạm vi**

RQ1 kết thúc khi yêu cầu hợp lệ đã đến đúng bước và đúng người. RQ2 chịu trách nhiệm kiểm tra phương án và điều kiện trình CPO. Việc chuyển nhu cầu chưa có dự án sang dự án sau khi gửi thuộc luồng thay đổi, không sửa trực tiếp nhánh đã gửi.

### Quyền tạo và bước tiếp theo

| Ca UAT | Loại nhu cầu | Người tạo | Khi gửi hợp lệ |
| --- | --- | --- | --- |
| RQ1a | Có dự án | HM | Ghi nhận HM đã xác nhận, chuyển TAM Reviewing. |
| RQ1b | Có dự án | Recruiter | Chuyển HM Reviewing của dự án. HM xác nhận xong mới sang TAM Reviewing. Giữ Recruiter đã tạo làm người phụ trách mặc định. |
| RQ1c | Có dự án | TAM | HM nhận việc xác nhận, TAM vào Planning ngay. Bỏ TAM Reviewing. Chưa đủ cả hai điều kiện thì chưa trình CPO. |
| RQ1d | Chưa có dự án | Recruiter | Đến TAM Reviewing, giữ Recruiter đã tạo làm người phụ trách mặc định. |
| RQ1e | Chưa có dự án | TAM | Vào TAM Planning ngay. |
| RQ1f | Chưa có dự án | CPO | Đến TAM Reviewing. CPO tạo nhu cầu không đồng nghĩa đã duyệt phương án. |

Chỉ những vai trò trong bảng được tạo theo từng nhánh. Nhánh chưa có dự án luôn bỏ HM dù có đính kèm JD. Quyền lập yêu cầu không tự cấp quyền xem hoặc sửa giá bán.

### Dữ liệu khi gửi

| Phạm vi | Cần kiểm tra |
| --- | --- |
| Cả hai nhánh | Vị trí, kỹ năng, cấp bậc, số người nguyên dương, ngày cần. Giữ kiểm tra địa điểm, ngày hợp lệ và mã vị trí nếu tuyển thay thế theo form hiện hành. |
| Có dự án | Dự án, HM tiếp nhận, JD đính kèm, HC tối thiểu từ 1 đến HC yêu cầu theo điều kiện triển khai. Kiểm tra giá bán theo mô hình tài chính và quyền bên dưới. |
| Chưa có dự án | Mục đích, lý do đầu tư và đơn vị chịu chi phí. Cho bổ sung JD, khách hàng và giá bán sau. |

**Giá bán · PO đã chốt phương án B**

Với dự án tính theo đơn giá người, Recruiter hoặc TAM được gửi sang HM khi thiếu giá. Hiện trạng thái cần bổ sung, ẩn số tiền với người không có quyền. Người có quyền điền giá trước khi HM xác nhận. HM tự tạo thì kiểm tra ngay khi gửi vì thao tác này đồng thời xác nhận. Với hợp đồng trọn gói đủ căn cứ áp dụng 05.1, không bắt nhập đơn giá từng người. Không đổi quyền tài chính.

### Tiêu chí nghiệm thu

1. **RQ1a–RQ1f.** Với dữ liệu hợp lệ, chạy từng dòng bảng trên. Kiểm tra người nhận, trạng thái và danh sách việc. Không tạo bước xác nhận HM lần hai. Khi TAM lập song song, HM xác nhận xong vẫn giữ phương án đang soạn.
2. **RQ1g.** Thiếu JD ở nhánh dự án, HC tối thiểu vượt HC yêu cầu hoặc thiếu đơn vị chịu chi phí ở nhánh chưa có dự án thì đánh dấu đúng trường, giữ nháp và chưa chuyển việc. Bổ sung rồi gửi lại trên cùng bản nháp. Thiếu JD ở nhánh chưa có dự án vẫn được gửi.
3. **RQ1h.** HM tạo nhánh chưa có dự án hoặc CPO tạo nhánh có dự án thì từ chối cả trên giao diện và khi gửi yêu cầu trực tiếp. Không tạo việc cho bên duyệt.
4. **RQ1i.** Khi thiếu giá bắt buộc, kiểm tra riêng người không có quyền giá, HM tự tạo và hợp đồng trọn gói theo quy tắc trên. Không dùng số 0 thay giá chưa có.

### Đối chiếu Jira và form hiện tại

- [TR-44](https://seta-talentradar.atlassian.net/browse/TR-44) đã có form HM và trường tuyển mới hoặc thay thế. Bổ sung hai nhánh và quyền tạo theo V28. Không suy ra AM có quyền HM nếu chưa có ánh xạ vai trò.
- [TR-177](https://seta-talentradar.atlassian.net/browse/TR-177) đã có tải và đọc JD. Tái sử dụng phần này, bổ sung điều kiện bắt buộc theo nhánh.
- [Builder.jsx](../../../../lab/v2/requests/Builder.jsx) kiểm tra lý do khi dự án là N/A và chỉ kiểm tra giá khi đã nhập. [IntakePanel.jsx](../../../../lab/v2/requests/IntakePanel.jsx) để cấp bậc tùy chọn ở form này. Đối chiếu từng đường tạo và sửa với bảng trên. Đây là kết quả đọc mã, chưa phải kết quả chạy UAT.

## RQ2

**Lập phương án và phân tuyến CPO, CEO**

V28 bước 02–03 · Epic đề xuất [TR-10](https://seta-talentradar.atlassian.net/browse/TR-10) · Phụ thuộc [RQ1](RQ.md#rq1)

**Trạng thái** · Đã review nghiệp vụ. [Luồng có dự án](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3638343) · [Luồng chưa có dự án](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3506992)

**User Story**

TAM cần lập phương án đáp ứng nhu cầu để CPO kiểm tra nguồn lực, ngân sách và thẩm quyền trước khi quyết định hoặc trình CEO.

**Quy tắc và phân quyền**

- TAM chọn nguồn, Recruiter hợp lệ, số người, khoảng lương, ngân sách và ngày đáp ứng. Mặc định giữ Recruiter tạo yêu cầu. Chỉ đổi khi cần.
- Với dự án, HM tự gửi là đã xác nhận. Nếu TAM tạo, được lập phương án song song, bỏ TAM Reviewing. Khi thiếu giá bắt buộc, áp dụng RQ1i. Không trình CPO khi HM chưa xác nhận.
- Chưa có dự án thì bỏ HM. CPO duyệt phương án, CEO luôn quyết định đầu tư, kể cả khi CPO là người tạo.
- Theo doanh thu, so sánh riêng GM và DM với ngưỡng cấu hình. Hợp đồng trọn gói xét toàn dự án. Vận hành và đầu tư xét kế hoạch, ngân sách và định biên. Không dùng 0% thay cho chỉ số không áp dụng.
- Sau duyệt, TAM mở tuyển theo HC1. Đề xuất của TAM chưa cấp thêm chỉ tiêu.

**Tiêu chí nghiệm thu**

| Ca | Điều kiện | Kết quả |
| --- | --- | --- |
| RQ2a | Yêu cầu 5 người, tối thiểu triển khai 3, TAM đề xuất 4 | Chặn trình. Đề xuất 5 thì qua bước kiểm tra số lượng. |
| RQ2b | TAM tạo cho dự án, đã lập xong nhưng HM chưa xác nhận | Giữ phương án, chặn trình. Sau xác nhận, kiểm tra lại trước khi trình CPO. |
| RQ2c | Dự án đủ căn cứ, trong ngân sách và định biên, cả hai biên đạt ngưỡng, không có ngoại lệ | CPO duyệt và báo CEO theo dõi, không tạo việc chờ CEO duyệt. |
| RQ2d | Đủ căn cứ nhưng một biên dưới ngưỡng hoặc vượt thẩm quyền | CPO giải trình và trình CEO quyết định. Kiểm thử riêng từng biên. |
| RQ2e | Thiếu Recruiter hợp lệ hoặc thiếu căn cứ tài chính bắt buộc | Chặn trình nếu thiếu Recruiter. Thiếu căn cứ khi xét duyệt thì yêu cầu bổ sung theo RQ3, không tự chuyển CEO. |
| RQ2f | Chưa có dự án và chưa có doanh thu, trong ngân sách | GM và DM hiển thị N/A. Sau CPO vẫn phải qua CEO, chưa mở tuyển. |
| RQ2g | HC yêu cầu 5, phương án 4 chính thức và 1 dự phòng | Chặn trình vì thiếu 1 người chính thức. Với 5 chính thức và 1 dự phòng thì đạt điều kiện số lượng. |
| RQ2h | HC duyệt 5, đã nhận 2, còn 3 cam kết và 1 ứng viên dự phòng | Cho tiếp tục phỏng vấn khi Job mở. Chặn cam kết thứ sáu. Khi một chỗ được trả, kiểm tra lại điều kiện trước khi gửi Offer thay thế. |

**PO đã chốt phương án B.** Tách số chính thức và số dự phòng. Chỉ số chính thức được tính khi kiểm tra đủ nhu cầu. Dự phòng không tăng HC duyệt. Muốn tăng từ 5 lên 6 chỗ phải duyệt Request Change theo [RQ4](RQ.md#rq4). Khi thay thế trong HC cũ, áp dụng [quyết định 02.4](../../18-recruitment.md).

**Đối chiếu Jira** · [TR-45](https://seta-talentradar.atlassian.net/browse/TR-45)

Thay tuyến Recruiter hoặc Super Admin duyệt cũ. Giữ chức năng phân công.

## RQ3

**Trả đúng bước và gửi lại phiên bản mới nhất**

V28 bước 03, 19 · Epic đề xuất [TR-10](https://seta-talentradar.atlassian.net/browse/TR-10) · Phụ thuộc [RQ2](RQ.md#rq2)

**Trạng thái** · Đã review nghiệp vụ. [Đặc tả trả và gửi lại trên Confluence](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3638365)

**User Story**

Người duyệt cần trả bản mới nhất về đúng bước để người phụ trách sửa và trình lại, giữ nguyên lịch sử yêu cầu.

**Quy tắc và phân quyền**

| Người trả | Có dự án | Chưa có dự án |
| --- | --- | --- |
| HM | Recruiter hoặc TAM đã tạo JD | Không có bước HM |
| TAM | HM xác nhận lại nhu cầu | Recruiter hoặc CPO đã tạo yêu cầu |
| CPO | HM sửa nhu cầu hoặc TAM sửa phương án | Người tạo sửa nhu cầu hoặc TAM sửa phương án |
| CEO | HM, TAM hoặc CPO | Người tạo, TAM hoặc CPO |

Chỉ chọn người thuộc luồng hiện tại, không trả cho chính mình. Bắt buộc chọn người nhận và ghi lý do. Sửa JD về Request Draft, sửa phương án về TAM Planning, xem lại quyết định CPO về CPO Reviewing. Với yêu cầu chưa có dự án trả về người tạo, Recruiter hoặc CPO gửi lại TAM kiểm tra, TAM tự tạo thì lập phương án ngay. Trả Offer theo OF2 và OF4.

**PO chốt phương án B.** Với JD dự án do Recruiter hoặc TAM lập, CPO trả về HM chịu trách nhiệm nhu cầu. HM có thể tự làm rõ nhu cầu và xác nhận lại hoặc trả đúng người tạo sửa JD theo RQ3a. Mỗi thời điểm chỉ một người có quyền xử lý bản đang sửa. Giữ lý do và lịch sử từng lần chuyển. Quy tắc này không thay đổi đường trả phương án tài chính cho TAM.

**Tiêu chí nghiệm thu**

| Ca | Điều kiện | Kết quả |
| --- | --- | --- |
| RQ3a | HM trả JD cho Recruiter hoặc TAM đã tạo | Người tạo nhận bản nháp và lý do. Gửi lại qua HM. Nếu Recruiter tạo thì qua TAM Reviewing, nếu TAM tạo thì về TAM Planning. |
| RQ3b | CPO trả yêu cầu do HM tạo để sửa cấp bậc | HM sửa nháp, gửi TAM kiểm tra và cập nhật phương án trước khi trình lại CPO. Giữ lịch sử hai phiên bản. |
| RQ3c | CEO trả phương án dự án cho TAM sửa ngân sách | Về TAM Planning rồi CPO Reviewing. CPO duyệt nếu đã trong quyền, chỉ trình CEO nếu còn ngoại lệ. |
| RQ3d | CEO trả CPO xem lại nhu cầu chưa có dự án | Về CPO Reviewing, không qua HM. Khi đạt, CPO vẫn trình CEO quyết định đầu tư. |
| RQ3e | Thử thiếu lý do, trả cho chính mình, sai bước, bản cũ hoặc đã hủy | Chặn từng trường hợp, giữ trạng thái và dữ liệu. |
| RQ3f | Đề nghị sửa hoặc hủy đang chờ hoặc bị trả bổ sung | Không trả bản cha. Rút đề nghị thì xét quyền trên V1. Nếu thay đổi đã áp dụng, chỉ cho trả V2. |
| RQ3g | Thử Return sau duyệt cuối, trước mở tuyển và khi đang tuyển | Từ chối Return ở cả hai bước. Chỉ cho gửi Request Change theo RQ4. Giữ bước, lịch sử, Offer đã gửi và cam kết. |
| RQ3h | CPO trả nhu cầu do Recruiter lập. HM tự làm rõ và xác nhận lại | Chỉ HM nhận việc từ CPO. Sau xác nhận chuyển TAM Reviewing, không giao lại Recruiter sửa JD. |
| RQ3i | HM nhận yêu cầu từ CPO rồi trả JD cho người tạo sửa | Chỉ người tạo sửa nháp. Khi gửi lại, HM xác nhận rồi đi theo RQ3a. Không cho sửa đồng thời. Giữ lý do của CPO và HM. |

**Đối chiếu Jira** · [TR-45](https://seta-talentradar.atlassian.net/browse/TR-45), [TR-47](https://seta-talentradar.atlassian.net/browse/TR-47)

Tận dụng lý do từ chối và lịch sử, thêm đường quay lại theo phiên bản.

## RQ4

**Thay đổi yêu cầu và giảm chỉ tiêu đã duyệt**

V28 bước 20–21 · Epic đề xuất [TR-10](https://seta-talentradar.atlassian.net/browse/TR-10) · Phụ thuộc [HC1](HC.md#hc1), [HC2](HC.md#hc2)

**Trạng thái** · Đã review nghiệp vụ. [Request Change · RR-11 đến RR-17](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3638387)

**User Story**

Người tạo, HM dự án, Recruiter hoặc TAM phụ trách được đề nghị điều chỉnh yêu cầu đã gửi mà không làm mất cam kết hoặc gián đoạn tuyển dụng ở yêu cầu khác.

**Quy tắc và phân quyền**

- Chỉ cho một đề nghị sửa hoặc hủy đang mở. Khi đã gửi, bản cha chỉ đọc. So sánh dữ liệu cũ và mới về JD, vòng phỏng vấn, dự án, người chọn, HC, lương, giá bán, ngân sách, GM và DM khi áp dụng.
- Trước duyệt cuối, chuyển cho người đang xử lý HM, TAM, CPO hoặc CEO. Sau duyệt cuối, chuyển cấp đã duyệt yêu cầu gốc. Không tự duyệt. TAM trùng người duyệt thì chuyển CPO. Chuyển cấp đề nghị không đổi trạng thái bản cha.
- Phân biệt tiếp nhận đề nghị với trình duyệt. Chỉ trình khi không còn xung đột và HC kế hoạch chính thức đủ đáp ứng nhu cầu mới. Kiểm tra lại ngay trước khi áp dụng. [Quy tắc HC](../../recruitment-headcount.md).

**Tiêu chí nghiệm thu**

| Ca | Điều kiện | Kết quả |
| --- | --- | --- |
| RQ4a | Bản nháp và yêu cầu đã gửi | Sửa trực tiếp bản nháp. Sau khi gửi, yêu cầu lý do và hiển thị cờ thay đổi. Chặn đề nghị thứ hai kể cả hủy. |
| RQ4b | Yêu cầu A bị khóa, yêu cầu B không liên quan | Chặn gắn Job, lịch mới, tạo, duyệt và gửi Offer của A. Vẫn ghi kết quả, phản hồi, Joined và sơ tuyển độc lập. B hoạt động bình thường. |
| RQ4c | Đổi ngày khi CPO đang xét phương án | CPO duyệt ngày mới trên cùng mã, bản cha vẫn ở CPO Reviewing. Phương án chưa tự được duyệt. |
| RQ4d | Đã duyệt, thử trước và sau khi mở tuyển | Chuyển cấp duyệt cuối của bản gốc nếu còn đủ quyền. Đang tuyển chưa có dự án thì chuyển CEO. Nếu trùng người gửi, chuyển cấp theo RQ4h–RQ4j. Nếu vượt quyền, xét lại thẩm quyền theo dữ liệu mới. Chưa tìm được thì giữ khóa. |
| RQ4e | Giảm HC 5 xuống 3, đã nhận 2 và đang cam kết 2 | Nhận đề nghị, giữ HC 5 và chặn trình. Một người đi làm vẫn vượt. Một Offer đóng do từ chối thì kiểm tra lại HC kế hoạch, ngân sách và quyền trước khi trình. Không tự hủy Offer. |
| RQ4f | Trả bổ sung rồi gửi lại hoặc rút | Trả kèm lý do, giữ khóa và sửa cùng đề nghị. Gửi lại thì tính lại tác động. Rút khi chờ hoặc sau khi trả thì lưu người và thời điểm, mở khóa bản cũ, báo các bên. |
| RQ4g | Thay đổi hợp lệ được duyệt | Lưu trước và sau, người duyệt, phiên bản mới trên cùng mã. Bỏ khóa, giữ bước và người phụ trách. Kiểm tra lại đơn, lịch và Offer bị ảnh hưởng, giữ cam kết đã gửi. |
| RQ4h | TAM đề nghị thay đổi trong lúc chính mình đang lập phương án, ngân sách không đổi | Chuyển CPO nếu đủ quyền. Không cho TAM tự duyệt hoặc chuyển ngang cho TAM khác. Bản cha vẫn ở TAM Planning. |
| RQ4i | CPO đồng thời là người gửi và người phải duyệt | Chuyển CEO. Chỉ chuyển đề nghị, giữ bước và người phụ trách yêu cầu gốc. |
| RQ4j | CEO đồng thời là người gửi và người phải duyệt, chưa có ủy quyền hợp lệ | Không tự duyệt. Giữ khóa và phiên bản gốc, không tự chuyển xuống cấp dưới. |

**PO chốt phương án B.** Khi người gửi trùng người duyệt, chuyển lên cấp tiếp theo đủ quyền theo tuyến TAM → CPO → CEO, kể cả khi không đổi ngân sách. Kiểm tra theo người thực tế để tránh tự duyệt khi kiêm nhiệm. Nếu CEO cũng là người gửi, cần cơ chế ủy quyền riêng. Chưa xác định người được ủy quyền thì giữ khóa.

**Đối chiếu Jira** · [TR-46](https://seta-talentradar.atlassian.net/browse/TR-46), [TR-47](https://seta-talentradar.atlassian.net/browse/TR-47)

Mở rộng ngoài gia hạn kế hoạch. Kiểm tra lại trước khi áp dụng, giữ bước cũ.

## RQ5

**Hủy yêu cầu sau khi xử lý cam kết**

V28 bước 20, 22–24 · Epic đề xuất [TR-10](https://seta-talentradar.atlassian.net/browse/TR-10) · Phụ thuộc [RQ4](RQ.md#rq4), [OF5](OF.md#of5), [JN3](JN.md#jn3)

**Trạng thái** · Đã review nghiệp vụ. [Request Cancel · RR-18 đến RR-21](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3638409) · [Vòng đời yêu cầu](../../09-states.md)

**User Story**

Người tạo cần dừng phần nhu cầu còn lại mà vẫn theo dõi từng cam kết và bảo toàn hồ sơ người đã đi làm.

**Quy tắc và phân quyền**

- Với nháp, bắt buộc lý do và lưu lịch sử. Người tạo tự hủy nháp chưa từng gửi. Nháp từng gửi rồi bị trả cần người trả gần nhất duyệt, chuyển cấp theo RQ4 nếu trùng người. Khi hủy thành công chuyển Cancelled.
- Với yêu cầu đang trình hoặc đã duyệt, người tạo được đề nghị hủy. Khi người tạo nghỉ việc và tài khoản đã bị vô hiệu hóa, chỉ người đã nhận bàn giao trách nhiệm của chính yêu cầu đó được đề nghị thay. Bắt buộc ghi lý do. Hiện cờ, lý do và khóa các Job thuộc yêu cầu theo RQ4. Chuyển cho người xử lý hiện tại hoặc cấp duyệt cuối khi đã duyệt. Áp dụng kiểm tra trùng người và vượt thẩm quyền của RQ4.
- Trả bổ sung thì giữ khóa. Từ chối hoặc rút trước khi duyệt thì gỡ khóa hủy, giữ phiên bản, bước và người phụ trách. Nếu đang tuyển thì tiếp tục.
- Duyệt hủy thì dừng tuyển, hủy Offer chưa gửi, Recruiter hủy lịch và thông báo cho các bên. Giữ kết quả phỏng vấn. Offer đã gửi hoặc đang thương lượng phải xử lý theo OF5. TAM phối hợp Recruiter hoặc HM xử lý từng cam kết.
- Không còn cam kết thì chuyển S11 ngay. Nếu còn, hiển thị Pending Cancellation trên bản cha đang khóa ở bước hiện tại. Liệt kê từng người, tình trạng, người phụ trách và thao tác theo quyền. Kiểm tra sau mỗi lần xử lý. Hết cam kết thì tự chuyển S11, không duyệt lại, không mở tuyển lại. Giữ người đã Joined ở WorkVerity.

**Tiêu chí nghiệm thu**

Chạy lại [UAT V28 22a–22d](../../15-uat.md) cho các nhánh rút, không còn cam kết, hai cam kết và điều chuyển. Bổ sung các ca sau.

| Ca | Điều kiện | Kết quả |
| --- | --- | --- |
| RQ5a | Thử người không có quyền đề nghị, thiếu lý do hoặc có đề nghị khác đang mở | Chặn từng trường hợp. Đề nghị đang được trả bổ sung vẫn được tính là đang mở. |
| RQ5b | TAM tạo và xin hủy khi đang ở TAM Planning. Thử thêm yêu cầu chưa có dự án đang tuyển | Trường hợp đầu chuyển CPO nếu đủ quyền. Trường hợp sau chuyển CEO, không qua HM. Nếu không có người đủ quyền thì giữ khóa. |
| RQ5c | Trả bổ sung rồi gửi lại khi đã phát sinh phản hồi Offer | Giữ khóa, bổ sung trên cùng đề nghị. Khi gửi lại, kiểm tra lại cam kết và thẩm quyền. Người tạo có thể rút trước khi duyệt, kể cả sau khi bị trả bổ sung. |
| RQ5d | Hủy yêu cầu A có Offer đang thương lượng. Ứng viên còn đơn ở yêu cầu B độc lập | Giữ khóa A đến khi giải quyết Offer theo OF5. Giữ hồ sơ và đơn B. Khi chuyển S11, thông báo người duyệt, kết quả xử lý và thời điểm hủy. Chặn trả sửa sau hủy. |
| RQ5e | A nghỉ việc, tài khoản bị vô hiệu hóa. B nhận bàn giao yêu cầu và gửi đề nghị có lý do | Chấp nhận đề nghị của B, giữ A là người tạo, ghi B là người đề nghị. Nếu B trùng người duyệt thì chuyển cấp theo RQ4. |
| RQ5f | Chỉ nhận bàn giao đơn ứng tuyển hoặc chưa có người nhận bàn giao yêu cầu | Không cấp quyền đề nghị hủy thay. Không tự chuyển quyền cho TAM hay Super Admin. |

**PO chốt phương án B.** Lưu riêng người tạo ban đầu, người đang chịu trách nhiệm, lịch sử bàn giao và người gửi đề nghị hủy. Bàn giao Application không chuyển trách nhiệm của yêu cầu tuyển dụng. Người kế nhiệm không tự duyệt.

**Đối chiếu Jira** · [TR-47](https://seta-talentradar.atlassian.net/browse/TR-47), [TR-60](https://seta-talentradar.atlassian.net/browse/TR-60)

Tách hủy khỏi đóng đủ người. Không tạo lại thao tác đóng thủ công.

## Quy tắc bổ sung ngày 29/12/2026

- Chỉ Return trước duyệt cuối. Sau duyệt cuối, kể cả chưa mở tuyển, dùng Request Change. Giữ bước, lịch sử và Offer đã gửi. Khóa thao tác chịu ảnh hưởng theo RQ4.
- CPO hoặc CEO trả cho HM thì HM sửa nhu cầu và xác nhận lại. Nếu cần người tạo sửa JD, HM trả về bản nháp của người tạo rồi rà soát lại. HM tự tạo thì sửa nháp của mình.
- Người tạo, HM dự án, Recruiter và TAM phụ trách được đề nghị sửa. Ghi lý do, so sánh trước và sau. Mỗi yêu cầu chỉ có một đề nghị sửa hoặc hủy đang mở. Không tự duyệt. TAM trùng người duyệt thì chuyển CPO.
- Nháp chưa từng gửi thì người tạo tự hủy. Nháp từng bị trả lại cần người trả gần nhất duyệt hủy. Nếu trùng người, chuyển cấp theo RQ4. Cả hai đều ghi lý do, chuyển Cancelled sau khi hủy và lưu lịch sử.
