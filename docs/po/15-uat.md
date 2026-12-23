# 15. Nghiệm thu và điều kiện phát hành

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
| US05 | Điền khi chạy | TA | Hợp đồng chưa ký | Chặn gửi | Chưa chạy | Chưa có | Chờ UAT |

Ghi người chịu trách nhiệm, ticket lỗi, ngày hẹn và lần chạy lại cho mỗi ca chưa đạt.
