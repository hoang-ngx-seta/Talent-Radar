# Talent Radar · Roadmap chuyên sâu cho tuyển dụng

**Bản thảo sản phẩm · 29/12/2026 · SETA**

Talent Radar giúp đội tuyển dụng trả lời ba câu hỏi. Cần tuyển ai và theo điều kiện nào? Ứng viên nào đáp ứng yêu cầu, dựa trên bằng chứng gì? Khi một Job có nguy cơ trễ, ai có thể can thiệp và hành động nào còn hợp lệ?

## Phạm vi và thứ tự đầu tư

Bảy mảng dưới đây là bảy năng lực của cùng một sản phẩm. R1 cần chạy được một luồng tối thiểu từ tạo yêu cầu đến Joined. Các đợt tiếp theo đào sâu từng khâu. AI hỗ trợ ngay tại bước người dùng đang làm. Trạng thái, quyền, chỉ tiêu, phê duyệt và quyết định tuyển vẫn theo quy tắc nghiệp vụ.

| Đợt đề xuất | Mảng | Điều người dùng làm được sau đợt này | Căn cứ |
|---|---|---|---|
| R1 | Hiring | Phê duyệt đúng nhu cầu và kiểm soát từng chỗ đến khi đóng Job | RQ1–5, HC1–4 và luồng tối thiểu R2–R5 |
| R2 | Talent Acquisition | Tạo danh sách ứng viên phù hợp cho từng Job, giữ đúng nguồn và người phụ trách | CA1–7, AP1, AI1 |
| R3 | Assessment | Ra quyết định tuyển có thể giải thích và dùng lại kết quả đúng điều kiện | AP2–5, AI1 |
| R4 | Offer & Onboarding | Kiểm soát phiên bản Offer đến khi xác nhận đi làm và bàn giao | OF1–5, JN1–3 |
| R5 | Analytics | Biết khâu nào làm mất ứng viên, mất thời gian hoặc ghi nhận sai kết quả | KP1–3 và dữ liệu sự kiện từ R1 |
| R6 | Radar | Phát hiện sớm rủi ro của các Job đang tuyển và truy đến nguyên nhân | Đề xuất sau MVP |
| R7 | Decision Support | Chọn hành động xử lý một Job dựa trên bằng chứng và thẩm quyền | Đề xuất sau MVP |

NT1–3 dùng xuyên suốt để giao việc và nhắc theo quyền. Mã trong bảng là tham chiếu đến [36 Story V28](https://seta-talentradar.atlassian.net/issues/?jql=project%20%3D%20TR%20AND%20labels%20%3D%20Recruitment-V28%20ORDER%20BY%20key%20ASC). Đây là thứ tự ưu tiên đề xuất, chưa phải phân bổ sprint hay ngày phát hành. Mỗi mục **Đào sâu** là đề xuất mới để PO duyệt.

### Ranh giới với WorkVerity

WorkVerity phụ trách tám hạng mục đã chuyển phạm vi gồm quản lý ngoại lệ tập trung, phản hồi chất lượng AI, kho kỹ năng nhân viên, khả dụng nguồn lực, dự báo nhu cầu nhân sự, phân tích khoảng cách kỹ năng, mô phỏng phương án nhân lực và đo độ chính xác dự báo.

Talent Radar quản lý yêu cầu đã phát sinh, ứng viên, đơn, phỏng vấn, Offer và kết quả tuyển. Khi cần điều chuyển, Talent Radar tiếp nhận thông tin được phép từ WorkVerity và ghi tác động đến HC của Job. WorkVerity quản lý phân bổ thực tế và hồ sơ nhân viên gốc. Mọi khóa giao dịch và kiểm tra quyền tại bước tuyển dụng vẫn giữ nguyên.

## 1 · Hiring — Từ yêu cầu đến từng chỗ tuyển

**Quyết định chính.** HM xác định cần người nào và ngày cần. TAM lập phương án. CPO hoặc CEO quyết định có được mở tuyển theo các điều kiện đó hay không.

| Điểm làm việc | Hành vi cần có |
|---|---|
| Phiếu yêu cầu | Chọn có hoặc chưa có dự án. Hiện trường bắt buộc, quyền xem giá bán và tuyến duyệt theo nhánh. AI đọc JD thành bản nháp để người lập xác nhận yêu cầu bắt buộc, ưu tiên và phần còn thiếu. |
| Phương án tuyển | TAM tách HC chính thức và dự phòng, phân bổ cho Job và nguồn, đặt trọng số mặc định, chốt ngân sách và ngày cần. Không cộng dự phòng vào chỉ tiêu. |
| Hồ sơ phê duyệt | Hiện thay đổi giữa các phiên bản theo quyền, căn cứ tài chính, lý do trả và người phải xử lý. Chưa có dự án thì bỏ HM và CEO quyết định đầu tư sau CPO. |
| Theo dõi từng Job | Tách Joined, cam kết, khóa tạm và chỗ còn dùng. TAM đối chiếu lịch và cam kết trước khi đóng. Đã duyệt hủy thì xử lý theo S11. |

**Đào sâu.** Thêm bản xem trước tác động ngay trên Request Change. Nếu giảm HC từ 5 xuống 3 khi đã Joined 2 và còn 2 cam kết, chỉ ra phần vượt 1 chỗ, các đơn liên quan và lý do chưa thể trình. Thay đổi JD phải chỉ ra vòng đánh giá cần rà lại. Chỉ đổi trọng số thì lưu phiên bản và giữ kết quả cũ.

**Điều kiện nghiệm thu.** Mỗi chỗ truy được về yêu cầu đã duyệt. Hai nguồn không chiếm cùng chỗ cuối. Đo thời gian từ gửi đến duyệt cuối, tỷ lệ trả vì thiếu dữ liệu và số trường hợp vượt HC.

## 2 · Talent Acquisition — Từ nguồn ứng viên đến danh sách sơ tuyển

**Quyết định chính.** Recruiter nên liên hệ ai cho Job này, đã có ai phụ trách và còn điều kiện nào cần xác minh?

1. **Tiếp nhận.** Lưu CV gốc, nguồn, người tìm, người nhập và phiên bản. AI trích xuất dữ liệu và hiển thị phần thay đổi trước khi lưu. Email trỏ đến A nhưng điện thoại trỏ đến B thì chuyển TAM xác minh.
2. **Tìm hai chiều.** Từ JD tìm người hoặc từ một hồ sơ tìm Job đang mở. Backend lọc quyền và điều kiện dùng AI trước tìm kiếm. Cho phép sơ tuyển độc lập khi chưa gắn Job.
3. **Lập danh sách.** Tách điều kiện bắt buộc, mức đáp ứng ưu tiên, ngày có thể đi làm, lương mong muốn theo quyền và dữ liệu còn thiếu. Một ứng viên có thể có nhiều đơn riêng.
4. **Liên hệ và bàn giao.** Theo dõi kết quả từng lần liên hệ, lịch hẹn Future Pool và người phụ trách. Bàn giao một đơn không chuyển các đơn còn lại hay thay đổi người tìm nguồn.

**Đào sâu.** Trước khi tìm mới, gợi ý người từng đạt vòng phù hợp ở Job khác nhưng chưa được tuyển vì vị trí đã đủ. Hiện lý do kết thúc cũ, ngày liên hệ gần nhất và điều kiện dùng lại. Recruiter xác nhận trước khi liên hệ. Không tự mở đơn cũ, bỏ qua Blacklist hoặc dùng hồ sơ đã rút đồng ý.

**Điều kiện nghiệm thu.** Recruiter giải thích được vì sao một người có mặt trong danh sách. Đo thời gian từ khi mở Job đến danh sách đầu tiên được HM hoặc người phụ trách chuyên môn chấp nhận, tỷ lệ qua sơ tuyển theo nguồn và số hồ sơ ngoài quyền xuất hiện.

## 3 · Assessment — Từ tiêu chí đến quyết định tuyển

**Quyết định chính.** Hội đồng đã có đủ bằng chứng cho từng tiêu chí bắt buộc chưa, còn cần kiểm tra điều gì?

| Bước | Đầu ra |
|---|---|
| Thiết kế đánh giá | Mỗi tiêu chí của JD gắn với vòng, người đánh giá và bằng chứng cần thu thập. Tách tiêu chí bắt buộc và ưu tiên. |
| Chuẩn bị | AI trả kết luận, giá trị thực tế và trích dẫn theo tiêu chí. Backend tính điểm theo phiên bản trọng số Job. Người phỏng vấn xem câu hỏi gợi ý cho phần chưa đủ bằng chứng. |
| Đánh giá | Lưu nhận xét, kết luận và bằng chứng riêng từng vòng. Phân biệt đã phỏng vấn nhưng chưa kết luận với không đạt. |
| Dùng lại kết quả | Kiểm tra hạn và tiêu chí. Vòng khách hàng cần cùng khách hàng, vị trí tương đương và bằng chứng đồng ý. HM đích hoặc CPO/người được chỉ định cho Job chưa có dự án xét từng vòng. |
| Quyết định | Tách công nhận vòng khỏi quyết định tuyển. Khi nhiều Job cùng chọn, TAM chốt một Job và ghi lý do trước khi lập Offer. |

**Đào sâu.** Thêm màn hình đối chiếu nhận xét khác nhau theo tiêu chí. Ví dụ CV ghi 5 năm Java nhưng chỉ có bằng chứng 2 năm Spring Boot. Hiện riêng hai dữ kiện, câu hỏi cần làm rõ và người kết luận. Không tự suy ra số năm Spring Boot hoặc tự loại vì thiếu thông tin.

**Điều kiện nghiệm thu.** Mở lại quyết định thấy đúng JD, trọng số và bằng chứng tại thời điểm đánh giá. Đo thời gian chờ phản hồi, tỷ lệ vòng được công nhận hợp lệ và tỷ lệ kết luận AI có trích dẫn đúng trên mẫu kiểm thử.

## 4 · Offer & Onboarding — Từ đề nghị tuyển đến bàn giao

**Quyết định chính.** Phiên bản nào được phép gửi, ứng viên đã cam kết đến đâu và khi nào được tính là thực nhận?

1. **Lập và duyệt.** Chỉ một Job đã được chọn. Kiểm tra từng khoản chi, tổng chi phí, trần thương lượng và cấp duyệt. Tách quyền xem Bill Rate và lương Offer.
2. **Gửi và thương lượng.** Khi gửi lần đầu, khóa tạm một chỗ cho cả hai nguồn. Nếu chưa rõ kết quả, đối soát trước khi gửi lại hoặc hoàn tất hủy. Nếu V1 hết hạn khi V2 đang gửi, giữ một chỗ đến khi xác minh V2.
3. **Trước ngày đi làm.** Tách Accepted khỏi Joined. Ghi ngày dự kiến, người xác nhận, thay đổi lịch, tình trạng liên hệ và nghĩa vụ còn mở. Chỉ đổi lịch nhắc sau khi TAM duyệt dời ngày.
4. **Ngày thực tế.** HM tiếp nhận xác nhận nếu có dự án, Recruiter phụ trách xác nhận nếu chưa có dự án. Khi rút hoặc vắng, Recruiter xác minh và TAM xác nhận hoàn tất trước khi trả chỗ.
5. **Bàn giao.** Ghi Joined và bàn giao WorkVerity đúng một lần. Nghi trùng nhân viên thì giữ Joined và chờ HR WorkVerity xác minh. Tách ngày đi làm, ngày vào dự án và ngày bắt đầu tính phí.

**Đào sâu.** Thêm trang xác nhận trước ngày đi làm cho ứng viên. Cho xem lịch đã xác nhận, đầu mối liên hệ, gửi đề nghị đổi ngày hoặc báo rút. Ghi nhận ý định để Recruiter xử lý. Không tự sửa ngày, trả HC hay tạo hồ sơ nhân viên.

**Điều kiện nghiệm thu.** Không có hai Offer hiệu lực song song cho một ứng viên. Đo Accepted trên Offer đã gửi, Joined trên số đã nhận lời đến hạn, tỷ lệ dời ngày và thời gian từ Joined đến bàn giao thành công.

## 5 · Analytics — Hiểu kết quả và điểm nghẽn

**Quyết định chính.** TAM và CPO cần cải thiện bước nào, ở nhóm Job nào và dựa trên mẫu dữ liệu nào?

| Góc nhìn | Cách tính và câu hỏi cần trả lời |
|---|---|
| Phễu tuyển dụng | Theo cùng nhóm đơn vào kỳ, bao nhiêu đơn từ sơ tuyển đến phỏng vấn, Offer, Accepted và Joined? Hiện riêng đơn chưa kết thúc. Chuyển giữa đếm người và đếm đơn phải ghi rõ đơn vị. |
| Thời gian | Tách thời gian chờ duyệt, tìm nguồn, chờ hội đồng, chờ Offer và chờ đi làm. Hiện trung vị và nhóm 10% chậm nhất. Việc đang mở có tuổi chờ riêng. |
| Chất lượng nguồn | So tỷ lệ qua vòng, nhận lời và thực nhận theo nguồn, loại Job và cấp bậc. Hiện cỡ mẫu. Chưa có dữ liệu thử việc từ WorkVerity thì để chưa xác định. |
| Ghi nhận đóng góp | Sourcing theo người tìm. Successful Hire theo Recruiter phụ trách đơn lúc xác nhận Joined. Điều chuyển là Internal Placement. Ghi vào kỳ ngày đi làm thực tế. |
| Kết quả kinh doanh | Tách HC gốc, HC hiệu lực, hủy và dự phòng. Theo dõi ngày đáp ứng và mục tiêu tài chính theo quyền. Đã nhận 3/5 rồi hủy 2 thì hiển thị cả 60% kế hoạch gốc và 100% nhu cầu hiệu lực, vẫn là S11. |

**Đào sâu.** Cho đi từ một tỷ lệ vào danh sách đơn cấu thành tử số, mẫu số và lý do bị loại khỏi phép tính. Khi tỷ lệ nhận lời giảm, TAM xem được thay đổi tập trung ở nhóm lương, thời gian chờ duyệt hay nguồn nào. Hiển thị mối liên hệ quan sát được, tránh kết luận nguyên nhân khi chưa đủ bằng chứng.

**Điều kiện nghiệm thu.** Đối chiếu được cùng kỳ giữa báo cáo và lịch sử đơn. Theo dõi số chênh lệch, độ đầy đủ dữ liệu và tỷ lệ đáp ứng đúng hạn. Chốt cách xử lý hủy và mốc ngày chuẩn trước khi đặt mục tiêu.

## 6 · Radar — Phát hiện rủi ro trên các Job đang tuyển

**Quyết định chính.** Hôm nay TAM cần chú ý Job nào trước khi trễ hạn? Phạm vi đề xuất chỉ dùng nhu cầu đã phát sinh và diễn biến tuyển dụng thực tế.

| Tín hiệu | Căn cứ hiển thị | Khi nào hết cảnh báo |
|---|---|---|
| Có nguy cơ thiếu người đúng ngày | HC chính thức, Joined, số cam kết có ngày dự kiến trong hạn và số chưa rõ ngày. Hiện từng cam kết trễ. | Đã đủ thực nhận hoặc các cam kết trong hạn đã bù phần thiếu. Vẫn theo dõi đến Joined. |
| Thiếu ứng viên ở vòng cuối | Job đang mở còn chỗ nhưng không có đơn đủ điều kiện sang bước tiếp theo trong thời gian cấu hình | Có đơn đủ điều kiện, hết nhu cầu hoặc Job dừng tuyển. |
| Chậm kết luận phỏng vấn | Buổi đã diễn ra, chưa có kết luận, đã vượt mốc theo lịch làm việc | Đã có kết luận hoặc vòng được xử lý theo quy trình. |
| Offer có nguy cơ mất hiệu lực | Bản được phép phản hồi sắp hết hạn, chưa nhận phản hồi, đã kiểm tra phiên bản và khóa | Có phản hồi, được thay thế hoặc đã xử lý hết hạn. Không nhắc ứng viên nhận lời bản bị khóa. |

**Đào sâu.** Mỗi cảnh báo có số liệu gốc, thời điểm cập nhật, lý do, người phụ trách và liên kết đến Job hoặc đơn. Gom các tín hiệu cùng nguyên nhân trên một Job, sử dụng Việc của tôi để nhắc đúng người. Job khóa vẫn hiển thị rủi ro về thời hạn, nhưng không gợi ý tuyển mới trái quyền. Phân biệt thiếu dữ liệu và thiếu người.

**Điều kiện nghiệm thu.** TAM tự kiểm chứng được từng cảnh báo mà không cần đọc điểm AI. Đo thời gian từ cảnh báo tới hành động, tỷ lệ cảnh báo trùng và số Job trễ mà không có cảnh báo trước. Bắt đầu bằng quy tắc minh bạch trước khi thử xếp hạng bằng AI.

## 7 · Decision Support — Chọn hành động có thể thực hiện

**Quyết định chính.** Với một tín hiệu cụ thể, ai được làm gì ngay, cần thêm căn cứ nào và trường hợp nào phải trình duyệt?

| Tình huống | Lựa chọn được trình bày | Giới hạn |
|---|---|---|
| Thiếu ứng viên phù hợp | Xem lại người từng đạt vòng liên quan, tìm thêm trong nguồn hợp lệ hoặc đề nghị sửa tiêu chí | Đổi tiêu chí đã duyệt qua Request Change. Không tự hạ yêu cầu. |
| Chậm kết luận | Nhắc người đang giữ việc, xem vòng đủ điều kiện công nhận hoặc xin bổ sung bằng chứng | Không tự công nhận, chấm đạt hay bỏ vòng bắt buộc. |
| Nhiều Job cùng chọn một người | So nguyện vọng, hạn cần người, bằng chứng phù hợp và ngân sách trong phạm vi quyền | TAM chọn một Job, ghi lý do. Nếu HM bất đồng, trình CPO. |
| Cam kết có ngày đến muộn | Xác minh lại ngày, đề nghị điều chỉnh hạn hoặc xử lý cam kết hiện tại đúng quy trình | Ngày dự kiến trễ không giải phóng chỗ. Không tự gửi thêm Offer. |
| Offer thay đổi điều khoản | So từng khoản với bản đã duyệt, xác định tuyến duyệt tiếp theo | AI có thể tóm tắt thay đổi. Quy tắc thẩm quyền quyết định tuyến duyệt. |

**Đào sâu.** Khi mở một cảnh báo, hiển thị hành động được phép, phương án đang bị chặn và lý do. Người phụ trách chọn, ghi căn cứ và mở đúng biểu mẫu với dữ liệu đã điền sẵn. Kiểm tra lại quyền, phiên bản và HC khi xác nhận. Sau khi xử lý, lưu kết quả để Analytics đo thời gian giải quyết và tỷ lệ phải làm lại.

**Điều kiện nghiệm thu.** Mỗi đề xuất truy được về dữ liệu nguồn. Không đề xuất thao tác đã mất quyền hoặc tự thay đổi trạng thái. Đo thời gian từ phát hiện đến quyết định, số lần bị trả do thiếu căn cứ và kết quả sau quyết định.

## Ví dụ xuyên suốt · Job Java cần 5 người ngày 1/4

Giả định ngày 25/3 đã có 2 Joined, 1 Offer được nhận lời với ngày đi làm 30/3 và 1 điều chuyển đã xác nhận nhưng chỉ bắt đầu ngày 15/4. Không có khóa tạm.

| Góc nhìn | Kết quả |
|---|---|
| Hiring | Còn cần 3 người thực nhận. Đã có 2 cam kết. Tối đa 1 chỗ có thể cam kết thêm nếu các điều kiện khác đều đạt. |
| Talent Acquisition | Tìm ứng viên có khả năng đi làm trước 1/4 trong nguồn được phép liên hệ. |
| Assessment | Đối chiếu vòng đã đạt với JD hiện tại và xác minh phần còn thiếu trước quyết định tuyển. |
| Offer & Onboarding | Gửi Offer cho chỗ cuối sẽ đưa số chỗ khả dụng về 0. Tiếp tục theo dõi người dự kiến đi làm ngày 30/3. |
| Analytics | Báo cáo hiện có 2/5 thực nhận. Hai cam kết chưa được tính vào Joined. |
| Radar | Chỉ 3/5 vị trí có người đã bắt đầu hoặc có cam kết trong hạn. Còn 2 vị trí có nguy cơ trễ dù chỉ có 1 chỗ trống. |
| Decision Support | TAM xử lý song song việc tuyển cho 1 chỗ và xác minh lại ngày bàn giao 15/4. Nếu không đổi được ngày, trình điều chỉnh phù hợp. Không gửi 2 Offer để bù 2 vị trí có nguy cơ trễ. |

## Việc cần chốt trước khi lập kế hoạch giao hàng

- **R1.** Chọn nhóm pilot và thống nhất thời điểm bật gửi Offer trực tuyến. Khi bật phải có khóa chỗ, kiểm soát phiên bản và đối soát cùng đợt. Ghi sự kiện báo cáo từ ngày đầu.
- **Dữ liệu.** Chốt hai [ngoại lệ còn mở](Requirement/backlog/ngoai-le-v28.md) về rút đồng ý khi còn cam kết và xung đột giữa Joined với xác nhận vắng. Kiểm tra mã bàn giao và quyền sử dụng dữ liệu WorkVerity.
- **R6–R7.** Thử trước cảnh báo nguy cơ thiếu người đúng ngày và hành động tương ứng cho TAM. So với danh sách Job TAM đang theo dõi thủ công trước khi mở rộng.
- **Đo lường.** Lấy đường cơ sở từ nhóm pilot, chốt mục tiêu với PO và ước lượng cùng đội phát triển. Các chỉ số trên là đề xuất đo, chưa phải cam kết hiệu suất.

## Tài liệu đối chiếu

[Lộ trình R1–R5](03-roadmap.md) · [Chỉ số](11-metrics.md) · [15 quyết định PO](Requirement/PO-V28-2026-12-29.md) · [Hiring V28](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3507170) · [AI Service](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3572550)
