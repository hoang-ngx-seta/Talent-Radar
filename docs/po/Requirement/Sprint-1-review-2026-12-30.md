# Rà soát Sprint 1 sau họp 30/12/2026

Bản đề xuất cho PO, dev và QA trước 04/01/2027. Đối chiếu [biên bản S1](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3606682), [26 ticket Jira Sprint 1](https://seta-talentradar.atlassian.net/issues/?jql=project%20%3D%20TR%20AND%20sprint%20%3D%201), [V28](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3507170) và bản mẫu lab/v2. Các đề xuất dưới đây chưa thay đổi Jira, Confluence hoặc sản phẩm.

## Phần cần sửa trước khi giao dev

| Hạng mục | Đề xuất sửa và cách kiểm tra |
|---|---|
| Phạm vi và tên gọi | Bỏ mục riêng “Nhu cầu nhân sự”. Giữ TR-262 đến TR-265 và demo tạo yêu cầu → duyệt → mở tuyển → sơ tuyển → danh sách rút gọn. Một **yêu cầu tuyển dụng** có thể gồm nhiều **vị trí tuyển dụng (Job)**. HC là số người, không phải số Job. Trong lab/v2/i18n.js, đổi nhãn Business demand từ “Nhu cầu tuyển dụng” thành “Yêu cầu tuyển dụng”. Kiểm tra menu và tiêu đề để tránh trùng với danh sách Job. |
| TR-263, TR-264 | Giữ quy tắc hiện có, bổ sung lựa chọn và ca nghiệm thu bên dưới. [Ảnh TR-263](../../../outputs/Sprint-1-FE/TR-263.png) mới minh họa duyệt thông thường. Cần thêm ảnh dưới ngưỡng, thiếu căn cứ và màn CEO xử lý ngoại lệ. |
| [TR-277](https://seta-talentradar.atlassian.net/browse/TR-277) | Tách phần soạn, xác nhận và gửi email báo trượt khỏi Sprint 1, sửa cả mô tả ảnh và các bước kiểm thử. Loại ở Job A phải lưu lý do, giữ nguyên Job B và không gửi email. Bổ sung ca sơ tuyển khi chưa gắn Job và đưa ứng viên đạt vào danh sách rút gọn theo Job. Demo thủ công không phụ thuộc AI hoặc Offer. |
| TR-292 và [TR-294](https://seta-talentradar.atlassian.net/browse/TR-294) | Sprint 1 chỉ nghiệm thu thông báo trong ứng dụng. Khi đổi người xử lý, việc chuyển đúng người. TR-294 ngoài Sprint 1, giữ cho giai đoạn sau. Hoãn email và lịch hẹn gửi ứng viên. |
| TR-269, TR-270 | Bổ sung ca tạo hồ sơ mới không trùng → New, bắt đầu liên hệ → Active. Cần định nghĩa thao tác nào ghi nhận lần liên hệ đầu. Giữ trạng thái từng đơn độc lập với hồ sơ chung. |
| Mục tiêu sprint | Giữ Hiring, TA và phân quyền (TR-305). Jira loại phỏng vấn và Offer khỏi demo 15/01. Biên bản chỉ mong muốn làm thêm nếu kịp. Tổng quan nếu còn thời gian chỉ thống kê tuyển được so với yêu cầu, nội bộ/tuyển ngoài và nguồn theo người tìm được. TR-295 đã đúng cách tính. |

## Ca nghiệm thu duyệt yêu cầu

Đối chiếu [có dự án](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3638343), [chưa có dự án](https://seta-talentradar.atlassian.net/wiki/spaces/SE/pages/3506992), [TR-263](https://seta-talentradar.atlassian.net/browse/TR-263) và [TR-264](https://seta-talentradar.atlassian.net/browse/TR-264).

| Điều kiện | Kết quả cần thấy |
|---|---|
| Có dự án, đủ căn cứ, trong quyền, GM và DM đạt đúng ngưỡng riêng hoặc cao hơn | CPO duyệt cuối. CEO nhận thông báo trong ứng dụng, không phát sinh việc duyệt. |
| Cùng trường hợp trên, CPO chủ động trình CEO | Cho trình kèm lý do mà không phải chọn “Không đồng ý”. Chuyển sang chờ CEO, chưa mở tuyển. |
| Chỉ GM thấp, chỉ DM thấp hoặc cả hai thấp, đủ dữ liệu | Chạy ba ca riêng. Hiện giá trị và ngưỡng tương ứng. CPO không tự duyệt, có thể trả TAM với lý do tự do hoặc giải trình để trình CEO. CEO xem được số liệu, có thể duyệt ngoại lệ dưới ngưỡng hoặc trả sửa. |
| Thiếu dữ liệu hoặc chính sách bắt buộc | Nêu rõ phần thiếu, chặn duyệt và trình CEO. Trả TAM bổ sung căn cứ tài chính. Khi trình lại phải tính lại quyền duyệt. |
| Chưa có dự án, chưa có doanh thu | Bỏ HM, GM/DM không áp dụng. CPO duyệt phương án rồi luôn trình CEO quyết định đầu tư. Không thay chỉ số bằng 0%. |
| CEO trả TAM sửa ngân sách dự án | Lưu người trả, lý do và phiên bản. Sau TAM quay lại CPO, chỉ trình lại CEO nếu vẫn cần. |

Trong bản mẫu, kiểm tra requests/FinanceReview.jsx và requests/Editor.jsx dưới lab/v2. Nhãn “Không đồng ý và trình CEO” gộp hai hành động. Editor.jsx còn kiểm tra biên dưới 35 khi bắt nhập lý do ở một nhánh. Dùng kết quả phân quyền theo cấu hình GM/DM thay cho số cố định. Kiểm tra cả workflow.js khi lưu. Đây là nhận xét từ mã nguồn và ảnh mẫu, chưa chạy nghiệm thu giao diện.

## Quyết định còn mở

- HC chính thức của TAM tối thiểu bằng yêu cầu. Với yêu cầu 5 người, 4 chính thức + 1 dự phòng không đạt. Chốt có được đề xuất 6 chính thức hay không. Tách dự phòng khỏi số chính thức.
- Chốt ngưỡng riêng GM và DM. 30% là ví dụ tạm. Làm rõ dự án đã xác định nhưng chưa ký hợp đồng có thuộc nhánh đầu tư hay không trước khi bỏ bước HM.
- Xác nhận lương mong muốn và ngày có thể đi làm có được để trống khi sơ tuyển. Xác nhận mô hình lưu trữ chung trước khi đổi dữ liệu Talent Pool, Future Pool và Blacklist.
- Trước khi kéo phỏng vấn vào sprint, chốt quy tắc chuyển Job với [TR-279](https://seta-talentradar.atlassian.net/browse/TR-279) về dùng lại kết quả còn hạn, cách xử lý khi trượt vòng trước và quyền cấu hình vòng. Ghi nhận yêu cầu loại vòng cố định, nhiều vòng con và đặt lịch lần lượt.
- Đối chiếu mốc bắt đầu UAT 28/02 trong họp với mốc hoàn tất UAT 19/02 và vận hành 26/02 được dẫn trong biên bản. Tài khoản LinkedIn cần xác nhận với chị Trinh, chưa đưa vào nghiệm thu Sprint 1.

PO hoàn thiện story trước buổi kiểm tra 04/01. Dev và QA phản hồi trước 31/12. Dev thống nhất database, tự chia subtask trước 05/01. Lịch daily và phân công không thay đổi quy tắc nghiệp vụ.
