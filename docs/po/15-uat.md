# 15. Nghiệm thu và điều kiện phát hành

[15 quyết định PO ngày 29/12/2026](Requirement/PO-V28-2026-12-29.md) được ưu tiên khi có khác biệt về Hiring và phạm vi sản phẩm.

[Quyết định PO 01.1–09.4 và ca kiểm thử](18-recruitment.md) được ưu tiên nếu có khác biệt.

[Quyết định C01–C15 ngày 22/12/2026](16-quyet-dinh.md) được ưu tiên khi có khác biệt.

Chưa chạy UAT. [Kịch bản demo và kiểm tra kỹ thuật](17-recruitment-r1.md). [Ca kiểm thử](12-stories.md) · [Điểm chờ xác nhận](14-open.md)

## Điều kiện đưa R1 vào sử dụng

| Ai | Cần xác nhận |
| --- | --- |
| PO và Finance | Chốt công thức, ngưỡng, làm tròn và dữ liệu chuẩn. Chỉ chạy thử các phần đã đủ điều kiện |
| IT | Kiểm tra quyền trên máy chủ, hai phiên đồng thời, tách dữ liệu doanh nghiệp, bảo vệ CV và khôi phục bản sao lưu |
| TAM | Đối chiếu 100% yêu cầu đang tuyển, số lượng theo nhóm, ngân sách và Offer hiệu lực theo từng nguyên tệ. Lưu mọi sai lệch |
| HR, TA, TAM, HM, CPO, CEO | Chạy US01–10 và US16–17. Chạy US14 trên các kênh đang dùng. Dùng hộp thư thử, kiểm cả khi thiếu bằng chứng hoặc chưa ký |
| PO | Chỉ đề xuất vận hành khi các ca về phân quyền, ngân sách, gửi Offer và cam kết đều đạt. Lưu quyết định, người duyệt và thời điểm |

## Chuyển đổi và phục hồi

| Mốc | Hành động |
| --- | --- |
| Chuyển đổi | Ngừng nhập nguồn cũ theo giờ chốt. Đối chiếu thay đổi từ lần nhập thử |
| Sự cố | Dừng thao tác liên quan nếu lộ dữ liệu, sai cam kết, vượt số lượng đã duyệt hoặc sai thẩm quyền. Lưu bằng chứng |
| Mở lại | Đối chiếu Offer đã gửi. Phục hồi, áp dụng thay đổi theo mã sự kiện, kiểm tra trùng và xác nhận số dư |

## Kiểm thử bổ sung theo đợt phát hành

| Đợt | Tình huống cần thử | Người kiểm tra |
|---|---|---|
| R2 | US11, trích xuất sai dữ liệu CV, ứng viên từ chối liên hệ, bàn giao giữa các TA, quyền tải CV | TA, HR, IT |
| R3 | US12, US18, trùng lịch hai múi giờ, đổi lịch và người phỏng vấn bất đồng | HM, TA |
| R4 | US13, rút sau khi nhận lời, lùi ngày đi làm, phát sinh thưởng, tái tuyển đúng mã người | HR, CPO |
| R5 | US15, kiểm công thức A–P, mẫu số bằng 0, đủ kỳ nhưng thiếu số liệu thực tế, quy đổi tiền tệ | Finance, CEO, TAM |

## Biên bản chạy thử

| Mã ca | Bản build và cấu hình | Vai trò | Dữ liệu thử | Kỳ vọng | Thực tế | Bằng chứng | Kết luận |
|---|---|---|---|---|---|---|---|
| US05 | Điền khi chạy | TA | Hợp đồng chính chưa ký, đủ điều kiện khác | Ngân sách yêu cầu đã duyệt và đủ thì cho gửi. Chưa duyệt thì chặn và không giữ chỗ. | Chưa chạy | Chưa có | Chờ UAT |
| V28 22a | Điền khi chạy | Người tạo, cấp duyệt | Gửi đề nghị hủy, thử riêng trả bổ sung, từ chối và rút | Khóa ngay khi gửi. Trả bổ sung vẫn khóa. Từ chối hoặc rút thì khôi phục trạng thái cũ. | Chưa chạy | Chưa có | Chờ UAT |
| V28 22b | Điền khi chạy | Recruiter, cấp duyệt | Duyệt hủy khi chỉ còn lịch phỏng vấn và Offer chưa gửi | Chuyển ngay S11, tự hủy Offer chưa gửi. Recruiter hủy lịch, giữ kết quả và hồ sơ. | Chưa chạy | Chưa có | Chờ UAT |
| V28 22c | Điền khi chạy | TAM, HR, HM | HC 5, đã nhận 2, một Offer đã gửi và một đã nhận lời | Hiện Pending Cancellation và các thao tác theo quyền. Thu hồi thành công rồi xác nhận người còn lại đi làm. Số cam kết giảm từ 2 xuống 1 rồi 0. Tự chuyển S11, báo cáo thực nhận 3/5, không mở tuyển lại. | Chưa chạy | Chưa có | Chờ UAT |
| V28 22d | Điền khi chạy | TAM, HM | Chỉ còn một điều chuyển đã xác nhận khi duyệt hủy | Giữ khóa đến khi TAM và HM xử lý xong cam kết. Tự chuyển S11, không duyệt lại. | Chưa chạy | Chưa có | Chờ UAT |
| V28 đa Job 1 | Điền khi chạy | Recruiter | Offer A đã gửi còn hiệu lực, Job B đang mở và không bị khóa | Cho xếp lịch, phỏng vấn và lưu kết quả B. Chặn lập Offer B ngay cả khi B đã chọn ứng viên. | Chưa chạy | Chưa có | Chờ UAT |
| V28 đa Job 2 | Điền khi chạy | Recruiter | Ứng viên nhận lời A | Đóng đơn B còn mở với lý do Hired for another Job, giữ kết quả phỏng vấn B. | Chưa chạy | Chưa có | Chờ UAT |
| V28 đa Job 3 | Điền khi chạy | Recruiter | Thử riêng từ chối A và hết hạn A trước khi nhận lời | Đơn B vẫn mở. Cho lập Offer B nếu đủ điều kiện, không tự tạo Offer. | Chưa chạy | Chưa có | Chờ UAT |
| V28 09a | Điền khi chạy | HM, Recruiter | Kỹ thuật A đạt và còn hạn. B yêu cầu kỹ thuật và tiếng Anh | Chưa tự công nhận khi đề xuất. HM B đồng ý thì chỉ còn vòng tiếng Anh. | Chưa chạy | Chưa có | Chờ UAT |
| V28 09b | Điền khi chạy | HM, Recruiter | HM B từ chối dùng lại kết quả kỹ thuật còn hạn | Vòng kỹ thuật B vẫn bắt buộc. Đơn B không bị loại, kết quả A giữ nguyên. | Chưa chạy | Chưa có | Chờ UAT |
| V28 09c | Điền khi chạy | HM, Recruiter | Kết quả kỹ thuật A quá hạn theo cấu hình | Không đề xuất dùng lại. B vẫn yêu cầu phỏng vấn kỹ thuật. | Chưa chạy | Chưa có | Chờ UAT |
| V28 09d | Điền khi chạy | HM, Recruiter | Các vòng đều đạt, phù hợp và đã qua 100 ngày, dùng cấu hình mặc định | Chỉ đề xuất English / Japanese và Culture Fit trong bốn loại có thời hạn. Không đề xuất HR Screening hay Technical Interview. | Chưa chạy | Chưa có | Chờ UAT |
| V28 09e | Điền khi chạy | Super Admin, HM | Đặt Technical Interview thành 120 ngày. Kiểm tra kết quả kỹ thuật và HR Screening phù hợp sau 100 ngày | Đề xuất vòng kỹ thuật để HM quyết định. HR Screening vẫn hết hạn sau 90 ngày. | Chưa chạy | Chưa có | Chờ UAT |
| V28 09f | Điền khi chạy | HM, Recruiter | Job A và B thuộc hai khách hàng khác nhau. Ứng viên vừa đạt Customer Interview ở A | Không đề xuất hay cho phép công nhận kết quả đó tại B. | Chưa chạy | Chưa có | Chờ UAT |
| V28 HM1 | Điền khi chạy | HM | Cùng ứng viên ở A và B, trạng thái phù hợp ngân sách khác nhau. HM chỉ phụ trách B. | Thấy lương mong muốn và trạng thái của B. Không thấy trạng thái của A hoặc số tiền Offer của A hay B. | Chưa chạy | Chưa có | Chờ UAT |
| V28 HM2 | Điền khi chạy | HM | HM có quyền xem khoảng lương. Offer đã qua hai phiên bản. | Kiểm tra hồ sơ, lịch sử, thông báo và bản xuất. Không kênh nào trả số tiền Offer cũ hoặc mới cho HM. | Chưa chạy | Chưa có | Chờ UAT |
| V28 07a | Điền khi chạy | Recruiter | Trùng email, số điện thoại mới | Hiện đối chiếu. Sau khi xác nhận cập nhật, vẫn một hồ sơ, giữ CV cũ, các đơn và kết quả phỏng vấn. | Chưa chạy | Chưa có | Chờ UAT |
| V28 07b | Điền khi chạy | Recruiter | Trùng số điện thoại, email khác | Chọn chỉ thêm CV. Giữ email cũ, các phiên bản trước và lịch sử ứng tuyển. | Chưa chạy | Chưa có | Chờ UAT |
| V28 07c | Điền khi chạy | Recruiter | Chỉ trùng tên | Cảnh báo nhẹ, cho tạo hồ sơ riêng. | Chưa chạy | Chưa có | Chờ UAT |
| V28 07d | Điền khi chạy | Recruiter | Trùng email, Recruiter hủy khi đối chiếu | Không tạo hồ sơ hay phiên bản CV, không sửa dữ liệu cũ. | Chưa chạy | Chưa có | Chờ UAT |
| V28 07e | Điền khi chạy | Recruiter A và B | A tạo hồ sơ và đơn A. B có quyền dùng hồ sơ cho Job B đang mở | B tạo đơn B không cần TAM duyệt riêng. Cùng mã người, hai mã đơn, mỗi đơn giữ đúng Recruiter. | Chưa chạy | Chưa có | Chờ UAT |
| V28 07f | Điền khi chạy | Recruiter B | B chỉ được giao đơn B, thử cập nhật cả hai đơn | B cập nhật được đơn B. Từ chối sửa đơn A. Không đổi người phụ trách hay trạng thái A. | Chưa chạy | Chưa có | Chờ UAT |
| V28 07g | Điền khi chạy | TAM | Đối chiếu báo cáo sau khi B thêm CV và đơn B | Một ứng viên, hai đơn. Giữ A là người tạo và giữ nguồn ban đầu. Báo cáo ghi đúng người phụ trách từng đơn. | Chưa chạy | Chưa có | Chờ UAT |
| V28 KPI1 | Điền khi chạy | TAM | A tìm nguồn, B thêm CV và tuyển thành công qua đơn khác | A có 1 Sourcing, B có 1 Successful Hire. Báo cáo toàn công ty ghi nhận 1 người được tuyển. | Chưa chạy | Chưa có | Chờ UAT |
| V28 KPI2 | Điền khi chạy | TAM | A tìm nguồn, B nhập hồ sơ, A phụ trách đơn tuyển thành công | A có 1 Sourcing và 1 Successful Hire. B không nhận KPI chỉ vì nhập hồ sơ. Công ty ghi nhận 1 người được tuyển. | Chưa chạy | Chưa có | Chờ UAT |
| V28 KPI3 | Điền khi chạy | TAM, Recruiter | Ứng viên nhận lời rồi rút hoặc không đến làm | Offer Accepted ghi 1. Successful Hire vẫn bằng 0 khi đến ngày dự kiến và sau khi Recruiter xác minh. | Chưa chạy | Chưa có | Chờ UAT |
| V28 KPI4 | Điền khi chạy | HM, TAM | B phụ trách đơn. HM xác nhận Joined hai lần cho cùng lượt tuyển. Sau đó ứng viên đạt thử việc. | Lần đầu ghi 1 Successful Hire cho B. Lần lặp không cộng thêm. Khi đạt thử việc, Passed Probation tăng 1 và Successful Hire vẫn bằng 1. | Chưa chạy | Chưa có | Chờ UAT |
| V28 BG1 | Điền khi chạy | Recruiter A, TAM | A đề nghị chuyển đơn cho B. TAM từ chối | Khi chờ và sau khi từ chối, A vẫn phụ trách. B không được cấp quyền xử lý từ đề nghị. Lưu kết quả từ chối. | Chưa chạy | Chưa có | Chờ UAT |
| V28 BG2 | Điền khi chạy | Recruiter A, B, TAM | A tìm nguồn và phụ trách hai đơn của cùng ứng viên. TAM duyệt chuyển một đơn cho B | Chỉ đơn đã duyệt chuyển sang B. Giữ lịch sử, ghi A, B, TAM và thời điểm bàn giao. Nếu ứng viên Joined qua đơn này sau bàn giao, A giữ Sourcing và B nhận Successful Hire. | Chưa chạy | Chưa có | Chờ UAT |
| V28 BG3 | Điền khi chạy | TAM | A đã nghỉ việc và chưa gửi đề nghị. TAM trực tiếp giao đơn đang xử lý cho B | B tiếp tục ở bước hiện tại. Giữ lịch sử và nguồn ứng viên, ghi nhận TAM phân công trực tiếp và thời điểm bàn giao. | Chưa chạy | Chưa có | Chờ UAT |
| V28 BG4 | Điền khi chạy | TAM | 50 đơn thuộc 10 Job. Lọc theo Job và trạng thái. Chọn 30 đơn cho B với 6 lịch, 2 Offer và 15 đơn cho C với 3 lịch, 1 Offer | Bản xem trước hiển thị đúng từng nhóm và tổng 45 đơn, 9 lịch, 3 Offer. Năm đơn ngoài phạm vi không được tính. Chưa đổi phân công. | Chưa chạy | Chưa có | Chờ UAT |
| V28 BG5 | Điền khi chạy | TAM | Hủy ở màn hình xem trước của BG4 | Giữ nguyên người phụ trách cả 50 đơn. Không ghi nhận lượt bàn giao thành công. | Chưa chạy | Chưa có | Chờ UAT |
| V28 BG6 | Điền khi chạy | TAM | Xác nhận phương án BG4 | B nhận 30 đơn, C nhận 15 đơn, 5 đơn còn lại giữ nguyên. Mỗi đơn chuyển đúng một lần và có lịch sử riêng. Giữ nguyên bước xử lý, lịch, Offer, nguồn và KPI đã ghi nhận. | Chưa chạy | Chưa có | Chờ UAT |
| V28 BL1 | Điền khi chạy | Recruiter | Thử riêng đề xuất thiếu lý do và đề xuất thiếu bằng chứng | Cả hai lần đều chỉ rõ phần thiếu, không gửi đề xuất và giữ nguyên phân loại. | Chưa chạy | Chưa có | Chờ UAT |
| V28 BL2 | Điền khi chạy | Recruiter, TAM | Loại một đơn, gửi đủ lý do và bằng chứng, Recruiter thử tự duyệt rồi TAM từ chối | Loại đơn không tự đưa vào Blacklist. Recruiter không thể tự duyệt. Giữ nguyên phân loại khi chờ và sau khi bị từ chối. | Chưa chạy | Chưa có | Chờ UAT |
| V28 BL3 | Điền khi chạy | Recruiter, TAM | Recruiter gửi đủ lý do và bằng chứng. TAM xem và duyệt | Hồ sơ chỉ chuyển vào Blacklist sau khi TAM duyệt. | Chưa chạy | Chưa có | Chờ UAT |
| V28 BL4 | Điền khi chạy | TAM | Duyệt hồ sơ với thời hạn đã cấu hình, kiểm tra khi đến hạn | Ghi đúng hạn và chuyển sang Chờ TAM rà soát. Không tự gỡ hay tự gia hạn. | Chưa chạy | Chưa có | Chờ UAT |
| V28 BL5 | Điền khi chạy | TAM | Nhận đề nghị xem xét lại trước hạn. Thử gỡ khi thiếu rồi khi có lý do | Chỉ gỡ khi có lý do. Giữ quyết định ban đầu và ghi người gỡ, thời điểm, lý do. | Chưa chạy | Chưa có | Chờ UAT |
| V28 BL6 | Điền khi chạy | TAM | Rà soát và gia hạn có căn cứ | Ghi quyết định gia hạn và ngày rà soát tiếp theo. Giữ lịch sử kỳ trước. | Chưa chạy | Chưa có | Chờ UAT |
| V28 BL7 | Điền khi chạy | TAM | Duyệt ba hồ sơ ngày 15/01/2027 theo ba mức mặc định | Hạn rà soát lần lượt là 15/04/2027 cho mức nhẹ, 15/07/2027 cho mức trung bình và 15/01/2028 cho mức nghiêm trọng. | Chưa chạy | Chưa có | Chờ UAT |
| V28 BL8 | Điền khi chạy | Recruiter, TAM | Recruiter đề xuất mức nghiêm trọng. TAM duyệt mức nhẹ theo cấu hình mặc định | Hạn rà soát là 3 tháng từ ngày TAM duyệt. | Chưa chạy | Chưa có | Chờ UAT |
| V28 BL9 | Điền khi chạy | Super Admin, TAM | Super Admin đổi riêng mức trung bình thành 4 tháng. TAM duyệt hồ sơ mới ở từng mức | Thời hạn lần lượt là 3, 4 và 12 tháng. | Chưa chạy | Chưa có | Chờ UAT |
| V28 BL10 | Điền khi chạy | Recruiter B, TAM | A đề xuất Blacklist ban đầu. B có quyền truy cập, gửi lý do gỡ trước hạn và không đính kèm bằng chứng mới | TAM nhận được đề nghị. B không thể tự gỡ. Hồ sơ và hạn rà soát giữ nguyên khi chờ và khi TAM từ chối. Lưu cả hai quyết định. | Chưa chạy | Chưa có | Chờ UAT |
| V28 BL11 | Điền khi chạy | Recruiter | Thử gửi khi không có quyền truy cập. Thử lại với tài khoản có quyền nhưng thiếu lý do dù đã đính kèm bằng chứng | Chặn cả hai lần, không tạo đề nghị. | Chưa chạy | Chưa có | Chờ UAT |
| V28 BL12 | Điền khi chạy | Recruiter, TAM | Gửi đề nghị có lý do và bằng chứng mới. TAM xem và đồng ý gỡ kèm lý do | Gỡ sau khi TAM duyệt. Lưu đề nghị, bằng chứng mới, lý do gỡ, người thực hiện và thời điểm. Giữ lịch sử trước đó. | Chưa chạy | Chưa có | Chờ UAT |
| V28 FP1 | Điền khi chạy | Recruiter | Lưu lý do và ngày hẹn vào Future Pool. Có Job phù hợp và ứng viên cho phép liên hệ | Mở lại hồ sơ thấy đúng lý do và ngày hẹn. Hồ sơ vẫn có thể xuất hiện trong đề xuất cho Job. | Chưa chạy | Chưa có | Chờ UAT |
| V28 FP2 | Điền khi chạy | Recruiter | Đến ngày hẹn | Recruiter phụ trách nhận lời nhắc. Không gửi tin cho ứng viên, không tự chuyển sang Talent Pool hoặc Đang tiếp cận. | Chưa chạy | Chưa có | Chờ UAT |
| V28 FP3 | Điền khi chạy | TAM, Recruiter | Qua ngày hẹn khi chưa xác nhận, sau đó Recruiter xác nhận tình trạng | TAM thấy lịch quá hạn khi chưa xác nhận. Sau xác nhận, lịch này không còn trong danh sách quá hạn. | Chưa chạy | Chưa có | Chờ UAT |
| V28 TB1 | Điền khi chạy | Recruiter, TAM, HM | Tạo lần lượt tám sự kiện theo bảng Việc của tôi, thử cả hai loại dự án khi sắp đi làm | Công việc hiện ngay trong Talent Radar cho đúng người nhận. Không gửi nhắc việc nội bộ cho ứng viên. | Chưa chạy | Chưa có | Chờ UAT |
| V28 TB2 | Điền khi chạy | Recruiter, TAM | Chọn Teams cho Future Pool và email cho Offer sắp hết hạn. Tắt kênh còn lại của mỗi sự kiện | Chỉ nhận qua kênh ngoài đã bật cho từng sự kiện. Cả hai việc vẫn hiện trong Talent Radar. | Chưa chạy | Chưa có | Chờ UAT |
| V28 TB3 | Điền khi chạy | Recruiter, TAM | Với cùng sự kiện, chọn Teams gửi ngay và email tổng hợp | Teams nhận ngay. Email nhận trong bản tổng hợp theo cấu hình. | Chưa chạy | Chưa có | Chờ UAT |
| V28 TB4 | Điền khi chạy | HM | Bật cả hai kênh cho nhắc ứng viên sắp đi làm | HM không thấy mức lương Offer trong Talent Radar, Teams hoặc email. | Chưa chạy | Chưa có | Chờ UAT |
| V28 TB5 | Điền khi chạy | Recruiter, TAM | Phỏng vấn kết thúc, chưa có phản hồi | Nhắc Recruiter sau 24 giờ. Báo TAM sau 48 giờ nếu vẫn chưa có phản hồi. | Chưa chạy | Chưa có | Chờ UAT |
| V28 TB6 | Điền khi chạy | Recruiter, TAM | Offer còn hiệu lực, chưa nhận phản hồi | Nhắc trước hạn 48 giờ và 24 giờ. Cảnh báo TAM khi Offer hết hạn. | Chưa chạy | Chưa có | Chờ UAT |
| V28 TB7 | Điền khi chạy | Recruiter, HM, TAM | Có ngày dự kiến đi làm | Nhắc trước 3 ngày và 1 ngày. Chỉ báo TAM nếu đến hạn vẫn chưa xác nhận đi làm. | Chưa chạy | Chưa có | Chờ UAT |
| V28 TB8 | Điền khi chạy | Recruiter, TAM | Đến ngày liên hệ Future Pool, sau đó trễ một ngày rồi quá hai ngày | Nhắc Recruiter đúng ngày. Trễ một ngày, TAM thấy trong danh sách quá hạn. Quá hai ngày chưa xác nhận mới phát cảnh báo riêng. | Chưa chạy | Chưa có | Chờ UAT |
| V28 TB9 | Điền khi chạy | TAM | Có ngày rà soát Blacklist | Nhắc TAM trước 7 ngày và báo đúng hạn nếu chưa xử lý. | Chưa chạy | Chưa có | Chờ UAT |
| V28 TB10 | Điền khi chạy | Super Admin, Recruiter, TAM | Đổi riêng mốc nhắc phản hồi phỏng vấn từ 24 giờ thành 12 giờ rồi tạo việc mới | Nhắc sau 12 giờ, không nhắc lại ở giờ 24. Mốc báo TAM vẫn là 48 giờ. Các sự kiện khác giữ cấu hình cũ. | Chưa chạy | Chưa có | Chờ UAT |
| V28 TB11 | Điền khi chạy | Super Admin, Recruiter, TAM | Phỏng vấn kết thúc 16h thứ Sáu. Nghỉ thứ Bảy và Chủ nhật. Chưa phản hồi | Nhắc Recruiter lúc 16h thứ Hai, báo TAM lúc 16h thứ Ba. | Chưa chạy | Chưa có | Chờ UAT |
| V28 TB12 | Điền khi chạy | Super Admin, Recruiter, TAM | Như TB11, thêm ngày lễ thứ Hai vào lịch công ty | Nhắc Recruiter lúc 16h thứ Ba, báo TAM lúc 16h thứ Tư. | Chưa chạy | Chưa có | Chờ UAT |
| V28 TB13 | Điền khi chạy | Super Admin, Recruiter, TAM | Nghỉ cuối tuần và thứ Hai. Hẹn Future Pool thứ Sáu. Có lịch rà soát Blacklist sau kỳ nghỉ | Không tính ba ngày nghỉ vào số ngày trễ hẹn. Đếm lùi 7 ngày làm việc cho lời nhắc Blacklist, bỏ qua các ngày nghỉ. | Chưa chạy | Chưa có | Chờ UAT |
| V28 TB14 | Điền khi chạy | Super Admin, Recruiter, TAM | Offer hết hạn 16h thứ Hai, ứng viên dự kiến đi làm thứ Hai. Nghỉ cuối tuần | Nhắc Offer lúc 16h thứ Bảy và Chủ nhật. Nhắc đi làm thứ Sáu và Chủ nhật. Giữ nguyên hai mốc thứ Hai. | Chưa chạy | Chưa có | Chờ UAT |
| RQ1a | Điền khi chạy | HM | Có dự án, đủ JD và giá nếu áp dụng | TAM Reviewing, không yêu cầu HM xác nhận lại | Chưa chạy | Chưa có | Chờ UAT |
| RQ1b | Điền khi chạy | Recruiter, HM | Có dự án, HM xác nhận sau khi nhận việc | HM Reviewing rồi TAM Reviewing, giữ Recruiter mặc định | Chưa chạy | Chưa có | Chờ UAT |
| RQ1c | Điền khi chạy | TAM, HM | TAM lập phương án có dự án trong lúc HM chưa xác nhận | Cho soạn song song, chặn trình CPO trước khi đủ xác nhận và phương án. Không mất bản đang soạn | Chưa chạy | Chưa có | Chờ UAT |
| RQ1d | Điền khi chạy | Recruiter | Chưa có dự án, thử cả có và không có JD | TAM Reviewing, không qua HM, giữ Recruiter mặc định | Chưa chạy | Chưa có | Chờ UAT |
| RQ1e | Điền khi chạy | TAM | Tạo nhu cầu chưa có dự án | TAM Planning, bỏ HM và TAM Reviewing | Chưa chạy | Chưa có | Chờ UAT |
| RQ1f | Điền khi chạy | CPO | Tạo nhu cầu chưa có dự án | TAM Reviewing, không tự duyệt | Chưa chạy | Chưa có | Chờ UAT |
| RQ1g | Điền khi chạy | Người tạo | Lần lượt thiếu JD dự án, HC tối thiểu vượt HC, thiếu đơn vị chịu phí ở nhánh chưa có dự án | Giữ nháp, chỉ rõ lỗi, chưa chuyển việc. Sửa và gửi lại cùng nháp | Chưa chạy | Chưa có | Chờ UAT |
| RQ1h | Điền khi chạy | HM, CPO | HM chọn chưa có dự án, CPO chọn có dự án | Chặn trên giao diện và khi gửi trực tiếp, không tạo việc | Chưa chạy | Chưa có | Chờ UAT |
| RQ1i | Điền khi chạy | Recruiter, TAM, HM | Thiếu giá với dự án tính theo người, so với trọn gói đủ căn cứ | Recruiter và TAM được chuyển HM nhưng chặn xác nhận khi thiếu giá bắt buộc. HM tự tạo bị chặn lúc gửi. Trọn gói đủ căn cứ không đòi giá từng người | Chưa chạy | Chưa có | Chờ UAT |
| RQ2a | Điền khi chạy | TAM, HM, CPO, CEO | Yêu cầu 5 người, tối thiểu triển khai 3, TAM đề xuất 4 | Chặn trình. Đề xuất 5 thì qua bước kiểm tra số lượng. | Chưa chạy | Chưa có | Chờ UAT |
| RQ2b | Điền khi chạy | TAM, HM, CPO, CEO | TAM tạo cho dự án, đã lập xong nhưng HM chưa xác nhận | Giữ phương án, chặn trình. Sau xác nhận, kiểm tra lại trước khi trình CPO. | Chưa chạy | Chưa có | Chờ UAT |
| RQ2c | Điền khi chạy | TAM, HM, CPO, CEO | Dự án đủ căn cứ, trong ngân sách và định biên, cả hai biên đạt ngưỡng, không có ngoại lệ | CPO duyệt và báo CEO theo dõi, không tạo việc chờ CEO duyệt. | Chưa chạy | Chưa có | Chờ UAT |
| RQ2d | Điền khi chạy | TAM, HM, CPO, CEO | Đủ căn cứ nhưng một biên dưới ngưỡng hoặc vượt thẩm quyền | CPO giải trình và trình CEO quyết định. Kiểm thử riêng từng biên. | Chưa chạy | Chưa có | Chờ UAT |
| RQ2e | Điền khi chạy | TAM, HM, CPO, CEO | Thiếu Recruiter hợp lệ hoặc thiếu căn cứ tài chính bắt buộc | Chặn trình nếu thiếu Recruiter. Thiếu căn cứ khi xét duyệt thì yêu cầu bổ sung theo RQ3, không tự chuyển CEO. | Chưa chạy | Chưa có | Chờ UAT |
| RQ2f | Điền khi chạy | TAM, HM, CPO, CEO | Chưa có dự án và chưa có doanh thu, trong ngân sách | GM và DM hiển thị N/A. Sau CPO vẫn phải qua CEO, chưa mở tuyển. | Chưa chạy | Chưa có | Chờ UAT |
| RQ2g | Điền khi chạy | TAM, CPO | HC yêu cầu 5, phương án 4 chính thức và 1 dự phòng | Chặn trình vì thiếu 1 người chính thức. Với 5 chính thức và 1 dự phòng thì đạt điều kiện số lượng. | Chưa chạy | Chưa có | Chờ UAT |
| RQ2h | Điền khi chạy | TAM, Recruiter | HC duyệt 5, đã nhận 2, còn 3 cam kết và 1 ứng viên dự phòng | Cho tiếp tục phỏng vấn khi Job mở. Chặn cam kết thứ sáu. Khi một chỗ được trả, kiểm tra lại điều kiện trước khi gửi Offer thay thế. | Chưa chạy | Chưa có | Chờ UAT |
| RQ3a | Điền khi chạy | HM, Recruiter, TAM | HM trả JD cho Recruiter hoặc TAM đã tạo | Người tạo nhận bản nháp và lý do. Gửi lại qua HM. Nếu Recruiter tạo thì qua TAM Reviewing, nếu TAM tạo thì về TAM Planning. | Chưa chạy | Chưa có | Chờ UAT |
| RQ3b | Điền khi chạy | CPO, HM, TAM | CPO trả yêu cầu do HM tạo để sửa cấp bậc | HM sửa nháp, gửi TAM kiểm tra và cập nhật phương án trước khi trình lại CPO. Giữ lịch sử hai phiên bản. | Chưa chạy | Chưa có | Chờ UAT |
| RQ3c | Điền khi chạy | CEO, TAM, CPO | CEO trả phương án dự án cho TAM sửa ngân sách | Về TAM Planning rồi CPO Reviewing. CPO duyệt nếu đã trong quyền, chỉ trình CEO nếu còn ngoại lệ. | Chưa chạy | Chưa có | Chờ UAT |
| RQ3d | Điền khi chạy | CEO, CPO, TAM | CEO trả CPO xem lại nhu cầu chưa có dự án | Về CPO Reviewing, không qua HM. Khi đạt, CPO vẫn trình CEO quyết định đầu tư. | Chưa chạy | Chưa có | Chờ UAT |
| RQ3e | Điền khi chạy | Người duyệt | Thử thiếu lý do, trả cho chính mình, sai bước, bản cũ hoặc đã hủy | Chặn từng trường hợp, giữ trạng thái và dữ liệu. | Chưa chạy | Chưa có | Chờ UAT |
| RQ3f | Điền khi chạy | Người duyệt | Đề nghị sửa hoặc hủy đang chờ hoặc bị trả bổ sung | Không trả bản cha. Rút đề nghị thì xét quyền trên V1. Nếu thay đổi đã áp dụng, chỉ cho trả V2. | Chưa chạy | Chưa có | Chờ UAT |
| RQ3g | Điền khi chạy | Recruiter, TAM | Thử Return sau duyệt cuối, trước mở tuyển và khi đang tuyển | Từ chối Return ở cả hai bước. Chỉ cho gửi Request Change theo RQ4. Giữ bước, lịch sử, Offer đã gửi và cam kết. | Chưa chạy | Chưa có | Chờ UAT |
| RQ3h | Điền khi chạy | CPO, HM, Recruiter | CPO trả nhu cầu do Recruiter lập. HM tự làm rõ và xác nhận lại | Chỉ HM nhận việc từ CPO. Sau xác nhận chuyển TAM Reviewing, không giao lại Recruiter sửa JD. | Chưa chạy | Chưa có | Chờ UAT |
| RQ3i | Điền khi chạy | CPO, HM, Recruiter, TAM | HM nhận yêu cầu từ CPO rồi trả JD cho người tạo sửa | Chỉ người tạo sửa nháp. Khi gửi lại, HM xác nhận rồi đi theo RQ3a. Không cho sửa đồng thời. Giữ lý do của CPO và HM. | Chưa chạy | Chưa có | Chờ UAT |
| RQ4a | Điền khi chạy | Người tạo, TAM | Bản nháp và yêu cầu đã gửi | Sửa trực tiếp bản nháp. Sau khi gửi, yêu cầu lý do và hiển thị cờ thay đổi. Chặn đề nghị thứ hai kể cả hủy. | Chưa chạy | Chưa có | Chờ UAT |
| RQ4b | Điền khi chạy | Recruiter, HM | Yêu cầu A bị khóa, yêu cầu B không liên quan | Chặn gắn Job, lịch mới, tạo, duyệt và gửi Offer của A. Vẫn ghi kết quả, phản hồi, Joined và sơ tuyển độc lập. B hoạt động bình thường. | Chưa chạy | Chưa có | Chờ UAT |
| RQ4c | Điền khi chạy | CPO | Đổi ngày khi CPO đang xét phương án | CPO duyệt ngày mới trên cùng mã, bản cha vẫn ở CPO Reviewing. Phương án chưa tự được duyệt. | Chưa chạy | Chưa có | Chờ UAT |
| RQ4d | Điền khi chạy | TAM, CPO, CEO | Đã duyệt, thử trước và sau khi mở tuyển | Chuyển cấp duyệt cuối của bản gốc nếu còn đủ quyền. Đang tuyển chưa có dự án thì chuyển CEO. Nếu trùng người gửi, chuyển cấp theo RQ4h–RQ4j. Nếu vượt quyền, xét lại thẩm quyền theo dữ liệu mới. Chưa tìm được thì giữ khóa. | Chưa chạy | Chưa có | Chờ UAT |
| RQ4e | Điền khi chạy | HM, TAM | Giảm HC 5 xuống 3, đã nhận 2 và đang cam kết 2 | Nhận đề nghị, giữ HC 5 và chặn trình. Một người đi làm vẫn vượt. Một Offer đóng do từ chối thì kiểm tra lại HC kế hoạch, ngân sách và quyền trước khi trình. Không tự hủy Offer. | Chưa chạy | Chưa có | Chờ UAT |
| RQ4f | Điền khi chạy | Người gửi, người duyệt | Trả bổ sung rồi gửi lại hoặc rút | Trả kèm lý do, giữ khóa và sửa cùng đề nghị. Gửi lại thì tính lại tác động. Rút khi chờ hoặc sau khi trả thì lưu người và thời điểm, mở khóa bản cũ, báo các bên. | Chưa chạy | Chưa có | Chờ UAT |
| RQ4g | Điền khi chạy | Người duyệt | Thay đổi hợp lệ được duyệt | Lưu trước và sau, người duyệt, phiên bản mới trên cùng mã. Bỏ khóa, giữ bước và người phụ trách. Kiểm tra lại đơn, lịch và Offer bị ảnh hưởng, giữ cam kết đã gửi. | Chưa chạy | Chưa có | Chờ UAT |
| RQ4h | Điền khi chạy | TAM, CPO | TAM đề nghị thay đổi trong lúc chính mình đang lập phương án, ngân sách không đổi | Chuyển CPO nếu đủ quyền. Không cho TAM tự duyệt hoặc chuyển ngang cho TAM khác. Bản cha vẫn ở TAM Planning. | Chưa chạy | Chưa có | Chờ UAT |
| RQ4i | Điền khi chạy | CPO, CEO | CPO đồng thời là người gửi và người phải duyệt | Chuyển CEO. Chỉ chuyển đề nghị, giữ bước và người phụ trách yêu cầu gốc. | Chưa chạy | Chưa có | Chờ UAT |
| RQ4j | Điền khi chạy | CEO | CEO đồng thời là người gửi và người phải duyệt, chưa có ủy quyền hợp lệ | Không tự duyệt. Giữ khóa và phiên bản gốc, không tự chuyển xuống cấp dưới. | Chưa chạy | Chưa có | Chờ UAT |
| RQ5a | Điền khi chạy | Người tạo, Recruiter | Thử người không có quyền đề nghị, thiếu lý do hoặc có đề nghị khác đang mở | Chặn từng trường hợp. Đề nghị đang được trả bổ sung vẫn được tính là đang mở. | Chưa chạy | Chưa có | Chờ UAT |
| RQ5b | Điền khi chạy | TAM, CPO, CEO | TAM tạo và xin hủy khi đang ở TAM Planning. Thử thêm yêu cầu chưa có dự án đang tuyển | Trường hợp đầu chuyển CPO nếu đủ quyền. Trường hợp sau chuyển CEO, không qua HM. Nếu không có người đủ quyền thì giữ khóa. | Chưa chạy | Chưa có | Chờ UAT |
| RQ5c | Điền khi chạy | Người tạo, cấp duyệt | Trả bổ sung rồi gửi lại khi đã phát sinh phản hồi Offer | Giữ khóa, bổ sung trên cùng đề nghị. Khi gửi lại, kiểm tra lại cam kết và thẩm quyền. Người tạo có thể rút trước khi duyệt, kể cả sau khi bị trả bổ sung. | Chưa chạy | Chưa có | Chờ UAT |
| RQ5d | Điền khi chạy | TAM, Recruiter | Hủy yêu cầu A có Offer đang thương lượng. Ứng viên còn đơn ở yêu cầu B độc lập | Giữ khóa A đến khi giải quyết Offer theo OF5. Giữ hồ sơ và đơn B. Khi chuyển S11, thông báo người duyệt, kết quả xử lý và thời điểm hủy. Chặn trả sửa sau hủy. | Chưa chạy | Chưa có | Chờ UAT |
| RQ5e | Điền khi chạy | HM kế nhiệm | A nghỉ việc, tài khoản bị vô hiệu hóa. B nhận bàn giao yêu cầu và gửi đề nghị có lý do | Chấp nhận đề nghị của B, giữ A là người tạo, ghi B là người đề nghị. Nếu B trùng người duyệt thì chuyển cấp theo RQ4. | Chưa chạy | Chưa có | Chờ UAT |
| RQ5f | Điền khi chạy | Recruiter, TAM | Chỉ nhận bàn giao đơn ứng tuyển hoặc chưa có người nhận bàn giao yêu cầu | Không cấp quyền đề nghị hủy thay. Không tự chuyển quyền cho TAM hay Super Admin. | Chưa chạy | Chưa có | Chờ UAT |
| HC1a | Điền khi chạy | TAM | Duyệt 5 người và 250 triệu đồng một tháng. Phân Job A 3 người, 150 triệu và B 2 người, 100 triệu | Tổng 5 người và 250 triệu. Mỗi Job chỉ nhận phần được giao. Không cộng dự phòng vào HC. | Chưa chạy | Chưa có | Chờ UAT |
| HC1b | Điền khi chạy | TAM | Giữ ngân sách trong hạn nhưng phân 3 và 3 người. Thử lại với 5 người nhưng tổng 260 triệu một tháng | Chặn cả hai lần, chỉ rõ lần lượt vượt 1 người và 10 triệu đồng một tháng. Giữ phân bổ cũ. | Chưa chạy | Chưa có | Chờ UAT |
| HC1c | Điền khi chạy | TAM, Recruiter | Một Job có hai nhóm khác trần lương hoặc hạn duyệt | Danh sách chỉ một dòng cho Job. Chi tiết giữ giới hạn từng nhóm. Không dùng suất nhóm khác để vượt trần. | Chưa chạy | Chưa có | Chờ UAT |
| HC1d | Điền khi chạy | TAM | Yêu cầu chưa duyệt cuối, đang khóa hoặc Job chưa đủ tiêu chí đánh giá | Chặn mở tuyển và nêu điều kiện còn thiếu. | Chưa chạy | Chưa có | Chờ UAT |
| HC1e | Điền khi chạy | TAM, Recruiter | Java đủ tiêu chí, QA chưa đủ. Đã duyệt Java 3 người và 150 triệu, QA 2 người và 100 triệu mỗi tháng | TAM mở riêng Java. QA chưa mở, giữ nguyên 2 chỉ tiêu và 100 triệu. Java không được dùng phần QA. | Chưa chạy | Chưa có | Chờ UAT |
| HC1f | Điền khi chạy | TAM, Recruiter | TAM muốn chuyển 1 chỉ tiêu hoặc một phần ngân sách từ QA sang Java | Chặn sử dụng phần chuyển khi chưa duyệt điều chỉnh. Sau duyệt, kiểm tra lại số liệu từng Job và tổng yêu cầu. | Chưa chạy | Chưa có | Chờ UAT |
| HC2a | Điền khi chạy | TAM, Recruiter | HC 5, Joined 2, Hired 1 và 1 điều chuyển đã xác nhận. Đủ điều kiện tuyển ngoài | Còn cần nhận 3, gửi tối đa 1. Khi người điều chuyển bắt đầu làm, còn cần nhận 2, vẫn gửi tối đa 1. | Chưa chạy | Chưa có | Chờ UAT |
| HC2b | Điền khi chạy | TAM, Recruiter | Ứng viên nội bộ mới được đề xuất, chưa xác nhận điều chuyển | Không trừ chỉ tiêu. Vẫn có thể phỏng vấn ngoài khi Job mở và không bị khóa. | Chưa chạy | Chưa có | Chờ UAT |
| HC2c | Điền khi chạy | TAM, Recruiter | Gửi lại cùng Offer rồi chuyển sang Hired | Vẫn chỉ một cam kết. Khi Joined, giảm một cam kết và tăng một thực nhận. | Chưa chạy | Chưa có | Chờ UAT |
| HC2d | Điền khi chạy | TAM, Recruiter | Java đã nhận 2 và cam kết 1 trên HC 3. QA chưa mở và còn 2 chỉ tiêu | Cả hai Job đều không được gửi thêm Offer. Tổng yêu cầu còn cần nhận 3 người. | Chưa chạy | Chưa có | Chờ UAT |
| HC2e | Điền khi chạy | TAM, Recruiter | Còn một chỗ, đang giữ người nội bộ 3 ngày làm việc, Offer đủ điều kiện gửi trước | Gửi thành công giữ chỗ cuối. Không cho xác nhận điều chuyển vào cùng chỗ. | Chưa chạy | Chưa có | Chờ UAT |
| HC2f | Điền khi chạy | TAM, Recruiter | Điều chuyển xác nhận trước khi Recruiter gửi Offer cho chỗ cuối | Chặn gửi, hiển thị hết chỉ tiêu. Nếu hai thao tác đồng thời, chỉ một cam kết được ghi nhận. | Chưa chạy | Chưa có | Chờ UAT |
| HC2g | Điền khi chạy | TAM | Hết hạn giữ người khi chưa xác nhận điều chuyển | Giải phóng phần công suất giữ tạm, giữ kết quả đánh giá. Không cộng thêm HC hoặc thay đổi cam kết đã có. | Chưa chạy | Chưa có | Chờ UAT |
| HC3a | Điền khi chạy | HM nhận, TAM, CPO | HM nhận đồng ý, nhân viên đồng thuận, các HM nguồn xác nhận, CPO duyệt | Kiểm tra công suất, HC và ngân sách. Đủ điều kiện thì giữ một chỗ dù hợp đồng chính chưa ký. Khi xác nhận bắt đầu làm việc thì chuyển sang thực nhận. | Chưa chạy | Chưa có | Chờ UAT |
| HC3b | Điền khi chạy | TAM, HM nguồn | Nhân viên chỉ xác nhận đã nhận tin hoặc thiếu ngân sách duyệt | Không coi đã nhận tin là đồng ý. Chưa đủ đồng thuận thì chưa liên hệ HM nguồn. Thiếu ngân sách thì không cam kết. | Chưa chạy | Chưa có | Chờ UAT |
| HC3c | Điền khi chạy | HM nguồn, HM nhận | So sánh người hoàn toàn rảnh ngoài dự án và người còn rảnh 50% trong dự án | Chỉ trường hợp đầu được bỏ HM nguồn. Vẫn cần HM nhận. Nếu hai vai trò cùng người, thao tác một lần và lưu cả hai trách nhiệm. | Chưa chạy | Chưa có | Chờ UAT |
| HC3d | Điền khi chạy | TAM, CPO, CEO | HM nguồn chưa phản hồi hoặc phản đối | Ngày làm việc 1 nhắc HM nguồn, ngày 2 báo TAM và HM nhận, ngày 3 chuyển CPO theo mặc định. Tranh chấp chưa giải quyết thì trình CEO. Quá hạn không tự duyệt. | Chưa chạy | Chưa có | Chờ UAT |
| HC3e | Điền khi chạy | HM nguồn, TAM | Điều kiện bàn giao là người thay thế đã đi làm | Chỉ nhận lời Offer chưa đủ. HM nguồn xác nhận điều kiện đã đáp ứng trước khi chuyển. | Chưa chạy | Chưa có | Chờ UAT |
| HC3f | Điền khi chạy | Nhân viên, TAM, CPO | Nhân viên từ chối và vẫn chưa đồng ý sau khi TAM trao đổi | Lưu lý do. CPO xem xét phương án khác. Không chuyển sang bước HM nguồn, không thay đổi phân bổ và không giữ HC. | Chưa chạy | Chưa có | Chờ UAT |
| HC3g | Điền khi chạy | Nhân viên, TAM, HM nguồn | TAM đề xuất ngày bắt đầu khác và nhân viên đồng ý với điều kiện mới | Giữ lịch sử từ chối và đồng thuận mới. Tiếp tục kiểm tra HM nguồn nếu áp dụng. Chỉ ghi cam kết khi điều chuyển được xác nhận chính thức. | Chưa chạy | Chưa có | Chờ UAT |
| HC4a | Điền khi chạy | TAM, Recruiter | Java đã Joined 3/3, QA đã Joined 1/2 và người cuối mới nhận lời | Chặn gắn mới và lập Offer cho Java. Yêu cầu vẫn mở vì QA mới thực nhận 1 người. | Chưa chạy | Chưa có | Chờ UAT |
| HC4b | Điền khi chạy | TAM | Cả hai Job đủ Joined nhưng còn lịch phỏng vấn chưa xử lý | Chưa đóng yêu cầu. TAM xử lý lịch và rà lại cam kết trước khi xác nhận. | Chưa chạy | Chưa có | Chờ UAT |
| HC4c | Điền khi chạy | TAM | TAM xác nhận đóng Job cuối cùng sau khi đủ thực nhận, hết lịch và cam kết | Tự chuyển yêu cầu sang S10, không yêu cầu TAM xác nhận lần nữa. Giữ lịch sử phỏng vấn. Nhu cầu mới cần yêu cầu mới. | Chưa chạy | Chưa có | Chờ UAT |
| HC4d | Điền khi chạy | TAM | Đã duyệt hủy, cam kết cuối chuyển sang Joined | Đi theo RQ5, tự chuyển S11 sau khi hết cam kết. Không chuyển S10 hoặc mở lại tuyển. | Chưa chạy | Chưa có | Chờ UAT |
| HC4e | Điền khi chạy | TAM, Recruiter | Java đủ 3/3, còn 4 đơn phỏng vấn. QA mới nhận 1/2. | TAM xử lý lịch, rà soát 4 đơn và đóng Java. Các đơn Java còn mở chuyển Position Filled. Giữ kết quả, không đóng đơn QA của cùng người. QA và yêu cầu tổng vẫn mở. | Chưa chạy | Chưa có | Chờ UAT |
| CA1a | Điền khi chạy | Recruiter, TAM | Email trùng A, điện thoại trùng B. Đảo thứ tự A và B rồi thử lại | Cả hai lần đều hiển thị hai kết quả theo quyền, chỉ rõ trường trùng và chuyển TAM xác minh. | Chưa chạy | Chưa có | Chờ UAT |
| CA1b | Điền khi chạy | Recruiter, TAM | Recruiter thử gộp, thêm CV hoặc tạo mới khi đang chờ TAM | Chặn thao tác. Giữ nguyên cả hai hồ sơ, lịch sử CV, đơn và kết quả phỏng vấn. | Chưa chạy | Chưa có | Chờ UAT |
| CA1c | Điền khi chạy | Recruiter, TAM | Recruiter không được xem chi tiết B | Cảnh báo xung đột và chuyển TAM. Không lộ trường ngoài quyền của B, không mặc định chọn A. | Chưa chạy | Chưa có | Chờ UAT |
| CA2a | Điền khi chạy | Recruiter, TAM | A và B phụ trách hai đơn cùng ứng viên. B sửa số điện thoại không trùng | Hai đơn hiển thị số mới. Lưu số cũ, số mới, B và thời điểm. A nhận thông báo. Dữ liệu riêng từng đơn giữ nguyên. | Chưa chạy | Chưa có | Chờ UAT |
| CA2b | Điền khi chạy | Recruiter, TAM | B nhập email đã thuộc hồ sơ khác | Không ghi đè, không báo cập nhật thành công. Chuyển TAM xác minh theo CA1. | Chưa chạy | Chưa có | Chờ UAT |
| CA2c | Điền khi chạy | Recruiter, TAM | A bàn giao đơn cuối cùng cho B và không còn quyền sửa nào khác | A không còn quyền sửa theo CA2 và không nhận thông báo cập nhật mới. Lịch sử cũ được giữ. | Chưa chạy | Chưa có | Chờ UAT |
| V28 BG7 | Điền khi chạy | TAM | TAM chọn 50 đơn. Ba đơn đổi người phụ trách sau khi xem trước | Chuyển đúng 47 đơn. Báo cáo 50 đã chọn, 47 thành công, 3 chưa chuyển với mã đơn và lý do từng trường hợp. Giữ nguyên phân công mới nhất của 3 đơn. | Chưa chạy | Chưa có | Chờ UAT |
| V28 BG8 | Điền khi chạy | TAM | Tất cả đơn đã đổi người phụ trách trước khi TAM xác nhận | Báo 0 thành công. Không ghi đè người phụ trách hoặc tạo lịch sử bàn giao thành công cho các đơn xung đột. | Chưa chạy | Chưa có | Chờ UAT |
| V28 BG9 | Điền khi chạy | TAM | Sau BG7, TAM xem lại và chuyển riêng 3 đơn theo phân công hiện tại | Chỉ xử lý 3 đơn được chọn lại. Không lặp lịch sử hay đổi phân công của 47 đơn đã thành công. | Chưa chạy | Chưa có | Chờ UAT |
| V28 FP4 | Điền khi chạy | Recruiter, TAM | Liên hệ đúng hẹn, ghi chưa phản hồi, kiểm tra sau hơn 2 ngày làm việc | Lịch cũ hoàn tất. Không tính trễ KPI và không gửi cảnh báo quá hạn cho TAM. | Chưa chạy | Chưa có | Chờ UAT |
| V28 FP5 | Điền khi chạy | Recruiter, TAM | Đặt lịch mới sau lần liên hệ thứ hai chưa có phản hồi | Giữ lịch sử hai lần. Chỉ nhắc theo lịch mới, chưa đề xuất Tạm dừng. | Chưa chạy | Chưa có | Chờ UAT |
| V28 FP6 | Điền khi chạy | Recruiter, TAM | Lần thứ ba chưa có phản hồi. Thử chưa xác nhận rồi xác nhận Tạm dừng | Chỉ đề xuất khi đủ 3 lần. Giữ trạng thái đến khi Recruiter xác nhận. Không tự đưa vào Blacklist. | Chưa chạy | Chưa có | Chờ UAT |
| V28 BL13 | Điền khi chạy | Recruiter, TAM | Đơn A đang phỏng vấn, đơn B đã gửi Offer. TAM duyệt Blacklist | Tạm dừng cả hai đơn, giữ lịch sử và chặn gắn Job mới. Thông báo đúng Recruiter từng đơn. Ứng viên khác không bị ảnh hưởng. | Chưa chạy | Chưa có | Chờ UAT |
| V28 BL14 | Điền khi chạy | Recruiter, TAM | Offer đã gửi còn hạn khi TAM duyệt Blacklist | Giữ Offer và chỗ đã cam kết. TAM xử lý theo OF5. Nếu thu hồi thì cần cấp duyệt cuối đồng ý. | Chưa chạy | Chưa có | Chờ UAT |
| V28 BL15 | Điền khi chạy | Recruiter, TAM | Ứng viên đã nhận lời trước khi TAM duyệt Blacklist | Giữ cam kết và HC, không tự ghi rút hoặc vắng mặt. TAM phối hợp Recruiter nếu phát sinh rút hoặc vắng mặt theo JN3. | Chưa chạy | Chưa có | Chờ UAT |
| V28 BL16 | Điền khi chạy | Recruiter, TAM | TAM gỡ Blacklist khi hai đơn A và B tạm dừng. Recruiter A xác nhận đủ điều kiện và khôi phục A | Cả hai đơn vẫn tạm dừng ngay sau khi gỡ. Sau xác nhận chỉ A tiếp tục. B giữ nguyên. | Chưa chạy | Chưa có | Chờ UAT |
| V28 BL17 | Điền khi chạy | Recruiter, TAM | Thử riêng Job đã đóng, bị khóa, hết nhu cầu hoặc ứng viên không còn quan tâm | Không cho khôi phục đơn tương ứng. Giữ lịch sử và các đơn khác. | Chưa chạy | Chưa có | Chờ UAT |
| V28 BL18 | Điền khi chạy | Recruiter, TAM | Khôi phục đơn có kết quả phỏng vấn còn hạn, lịch đã hủy và Offer hết hạn | Giữ kết quả còn hạn. Không tự đặt lịch, không kích hoạt lại Offer hết hạn. | Chưa chạy | Chưa có | Chờ UAT |
| AP1a | Điền khi chạy | Recruiter | A không đạt, B đang phỏng vấn. Recruiter lưu lý do tại A | Có bản nháp email nêu đúng vị trí A, chưa gửi. Đơn B và lịch phỏng vấn B giữ nguyên. | Chưa chạy | Chưa có | Chờ UAT |
| AP1b | Điền khi chạy | Recruiter | Recruiter xem rồi đóng bản nháp mà không xác nhận | Không gửi email. Kết quả đã ghi tại A được giữ nguyên. | Chưa chạy | Chưa có | Chờ UAT |
| AP1c | Điền khi chạy | Recruiter | Recruiter kiểm tra và xác nhận gửi đến hộp thư thử | Chỉ gửi thông báo về Job A. Không nêu kết quả của B hay kết luận ứng viên bị loại khỏi mọi vị trí. | Chưa chạy | Chưa có | Chờ UAT |
| AP2a | Điền khi chạy | Recruiter | Ứng viên đã có lịch Job A 14h–15h. Đặt Job B 14h30–15h30, khác phòng và hội đồng | Chặn lịch B, giữ lịch A và gợi ý giờ trống nếu có. | Chưa chạy | Chưa có | Chờ UAT |
| AP2b | Điền khi chạy | Recruiter | Hai ứng viên khác nhau, trùng phòng họp và người phỏng vấn | Chặn đặt lịch dù có lý do ngoại lệ vì phòng đã được đặt. | Chưa chạy | Chưa có | Chờ UAT |
| AP2c | Điền khi chạy | Recruiter | Chỉ trùng người phỏng vấn. Thử để trống rồi nhập lý do | Cảnh báo và gợi ý giờ trống. Chỉ cho tiếp tục khi đã nhập lý do. | Chưa chạy | Chưa có | Chờ UAT |
| AP2d | Điền khi chạy | Recruiter | Đổi sang giờ trùng ứng viên, sau đó chọn khung giờ trống được gợi ý | Giữ lịch cũ khi bị chặn. Cho lưu giờ mới nếu không còn xung đột. | Chưa chạy | Chưa có | Chờ UAT |
| AP3a | Điền khi chạy | HM, Super Admin | Cùng khách hàng, vị trí tương đương, đạt vòng khách hàng 30 ngày trước và có xác nhận đồng ý | Lưu bằng chứng và cho HM Job đích xét duyệt. Không tự động công nhận. | Chưa chạy | Chưa có | Chờ UAT |
| AP3b | Điền khi chạy | HM, Super Admin | Cùng khách hàng và còn hạn nhưng chưa có bằng chứng đồng ý | Không cho công nhận, kể cả khi HM muốn dùng lại. | Chưa chạy | Chưa có | Chờ UAT |
| AP3c | Điền khi chạy | HM, Super Admin | Có bằng chứng đồng ý, thử riêng kết quả 91 ngày với cấu hình mặc định và kết quả 30 ngày nhưng tiêu chí thay đổi đáng kể | Cả hai trường hợp đều phải phỏng vấn lại. | Chưa chạy | Chưa có | Chờ UAT |
| AP3d | Điền khi chạy | HM, Super Admin | Super Admin đặt Customer Interview thành 60 ngày. Kết quả đạt 70 ngày trước, cùng khách hàng và vị trí tương đương | Không cho dùng lại vì quá hạn cấu hình. Không thay đổi hạn của các vòng khác. | Chưa chạy | Chưa có | Chờ UAT |
| AP4a | Điền khi chạy | CPO, Recruiter | Job chưa có dự án. Recruiter đề xuất dùng kết quả kỹ thuật còn hạn, CPO đồng ý | Công nhận vòng kỹ thuật, giữ các vòng bắt buộc còn thiếu. Không tạo quyết định tuyển. | Chưa chạy | Chưa có | Chờ UAT |
| AP4b | Điền khi chạy | CPO, người được chỉ định | CPO chỉ định người phụ trách Job A. Người này thử công nhận ở A và B khi không có quyền khác | Cho phép ở A và chặn ở B. Không thay đổi kết quả nguồn. | Chưa chạy | Chưa có | Chờ UAT |
| AP4c | Điền khi chạy | TAM, Recruiter | TAM và Recruiter chưa được chỉ định thử tự công nhận sau khi đề xuất | Chỉ ghi đề xuất. Không tự công nhận vòng hoặc chuyển sang Offer. | Chưa chạy | Chưa có | Chờ UAT |
| AP5a | Điền khi chạy | TAM, CPO, Recruiter | A và B cùng quyết định tuyển, TAM chọn B | Lưu lý do lựa chọn. Chỉ B được lập Offer. Đơn A vẫn mở và giữ kết quả. | Chưa chạy | Chưa có | Chờ UAT |
| AP5b | Điền khi chạy | TAM, CPO, Recruiter | Hai HM chưa thống nhất | Chờ CPO phân xử. Không lập Offer cho bên nào trước quyết định. Sau đó chỉ Job được chọn mới được lập. | Chưa chạy | Chưa có | Chờ UAT |
| AP5c | Điền khi chạy | TAM, CPO, Recruiter | Offer B đã gửi, ứng viên chưa phản hồi rồi nhận lời | Trong lúc chờ vẫn cho phỏng vấn A nếu đủ điều kiện. Khi nhận lời B, đóng đơn A còn mở với lý do Hired for another Job và giữ lịch sử. | Chưa chạy | Chưa có | Chờ UAT |
| AP5d | Điền khi chạy | TAM, CPO, Recruiter | Ứng viên từ chối B trước khi nhận lời | Giữ đơn A. Kiểm tra lại điều kiện và chọn Job trước khi lập Offer khác. Không tự gửi Offer A. | Chưa chạy | Chưa có | Chờ UAT |
| OF1a | Điền khi chạy | Recruiter, TAM | Đã có Draft A, thử đổi Job trực tiếp và tạo thêm Draft B | Chặn cả hai thao tác. Giữ Draft A. | Chưa chạy | Chưa có | Chờ UAT |
| OF1b | Điền khi chạy | Recruiter, TAM | Hủy Draft A nhưng TAM chưa xác nhận Job B | Giữ lịch sử A và các đơn ứng tuyển. Không thay đổi HC cam kết. Chặn tạo Draft B. | Chưa chạy | Chưa có | Chờ UAT |
| OF1c | Điền khi chạy | Recruiter, TAM | TAM xác nhận B đã đủ điều kiện sau khi hủy Draft A | Tạo Draft mới theo B. Không kế thừa mức lương, ngân sách hoặc điều kiện duyệt của A. Không cho trình lại Draft A. | Chưa chạy | Chưa có | Chờ UAT |
| OF1d | Điền khi chạy | Recruiter, TAM | Job B bị khóa hoặc chưa có quyết định tuyển B | Chặn tạo Draft B dù đã hủy Draft A. | Chưa chạy | Chưa có | Chờ UAT |
| OF2a | Điền khi chạy | Recruiter, TAM, CPO, CEO | Recruiter chỉ sửa lỗi chính tả trong lời chào | Chuyển thẳng CPO xét lại, chưa cho gửi ứng viên. | Chưa chạy | Chưa có | Chờ UAT |
| OF2b | Điền khi chạy | Recruiter, TAM, CPO, CEO | Thử riêng đổi mức lương, trần thương lượng hoặc ngày bắt đầu | Mỗi lần đều chuyển TAM rà lại trước CPO. | Chưa chạy | Chưa có | Chờ UAT |
| OF2c | Điền khi chạy | Recruiter, TAM, CPO, CEO | Vừa sửa chính tả vừa thêm phụ cấp, chọn lưu nhiều lần trước khi trình | So với bản CPO trả, phát hiện khoản thay đổi và chuyển TAM. | Chưa chạy | Chưa có | Chờ UAT |
| OF2d | Điền khi chạy | Recruiter, TAM, CPO, CEO | Giảm lương để thêm thưởng ngoài dự toán, tổng chi phí giữ nguyên | Qua TAM, CPO rồi trình CEO do phát sinh khoản ngoài dự toán. | Chưa chạy | Chưa có | Chờ UAT |
| OF2e | Điền khi chạy | Recruiter, TAM, CPO, CEO | TAM tự lập Offer cho nhu cầu đầu tư chưa có doanh thu, trong định biên và ngân sách đã duyệt | Bỏ bước TAM tự duyệt. GM và DM là N/A. CPO duyệt trong quyền và báo CEO. | Chưa chạy | Chưa có | Chờ UAT |
| OF3a | Điền khi chạy | Recruiter, TAM | Job còn 1 chỗ, lần gửi đầu bị timeout | Chờ xác minh, tạm khóa 1, cam kết mới 0. Chặn gửi lại, gửi Offer khác và xác nhận điều chuyển dùng chỗ cuối. | Chưa chạy | Chưa có | Chờ UAT |
| OF3b | Điền khi chạy | Recruiter, TAM | Kết quả thành công về muộn và được nhận hai lần | Đã gửi, khóa tạm 0, cam kết mới 1. Không gửi lại hoặc tính trùng. | Chưa chạy | Chưa có | Chờ UAT |
| OF3c | Điền khi chạy | Recruiter, TAM | Xác nhận gửi thất bại, sau đó Job bị khóa | Giải phóng khóa tạm, không tạo cam kết. Kiểm tra lại khi thử gửi, chặn vì Job đã khóa. | Chưa chạy | Chưa có | Chờ UAT |
| OF3d | Điền khi chạy | Recruiter, TAM | Gửi phiên bản mới của Offer đã có cam kết và chưa nhận kết quả | Không trừ thêm chỗ. Sau xác nhận thành công vẫn chỉ một cam kết. | Chưa chạy | Chưa có | Chờ UAT |
| OF3e | Điền khi chạy | Recruiter, TAM, cấp duyệt | Giảm HC 5 xuống 4 khi đã Joined 4 và lần gửi cuối timeout | Tiếp nhận, giữ khóa, không gửi lại. Thành công về muộn hai lần chỉ ghi 1 cam kết, giữ HC 5 và chặn giảm. | Chưa chạy | Chưa có | Chờ UAT |
| OF3f | Điền khi chạy | Recruiter, TAM, cấp duyệt | Duyệt hủy khi cam kết bằng 0 nhưng còn lần gửi đầu chờ xác minh | Giữ Pending Cancellation. Thành công thì xử lý cam kết theo OF5. Chỉ về S11 khi hết cam kết và đã đối soát xong. | Chưa chạy | Chưa có | Chờ UAT |
| OF3g | Điền khi chạy | Recruiter, TAM, cấp duyệt | Thử riêng giảm HC và hủy đã duyệt khi lần gửi duy nhất thất bại, nhận lặp kết quả | Giải phóng khóa tạm một lần. Nhánh giảm HC kiểm tra lại trước khi duyệt. Nhánh đã duyệt hủy hết cam kết thì về S11, không mở tuyển lại. | Chưa chạy | Chưa có | Chờ UAT |
| OF3h | Điền khi chạy | Recruiter, TAM | V2 gửi lúc 16h55, V1 hết hạn 17h, chưa rõ kết quả V2 | Chặn nhận lời V1, không gia hạn. Giữ một chỗ, không gửi trùng, không đóng đơn vì V1 hết hạn. | Chưa chạy | Chưa có | Chờ UAT |
| OF3i | Điền khi chạy | Recruiter, TAM | Sau OF3h, V2 gửi thành công và kết quả đến hai lần | Giữ đúng một cam kết theo V2. Xử lý lại sự kiện hết hạn V1 không trả chỗ. | Chưa chạy | Chưa có | Chờ UAT |
| OF3j | Điền khi chạy | Recruiter, TAM | Sau OF3h, xác nhận V2 gửi thất bại hai lần | Trả chỗ đúng một lần, đóng đơn vì hết hạn, cho phép đề nghị mở lại. Không ảnh hưởng đơn khác. | Chưa chạy | Chưa có | Chờ UAT |
| OF3k | Điền khi chạy | Recruiter, TAM | V2 gửi thất bại lúc 16h58, V1 còn hiệu lực đến 17h | Giữ một cam kết tại 16h58. Không tự mở lại quyền nhận lời V1 hoặc gia hạn. | Chưa chạy | Chưa có | Chờ UAT |
| OF4a | Điền khi chạy | TAM, Recruiter | V1 đã gửi 45 triệu, trần 50 triệu. TAM tạo V2 ở mức 48 triệu, không đổi điều khoản khác | Khóa nhận lời V1 ngay. Tự duyệt V2 rồi kiểm tra OF3 trước khi gửi. Tổng cam kết vẫn là một. | Chưa chạy | Chưa có | Chờ UAT |
| OF4b | Điền khi chạy | TAM, Recruiter | V2 ở mức 52 triệu bị từ chối duyệt, V1 còn hạn và đủ điều kiện | Không tự mở hay gửi lại V1. Chỉ TAM được mở lại quyền nhận lời V1. Lưu cả hai phiên bản và quyết định. | Chưa chạy | Chưa có | Chờ UAT |
| OF4c | Điền khi chạy | TAM, Recruiter | V2 bị từ chối, TAM tiếp tục thương lượng | V1 vẫn khóa. Giữ một chỗ, không tự gửi phiên bản nào. | Chưa chạy | Chưa có | Chờ UAT |
| OF4d | Điền khi chạy | TAM, Recruiter | Thử mở lại V1 khi đã hết hạn hoặc không còn đủ điều kiện | Chặn cả hai lần, không tự gia hạn hay gửi lại. | Chưa chạy | Chưa có | Chờ UAT |
| OF5a | Điền khi chạy | TAM, cấp duyệt cuối | Offer chưa nhận lời hết hạn khi chờ duyệt thu hồi | Expired, trả một chỗ, đóng đề nghị và lưu lịch sử cùng lý do hết hạn. | Chưa chạy | Chưa có | Chờ UAT |
| OF5b | Điền khi chạy | TAM, cấp duyệt cuối | Lặp sự kiện hết hạn rồi gửi kết quả duyệt muộn | Vẫn Expired, không trả thêm chỗ hoặc mở lại phản hồi. | Chưa chạy | Chưa có | Chờ UAT |
| OF5c | Điền khi chạy | TAM, cấp duyệt cuối | Như OF5a khi yêu cầu tuyển dụng đang chờ hủy | Trả chỗ một lần, đóng đề nghị thu hồi và quay lại bước 22. Không mở lại yêu cầu. | Chưa chạy | Chưa có | Chờ UAT |
| OF5d | Điền khi chạy | TAM, cấp duyệt cuối | Cấp duyệt từ chối thu hồi khi Offer còn hạn và chưa nhận lời | Mở lại phản hồi, giữ nguyên chỗ và hạn Offer. | Chưa chạy | Chưa có | Chờ UAT |
| JN1a | Điền khi chạy | HM | Có dự án, đi làm 01/12, xác nhận 05/12 | Lưu ngày 01/12 cùng người và thời điểm xác nhận 05/12. Chuyển một cam kết thành một thực nhận, không tự đóng Job. | Chưa chạy | Chưa có | Chờ UAT |
| JN1b | Điền khi chạy | Recruiter | Chưa có dự án, đi làm 30/11, xác nhận 05/12 | Trước xác nhận chưa ghi KPI. Khi xác nhận, ghi một Successful Hire tháng 11, không cộng vào tháng 12. | Chưa chạy | Chưa có | Chờ UAT |
| JN1c | Điền khi chạy | Recruiter | Chưa có dự án, ngày 05/12 nhập ngày đi làm 06/12 | Chặn xác nhận, giữ nguyên cam kết, thực nhận và KPI. | Chưa chạy | Chưa có | Chờ UAT |
| JN1d | Điền khi chạy | HM | Gửi lại xác nhận JN1a | Giữ nguyên lần xác nhận đầu, không cộng lại HC hoặc KPI. | Chưa chạy | Chưa có | Chờ UAT |
| JN2a | Điền khi chạy | HM, HR phía WorkVerity | Xác nhận Joined khi email trùng hồ sơ nhân sự | Ghi Joined, HC và KPI một lần. Chờ HR phía WorkVerity xác minh, không tạo mới hoặc tự liên kết. | Chưa chạy | Chưa có | Chờ UAT |
| JN2b | Điền khi chạy | HR phía WorkVerity | HR phía WorkVerity xác nhận cùng người ở JN2a | Liên kết hồ sơ hiện có vào đúng dự án. Không tạo thêm hồ sơ hoặc tính lại HC và KPI. | Chưa chạy | Chưa có | Chờ UAT |
| JN2c | Điền khi chạy | Recruiter, HR phía WorkVerity | Người mới chưa có dự án trùng số điện thoại với nhân sự khác. HR phía WorkVerity xác nhận khác người | Tạo một hồ sơ trong nguồn nội bộ, giữ nguyên hồ sơ cũ. Không cộng lại HC và KPI. | Chưa chạy | Chưa có | Chờ UAT |
| JN2d | Điền khi chạy | HR phía WorkVerity | Gửi lại kết quả xác minh ở JN2b và JN2c | Mỗi lượt Joined vẫn chỉ có một hồ sơ liên kết. HC và KPI không đổi. | Chưa chạy | Chưa có | Chờ UAT |
| JN3a | Điền khi chạy | Recruiter, TAM | Ứng viên vắng ngày 01/12, Recruiter đề nghị lùi đến 10/12 kèm lý do | Lưu hai ngày và lý do. Chờ TAM duyệt, chưa đổi lịch, giữ một cam kết, chưa Joined và chưa ghi Successful Hire. | Chưa chạy | Chưa có | Chờ UAT |
| JN3b | Điền khi chạy | Recruiter, TAM | TAM duyệt ngày 02/12 với mốc nhắc mặc định | Đổi ngày dự kiến sang 10/12, nhắc ngày 07/12 và 09/12. Giữ lịch sử và một cam kết, chưa Joined. | Chưa chạy | Chưa có | Chờ UAT |
| JN3c | Điền khi chạy | Recruiter, TAM | TAM từ chối đề nghị ở JN3a | Không đặt lịch theo ngày mới. Recruiter tiếp tục xác minh, chưa trả chỗ hoặc ghi Successful Hire. | Chưa chạy | Chưa có | Chờ UAT |
| JN3d | Điền khi chạy | Recruiter, TAM | Sau JN3c, Recruiter xác nhận ứng viên rút, xử lý xong nghĩa vụ, TAM xác nhận và gửi lại cùng kết quả khi yêu cầu đang chờ hủy | Trả đúng một chỗ, không tính Successful Hire, tiếp tục bước 22. Không mở lại đơn khác hoặc gửi thêm Offer. | Chưa chạy | Chưa có | Chờ UAT |
| NT1a | Điền khi chạy | Recruiter, TAM | TAM chuyển đơn từ A sang B trước hạn phản hồi 2 giờ | B thấy việc ngay, còn 2 giờ. Giữ lịch sử A, không tính lại SLA. | Chưa chạy | Chưa có | Chờ UAT |
| NT1b | Điền khi chạy | Recruiter, TAM | Bàn giao đơn có việc quá hạn và một việc đã xong | B thấy việc quá hạn với hạn gốc. TAM vẫn theo dõi, việc đã xong không mở lại. | Chưa chạy | Chưa có | Chờ UAT |
| NT1c | Điền khi chạy | Recruiter, TAM | Lịch nhắc đã được lập trước khi chuyển đơn, đến giờ gửi sau khi chuyển | B nhận nhắc thay A. Giữ nguyên người nhận khác theo quyền. | Chưa chạy | Chưa có | Chờ UAT |
| NT1d | Điền khi chạy | Recruiter, TAM | Bàn giao hàng loạt, đơn X chuyển thành công, đơn Y xung đột do đã chuyển sang C | B chỉ nhận việc của X. Việc và lịch nhắc của Y vẫn thuộc C. | Chưa chạy | Chưa có | Chờ UAT |
| NT2a | Điền khi chạy | Super Admin, Recruiter, TAM | Việc chờ phản hồi đã qua 16 giờ theo lịch áp dụng, chưa nhắc. Đổi mốc từ 24 xuống 12 giờ | Nhắc ngay một lần, bỏ lịch 24 giờ. Lưu hai mốc, người đổi và thời điểm. | Chưa chạy | Chưa có | Chờ UAT |
| NT2b | Điền khi chạy | Super Admin, Recruiter, TAM | Việc mở đã nhận nhắc 24 giờ. Đổi mốc này xuống 12 giờ khi đã qua 26 giờ | Không gửi lại cùng thông báo. Giữ lịch sử gửi và mốc cảnh báo TAM riêng. | Chưa chạy | Chưa có | Chờ UAT |
| NT2c | Điền khi chạy | Super Admin, Recruiter, TAM | Đổi mốc nhắc Offer từ 48 lên 60 giờ trước hạn khi còn 72 giờ. Tạo thêm Offer mới | Offer đang mở được nhắc sau 12 giờ. Offer mới áp dụng mốc 60 giờ. Giữ nguyên hạn Offer và lịch nhận việc. | Chưa chạy | Chưa có | Chờ UAT |
| NT2d | Điền khi chạy | Super Admin, Recruiter, TAM | Đổi mốc cảnh báo TAM từ 48 xuống 24 giờ cho hai việc phản hồi đã qua 30 giờ, một việc đã xong | Chỉ cảnh báo ngay cho việc còn mở. Không thay đổi việc đã xong hoặc các loại sự kiện khác. | Chưa chạy | Chưa có | Chờ UAT |
| NT3a | Điền khi chạy | Admin, Recruiter | Dùng tài khoản thử, tắt email, Teams lỗi liên tục từ 09:00 | Việc hiện ngay. Thử lại lúc 09:01, 09:05 và 09:15. Sau lần cuối ghi lỗi, cảnh báo Admin và dừng. Không gửi email. | Chưa chạy | Chưa có | Chờ UAT |
| NT3b | Điền khi chạy | Admin, Recruiter | Email đã gửi thành công, Teams lỗi lần đầu rồi thành công ở phút thứ 5 | Không thử lại ở phút thứ 15, không gửi trùng email hoặc Teams. | Chưa chạy | Chưa có | Chờ UAT |
| NT3c | Điền khi chạy | Admin, Recruiter | Sau lỗi Teams, lần lượt thử hai trường hợp người nhận mất quyền hoặc Teams bị tắt trước lần thử lại | Kiểm tra lại trước khi gửi, dừng gửi cho người nhận hoặc kênh không còn hợp lệ. | Chưa chạy | Chưa có | Chờ UAT |
| NT3d | Điền khi chạy | Admin, Recruiter | Việc hoàn thành sau lần thử lại đầu tiên bị lỗi | Dừng các lần còn lại, không cảnh báo hết lượt thử. | Chưa chạy | Chưa có | Chờ UAT |
| KP1a | Điền khi chạy | Recruiter, TAM | Recruiter đề nghị đổi người tìm nguồn từ A sang B, lần đầu thiếu lý do rồi bổ sung | Chặn lần đầu. Khi chờ TAM duyệt, giữ A và KPI hiện tại. | Chưa chạy | Chưa có | Chờ UAT |
| KP1b | Điền khi chạy | Recruiter, TAM | TAM từ chối đề nghị đổi từ A sang B | A giữ lượt Sourcing, B không được cộng. | Chưa chạy | Chưa có | Chờ UAT |
| KP1c | Điền khi chạy | Recruiter, TAM | Tháng 12 TAM duyệt sửa lượt Sourcing tháng 11 từ A sang B. C nhập hồ sơ và được ghi Successful Hire | Tháng 11 trừ A một lượt và cộng B một lượt. Tháng 12 và tổng công ty không đổi. Giữ lịch sử nhập và Successful Hire của C. Lưu A, B, lý do và người duyệt. | Chưa chạy | Chưa có | Chờ UAT |
| KP1d | Điền khi chạy | Recruiter, TAM | Gửi lại kết quả duyệt ở KP1c | Không trừ thêm của A hoặc cộng thêm cho B. | Chưa chạy | Chưa có | Chờ UAT |
| KP2a | Điền khi chạy | Recruiter, TAM | Xác nhận Joined cho một người tuyển ngoài | HC thực nhận tăng 1, Successful Hire tăng 1, Internal Placement không đổi. | Chưa chạy | Chưa có | Chờ UAT |
| KP2b | Điền khi chạy | Recruiter, TAM | Xác nhận điều chuyển nội bộ nhưng nhân sự chưa bắt đầu | Giữ một cam kết. HC thực nhận và cả hai KPI chưa tăng. | Chưa chạy | Chưa có | Chờ UAT |
| KP2c | Điền khi chạy | Recruiter, TAM | Người ở KP2b bắt đầu ngày 30/11, xác nhận Joined ngày 05/12 rồi gửi lặp | Giảm một cam kết, tăng một thực nhận. Tháng 11 có một Internal Placement, không tăng Successful Hire hoặc ghi thêm vào tháng 12. | Chưa chạy | Chưa có | Chờ UAT |
| KP2d | Điền khi chạy | Recruiter, TAM | Cùng Job có một người tuyển ngoài và một người điều chuyển cùng Joined trong kỳ | HC thực nhận tăng 2. Báo cáo ghi 1 Successful Hire và 1 Internal Placement. | Chưa chạy | Chưa có | Chờ UAT |
| KP3a | Điền khi chạy | TAM | HC 5, Joined 3, hoàn tất hủy 2 vị trí còn lại | S11 dừng một phần, 3/5 (60%) và 3/3 (100%). Đã hủy 2, còn thiếu 0, giữ KPI của 3 người. | Chưa chạy | Chưa có | Chờ UAT |
| KP3b | Điền khi chạy | TAM | HC 5, chưa nhận ai, hủy toàn bộ | S11 hủy toàn bộ, 0/5 (0%). Không chia cho 0. Đề xuất hiển thị “Không áp dụng” cho tỷ lệ theo nhu cầu còn hiệu lực. | Chưa chạy | Chưa có | Chờ UAT |
| KP3c | Điền khi chạy | TAM | HC 5, Joined 3, còn một cam kết, Pending Cancellation | Cả hai tỷ lệ là 3/5 (60%). Chưa ghi hủy, không tính cam kết vào Joined. | Chưa chạy | Chưa có | Chờ UAT |
| KP3d | Điền khi chạy | TAM | HC 5, Joined 5, TAM đóng đủ các Job | S10 hoàn thành, cả hai tỷ lệ là 5/5 (100%), đã hủy 0. | Chưa chạy | Chưa có | Chờ UAT |

Ghi người chịu trách nhiệm, ticket lỗi, ngày hẹn và lần chạy lại cho mỗi ca chưa đạt.

## Bổ sung UAT theo 15 quyết định PO

| Mã | Tình huống | Kết quả mong đợi | Trạng thái |
| --- | --- | --- | --- |
| PO02 | Recruiter báo vắng và xử lý nghĩa vụ | Giữ chỗ tới khi TAM xác nhận. Xác nhận lặp chỉ trả một chỗ. | Chưa chạy |
| PO06 | Hai Job cùng yêu cầu, đổi trọng số một Job | Lưu phiên bản riêng. Job kia giữ nguyên. Đổi tiêu chí đã duyệt phải trình sửa. | Chưa chạy |
| PO07 | Từ chối, hết hạn hoặc thu hồi thành công trước nhận lời | Đóng đơn nếu từ chối, hết hạn hoặc không phù hợp. Hết hạn cho đề nghị mở lại đơn. Sai thông tin giữ đơn lập Offer mới. Không đổi đơn khác. | Chưa chạy |
| PO08 | TAM đề nghị sửa khi đang giữ bước | Chuyển CPO. Chặn tự duyệt và đề nghị hủy song song. | Chưa chạy |
| PO09 | Nhân viên chưa thuộc dự án chuyển vào dự án có HM nhận | Bỏ HM bàn giao. Vẫn cần nhân viên và CPO đồng ý. Chặn đích chưa có dự án. | Chưa chạy |
| PO10 | Kiểm tra Bill Rate qua API, giao diện và xuất dữ liệu | Chỉ CPO, CEO và HM được cấp quyền đúng dự án xem. TAM và Recruiter không thấy giá. | Chưa chạy |
| PO11 | CV có 4 năm Java so với yêu cầu 5 năm và một CV ngoài quyền | AI trả 4 năm kèm bằng chứng. Backend tính điểm. CV ngoài quyền bị loại trước khi gọi AI. | Chưa chạy |
| PO12 | Bàn giao cùng lượt Joined hai lần | Chỉ một liên kết WorkVerity. Không nhân đôi HC hoặc KPI. | Chưa chạy |
| PO13 | Thử PENDING quá 30 ngày, hết hạn 24 tháng và rút đồng ý | Chuyển chờ xóa. Hai trường hợp sau ẩn ngay. Recruiter không tự xóa. Super Admin duyệt có lịch sử. | Chưa chạy |
| PO14 | Hủy nháp mới và nháp bị trả | Nháp mới tự hủy. Nháp bị trả chờ người trả gần nhất duyệt hoặc chuyển cấp nếu trùng. Lưu lịch sử và lý do. | Chưa chạy |
