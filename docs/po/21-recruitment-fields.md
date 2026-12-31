# 21. Từ điển dữ liệu tuyển dụng

[15 quyết định PO ngày 29/12/2026](Requirement/PO-V28-2026-12-29.md) được ưu tiên khi có khác biệt về Hiring và phạm vi sản phẩm.

Bản rà soát 24/12/2026 cho PO, Dev và QA. Phạm vi là bản Recruitment V2 local. Các mục 1–3 và 7 mô tả dữ liệu, mục 4–5 giải thích cách xử lý và mục 6 dành cho UAT. Ví dụ dùng dữ liệu giả.

**Cách đọc bảng** — Dấu * chỉ trường cần có khi gửi yêu cầu hoặc lưu hồ sơ. Điều kiện riêng ghi ngay trong dòng. Ô nhập mặc định trống nếu không nêu giá trị. “Đọc” nghĩa là hệ thống có thể điền từ văn bản theo quy tắc hiện tại. Người nhập cần xác nhận kết quả. Tên trong dấu nháy là khóa trên form hoặc trong dữ liệu.

**Quyền** — HM lập yêu cầu. TAM có thể soạn thay theo quy trình xác nhận của HM. TA phụ trách nhập hồ sơ, người tham gia đánh giá chỉ xem phần được cấp quyền. Quyền xem và sửa phải kiểm tra riêng theo [phân quyền](08-access.md) và [quyết định PO](16-quyet-dinh.md). Không suy ra quyền đọc CV, giá bán hoặc lương từ quyền xem danh sách Job. Các mục có dữ liệu tài chính ghi riêng bên dưới.

## 1. JD và yêu cầu tuyển dụng

Job quản lý nhu cầu và số người được phép tuyển. JD mô tả công việc. Một tài liệu JD có thể điền trước một phần yêu cầu. Số người đề xuất, mức được duyệt và số Offer còn được gửi là [ba số liệu khác nhau](recruitment-headcount.md).

### 1.1. Nội dung JD

| Trường Việt / Anh | Kiểu và nguồn | Ý nghĩa, kiểm tra và ví dụ |
|---|---|---|
| Tệp JD / JD file `attachment` | Tải tệp | TXT, PDF hoặc DOCX tối đa 1 MiB. Giữ tên, nội dung và bản gốc. Có thể nhập tay nếu không có tệp. |
| Vị trí / Position* `title` | Chữ, đọc hoặc nhập | Tên công việc sau khi bỏ khoảng trắng hai đầu phải còn nội dung. Ví dụ Backend Developer. |
| Dự án / Project* `client` | Chọn một, đọc hoặc chọn | Dự án sử dụng nhân sự, ví dụ AVIA. Nếu chọn N/A phải giải trình. |
| Cấp bậc / Level `grade` | Chọn một trên form tạo, đọc hoặc nhập trên form cũ | Cấp bậc mục tiêu, ví dụ Senior. Hiện form cho phép để trống. |
| Kỹ năng bắt buộc / Required skills* `skills` | Danh sách, đọc hoặc nhập | Tách bằng dấu phẩy, gộp tên trùng không phân biệt hoa thường. Phải còn ít nhất một kỹ năng, ví dụ Java, SQL. |
| Mức kỹ năng / Skill level `levels` | Số theo kỹ năng, nhập | Thang 1–5. Khi lập tiêu chí, để trống dùng 1. Ví dụ Java L4. |
| Kinh nghiệm / Experience `experience` | Số theo kỹ năng, nhập | 0–60 năm, tiêu chí mặc định 0. Ví dụ Java 3 năm, SQL 1 năm. |
| Kỹ năng ưu tiên / Preferred skills `bonus` | Chữ, nhập | Kỹ năng cộng điểm, ví dụ Kafka. Tách khỏi phần mô tả điểm cộng. |
| Mô tả / About the role `description` | Đoạn văn, đọc hoặc nhập | Mục tiêu của vị trí, ví dụ xây dịch vụ thanh toán. |
| Trách nhiệm / Responsibilities `responsibilities` | Đoạn văn, đọc hoặc nhập | Công việc cần làm, ví dụ thiết kế API. |
| Yêu cầu / Requirements `requirements` | Đoạn văn, đọc hoặc nhập | Điều kiện chuyên môn, ví dụ có kinh nghiệm vận hành hệ thống. Không tự tạo kỹ năng từ đoạn này. |
| Điểm cộng / Nice to have `preferred` | Đoạn văn, đọc hoặc nhập | Tiêu chí bổ sung, ví dụ từng làm tại ngân hàng. |
| Phúc lợi / Benefits `benefits` | Đoạn văn, đọc hoặc nhập | Nội dung giới thiệu quyền lợi. Điều khoản gửi ứng viên cần kiểm tra lại ở Offer. |
| Loại hợp đồng / Contract type `contract` | Chữ, đọc hoặc nhập | Loại hợp đồng trên yêu cầu, ví dụ Full-time. Kiểm tra lại khi lập Offer. |

### 1.2. Số lượng và thời gian

Các trường dưới đây do người lập yêu cầu nhập, trừ giá trị tính tự động. Trình đọc JD hiện không điền các trường này.

| Trường Việt / Anh | Kiểu | Ý nghĩa, kiểm tra và ví dụ |
|---|---|---|
| Số người / Headcount* `qty` | Số nguyên | Tối thiểu 1. Ví dụ 3 người. Form tạo cho phép tách số người tuyển mới và thay thế. |
| Effort mỗi người / Effort per person* `requiredPct` | Phần trăm | 1–100, mặc định 100. Ví dụ mỗi người dành 50% thời gian. |
| Tổng FTE / Total FTE | Chỉ đọc | Số người × Effort / 100, hiển thị tối đa 2 chữ số thập phân. 3 × 50% = 1,5 FTE, vẫn cần 3 người. |
| Điều kiện triển khai / Staffing requirement `staffing` | Chọn một | Khi cần hơn 1 người, chọn Flexible (linh hoạt), Minimum (đủ tối thiểu) hoặc All (đủ cả nhóm). |
| Tối thiểu / Minimum people `minPeople` | Số nguyên | Bắt buộc khi chọn Minimum. Từ 1 đến số người yêu cầu. |
| Cần trước ngày / Start date* `due` | Ngày | Mốc cần nhân sự, từ hôm nay khi tạo mới. |
| Ngày kết thúc / Allocation end `endDate` | Ngày | Kết thúc phân bổ, không sớm hơn ngày bắt đầu. |
| Địa điểm / Location* `city` | Chọn một trên ứng dụng | Nơi làm việc, ví dụ Hà Nội. Form độc lập cho nhập chữ. |
| Ưu tiên / Priority* `priority` | Chọn một | Danh mục Priority, mặc định Medium. |
| Loại nhu cầu / Demand type `demandType` | Chọn một | Khi tuyển mới chọn Pipeline, Confirmed, Strategic hoặc Internal. |
| Tuyển thay thế / Backfill `kind` | Hộp kiểm | Bật để xác định vị trí trống cần tuyển bù. |
| Số vị trí thay thế / Backfill count `backfillCount` | Số nguyên | Số mã cần cung cấp khi thay thế, mặc định kiểm tra 1, tối đa bằng số người. |
| Mã vị trí trống / Vacant position ID `vacancy` | Danh sách mã | Khi thay thế, nhập đủ mã cách nhau bằng dấu phẩy. Chặn mã lặp và mã đang được yêu cầu ở Job khác còn mở. |
| Vì sao cần tuyển / Justification `purpose` | Đoạn văn | Bắt buộc khi dự án là N/A. Ví dụ xây đội nghiên cứu nội bộ. |

### 1.3. Thương mại và đề xuất nguồn

Chỉ hiển thị ô sửa giá bán cho HM hoặc người có quyền sửa giá trong ứng dụng. Kiểm tra quyền cả khi xuất file. Các trường thương mại dưới đây do người có quyền nhập hoặc xác nhận.

| Trường Việt / Anh | Kiểu và nguồn | Ý nghĩa, kiểm tra và ví dụ |
|---|---|---|
| Phụ trách khách hàng / Account Manager `am` | Chữ, gợi ý theo dự án | Người xác nhận thông tin thương mại. Kiểm tra lại khi đổi dự án. |
| Mã hợp đồng / Contract reference `contractRef` | Chữ | Mã đối chiếu, ví dụ CT-012. Có mã chưa đủ để kết luận hợp đồng đã ký. |
| Số tháng tính phí / Billable months `months` | Số | Từ 1 nếu nhập. Ví dụ 6 tháng. |
| Giá bán / Rate `inputRate` | Số | Tối thiểu 0,01 nếu nhập. Ví dụ 200 USD/ngày. Để trống khi chưa biết. |
| Tiền tệ / Currency `currency` | Chọn một | USD hoặc VND của giá bán. |
| Đơn vị / Unit `unit` | Chọn một | Day hoặc Month. Xem [quy đổi](11-metrics.md). |
| Tỷ giá / Exchange rate `fx` | Số | Cả form tạo và sửa đều hiện tỷ giá khi chọn VND. Bắt buộc nếu đã nhập giá bán VND, tối thiểu 1 VND/USD. |
| Dự phòng / Fallback plan `backup` | Đoạn văn | Cách xử lý khi kế hoạch thay đổi. Không tự tạo yêu cầu điều chuyển. |
| Nhân sự nội bộ / Internal staff `hmInternal` | Chọn nhiều từ gợi ý | ID nhân sự HM đề xuất. Chỉ tính người còn trong danh sách phù hợp. |
| Kho ứng viên / Talent Pool `hmTalent` | Chọn nhiều từ gợi ý | ID hồ sơ được chọn. Tổng số chọn từ hai nguồn không vượt số người cần tuyển. |
| Tuyển ngoài / External sourcing `external` | Hộp kiểm | Chỉ có hiệu lực nếu còn nhu cầu sau hai nguồn trên. |
| Lý do đề xuất nguồn / Sourcing reason `hmReason` | Đoạn văn | Bắt buộc khi vẫn tuyển ngoài và còn người nội bộ phù hợp chưa chọn. |

## 2. CV và hồ sơ ứng viên

### 2.1. Nguồn và quyền sử dụng

TA chọn nguồn trước khi tải CV. Nguồn nội bộ mở luồng điều chuyển riêng, chọn nhân viên và Job đã duyệt. Các điều kiện lưu CV dưới đây áp dụng cho hồ sơ ngoài.

| Trường Việt / Anh | Kiểu và nguồn | Ý nghĩa, kiểm tra và ví dụ |
|---|---|---|
| Người tạo hồ sơ ứng viên | Hệ thống ghi nhận | Lưu tài khoản tạo hồ sơ lần đầu. Khi Recruiter khác thêm đơn hoặc bổ sung CV, giữ người tạo và nguồn ban đầu. |
| Nhóm nguồn / Candidate source* `sourceKind` | Chọn một | Internal, Talent Pool, Contacted hoặc New candidate. Lưu nguồn ban đầu vào `origin`. |
| Kênh / Source `channel` | Chọn một từ Source | Kênh chi tiết. Nếu bỏ trống, `source` nhận nhóm nguồn. |
| Xử lý hồ sơ / Application consent* `consent` | TA xác nhận | Cần trước khi tải CV. Hệ thống ghi thời điểm, nguồn ghi nhận và phiên bản chính sách vào `consentLog`. |
| Cơ hội tương lai / Future opportunities `future` | Hộp kiểm | Bắt buộc với nguồn Talent Pool. |
| Ngày hẹn liên hệ lại | Ngày | Recruiter chọn khi đưa vào Future Pool. Đến hạn nhắc Recruiter, quá hạn chưa xác nhận thì hiển thị cho TAM. |
| Lý do vào Future Pool | Văn bản | Ghi lý do ứng viên chưa sẵn sàng nhận việc. |
| Liên hệ lại / Future contact `contact` | Hộp kiểm | Bắt buộc với nguồn Contacted. |
| Chia sẻ với khách / Client sharing `share` | Hộp kiểm | Quyền riêng, không tự bật theo quyền xử lý hồ sơ. |
| Hạn lưu / Retention deadline `retainUntil` | Ngày | Mặc định demo cộng 183 ngày cho Contacted, 365 ngày cho nguồn khác. Cần đối chiếu chính sách trước khi dùng thực tế. |
| Tệp CV / Resume* `cv` | Tải tệp | PDF, DOC, DOCX, TXT, PNG, JPG hoặc JPEG, tối đa 1 MiB. Có thể giữ tệp và nhập tay khi không đọc được chữ. |
| Văn bản CV / Resume text `cvText` | Hệ thống | Văn bản trích xuất để đối chiếu. Nhận được file ảnh chưa đồng nghĩa đã nhận dạng được chữ. |

### 2.2. Hồ sơ cá nhân

| Trường Việt / Anh | Kiểu và nguồn | Ý nghĩa, kiểm tra và ví dụ |
|---|---|---|
| Họ tên / Candidate name* `name` | Chữ, đọc hoặc nhập | Phải còn nội dung sau khi bỏ khoảng trắng. Kiểm tra kỹ nếu lấy từ dòng đầu CV. |
| Vị trí ứng tuyển / Applied position `position` | Chữ, nhập | Nguyện vọng, ví dụ Backend Developer. Nhập tên này chưa tạo liên kết Job. |
| Email `email` | Email, đọc hoặc nhập | Cần email hoặc điện thoại. Nếu có email phải đúng định dạng. Ví dụ an@example.com. |
| Điện thoại / Phone `phone` | Chuỗi, đọc hoặc nhập | 7–15 chữ số, cho phép dấu + ở đầu, khoảng trắng, chấm, gạch nối và ngoặc. Giữ số 0 đầu. |
| Cấp bậc / Seniority `seniority` | Chọn một, đọc hoặc chọn | Đối chiếu danh mục Seniority, ví dụ Middle. |
| Số năm kinh nghiệm / Years of experience `years` | Số, đọc hoặc nhập | Không âm, cho phép số lẻ. Ví dụ 3,5 năm tổng kinh nghiệm. |
| Kỹ năng / Skills `skills` | Danh sách, đọc hoặc nhập | Tách bằng dấu phẩy, trình đọc cũng chuyển dấu chấm phẩy và gạch đứng thành dấu phẩy. |
| Ngoại ngữ / Languages `languages` | Chữ, đọc hoặc nhập | Giữ thông tin được khai, ví dụ English B2. |
| Ngày sinh / Date of birth `birthday` | Ngày, đọc hoặc nhập | Không sau hôm nay. Kiểm tra lại ngày và tháng nếu bản gốc mơ hồ. |
| Tỉnh thành / Province or city `city` | Chọn một | Danh mục Work location, phản ánh nơi ở của ứng viên. |
| Vùng / Region `region` | Hệ thống | Tra theo tỉnh thành. Hiển thị gạch ngang khi chưa có ánh xạ. |
| Cách liên hệ / Contact method `method` | Chọn một mỗi dòng | Chọn từ Contact method nếu thêm dòng liên hệ. |
| Thông tin liên hệ / Contact details `detail` | Chữ, nhập | Mỗi dòng đã thêm cần giá trị có nội dung. Lưu theo cặp trong `contacts`. |
| Lương kỳ vọng / Expected salary `expected` | Chữ, nhập | Ghi rõ tiền tệ và kỳ, ví dụ 2.000 USD/tháng. Không dùng trực tiếp làm mức Offer. |
| Ngày sẵn sàng / Available from `available` | Ngày, nhập | Ngày ứng viên có thể bắt đầu. Đối chiếu với ngày cần người của từng Job. |
| Người giới thiệu / Referred by `referrer` | Chữ, nhập | Người giới thiệu hồ sơ. |
| Người tìm nguồn / Sourced by `finder` | Chọn một từ đội tuyển dụng | Người tìm thấy ứng viên, có thể khác người phụ trách đơn. |
| Ghi chú / Additional notes `extraNote` | Đoạn văn, nhập | Ví dụ chỉ nhận lịch phỏng vấn buổi chiều. |
| Gắn JD / Attach JD `jobs` | Chọn từ Job đã duyệt | Có thể để trống. Có thể chọn nhiều vị trí trước Offer, mỗi vị trí tạo một đơn. Xem phần 5. |

Khi tải CV lên, đối chiếu email và số điện thoại. Kiểm tra lại khi lưu. Nếu email thuộc nhân viên đang hoạt động, dùng luồng nội bộ.

| Kết quả đối chiếu | Xử lý |
| --- | --- |
| Trùng email hoặc số điện thoại với một hồ sơ | Cảnh báo, chỉ rõ trường trùng và hiển thị dữ liệu CV cạnh hồ sơ hiện có theo quyền. Chờ Recruiter xác nhận trước khi lưu. |
| Email và số điện thoại khớp hai người khác nhau | Khi email khớp hồ sơ A và số điện thoại khớp hồ sơ B của người khác, hiển thị cả hai kết quả theo quyền và chuyển TAM xác minh. Không tự gộp, không cho Recruiter ghi đè, gắn CV vào một trong hai hồ sơ hoặc tạo mới để bỏ qua xác minh. |
| Chỉ trùng tên | Cảnh báo để Recruiter kiểm tra, vẫn cho tạo hồ sơ mới. |

Nếu đúng là cùng người, Recruiter chọn cập nhật thông tin đã xác nhận hoặc chỉ thêm CV thành phiên bản mới trên hồ sơ hiện có. Khi chỉ thêm CV, giữ nguyên các trường hồ sơ. Cả hai cách đều giữ các phiên bản CV trước, các đơn ứng tuyển và kết quả phỏng vấn. Nếu hủy thao tác, không thay đổi dữ liệu.

Trình đọc có thể trả về `gender` nhưng form này không tự điền trường đó.

## 3. Đơn ứng tuyển và Offer

Các trường chính để theo dõi sau khi lưu hồ sơ. Đối chiếu [mô hình dữ liệu](10-data.md) khi chuyển từ khóa demo sang mã nghiệp vụ.

| Trường Việt / Anh | Kiểu và nguồn | Ý nghĩa và điều kiện |
|---|---|---|
| Mã người / Person ID `person` | ID hệ thống | Nhận diện một ứng viên. Dùng để nhóm hồ sơ trên màn Candidates. |
| Mã đơn / Application ID `id` | ID hệ thống | Phân biệt từng lần ứng tuyển. Dùng khi mở lịch sử một đơn. |
| Job `job` | ID liên kết | Cần có khi vào Offer. Dùng ID thay vì so sánh tên vị trí. |
| Phụ trách / Owner `owner` | Người dùng | Recruiter phụ trách riêng từng đơn. Khi tạo đơn mới có thể lấy người đang thao tác. Không đổi người phụ trách các đơn có sẵn. |
| Ngày ứng tuyển / Applied `applied` | Ngày hệ thống | Ngày tiếp nhận, giữ để tính thời gian tuyển. |
| Bước / Stage `stage` | Trạng thái hệ thống | Attached, Screening, Interview, Offer, Hired. Offering trong yêu cầu tương ứng bước Offer, kể từ lúc tạo bản nháp. |
| Từ ngày / Since `since` | Ngày hệ thống | Mốc bắt đầu bước hiện tại. |
| Kho ứng viên / Talent Pool `pool` | Cờ hệ thống | Khi chưa gắn JD, nguồn Talent Pool hoặc Contacted được lưu riêng. New candidate vẫn có thể ở bước Mới. |
| Đánh giá / Rating `rating` | Số do người đánh giá ghi | Ban đầu chưa có điểm. Phân biệt với điểm khớp tự động theo JD. |
| Lý do / Reason `reason` | Chữ do TA nhập | Cần ghi rõ khi loại hoặc rút hồ sơ. |
| Nơi chuyển / Destination `destination` | Chọn một | Chọn khi kết thúc xử lý đơn theo quyền lưu và liên hệ. |
| Nhóm duyệt / Approval group `approvalGroup` | Tham chiếu nhóm | Nếu chỉ định, kiểm tra đúng nguồn và còn suất trong nhóm khi tạo Offer. |
| Lương đề nghị / Monthly salary* `salary` | Số USD/tháng | Người lập Offer nhập giá trị dương, form yêu cầu từ 1 USD. |
| Trần thương lượng / Negotiation ceiling `high` | Số USD/tháng | TA nhập nếu cần, tối thiểu 1. Kiểm tra thẩm quyền trước khi thay đổi mức đề nghị. |
| Thưởng ký / Signing bonus* `bonus` | Số USD | Khoản một lần, mặc định 0, không âm. Khác khóa cùng tên trên JD. |
| Hạn Offer / Valid until* `expires` | Ngày | Từ hôm nay, mặc định sau 3 ngày khi tạo mới trên form Offer. |
| Ngày nhận việc / Start date* `start` | Ngày | Từ hôm nay, mặc định sau 7 ngày khi tạo mới. Ngày thực nhận ghi riêng. |
| Loại hợp đồng / Contract type `contract` | Chữ | Xác nhận loại hợp đồng với ứng viên. |
| Nơi làm việc / Work location `location` | Chữ có gợi ý | Địa điểm đề nghị cho ứng viên. |
| Lịch làm / Work schedule `schedule` | Chữ | Ví dụ thứ Hai đến thứ Sáu. |
| Phúc lợi / Benefits `benefits` | Chữ | Quyền lợi của phiên bản Offer đang lập. |

## 4. Đọc JD và CV theo mẫu hoặc bằng AI

**Hiện tại.** [readJD](../../lab/v2/Intake.jsx) tìm nhãn Việt hoặc Anh trước dấu hai chấm. Ví dụ `Vị trí: Backend Developer` điền `title`. Nếu không nhận ra nhãn nào, toàn văn đi vào Mô tả. Khi có dữ liệu cũ, [form JD](../../lab/v2/requests/IntakePanel.jsx) cho chọn chỉ điền ô trống hoặc thay thế. [parseResume](../../lab/v2/insights.js) tìm nhãn, mẫu email và từ khóa cấp bậc. Hai bộ quy tắc này chạy trước [bộ phân tích kết hợp](../../lab/v2/hybrid.js).

| Tình huống | Cách xử lý |
|---|---|
| JD theo mẫu | Có ít nhất hai dòng có nhãn, trong đó có vị trí và một trong hai trường kỹ năng hoặc dự án. Giữ trường đã đọc, chỉ hỏi AI phần còn thiếu. |
| CV theo mẫu | Có ít nhất hai dòng có nhãn, gồm nhãn họ tên, và tìm thấy email hoặc điện thoại. Chỉ hỏi AI các trường còn thiếu. |
| Ngoài mẫu | Gửi văn bản cho mô hình cục bộ nếu được bật. Chỉ nhận khóa nằm trong danh sách cho phép và giá trị xuất hiện trong văn bản. Nếu AI không trả được trường nào thì giữ kết quả đọc theo quy tắc. |
| Tài liệu scan | Khi có mô hình hỗ trợ ảnh, thử nhận dạng chữ cho CV ảnh và PDF không có lớp chữ, tối đa 10 trang PDF. PDF có cả ảnh và chữ chỉ dùng lớp chữ. |
| AI lỗi hoặc chưa bật | Hiện thông báo ở form tải lên, giữ dữ liệu đọc được và cho nhập tay. CV không đọc được vẫn giữ tệp. JD không có chữ cần nhập tay hoặc tải lại tệp khác. |
| Dữ liệu trùng hoặc mơ hồ | TA kiểm tra với bản gốc. CV giữ ô đã sửa tay khi đổi tệp. Với JD, người dùng có thể chọn chỉ bổ sung ô trống. |

JD cho đọc 10 trường gồm vị trí, cấp bậc, dự án, kỹ năng, mô tả, trách nhiệm, yêu cầu, điểm cộng, phúc lợi và loại hợp đồng. CV cho đọc 8 trường gồm tên, email, điện thoại, ngày sinh, cấp bậc, số năm, kỹ năng và ngoại ngữ. Không lấy quyết định phê duyệt, ngân sách hoặc quyền đồng ý từ mô hình.

Mỗi kết quả có nguồn `template`, `rule` hoặc `AI`. Nếu tìm thấy nguyên văn, `evidence` ghi vị trí bắt đầu và độ dài trong văn bản trước khi chuẩn hóa alias. Người dùng kiểm tra trước khi lưu. Việc xuất hiện trong văn bản không bảo đảm giá trị được gán đúng trường.

**Cấu hình cho Dev.** Để bật AI trên máy chạy Vite, đặt `TR_PARSER_MODEL` bằng tên mô hình đã cài trong Ollama, đặt `VITE_LOCAL_PARSING=1` rồi khởi động lại Vite. Biến phía giao diện cần có lúc build nếu chạy preview. [Bộ kết nối](../../integration/local-parser.mjs) chỉ nhận yêu cầu cùng nguồn trên localhost hoặc 127.0.0.1 qua HTTP và gọi Ollama tại 127.0.0.1 cổng 11434. Giới hạn văn bản 60.000 ký tự. Bản tĩnh độc lập không có dịch vụ này. Kiểm thử tự động mô phỏng phản hồi, chưa đo độ chính xác của mô hình thật. Dùng tài liệu mẫu đã ẩn thông tin cá nhân khi nghiệm thu.

## 5. Danh mục, nhiều JD và màn hình tra cứu

| Việc | Hành vi cần đạt | Ví dụ nghiệm thu |
|---|---|---|
| 03 · Danh mục | SuperAdmin quản lý danh sách nghiệp vụ, tên Việt/Anh, alias, thứ tự và trạng thái sử dụng. Giá trị cũ giữ ID khi đổi tên hoặc ngừng dùng. | JS và Javascript cùng trỏ tới JavaScript. Giá trị bị ngừng dùng vẫn đọc được trên hồ sơ cũ và biến mất khỏi lựa chọn mới. |
| 04 · Nhiều JD | Trước Offering, cho chọn nhiều JD trên một hồ sơ. Mỗi liên kết có điểm khớp, người phụ trách, vòng phỏng vấn, phiếu và kết quả riêng. Chặn gắn trùng cùng Job đang xử lý. | An có đơn A ở Interview và B ở Screening. Loại B không làm thay đổi kết quả A. |
| 05 · Một JD | Khi vào Offering phải chọn đúng một JD đủ điều kiện. Chỉ một JD được vào Offering. Các đơn khác vẫn có thể phỏng vấn. Kiểm tra theo mã người ngay khi lưu, kể cả hai TA cùng thao tác. | Hai TA tạo Offer A và B đồng thời cho An. Chỉ một giao dịch thành công. Giao dịch bị từ chối không giữ suất. |
| 06 · Candidates | Một dòng mỗi người, có số Job được phép xem. Mở rộng để xem Job, dự án, điểm, bước và hành động của từng đơn. | An có hai Job, danh sách có một dòng. Mở rộng thấy hai dòng con với hai trạng thái riêng. |
| 07 · Jobs | Tổng quan chỉ có thông tin Job và số liệu tổng hợp. Ẩn nội dung JD và trạng thái từng ứng viên. Chi tiết mới hiển thị JD và danh sách ứng viên theo quyền. | Mở Job A chỉ thấy trạng thái Interview của An tại A, không lấy Screening từ B. |

**SuperAdmin → Cài đặt → Danh mục.** Chọn danh mục, thêm giá trị hoặc sửa nhãn hiển thị Việt/Anh, tên khác, thứ tự và trạng thái sử dụng. Tên gốc làm khóa ổn định. Ngừng sử dụng để giữ tham chiếu cũ. Lịch sử ghi người và thời điểm thay đổi.

| Danh mục | Nơi áp dụng |
|---|---|
| Project, Priority, Contract type | Dự án, độ ưu tiên và loại hợp đồng trên form tạo yêu cầu |
| Seniority, Work location | Cấp bậc, địa điểm trên JD và CV |
| Source, Contact method | Kênh tuyển và phương thức liên hệ trên hồ sơ |
| Interview type, Interview room | Loại phỏng vấn và gợi ý phòng khi đặt lịch |
| Job title, Skill, Language | Gợi ý nhập và chuẩn hóa tên vị trí, kỹ năng và ngoại ngữ. Các ô này vẫn cho gõ tự do. |

Người phụ trách, hội đồng và Job lấy từ danh sách theo quyền. Trạng thái chuyển bước, đơn vị tiền, nguồn xử lý đồng ý và các lựa chọn điều khiển công thức có mã cố định.

**Vòng đời đơn.** Khi tạo hồ sơ chọn nhiều JD, hoặc vào một đơn đang hoạt động rồi chọn Thêm JD. Đơn mới bắt đầu ở Mới. Đổi vị trí cập nhật Recruiter theo Job đích và chấm lại mức phù hợp. Nếu đã có phỏng vấn hoặc phê duyệt, phải có kết luận tuyển của HM phụ trách Job đích trước khi lập Offer. Xác nhận của khách hàng ở Job cũ không dùng cho Job mới. Bảng ứng viên nhóm theo mã người sau khi lọc và phân quyền. Bảng Kanban vẫn hiển thị riêng từng đơn để phản ánh đúng bước.

Theo [quy tắc nhiều Job](07-rules.md), các đơn khác vẫn được phỏng vấn khi một Offer đang xử lý. Chặn lập Offer thứ hai. Khi ứng viên nhận lời, đóng các đơn khác còn mở với lý do “Hired for another Job” và giữ lịch sử. Lịch đã đặt của các đơn đó bị hủy khi đóng. Khi xác nhận ứng viên không đến làm hoặc hoàn tất rút trước ngày bắt đầu, chỉ mở lại những đơn do chính lượt tuyển này đóng, còn quyền xử lý, Job còn mở và còn nhu cầu, không có đơn trùng đang chạy. TA cần xác nhận lại nguyện vọng. Không tự đặt lại lịch đã hủy. Nếu cần đối soát, chờ hoàn tất trước khi mở lại.

**Phạm vi dữ liệu.** Bản local hỗ trợ tạo nhiều đơn cùng lúc. Khi kết nối API, form tạo hiện gửi một Job mỗi lần. Bảng có thể nhóm nhiều đơn đã được trả về theo mã ứng viên. Chặn thao tác trên đơn khác khi nhìn thấy Offer đang xử lý hoặc lượt tuyển đã hoàn tất của cùng người. Đây là kiểm tra trên giao diện, không bảo đảm chống gửi đồng thời từ hai phiên API.

**Báo cáo.** Đếm ứng viên theo mã người trong từng nhóm sau khi lọc quyền. Mỗi liên kết tuyển dụng tính là một đơn. Một người ứng tuyển hai Job có thể xuất hiện trong hai nhóm Recruiter. Không cộng số người ở từng nhóm để tính tổng người. Tỷ lệ tuyển thành công vẫn chia cho số đơn.

## 6. Ca kiểm tra dữ liệu đầu vào

| Dữ liệu thử | Kết quả mong đợi |
|---|---|
| JD đúng mẫu, có vị trí và kỹ năng, thiếu cấp bậc | Điền các trường có bằng chứng. Để trống cấp bậc nếu tài liệu không nêu. |
| CV không theo mẫu, ghi rõ Java 3 năm và SQL 1 năm | Không tự cộng thành 4 năm tổng kinh nghiệm. Kiểm tra kinh nghiệm từng kỹ năng trên bản gốc. |
| CV có tên và email hợp lệ, thiếu điện thoại | Qua điều kiện liên hệ. Nếu bỏ cả email và điện thoại thì chặn lưu. |
| JD cần 3 người, 50% mỗi người, Minimum bằng 4 | Hiện 1,5 FTE và chặn gửi vì tối thiểu vượt số người. |
| TA đã sửa tên, tải CV khác có tên khác | Giữ tên đã sửa tay và cho TA đối chiếu văn bản mới. |
| Hai Job trùng tên, khác dự án | Mở rộng hồ sơ thấy đúng hai liên kết theo ID. Chỉ một liên kết được vào Offering. |

Đối chiếu thêm [form ứng viên](../../lab/v2/Intake.jsx), [xử lý hồ sơ trùng](../../lab/v2/candidateFlow.js), [bắt đầu Offer](../../lab/v2/model.js) và [điều khoản Offer](../../lab/v2/Planning.jsx).

## 7. Sàng lọc, phỏng vấn và nhận việc

Các trường dưới đây thuộc từng đơn. Không mang kết quả của Job A sang đơn mới của Job B. Xem [luồng và quyền](18-recruitment.md) cùng [các bước đánh giá](../../lab/v2/HiringSteps.jsx).

| Trường Việt / Anh | Kiểu, người ghi | Cách dùng và kiểm tra |
|---|---|---|
| Quyết định sàng lọc / Screening decision `screen.decision` | Chọn một, TA | Bắt buộc chọn Proceed, Verify hoặc Hold khi lưu sàng lọc. |
| Tóm tắt / Summary `screen.summary` | Đoạn văn, TA | Bắt buộc ghi căn cứ, ví dụ đã xác nhận trực tiếp kinh nghiệm Java. |
| Kỹ năng xác nhận / Verified skills `screen.skills` | Danh sách, TA | Chỉ ghi kỹ năng đã kiểm tra, giữ riêng nội dung CV. |
| Ngày có thể bắt đầu / Available `screen.available` | Ngày, TA | Ngày xác nhận cho Job này, đối chiếu ngày cần người. |
| Hẹn tiếp / Follow-up `screen.follow` | Ngày, TA | Cảnh báo khi tới hạn và đơn còn ở bước đầu. |
| Vòng / Round `round` | Chọn một, TA | Xác định vòng đang tổ chức theo kế hoạch của JD. |
| Giờ phỏng vấn / Meeting `meeting` | Ngày giờ, người đặt lịch | Khi đặt hoặc đổi lịch, kiểm tra cả các Job khác. Chặn nếu ứng viên hoặc phòng họp đã được đặt trùng giờ, kể cả khi chỉ trùng một phần. Nếu chỉ trùng người phỏng vấn, cảnh báo và cho Recruiter tiếp tục sau khi nhập lý do ngoại lệ. Hiển thị khung giờ trống thay thế. |
| Hội đồng / Panel `panel` | Danh sách người, TA | Gắn theo ID người chấm để đối chiếu phiếu của từng người. |
| Nền tảng / Provider `provider` | Chọn một, TA | Phân biệt trực tiếp và trực tuyến để hiển thị phòng hoặc liên kết. |
| Liên kết / Meeting link `link` | URL, người đặt lịch | Dùng cho cuộc họp trực tuyến, chỉ chia sẻ với người tham gia. |
| Tình trạng lịch / Status `status` | Trạng thái, hệ thống | Ví dụ Scheduled, Completed, Cancelled. Lịch hủy không thay thế kết quả phỏng vấn. |
| Phiếu / Scorecards `cards` | Theo thành viên hội đồng | Mỗi người nộp phiếu cho vòng của mình. Kiểm tra đủ phiếu trước Offer. |
| Nhận xét / Feedback `feedback` | Đoạn văn, người chấm | Ghi bằng chứng cho nhận định chuyên môn. |
| Kết quả / Result `result` | Trạng thái của vòng | Phân biệt vòng đạt với khuyến nghị tuyển cuối cùng. |
| Khuyến nghị / Recommendation `recommendation` | Lựa chọn, hội đồng | Kiểm tra khuyến nghị Hire cùng điều kiện duyệt trước Offer. |
| Lịch sử vòng / Previous meetings `previousMeetings` | Danh sách hệ thống | Giữ dữ liệu từng vòng khi chuyển vòng hoặc đặt lại lịch. |
| Kiểm tra lý lịch / Checks `offer.checks` | Có hoặc không, người lập Offer | Nếu bật, phải có kết quả trước khi chuyển Hired. |
| Kết quả kiểm tra / Check result `offer.check` | Người có quyền xác nhận | Passed hoặc Waived cho phép tiếp tục. Failed kết thúc đơn, lưu lý do. |
| Ngày dự kiến / Planned start `onboarding.start` | Ngày từ Offer | Khởi tạo khi Hired, kiểm tra với thời hạn phân bổ. |
| Tình trạng tiếp nhận / Onboarding status `onboarding.status` | Hệ thống | Bắt đầu Pending. Phân biệt với xác nhận thực nhận của HM. |
| Người tiếp nhận / Received by `onboarding.receivedBy` | ID hệ thống | Ghi HM tiếp nhận sau bước ghi nhận nhân sự đến làm. |
| Danh sách tiếp nhận / Onboarding tasks | Nhiều mục, người tiếp nhận | Kiểm tra giấy tờ, thiết bị, quyền truy cập, hướng dẫn dự án và hội nhập. |
| Bàn giao / Handoff `handoff` | Nhật ký theo bước | Ghi người và ngày hoàn tất từng bước, tách xác nhận dự án khỏi ghi nhận tài chính. |

## 8. Các trường bổ sung trên form tạo yêu cầu

HM nhập hoặc xác nhận các thông tin dưới đây. Khi TA soạn thay, chọn đúng HM tiếp nhận. Không dùng CV để tự điền dữ liệu tài chính. Đối chiếu [form tạo](../../lab/v2/requests/Builder.jsx) và [quy tắc lưu](../../lab/v2/requests/submission.js).

| Trường Việt / Anh | Kiểu và nguồn | Điều kiện và ví dụ |
|---|---|---|
| Người yêu cầu / Requesting HM `hmId` | Chọn một từ danh bạ | Bắt buộc khi TA lập thay. Chỉ chọn HM đang hoạt động. |
| Lý do thay thế / Replacement reason `vacancyReason` | Chữ | Khi tuyển thay, ghi nguyên nhân cần lấp vị trí. |
| Ngày rời vị trí / Release date `leaveDate` | Ngày | Mốc người cũ rời dự án để lên lịch bàn giao. |
| Đầu kỳ tính phí / Billing start `billingStart` | Ngày | Mặc định theo ngày bắt đầu phân bổ. Không sớm hơn ngày tham gia. |
| Cuối kỳ tính phí / Billing end `billingEnd` | Ngày | Không sau ngày kết thúc phân bổ. Bỏ cả hai mốc tính phí nếu chọn N/A. |
| Ngày công tháng / Days per month `daysPerMonth` | Số, cấu hình | Dùng để quy đổi giá theo ngày. Ưu tiên giá trị lưu trong yêu cầu. |
| Phê duyệt của khách / Customer approval required `customerApprovalRequired` | Hộp kiểm | Đánh dấu Job cần khách hàng xác nhận ứng viên. |
| Trạng thái hợp đồng / Contract status `commercialStatus` | Chọn một | Ghi tình trạng đề xuất, ví dụ Pending Signature. Cần xác nhận riêng trước khi sử dụng kết quả. |
| Mô hình thương mại / Pricing model `pricingModel` | Chọn một | Ví dụ Time & Material hoặc Fixed Price. Quyết định có hiển thị tổng giá trị hợp đồng. |
| Giá trị hợp đồng / Contract value `contractValue` | Số USD | Từ 1 nếu nhập, áp dụng cho Fixed Price, Dedicated Team và Hybrid. |
| Trung tâm chi phí / Cost center `costCenter` | Chữ | Mã đơn vị chịu chi cho nhu cầu Internal hoặc Strategic. |
| Chủ ngân sách / Investment owner `investmentOwner` | Chữ | Người chịu trách nhiệm ngân sách đầu tư. |
| Mã kế hoạch / Plan ID `planRef` | Chữ | Tham chiếu kế hoạch nhân sự nội bộ. |
| Định biên / Planned headcount `planSeats` | Số | Số người trong kế hoạch, từ 1 nếu nhập. |
| Tình trạng kế hoạch / Plan status `planStatus` | Chọn một | Chưa xác nhận, đã duyệt hoặc ngoài kế hoạch. |
| Ngân sách đầu tư / Investment budget `investmentBudget` | Số USD | Ngân sách kỳ đầu tư, từ 1 nếu nhập. |
| Ngày xem xét lại / Review date `reviewDate` | Ngày | Mốc đánh giá lại nhu cầu đầu tư. |
| Chuẩn ngoại ngữ / Language scale `languageScale` | Chọn một | CEFR, JLPT hoặc TOPIK. Đổi chuẩn sẽ xóa mức cũ. |
| Mức tối thiểu / Minimum proficiency `languageLevel` | Chọn theo chuẩn | CEFR A1–C2, JLPT N5–N1 hoặc TOPIK 1–6. |
| Tình huống sử dụng / Practical use `languageUse` | Chữ | Ví dụ họp trực tiếp với khách Nhật. |
| Chứng chỉ / Required certificate `certificate` | Chữ | Ghi tên chứng chỉ cần đối chiếu khi sàng lọc. |
| Lĩnh vực / Domain `domain` | Chữ | Tối đa 100 ký tự, ví dụ Logistics. |
| Độ gần đây / Last used skills `recencyMonths` | Chọn một | Khoảng thời gian xét lần dùng kỹ năng gần nhất, theo tháng. |
