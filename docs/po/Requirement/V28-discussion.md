# Recruitment V28 · Điểm cần chốt và ticket dự kiến

[15 quyết định PO ngày 29/12/2026](PO-V28-2026-12-29.md) được ưu tiên khi có khác biệt về Hiring và phạm vi sản phẩm.

[34 ticket V28 dự thảo theo 8 nhóm và bảng đối chiếu Jira](backlog/README.md)

Bản thảo ngày 29/12/2026 để thảo luận với PO. [Luồng 24 bước](Recruitment-V28.md) · [Confluence](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3507170) · [Kế hoạch R1 trên Jira](https://seta-talentradar.atlassian.net/browse/TR-259)

## Khi nào được đóng yêu cầu?

Theo [quy tắc HC đã chốt](../recruitment-headcount.md), Hired và điều chuyển đã xác nhận đều giữ chỗ. Chỉ Joined mới tính thực nhận. TAM xác nhận đóng riêng từng Job sau khi đủ Joined và xử lý hết lịch, cam kết. Khi tất cả Job đã đóng đủ người, hệ thống tự chuyển yêu cầu sang S10, không cần xác nhận lần hai.

Ví dụ một Job được duyệt 2 người, không vướng giới hạn nguồn hay ngân sách. Các dòng sau là các mốc liên tiếp.

| Sự kiện | Thực nhận | Đang cam kết | Còn cần nhận | Gửi thêm tối đa |
| --- | ---: | ---: | ---: | ---: |
| A và B nhận lời | 0 | 2 | 2 | 0 |
| A đi làm | 1 | 1 | 1 | 0 |
| B không đến, Recruiter đang xác minh | 1 | 1 | 1 | 0 |
| TAM xác nhận Recruiter đã xử lý hết nghĩa vụ của B | 1 | 0 | 1 | 1 |
| C nhận lời thay B | 1 | 1 | 1 | 0 |
| C đi làm | 2 | 0 | 0 | 0 |

Chỉ dòng cuối đủ số thực nhận. TAM còn phải kiểm tra lịch và cam kết trước khi xác nhận đóng. Nếu đang chờ hủy, việc giải phóng chỗ của B đưa yêu cầu về bước 22, số Offer được gửi thêm vẫn bằng 0.

## Quyết định đã chốt ngày 29/12/2026

Bước 16 có dự án vẫn do HM xác nhận theo V28. Với [nhu cầu chưa có dự án](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3506992), PO chốt Recruiter xác nhận ngày đi làm thực tế. TAM đối chiếu số thực nhận theo Job, kiểm tra cam kết và đóng từng Job khi đủ điều kiện. Quyết định này chỉ áp dụng cho xác nhận đi làm. Bước 24 giao Recruiter xác minh rút hoặc vắng mặt. TAM xác nhận hoàn tất nghĩa vụ trước khi trả chỗ.

Nếu ứng viên vắng mặt và xin lùi ngày đi làm, Recruiter ghi ngày cũ, ngày đề nghị và lý do để TAM duyệt. Giữ nguyên một cam kết trong lúc chờ. Khi TAM duyệt, cập nhật ngày dự kiến và tính lại lịch nhắc theo ngày mới. Nếu TAM từ chối, Recruiter tiếp tục xác minh và xử lý nghĩa vụ trước khi trả chỗ. Việc dời lịch không tạo Joined hoặc Successful Hire.

Cho phép nhập ngày đi làm thực tế trong quá khứ, chặn ngày tương lai. Lưu riêng ngày đi làm, người xác nhận và thời điểm xác nhận. Chỉ khi xác nhận Joined thành công mới cập nhật HC và ghi KPI theo nguồn (Successful Hire cho tuyển ngoài hoặc Internal Placement cho điều chuyển nội bộ) một lần vào kỳ của ngày đi làm thực tế.

Các ticket dưới đây cần được thảo luận và PO duyệt bản nháp trước khi tạo trên Jira.

### Hợp đồng chính chưa ký · O02

PO chọn phương án C. Khi ngân sách yêu cầu tuyển dụng đã được duyệt và còn đủ, hợp đồng chính chưa ký vẫn cho phép gửi Offer và xác nhận điều chuyển chính thức nếu đủ các điều kiện khác. Không cần CEO duyệt riêng vì chưa ký. Vẫn kiểm tra chấp thuận của khách hàng khi áp dụng. [Quyết định 03.4](../18-recruitment.md) vẫn chặn gửi Offer nếu phụ thuộc phụ lục chưa ký.

**Ca nghiệm thu O02 cho B và E.** Giữ hợp đồng chính ở trạng thái chưa ký và các điều kiện khác đều đạt. Thử riêng từng thao tác gửi Offer và xác nhận điều chuyển. Với ngân sách yêu cầu đã duyệt và còn đủ, thao tác thành công và giữ đúng một chỗ. Với ngân sách chưa duyệt, chặn thao tác và không giữ chỗ.

### Giảm HC khi đã có cam kết · Bước 20–21

PO chọn phương án B. Cho gửi đề nghị giảm, giữ HC đã duyệt và khóa yêu cầu đến khi xử lý xong phần vượt. [Quy tắc áp dụng](../recruitment-headcount.md) tính cả tuyển ngoài và điều chuyển.

**Ca nghiệm thu cho ticket H.** Job có HC 5, đã thực nhận 2, còn 2 Offer đã gửi có hiệu lực. HM đề nghị giảm xuống 3. Hệ thống nhận đề nghị, hiển thị vượt 1 chỗ và giữ HC 5. Kiểm thử độc lập hai tình huống sau.

- Một ứng viên từ chối, Offer đóng. Tổng còn 2 thực nhận và 1 cam kết. Có thể áp dụng HC 3 sau khi đủ điều kiện duyệt. Vẫn chưa đủ người để đóng Job.
- Một ứng viên đi làm, Offer còn lại vẫn hiệu lực. Tổng là 3 thực nhận và 1 cam kết. Vẫn vượt 1 chỗ, chưa được áp dụng HC 3.

### Hủy yêu cầu · Bước 22–24

PO chốt [luồng hủy và trách nhiệm xử lý](../09-states.md). Khi duyệt hủy, nếu không còn cam kết thì chuyển thẳng S11. Nếu còn, hiển thị Pending Cancellation cùng số cam kết, từng người, tình trạng, người phụ trách và thao tác theo quyền. Hệ thống tự chuyển S11 sau khi xử lý cam kết cuối cùng. Không yêu cầu duyệt lần hai.

**Ca nghiệm thu ticket H.** HC 5, đã nhận 2, một Offer đã nhận lời, một Offer đã gửi và một vị trí trống. Duyệt hủy thì hiển thị 2 cam kết. Thu hồi thành công Offer đã gửi thì còn 1. Nếu người đã nhận lời đi làm, ghi nhận người thứ ba vào WorkVerity và tự chuyển S11. Báo cáo ghi nhận dừng sau khi nhận 3/5 người. Không mở lại hai vị trí còn thiếu.

### Phỏng vấn song song khi đã gửi Offer · Bước 09–11 và 15

PO chọn phương án B. [Quy tắc áp dụng](../07-rules.md) cho phép các Job khác tiếp tục phỏng vấn trong lúc chờ phản hồi. Việc gửi Offer không tự tạm dừng các đơn khác.

Khi nhiều Job cùng quyết định tuyển một ứng viên, TAM chọn một Job để lập Offer và ghi lý do sau khi đối chiếu nguyện vọng ứng viên, ưu tiên dự án, mức độ phù hợp và ngân sách. Nếu các HM không thống nhất, CPO phân xử trước khi lập Offer. Giữ các đơn khác mở cho đến khi ứng viên nhận lời, trừ khi có lý do kết thúc riêng.

### Dùng lại kết quả phỏng vấn · Bước 09

PO chọn phương án B. Với dự án, hệ thống đề xuất và HM của Job đích quyết định từng vòng. Với Job chưa có dự án, CPO hoặc người được CPO chỉ định phụ trách chuyên môn cho Job đó quyết định từng vòng. TAM và Recruiter được đề xuất, không mặc nhiên có quyền công nhận. Ví dụ Job A đã đạt vòng kỹ thuật, Job B yêu cầu kỹ thuật và tiếng Anh. Nếu HM của B công nhận kết quả kỹ thuật còn hạn, ứng viên chỉ cần phỏng vấn tiếng Anh. Super Admin cấu hình theo từng loại vòng. [Mặc định](../07-rules.md) là 90 ngày cho HR Screening và Technical Interview, 180 ngày cho English / Japanese và Culture Fit. Customer Interview có hiệu lực mặc định 90 ngày, Super Admin có thể cấu hình. Chỉ dùng lại cho cùng khách hàng, vị trí tương đương và có bằng chứng khách hàng đồng ý. Nếu tiêu chí thay đổi đáng kể, phải phỏng vấn lại.

### Quyền xem lương của HM · Ticket C và D

PO chọn phương án B. HM xem lương mong muốn và trạng thái phù hợp ngân sách của Job mình phụ trách. Không hiển thị mức lương Offer của bất kỳ Job nào cho vai trò HM. Các quyền khác giữ theo [ma trận phân quyền](../08-access.md).

### Đối chiếu hồ sơ khi tải CV · Bước 07

PO chọn phương án B. [Quy tắc đối chiếu](../21-recruitment-fields.md) yêu cầu Recruiter kiểm tra khi trùng email hoặc số điện thoại. Cho cập nhật hồ sơ hoặc chỉ thêm phiên bản CV, giữ lịch sử ứng tuyển và phỏng vấn. Chỉ trùng tên vẫn được tạo mới.

Khi email khớp hồ sơ A và số điện thoại khớp hồ sơ B của người khác, hiển thị cả hai kết quả theo quyền và chuyển TAM xác minh. Không tự gộp, không cho Recruiter ghi đè, gắn CV vào một trong hai hồ sơ hoặc tạo mới để bỏ qua xác minh.

### Hồ sơ dùng chung và người phụ trách từng đơn · Bước 07–08

PO chọn phương án B. Recruiter A tạo hồ sơ và phụ trách đơn Job A. Recruiter B có quyền truy cập được dùng chính hồ sơ đó để tạo đơn Job B mà không cần TAM duyệt riêng. B xử lý đơn B, A tiếp tục xử lý đơn A. Giữ quyền xem và tải CV theo [ma trận phân quyền](../08-access.md).

Báo cáo phân biệt người tạo hồ sơ, nguồn ứng viên ban đầu và người phụ trách từng đơn. Đếm một ứng viên, hai đơn. Không suy ra người tuyển thành công chỉ từ người tạo hồ sơ.

### KPI tìm nguồn và tuyển thành công · Ticket C

PO chọn phương án C cho [chỉ số G](../11-metrics.md). A tìm nguồn, B phụ trách đơn tuyển thành công thì A nhận 1 Sourcing, B nhận 1 Successful Hire. Công ty ghi nhận một người được tuyển. Thêm CV hoặc đơn cho cùng ứng viên không tạo thêm lượt tìm nguồn trong tình huống này. Tách người tìm nguồn khỏi người nhập hồ sơ. Chính sách thưởng nằm ngoài quyết định này.

Khi ghi sai người tìm nguồn, Recruiter đề nghị sửa kèm lý do. Chỉ khi TAM duyệt, hệ thống trừ 1 Sourcing của người cũ và cộng 1 cho người mới trong kỳ ghi nhận ban đầu. Mỗi đề nghị được duyệt chỉ điều chỉnh một lần. Lưu người cũ, người mới, lý do và người duyệt. Giữ nguyên Successful Hire và lịch sử người nhập hồ sơ.

Khi xác nhận Joined, mỗi lượt nhận việc tăng HC thực nhận đúng một lần. Tuyển ngoài ghi 1 Successful Hire, điều chuyển nội bộ ghi 1 Internal Placement. Không ghi cả hai KPI cho cùng lượt nhận việc. Theo dõi riêng Offer Accepted và Passed Probation. Người xác nhận ngày đi làm có thể khác Recruiter được ghi nhận KPI.

Mỗi Recruiter đang phụ trách ít nhất một đơn của ứng viên được sửa thông tin chung như email và số điện thoại theo quyền trên từng trường. Không được sửa dữ liệu riêng của đơn khác. Nếu thông tin mới trùng hồ sơ khác, giữ nguyên dữ liệu và chuyển TAM xác minh theo CA1. Khi lưu thành công, ghi giá trị cũ và mới, người sửa, thời điểm và thông báo cho các Recruiter khác đang cùng phụ trách ứng viên theo phạm vi quyền.

### Bàn giao giữa Recruiter · Ticket C

PO chọn phương án B. Recruiter đề nghị bàn giao đơn mình phụ trách để TAM xét duyệt. TAM cũng có thể trực tiếp phân công lại, kể cả khi Recruiter cũ đã nghỉ việc. Chờ duyệt hoặc từ chối thì người phụ trách không đổi.

Khi bàn giao có hiệu lực, chỉ đổi người phụ trách đơn được chọn. Giữ lịch sử xử lý và ghi nhận thời điểm bàn giao theo [mô hình dữ liệu](../10-data.md). Giữ nguyên người tìm nguồn và KPI đã ghi nhận. Đối chiếu người phụ trách tại thời điểm xác nhận Joined theo [quy tắc KPI](../11-metrics.md).

### Bàn giao hàng loạt khi Recruiter nghỉ việc · Ticket C

TAM chọn các đơn cần bàn giao, lọc theo Job hoặc trạng thái và phân nhóm theo Recruiter tiếp nhận. Mỗi đơn chỉ có một người tiếp nhận. Trước khi xác nhận, TAM xem tổng số đơn, lịch phỏng vấn và Offer đang xử lý của từng nhóm và toàn bộ đợt bàn giao.

Nếu TAM hủy ở bước xem trước, phân công không thay đổi. Khi TAM xác nhận, hệ thống kiểm tra lại người phụ trách từng đơn so với bản xem trước. Chỉ chuyển các đơn còn hợp lệ. Nếu người phụ trách đã đổi, giữ nguyên phân công hiện tại và liệt kê đơn xung đột để TAM xử lý riêng. Báo cáo tổng số đã chọn, thành công, chưa chuyển và lý do từng trường hợp. Mỗi đơn chuyển thành công đến đúng người tiếp nhận, giữ nguyên bước xử lý, lịch phỏng vấn, Offer, nguồn ứng viên và KPI đã ghi nhận. Lưu lịch sử bàn giao cho từng đơn.

### Duyệt Blacklist · Bước 07

PO chọn phương án B. Recruiter đề xuất, TAM quyết định. Thiếu lý do hoặc bằng chứng thì không cho gửi. Chờ duyệt hoặc bị từ chối không làm thay đổi phân loại ứng viên. [Quy tắc nghiệp vụ](../07-rules.md) và [phân quyền](../08-access.md) áp dụng ở cấp hồ sơ.

**Thời hạn Blacklist.** PO chốt dùng thời hạn cấu hình. Đến hạn, chuyển hồ sơ cho TAM rà soát. Cho phép đề nghị xem xét lại trước hạn. Ghi lịch sử quyết định và lý do gỡ. Nếu gia hạn, ghi căn cứ và ngày rà soát mới. Recruiter đề xuất mức độ, TAM quyết định khi duyệt. Super Admin cấu hình thời hạn mặc định theo mức nhẹ (3 tháng), trung bình (6 tháng) và nghiêm trọng (12 tháng).

**Gỡ trước hạn.** Recruiter có quyền truy cập hồ sơ được đề nghị gỡ, bắt buộc ghi lý do và có thể bổ sung bằng chứng. TAM quyết định. Giữ lịch sử đề nghị và quyết định. Khi chờ hoặc bị từ chối, giữ nguyên trạng thái và hạn rà soát.

Khi TAM duyệt Blacklist, chặn hoạt động tuyển mới cho ứng viên, tạm dừng các đơn đang mở và thông báo cho các Recruiter phụ trách theo quyền. Giữ lịch sử từng đơn. TAM xử lý riêng từng cam kết. Không tự hủy Offer đã gửi, cam kết đã nhận lời hoặc giải phóng HC chỉ vì duyệt Blacklist.

Sau khi TAM gỡ Blacklist, các đơn bị tạm dừng vẫn giữ nguyên trạng thái. Recruiter phụ trách xác nhận khôi phục từng đơn sau khi kiểm tra Job còn mở, không bị khóa, còn nhu cầu và ứng viên vẫn quan tâm. Giữ lịch sử và kết quả phỏng vấn còn hiệu lực. Không tự đặt lại lịch hoặc khôi phục Offer đã hết hạn.

### Future Pool · Bước 07

PO chọn phương án B. Recruiter ghi lý do và ngày hẹn. Đến hạn, hệ thống nhắc Recruiter xác nhận tình trạng, giữ nguyên Future Pool và không tự chuyển sang Đang tiếp cận. TAM theo dõi các lịch quá hạn chưa xác nhận. Ứng viên vẫn có thể được đề xuất cho Job phù hợp.

Recruiter ghi nhận “Đã liên hệ, chưa phản hồi” để hoàn tất lịch cũ và có thể đặt lịch mới. Lưu người thực hiện, thời điểm, kênh và kết quả từng lần. Nếu liên hệ đúng hạn, không tính là trễ việc và không báo TAM quá hạn cho lịch cũ. Sau 3 lần không nhận được phản hồi, hệ thống đề xuất Tạm dừng. Chỉ chuyển trạng thái khi Recruiter xác nhận.

### Việc của tôi và thông báo tuyển dụng

Việc cần xử lý xuất hiện ngay trong Talent Radar. Với từng loại sự kiện, cấu hình riêng Microsoft Teams và email, gồm bật hoặc tắt từng kênh và gửi ngay hoặc tổng hợp theo [quyết định 09.3](../18-recruitment.md). Nội dung trên mọi kênh tuân theo quyền của từng người nhận. Các nhắc việc dưới đây chỉ gửi nội bộ.

Nếu gửi Teams thất bại, thử lại tối đa 3 lần tại các mốc 1, 5 và 15 phút sau lần gửi đầu. Trước mỗi lần gửi, kiểm tra quyền người nhận, cấu hình kênh và trạng thái công việc. Dừng khi đã gửi thành công, công việc đã hoàn thành, người nhận mất quyền hoặc Teams bị tắt. Nếu cả 3 lần thử lại đều thất bại, ghi lỗi và cảnh báo Admin. Không tự chuyển sang email. Việc của tôi vẫn hiển thị ngay trong Talent Radar.

| Sự kiện | Người nhận | Ticket dự thảo |
| --- | --- | --- |
| Cập nhật thành công thông tin chung của ứng viên | Các Recruiter khác đang phụ trách đơn của ứng viên | C |
| Đến hạn liên hệ lại trong Future Pool | Recruiter phụ trách | C |
| Chờ phản hồi phỏng vấn | Recruiter phụ trách đơn | C |
| Offer sắp hết hạn | Recruiter phụ trách đơn và TAM | E |
| Ứng viên sắp đi làm | Recruiter phụ trách đơn và HM tiếp nhận nếu có dự án. Chưa có dự án thì chỉ Recruiter | F |
| TAM duyệt Blacklist | Recruiter phụ trách từng đơn bị tạm dừng và TAM xử lý cam kết | C |
| Đến hạn rà soát Blacklist | TAM | C |
| Việc của Recruiter quá hạn | Recruiter phụ trách và TAM | C, E, F theo loại việc |

Ngay khi bàn giao có hiệu lực, toàn bộ việc chưa hoàn thành của Recruiter A trên từng đơn chuyển thành công xuất hiện trong Việc của tôi của Recruiter B, kể cả việc quá hạn. A ngừng nhận nhắc việc của đơn đó. Giữ nguyên hạn xử lý, thời gian SLA đã tính và lịch sử của A. TAM tiếp tục theo dõi việc quá hạn.

Khi Super Admin đổi mốc nhắc hoặc cảnh báo TAM, áp dụng cho việc mới và việc đang mở thuộc loại sự kiện đó. Tính lại từ mốc gốc của sự kiện theo lịch tương ứng. Nếu đã đến hoặc vượt mốc mới, kích hoạt nhắc ngay. Không gửi trùng thông báo đã gửi, không thay đổi việc đã hoàn thành, hạn Offer hoặc ngày nhận việc. Lưu mốc cũ, mốc mới, người thay đổi và thời điểm. Các mốc mặc định dưới đây áp dụng khi công việc còn cần xử lý.

| Sự kiện | Mốc nhắc mặc định | Mốc cảnh báo TAM |
| --- | --- | --- |
| Chờ phản hồi phỏng vấn | Sau 24 giờ kể từ khi kết thúc phỏng vấn | Sau 48 giờ nếu vẫn chưa có phản hồi |
| Offer sắp hết hạn | Trước hạn 48 giờ và 24 giờ | Khi Offer hết hạn |
| Ứng viên sắp đi làm | Trước ngày dự kiến 3 ngày và 1 ngày | Đến hạn mà chưa xác nhận đi làm |
| Future Pool | Đúng ngày hẹn liên hệ lại | Quá 2 ngày làm việc mà chưa ghi nhận kết quả liên hệ |
| Rà soát Blacklist | Trước hạn 7 ngày | Đúng hạn rà soát |

TAM thấy việc trên danh sách quá hạn ngay khi trễ hẹn. Cảnh báo riêng cho TAM theo mốc ở cột cuối. Ví dụ, lịch Future Pool trễ một ngày đã có trong danh sách nhưng chưa phát cảnh báo riêng. Kiểm tra theo UAT TB1–TB14.

#### Cách tính thời gian theo sự kiện

Super Admin chọn cách tính riêng cho từng loại sự kiện. Mặc định áp dụng hai cách sau.

- **Theo lịch làm việc của công ty** cho phản hồi phỏng vấn, liên hệ Future Pool và nhắc rà soát Blacklist. Bỏ qua ngày nghỉ hằng tuần và ngày lễ đã cấu hình. Mốc 24 giờ sau phỏng vấn là cùng giờ ngày làm việc kế tiếp, 48 giờ là cùng giờ ngày làm việc thứ hai. Cảnh báo Future Pool tính theo ngày làm việc quá hạn. Nhắc Blacklist trước 7 ngày làm việc, giữ kỳ rà soát 3, 6 hoặc 12 tháng.
- **Theo thời gian thực tế** cho Offer và ngày nhận việc. Tính cả ngày nghỉ và ngày lễ. Không dời hạn Offer hay ngày nhận việc vì lịch nghỉ.

### Đổi Job trước khi trình Offer · Bước 11

Khi đổi Job trước khi trình duyệt, hủy Draft cũ và giữ lịch sử. Không sửa trực tiếp Job trên Draft hoặc tạo hai Draft song song. TAM xác nhận lại Job đích theo AP5. Recruiter hoặc TAM chỉ tạo Draft mới khi Job đích đủ điều kiện, dùng ngân sách, lương và điều kiện duyệt của Job đích. Hủy Draft không đóng đơn ứng tuyển và không làm thay đổi HC cam kết.

### Trình lại Offer · Bước 12 và 19

Khi CPO trả Offer cho Recruiter sửa trước khi gửi, hệ thống so sánh bản trình lại với bản CPO đã trả. Nếu chỉ sửa lỗi hành chính, chuyển thẳng CPO xét lại. Nếu thay đổi bất kỳ khoản chi phí, trần thương lượng hoặc điều kiện tuyển dụng nào, chuyển TAM rà lại trước khi trình CPO, kể cả khi đồng thời sửa lỗi hành chính hoặc tổng chi phí không đổi. Recruiter không tự chọn tuyến duyệt.

### Gửi Offer chưa rõ kết quả · Bước 13

Nếu dịch vụ gửi thư chưa trả kết quả, chuyển Offer sang Chờ xác minh và tự động đối soát lần gửi đó. Chặn gửi lại và tạm khóa đúng một chỗ cho cả hai nguồn. Khi xác nhận thành công, chuyển chỗ tạm khóa thành một cam kết. Khi xác nhận thất bại, giải phóng khóa tạm và kiểm tra lại điều kiện trước khi gửi lại. Kết quả lặp không làm thay đổi HC lần thứ hai.

### Thương lượng Offer · Bước 14

Khi V2 chưa gửi bị từ chối duyệt, V1 vẫn khóa nhận lời. TAM có thể tiếp tục thương lượng hoặc mở lại quyền nhận lời V1 sau khi kiểm tra V1 còn hạn và vẫn đủ điều kiện. Giữ một chỗ trong lúc xử lý, không tự gửi lại, không tự gia hạn. Lưu quyết định của TAM và lịch sử các phiên bản.

### Offer hết hạn khi chờ duyệt thu hồi

Nếu Offer chưa được nhận lời hết hạn trong lúc chờ duyệt thu hồi, hệ thống chuyển Offer sang Expired, trả chỗ đúng một lần và đóng đề nghị thu hồi. Lưu lý do hết hạn và lịch sử xử lý. Nếu yêu cầu tuyển dụng đang chờ hủy, quay lại bước 22, không tự mở lại yêu cầu.

### KP3 · Báo cáo khi kết thúc yêu cầu

Hiển thị song song tỷ lệ theo kế hoạch gốc (Joined / HC gốc) và theo nhu cầu còn hiệu lực (Joined / HC còn hiệu lực). Giữ nguyên HC gốc và KPI đã ghi nhận. Tách số vị trí đã hủy khỏi số còn cần tuyển. Chỉ trừ phần hủy khi việc hủy hoàn tất, không trừ khi còn Pending Cancellation. Tỷ lệ theo nhu cầu còn hiệu lực đạt 100% không làm S11 chuyển thành S10. Ví dụ, nhận 3 người rồi hủy 2 trong 5 vị trí là dừng một phần, đạt 60% theo kế hoạch gốc và 100% theo nhu cầu còn hiệu lực.

## Phạm vi dự kiến trên Jira

Các mã A–H chỉ dùng trong bản thảo. Đối chiếu ticket cũ và bản chạy thực tế trước khi tạo. Mỗi dòng mô tả hành vi cần kiểm chứng, chưa kết luận code đang thiếu. Không đặt ticket tính năng dưới epic Foundation.

| Mã và bước V28 | Epic và việc liên quan | Tiêu chí nghiệm thu chính |
| --- | --- | --- |
| A · 01–04, 19 · Duyệt và mở tuyển | TR-10, xem TR-44–45 | Có dự án do REC tạo thì HM xác nhận. Không có dự án thì bỏ HM, sau CPO phải qua CEO. Trả sửa có lý do và đúng người nhận. Khi mở nhiều Job, tổng HC và ngân sách không vượt phần đã duyệt. |
| B · 05–06, 17–18 · Dùng chung chỉ tiêu | TR-10, xem TR-46–47 | Điều chuyển đã xác nhận và Offer đã gửi cùng tiêu thụ chỉ tiêu. HC 5, thực nhận 2, một Hired và một điều chuyển chưa bắt đầu thì còn cần nhận 3, gửi thêm tối đa 1. Khi người điều chuyển bắt đầu và được xác nhận, thực nhận tăng lên 3, cam kết còn 1, vẫn chỉ gửi thêm tối đa 1. Không đóng khi mới đủ Hired. Sau khi đủ Joined và xử lý xong cam kết, TAM đóng từng Job. Hệ thống tự chuyển S10 khi tất cả Job đã đóng đủ người. Kiểm thử điều chuyển khi hợp đồng chính chưa ký theo O02. |
| C · 07–10 · Hồ sơ và ứng tuyển nhiều Job | TR-15, đối chiếu TR-7, xem TR-61 và TR-63–65 | Kiểm tra lịch liên hệ Future Pool theo UAT FP1–FP6. Đối chiếu luồng duyệt và rà soát Blacklist với TR-21 và UAT BL1–BL18. Kiểm tra hồ sơ trùng, dùng chung và phân quyền từng đơn theo UAT 07a–07g. Kiểm tra bàn giao từng đơn và hàng loạt theo UAT BG1–BG9. Đối chiếu Sourcing và Successful Hire theo UAT KPI1–KPI4. HM xem lương mong muốn và trạng thái phù hợp ngân sách theo Job phụ trách. Cho sơ tuyển khi chưa gắn Job. Chỉ gắn Job S09 không khóa. Hủy lịch không loại ứng viên. Loại ở Job A không đóng Job B. Khi Offer A còn hiệu lực, vẫn cho phỏng vấn và ghi kết quả ở B, chặn lập Offer B. Chỉ công nhận vòng phù hợp còn hạn khi người có thẩm quyền theo AP4 đồng ý, bổ sung vòng còn thiếu. Kiểm tra cấu hình thời hạn và giới hạn khách hàng theo ca UAT 09d–09f. Trước khi lập Offer phải chọn đúng một Job và có quyết định tuyển. |
| D · 11–12, 19 · Duyệt Offer theo thẩm quyền | TR-13, xem TR-55 | Ẩn mức lương Offer với HM trên mọi kênh, kể cả lịch sử. TAM tự lập thì bỏ tự duyệt. Trong hạn mức CPO duyệt và báo CEO. Vượt quyền thì chuyển CEO. Không áp GM và DM cho đầu tư chưa có doanh thu. |
| E · 13–15, 23 · Gửi và thương lượng | TR-13, xem TR-56–57 | Hai REC cùng gửi cho một chỗ cuối thì chỉ một lần thành công. Gửi lỗi không giữ chỗ. Gửi lại không giữ thêm. Không thể nhận lời bản cũ khi thương lượng. Nhận lời đóng các cơ hội khác còn mở, giữ lịch sử và chưa tăng thực nhận. Nếu A bị từ chối hoặc hết hạn trước khi nhận lời, cho lập Offer B khi đủ điều kiện. Kiểm thử gửi Offer theo O02. |
| F · 16 · Xác nhận đi làm | TR-14, xem TR-59 | Không tự Joined theo ngày dự kiến. Khi xác nhận Joined, mỗi lượt nhận việc tăng HC thực nhận đúng một lần. Tuyển ngoài ghi 1 Successful Hire, điều chuyển nội bộ ghi 1 Internal Placement. Không ghi cả hai KPI cho cùng lượt nhận việc. Có dự án thì HM xác nhận ngày thực tế, chưa có dự án thì Recruiter xác nhận. Khi nghi trùng nhân sự, vẫn ghi nhận Joined và cập nhật HC, KPI theo JN1. Tạm dừng tạo mới hoặc liên kết hồ sơ nhân viên tại WorkVerity cho đến khi HR xác minh. Nếu cùng người, liên kết hồ sơ hiện có. Nếu khác người, tiếp tục quy trình bàn giao theo nguồn. Không tính lại HC hoặc KPI khi hoàn tất bàn giao. Xác nhận của Recruiter không tự đóng yêu cầu. TAM đối chiếu và đóng từng Job khi đủ điều kiện. |
| G · 24 · Rút hoặc vắng mặt | TR-14, xem TR-60 | Ghi nhận vắng mặt chưa trả chỗ. Chỉ sau xác minh và xử lý nghĩa vụ mới trả đúng một chỗ. Không tự mở lại cơ hội khác. Khi chờ hủy thì quay về bước 22. |
| H · 20–22 · Khóa khi thay đổi hoặc hủy | TR-10, xem TR-47 | Chỉ một đề nghị mở. Cho gửi đề nghị giảm HC nhưng chặn áp dụng nếu thực nhận cộng cam kết còn vượt mức mới. Chặn gắn Job, lịch mới và tạo, duyệt, gửi Offer. Vẫn ghi nhận phản hồi và thực nhận. Trả bổ sung vẫn khóa, rút đề nghị khôi phục bản cũ. Người tạo được đề nghị hủy. Khi người tạo nghỉ việc và tài khoản đã bị vô hiệu hóa, chỉ người đã nhận bàn giao trách nhiệm của chính yêu cầu đó được đề nghị thay. Kiểm tra luồng Pending Cancellation và tự chuyển S11 theo ca nghiệm thu bước 22–24. |

Thứ tự đề xuất cho buổi review là B, F, G để kiểm tra cách đếm và quyền đã thống nhất. Sau đó rà A và H để xác định trạng thái nào cho phép C, D và E.

### Đối chiếu các ticket đã Done

- [TR-55](https://seta-talentradar.atlassian.net/browse/TR-55) mô tả HRM duyệt một cấp. D chỉ tập trung vào thay đổi thẩm quyền và điều kiện duyệt của V28.
- [TR-59](https://seta-talentradar.atlassian.net/browse/TR-59) đã có HR xác nhận và chống tạo trùng. F giữ ca chống trùng để kiểm thử hồi quy, tập trung vào phân quyền theo loại yêu cầu và chuyển cam kết thành thực nhận.
- [TR-60](https://seta-talentradar.atlassian.net/browse/TR-60) tính lại ngay khi chọn Không đến. G bổ sung giai đoạn xác minh và kiểm tra nhánh [chờ hủy](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3638409).
