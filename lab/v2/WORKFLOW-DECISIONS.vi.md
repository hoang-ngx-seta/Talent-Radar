# Talent Radar V2 · Quyết định nghiệp vụ và tiêu chí nghiệm thu

> Ưu tiên [quy tắc cập nhật ngày 21/12](WORKFLOW-UPDATE.vi.md) khi có khác biệt. Các tình huống nghiệm thu bao gồm cả phần chưa triển khai.

Ngày 21/12/2026 · Đối chiếu báo cáo “Đánh giá luồng Talent Radar V2” và bản làm việc feat/candidate-flow tại 6b5f263 có chỉnh sửa local. Tài liệu mô tả thiết kế mục tiêu. Các ca nghiệm thu bên dưới chưa phải kết quả chạy thử.

## Những quyết định chi phối toàn bộ luồng

1. HM xác định nhu cầu. TAM đánh giá tính khả thi và lập phương án. Resource Manager điều phối người. COO quyết định khi xung đột delivery. CPO kiến nghị về ngân sách. CEO nhận cập nhật từ TAM đến CPO và duyệt cuối mọi yêu cầu tuyển dụng.
2. Mỗi suất có mã ổn định xuyên suốt đổi nguồn, chia nhu cầu và rút trước ngày đi làm. Một suất chỉ có một cam kết còn hiệu lực. Phân bổ tối đa 100% cho từng khoảng thời gian.
3. Hồ sơ cá nhân, đơn ứng tuyển, Offer, nhân viên và phân bổ có vòng đời riêng. Hủy Demand không tự thu hồi Offer, chấm dứt việc làm hay xóa hồ sơ cá nhân.
4. Người có thẩm quyền ra quyết định. Hệ thống hiển thị bằng chứng, tác động, phương án thay thế và lý do bị chặn. Quyết định lưu người thực hiện, người ủy quyền nếu có, thời gian, phạm vi, phiên bản trước/sau và lý do.
5. V2 dùng phân công COO/CPO bên trên làm mặc định thiết kế. Cơ cấu SETA, hệ thống HRM đang dùng, công thức chi phí và chính sách dữ liệu thực tế chưa được xác minh.

## 1. Nhu cầu và tài chính

HM nhập số người, % mỗi người, khoảng thời gian, điều kiện thương mại. Với hơn một người, bắt buộc chọn linh hoạt, số tối thiểu hoặc đủ toàn bộ. FTE là tổng tỷ lệ phân bổ chia 100. TAM được đề xuất đội hình khác cùng FTE, HM xác nhận lại. Theo dõi riêng số xin, đã duyệt, hoãn, từ chối, chờ đi làm và thực tế sẵn sàng.

TAM có thể yêu cầu làm rõ, trả HM, đề xuất thay thế hoặc trình CPO giải quyết bất đồng. HM có thể rút nhu cầu. Khi duyệt một phần, người duyệt ghi lý do và xử lý phần dư theo một trong bốn hướng tại ca 06. Giữ yêu cầu gốc để đối chiếu, chỉ cộng các phần con còn hiệu lực. Nếu dưới mức tối thiểu, phải có HM xác nhận khả năng triển khai và đánh giá lại tài chính trước khi mở tuyển.

### Thứ tự kiểm tra trước khi cam kết

1. Kiểm tra đúng người, còn suất, chưa tạm dừng, dữ liệu đủ và phù hợp phiên bản duyệt. Dự án chưa ký vẫn có thể tìm nguồn và phỏng vấn nếu đủ điều kiện. Giữ trạng thái chờ ký và chặn gửi Offer cho đến khi hợp đồng được xác nhận. PO và anh Hùng sẽ chốt điều kiện mở chặn.
2. Tính GM = (tổng doanh thu cam kết − tổng chi phí cùng kỳ) / tổng doanh thu cam kết. Dùng Contract GM khi có kỳ xác định, gồm cả thời gian chuẩn bị và chi phí một lần. Gia hạn dự kiến hiển thị riêng. Hợp đồng mở có thể dùng Monthly GM kèm cảnh báo. Doanh thu thiếu hoặc bằng 0 không được coi là đạt. Nhu cầu nội bộ/chiến lược đi theo ngân sách riêng.
3. Chi phí nội bộ dùng actual cost. Tuyển mới dùng lương gross dự kiến nhân hệ số chi phí do Finance quản lý. Cộng chi phí riêng dự án chưa có trong giá thành. Không cộng trùng overhead, phí một lần hoặc doanh thu giữa các dự án. Đối với tuyển mới full-time cho nhu cầu part-time, tính thêm Hiring GM từ toàn bộ chi phí tuyển và doanh thu cam kết của người đó, ghi nhận phần chưa phân bổ vào bench.
4. Xét Demand GM và Hiring GM khi áp dụng. Dùng mức thẩm quyền cao nhất. Không làm tròn trước so sánh. Project GM cung cấp bối cảnh. GM cá nhân dưới sàn cần giải trình, âm cần CEO. V2 chỉ bù margin trong cùng Demand. Gộp nhiều Demand theo Staffing Plan để giai đoạn sau.

| Biên trên chỉ số quyết định | Thẩm quyền tài chính khi cần duyệt |
|---|---|
| Từ 35% | CPO kiến nghị, CEO duyệt |
| Từ 30% đến dưới 35% | CPO giải trình, CEO duyệt |
| Dưới 30% hoặc ngoài ngân sách | CPO trình ngoại lệ, CEO quyết định |

5. Lưu ngưỡng, chi phí, tỷ giá nếu có, phiên bản chính sách và dữ liệu đã duyệt. Offer tiêu chuẩn trong phạm vi đó do Recruiter gửi. Đổi nguồn, số người, giá bán, ngày, lương hoặc phúc lợi làm đổi chi phí thì tính lại theo chính sách hiện hành. Thay đổi điều kiện delivery do HM xác nhận, quy trình tuyển dụng do TAM xử lý, ngoại lệ chế độ do CPO duyệt. Những phê duyệt độc lập có thể chạy song song trên cùng phiên bản.
6. CEO có hai danh sách riêng cho theo dõi và chờ quyết định. Có thể hỏi trực tiếp, trả đúng bên sửa hoặc yêu cầu CPO xem xét lại kèm lý do và tạm dừng cam kết mới. Giữ hiệu lực cam kết cũ trong khi xử lý. Nếu CEO yêu cầu xem lại thì phải trình lại.

## 2. Từ mở tuyển đến đóng nhu cầu

Một JD nội bộ làm căn cứ matching. Mỗi kênh và ngôn ngữ có thể có bản đăng riêng, lưu phiên bản, trạng thái và nguồn ứng viên. Recruiter biên tập trong phạm vi được công khai, duyệt lại nội dung AI gợi ý. Khi yêu cầu gốc thay đổi, đánh dấu bài cần cập nhật, đánh giá lại hồ sơ liên quan, bảo toàn phiếu cũ và nội dung Offer đã gửi. Tích hợp đăng tự động để sau.

Một Primary Recruiter điều phối, nhiều Supporting Recruiter, mỗi Application có một Owner. TAM đặt chỉ tiêu mềm. Tách người tìm nguồn, người screening, người phụ trách từng giai đoạn và người chốt tuyển. Một người gia nhập chỉ được tính một lần.

| Hành động | Phạm vi và xử lý |
|---|---|
| Pause Recruitment | TAM/HM tạm dừng tuyển, giữ phân bổ hiện có |
| Close Remaining Positions | HM đóng các suất trống chưa cam kết, giữ nguyên nhân sự đang làm |
| Reduce Headcount | HM đề xuất, CPO kiến nghị lại số lượng và tài chính, CEO duyệt, COO xử lý ảnh hưởng delivery |
| Cancel Demand | HM hủy khi chưa có cam kết. Có cam kết thì chuyển Cancellation Pending, chặn cam kết mới, đánh giá Offer, phân bổ, chi phí và ngày hiệu lực trước khi chốt |

Gỡ giữ chỗ và hủy phân bổ tương lai phù hợp khi quyết định có hiệu lực. Với người đang làm, ghi ngày release và ngày kết thúc Billing riêng. Giữ lịch sử, tính lại công suất từng người, giao TAM phối hợp Resource Manager tìm dự án. Chỉ khôi phục phân bổ cũ khi còn hiệu lực, không xung đột và đủ xác nhận.

Offer đã gửi hoặc đã nhận lời phải có người xử lý riêng dù Demand đã đóng. Ưu tiên dự án thay thế, tiếp nhận vào bench theo thẩm quyền hoặc thỏa thuận lại ngày bắt đầu. Thu hồi Offer đã nhận lời cần CPO đề xuất, HR/Legal rà soát và CEO duyệt. Không tự gửi thông báo thu hồi.

## 3. Ứng viên, phỏng vấn và dữ liệu

Một Person có nhiều CV, nguồn và Application. Tên và ngày sinh trùng chỉ để cảnh báo. Khi chưa xác minh danh tính, không gộp hoặc khóa chéo hồ sơ. Liên kết bằng ID đã xác minh, lưu nguồn, lịch sử và khả năng hoàn tác khi gộp sai. Phạm vi V2 tập trung Candidate, liên kết Employee khi gia nhập. Mở rộng Alumni và Rehire theo từng giai đoạn.

Interviewer nộp phiếu độc lập. Hiring Decision Owner mặc định là HM, có thể ủy quyền theo Demand. Ý kiến chia rẽ cần lý do chốt. Nếu toàn bộ No Hire, HM muốn tuyển phải có đánh giá chuyên môn độc lập. Không sửa phiếu gốc. Chỉ HM được miễn phiếu không thiết yếu đã quá hạn, ghi lý do và bảo đảm đủ bằng chứng cho mọi tiêu chí bắt buộc.

| Mốc | Suất tuyển và đơn liên quan |
|---|---|
| Offer nháp hoặc chờ duyệt | Cảnh báo xung đột, TAM điều phối nếu nhiều vị trí cùng muốn tuyển |
| Offer Sent | Khóa suất và chặn Offer chính thức thứ hai cho cùng người. Các đánh giá khác có thể tiếp tục có điều phối |
| Offer Accepted | Giữ khóa, tạm dừng đơn khác của cùng người, lưu nguyên nhân, ID Offer, bước cũ, chủ xử lý và hạn xem xét |
| Đủ người nhận lời | Pending Onboarding. Ứng viên dự phòng giữ liên kết và kết quả, không chiếm suất. TAM điều chỉnh số lượng và theo dõi ở ngày 7, 14, 30 |
| Rút, từ chối, hết hạn | Xử lý xong cam kết rồi giải phóng suất. Khôi phục đơn hợp lệ chỉ khi đúng nguyên nhân tạm dừng. Xác nhận lại nguyện vọng trước khi tiếp tục liên hệ |
| Trượt kiểm tra hoặc hủy dự án | Xác định phạm vi ảnh hưởng. HR xử lý vấn đề cần xác minh, không tự động loại toàn bộ đơn. Giữ kín thông tin nhạy cảm |
| Onboarded hoặc bắt đầu phân bổ nội bộ | Ghi nhận đáp ứng thực tế, đóng các đơn không còn phù hợp, kết thúc Standby khi đủ người |

Tách quyền xử lý đơn hiện tại, cơ hội tương lai, liên hệ và chia sẻ với khách. Ghi bằng chứng, mục đích, hiệu lực và rút lại. Không tự chuyển Pending thành Granted. Chặn cả tính điểm, dùng điểm cũ, gợi ý, xử lý lại và chuyển dữ liệu ra dịch vụ AI nếu không đủ quyền. Không dùng CV huấn luyện mặc định.

Mốc thiết kế đề xuất cho Talent Pool là 12 tháng, Contacted 6 tháng nếu có thỏa thuận phù hợp. Không tự gia hạn. Khi không tuyển và không có thỏa thuận lưu tiếp, xử lý xóa/hủy thông tin đã cung cấp theo [Điều 25 Luật 91/2025/QH15](https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/7/91qh.signed.pdf#page=15). HR/Legal cần xác nhận chính sách theo phạm vi áp dụng. Xử lý yêu cầu xóa ở cấp Person, kiểm tra các bản sao và phạm vi từng đơn. Chỉ dùng thống kê đã ẩn danh thực sự khi không còn quyền giữ dữ liệu nhận diện.

Activity SLA đo cập nhật có ý nghĩa, Stage SLA đo thời gian ở một bước, Action SLA theo người chịu trách nhiệm. Cấu hình lịch làm việc, nhắc việc, chuyển cấp, gộp cảnh báo trùng và tự đóng khi giải quyết. Chờ lịch đã hẹn, chờ ứng viên hoặc Standby có ngày theo dõi riêng. Hiển thị KPI đa chiều theo sự kiện, chưa chấm điểm hiệu suất cá nhân tổng hợp.

## 4. Onboarding, Billing và thẩm quyền

Offer Accepted tạo Pre-hire và dự báo nhân sự sắp đến. Cho phép chuẩn bị hồ sơ, thiết bị, tài khoản trước ngày đi làm. Đến ngày, HR Operations ghi nhận đã đến, dời ngày, vắng mặt cần xác minh hoặc rút. Chỉ kích hoạt nhân viên khi thực sự gia nhập và đủ điều kiện bắt buộc. Checklist thiết bị hoặc orientation còn thiếu có người phụ trách và SLA riêng. Không tự xác nhận hoàn thành hay cấp quyền truy cập sớm.

People có thể vận hành độc lập. Khi tích hợp, HRM/People quản lý ID và tình trạng nhân viên chính thức, PM quản lý phân bổ thực tế, Finance quản lý giá thành và đối soát. Talent Radar quản lý tuyển dụng, kế hoạch và dự báo. Tách trạng thái nghiệp vụ khỏi trạng thái đồng bộ, thử lại không tạo trùng. Người rút trước khi gia nhập không tính vào nghỉ việc.

PM xác nhận ngày, tỷ lệ làm việc và ngày đủ điều kiện tính phí theo từng phân bổ. Nếu hợp đồng quy định rõ thì kích hoạt Billing theo điều kiện đã duyệt. AM xác nhận thay đổi thương mại, Finance đối soát hoặc xử lý sai lệch đơn giá. Chi phí bắt đầu sớm hơn Billing phải hiện trong GM. Theo dõi riêng doanh thu có nguy cơ bị ảnh hưởng và hóa đơn thực tế.

13 mẫu vai trò gồm CEO, COO, CPO, AM, HM/PM, Resource Manager, Interviewer, TAM, Recruiter, HR Operations, Finance, Member, Super Admin. Quyền gắn với từng hành động, trường dữ liệu và phạm vi của từng lần giao vai trò. Không cộng quyền của dự án A sang dự án B. Skill Assessor là quyền theo chuyên môn. Super Admin không mặc nhiên có quyền quyết định nghiệp vụ. Ủy quyền có hạn và phạm vi, không làm mất yêu cầu đánh giá độc lập.

## 5. Điều chuyển nội bộ

Mọi nguồn khởi tạo dùng Employee ID đã xác minh. Nhân viên tự ứng tuyển được giữ kín với HM hiện tại đến khi bên nhận đồng ý và nhân viên xác nhận tiếp tục. TAM điều phối đánh giá, Resource Manager điều phối lịch. Chọn tiếp nhận trực tiếp, đánh giá phần thiếu hoặc đánh giá đầy đủ theo bằng chứng và yêu cầu khách hàng.

HM giao xác nhận khả năng release trước khi giữ người, chốt ngày bàn giao sau khi duyệt. Mặc định giữ 3 ngày làm việc, cảnh báo trước 1 ngày, có thể đề nghị gia hạn 1 lần tối đa 2 ngày làm việc với xác nhận của bên quản lý nguồn lực. Chuyển cấp không đặt lại hạn. Hết hạn trả công suất, phải xác nhận lại trước khi phân bổ. Hiệu lực ngân sách xét riêng.

HM phản hồi trong 3 ngày làm việc, có thể đề xuất lịch bàn giao trong 30 ngày. Quá hạn, từ chối hoặc tranh chấp chuyển COO theo phân công mới. Không tự động release vì im lặng. CPO xử lý thay đổi lương, grade, chi phí và chính sách. Báo CEO khi vượt thẩm quyền. Chỉ bên giảm công suất và bên nhận cần xác nhận. Cùng PM thì xác nhận một lần, Resource Manager kiểm tra khi ảnh hưởng delivery. Bench không có bên giao.

Kiểm tra từng khoảng thời gian, bao gồm các lượt giữ còn hạn. Tách Additional Effort có lý do, người duyệt và hạn kết thúc. Khi tranh chấp, dùng cam kết hợp đồng, ngày cần, phương án thay thế, nguyện vọng và tác động tài chính để phân xử. Không tự đổi cam kết. Kiểm tra khóa suất ngay lúc ghi dữ liệu, kể cả khi hai người thao tác đồng thời.

## 6. Khung năng lực và thời hạn bằng chứng

Chọn phương án D cho khung năng lực. Dùng chung thang 1–5 và phiên bản tiêu chí. Chuyên gia từng lĩnh vực viết ví dụ hành vi. Làm trước các kỹ năng thường xuất hiện trong Demand. Hiển thị cùng tiêu chí cho người tự khai, người xác minh và HM tạo nhu cầu.

| Mức | Hành vi quan sát được | Ví dụ Java |
|---|---|---|
| Chưa đánh giá | Thiếu bằng chứng để kết luận | Không suy ra từ chức danh |
| 1 · Cơ bản | Làm tác vụ đơn giản theo hướng dẫn chi tiết | Viết hàm sử dụng collections theo ví dụ |
| 2 · Có hướng dẫn | Hoàn thành tác vụ quen thuộc, cần hỗ trợ khi gặp vấn đề | Xây API CRUD theo mẫu, bổ sung unit test |
| 3 · Độc lập | Tự chịu trách nhiệm phần việc tiêu chuẩn | Thiết kế module, xử lý transaction, kiểm thử và debug |
| 4 · Nâng cao | Giải quyết vấn đề phức tạp, hướng dẫn và review | Chẩn đoán lỗi đồng thời, đo và tối ưu hiệu năng |
| 5 · Chuyên gia | Giải quyết vấn đề mới và tạo chuẩn dùng được ở nhiều đội | Xây phương pháp xử lý sự cố JVM áp dụng trên nhiều dịch vụ |

Không quy đổi thâm niên hoặc grade thành Level. Ngoại ngữ dùng thang tương ứng, tách giao tiếp khỏi chứng chỉ. Chứng chỉ có nơi cấp, trạng thái và hạn. Kinh nghiệm dựa trên khoảng thời gian làm thật, không cộng trùng dự án chạy song song cho cùng kỹ năng.

### Quyết định bổ sung cho V2

- PM xác nhận vai trò, công việc, công nghệ và thời gian sử dụng. Assessor được giao đúng lĩnh vực và mức thẩm quyền xác nhận từng kỹ năng. Không tự duyệt. CPO quản lý khung và xử lý khiếu nại qua người đánh giá độc lập. Ưu tiên Demand đang mở, điều chuyển, promotion rồi nhu cầu phát triển dài hạn.
- Lưu riêng mức tự khai, mức đã xác minh, ngày xác minh, ngày sử dụng gần nhất có bằng chứng, người đánh giá, phiên bản tiêu chí và tài liệu tham chiếu. Kết quả phỏng vấn đủ bằng chứng có thể dùng lại sau khi Assessor xác nhận.
- Mốc mặc định đề xuất cho kỹ năng kỹ thuật là 12 và 24 tháng, cấu hình theo nhóm. Tính từ ngày xác minh hoặc lần sử dụng gần nhất được xác nhận cho đúng kỹ năng và mức năng lực, lấy ngày gần hơn. Chỉ sửa CV hoặc xác nhận có tham gia dự án không làm mới mức đã xác minh.
- Đến 12 tháng có thể dùng bằng chứng còn phù hợp. Trên 12 đến 24 tháng hiển thị cần rà soát, HM xem bằng chứng gần nhất trước khi miễn vòng. Trên 24 tháng hoặc thiếu ngày thì chỉ gợi ý tiềm năng cho yêu cầu bắt buộc, đánh giá đúng phần thiếu trước khi chốt. Không tự hạ level hay hủy phân bổ đang chạy. Điều kiện khách hàng, hạn chứng chỉ và thay đổi tiêu chí trọng yếu được ưu tiên.
- Với nhân viên Java L4 đã ba năm chỉ dùng Python, giữ lịch sử L4 và yêu cầu đánh giá Java có mục tiêu khi vị trí bắt buộc L4. Khi chưa xác minh lại, không hiển thị là sẵn sàng cho yêu cầu đó. Nếu có bất đồng, lưu cả kết luận gốc, bằng chứng mới và quyết định của người đánh giá độc lập.

## 7. Đối chiếu 32 feedback và kiểm thử nghiệm thu

Ưu tiên triển khai theo rủi ro. P0 bảo vệ cam kết, dữ liệu và quyền truy cập. P1 hoàn thiện quyết định và luồng vận hành. P2 tối ưu phối hợp và báo cáo. Mỗi dòng là kết quả mong đợi để QA kiểm tra trên cả giao diện và lớp ghi dữ liệu trong phạm vi được hỗ trợ.

| # | Ưu tiên | Tình huống và kết quả phải đạt |
|---|---|---|
| 01 | P1 | Tuyển ngoài trong ngân sách, khách đã ký, GM 42%. Sau khi CPO kiến nghị, yêu cầu phải chờ CEO duyệt. |
| 02 | P1 | Với ngưỡng mặc định 35%, GM 29,99%, 30% và 34,99% cần giải trình. GM 35% vẫn phải qua CEO. |
| 03 | P1 | Offer đúng trần nhưng thêm signing bonus ngoài dự toán phải tính lại tổng chi phí. Offer chuẩn không cần duyệt lặp. |
| 04 | P1 | Điều chuyển bình thường đủ xác nhận không chờ CPO. Đổi grade chuyển CPO, xung đột delivery chuyển COO. |
| 05 | P1 | TAM được trả HM và báo bất đồng lên CPO. Thử từ chối hẳn bằng giao diện và hàm ghi đều bị chặn. |
| 06 | P1 | Xin 5 duyệt 3, thử riêng từ chối, hoãn có hạn, trả TAM, trả HM cho 2 suất. Không dùng đề xuất lương cũ làm phê duyệt mới. Nếu tối thiểu 4, chưa tự mở tuyển 3. |
| 07 | P1 | Xin 2 duyệt 1. Lịch sử và báo cáo ghi gốc 2, duyệt 1, dư 1, không cộng trùng. |
| 08 | P0 | Hold hết hạn có cảnh báo cạnh quyết định. Ngân sách có thể được duyệt riêng, không tạo phân bổ khi chưa xác nhận lại. |
| 09 | P1 | Chuyển CPO lên CEO sát hạn, giữ nguyên hạn đầu, tính đúng cuối tuần và ngày nghỉ. |
| 10 | P1 | CEO hỏi HM không đổi trạng thái hoặc trả thẳng HM sửa. CPO thấy lịch sử. Phân biệt thiếu quyền và thiếu lý do. |
| 11 | P1 | Đổi cấu hình sàn, thử Demand, Offer vượt trần và đổi nguồn với cùng dữ liệu. Cùng phiên bản cho cùng thẩm quyền. Cam kết cũ trong phạm vi vẫn dùng bản cũ. |
| 12 | P0 | Pipeline được phỏng vấn. Chặn gửi Offer trước khi ký kể cả hồ sơ có ngoại lệ CEO từ phiên bản cũ. |
| 13 | P1 | Đặt 50% trong 6 tháng chỉ tạo đúng 50% đúng kỳ. Đổi 1 người thành 2 người cùng FTE phải có HM xác nhận. |
| 14 | P2 | Sửa lỗi chính tả không chờ CPO. Thêm kỹ năng bắt buộc yêu cầu HM/TAM rà lại, không tự loại hồ sơ. |
| 15 | P0 | Hủy vị trí tương lai của người có 50% ở dự án khác. Giữ nguyên dự án khác, trả 50% khả dụng, lưu lịch sử. Đóng phần thiếu không release người đang làm. |
| 16 | P2 | Hai Recruiter xử lý hai đơn. Đổi Primary không đổi chủ từng đơn, không đếm hai lượt tuyển cùng một người. |
| 17 | P1 | Hire và Next Round đều pass. Decision Owner chốt kèm lý do. Thử toàn bộ No Hire và thiếu phiếu bắt buộc để kiểm tra chặn ngoại lệ sai quyền. |
| 18 | P1 | Người nhận suất cuối rút trước ngày đi làm. Suất mở lại một lần, người dự phòng còn kết quả và liên kết, không tự gửi Offer. |
| 19 | P0 | Kiểm tra bốn nhánh tuyển xong, loại tại Offer, trượt kiểm tra và hủy vị trí. Mỗi đơn bị tạm dừng được đóng, khôi phục hoặc giao xử lý có hạn đúng nguyên nhân. |
| 20 | P0 | Đủ người, hủy vị trí, trượt kiểm tra đều có quyết định xử lý hồ sơ theo phạm vi đồng ý. Không gán Rejected cho lý do thuộc vị trí. |
| 21 | P0 | Đưa hồ sơ Pending vào Pool hoặc Contacted không được tạo Granted. Hồ sơ hết hạn không tiếp tục được gợi ý. |
| 22 | P0 | TAM thấy gợi ý phải truy được hồ sơ được phép xem và lý do đủ điều kiện. Kiểm tra riêng bộ lọc, phân quyền, thời hạn và nhóm Contacted. |
| 23 | P0 | Pending, Withdrawn hoặc hết quyền cho mục đích tương ứng phải chặn chấm mới, chấm lại, điểm lưu sẵn và chuyển dữ liệu ra ngoài. |
| 24 | P2 | Đặt Activity SLA 10 ngày, ngày 6 không báo thiếu cập nhật. Nếu quá Stage SLA, chỉ rõ lý do và người xử lý. Sửa ghi chú không đặt lại thời gian stage. |
| 25 | P0 | Trước ngày đi làm không thể xác nhận Joined, Allocation thực tế hay Billing. Đã gia nhập và đủ điều kiện bắt buộc nhưng thiếu laptop vẫn ghi nhận người, giữ việc IT mở. |
| 26 | P1 | PM xác nhận thực tế, AM xử lý ngày sai kế hoạch. Đối soát từng Allocation, không sinh doanh thu chỉ từ dấu hoàn thành checklist. |
| 27 | P0 | Cùng một người qua đề xuất TAM, nhân viên tự ứng tuyển hoặc Recruiter chọn Internal đều dùng cùng kiểm tra và một hồ sơ. |
| 28 | P0 | PM A không xác nhận thay PM B. Cùng một PM hợp lệ chỉ xác nhận một lần, lưu danh tính, quyền và phạm vi. |
| 29 | P0 | 50% + 50% hợp lệ. 100% + 1% bị chặn dù có lý do. Hai khoảng không trùng được phép, kiểm tra cả ngày biên và lượt giữ tương lai. |
| 30 | P0 | Nhập người nội bộ trùng email phải chọn Employee ID đã xác minh. Không sinh bản ghi hire mới, chỉ onboarding dự án. |
| 31 | P0 | Thử Offer Sent và Accepted chờ kiểm tra qua cả hai đường điều chuyển. Suất đã khóa không bị chiếm hoặc mất Offer. Gửi đồng thời chỉ một thao tác thành công. |
| 32 | P1 | CPO vắng mặt, người có ủy quyền hợp lệ xử lý đúng phạm vi và thời hạn. Sửa JD nhỏ, xác minh Java và Billing chuẩn không chờ CPO. |

### Thứ tự thực hiện và giới hạn đối chiếu

1. Chuẩn hóa định danh, quyền theo phạm vi, lịch sử quyết định và khóa suất. Đối soát hồ sơ trùng, Offer mắc kẹt và phân bổ của vị trí đã hủy trước khi chuyển đổi. Không tự gộp hồ sơ hoặc hủy cam kết cũ.
2. Ưu tiên kiểm tra các ca P0 với dữ liệu mẫu. Sau đó hoàn thiện tài chính, phê duyệt, onboarding, xác minh kỹ năng và SLA. Cập nhật đồng bộ sơ đồ, Settings, nội dung thông báo và kiểm thử.
3. Với #22, đã thấy logic lọc khác nhau nhưng chưa tái hiện chính xác màn hình Jamie biến mất. Với #23, đã thử hàm tính điểm theo quy tắc, chưa có bằng chứng gửi CV sang dịch vụ AI ngoài. Những thử nghiệm hàm nghiệp vụ không xác nhận trạng thái hệ thống production.
