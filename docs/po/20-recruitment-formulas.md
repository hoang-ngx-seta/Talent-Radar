# Recruitment · Cách tính điểm, phân bổ và chi phí

Đối chiếu code ngày 23/12/2026. Các trọng số dưới đây mô tả bản demo. Xem [16 báo cáo và định nghĩa tài chính](11-metrics.md) và [các tham số chờ xác nhận](14-open.md).

## Đọc điểm theo đúng màn hình

| Nơi xem | Nguồn dữ liệu | Trọng số gốc |
|---|---|---|
| Đánh giá nội bộ và hồ sơ từ danh sách nội bộ mới | Hồ sơ nhân viên, dự án đã xác minh, cấu hình đánh giá | Kỹ năng bắt buộc 30, kinh nghiệm 20, dự án tương tự 20, lĩnh vực 10, cấp bậc 10, kỹ năng ưu tiên 5, lần dùng gần nhất 5 |
| Hồ sơ gợi ý theo JD dùng fitProfile, gồm Talent Pool | Kỹ năng, số năm trên hồ sơ, ngày sẵn sàng | Kỹ năng bắt buộc 40, kinh nghiệm 20, cấp bậc 15, ngày sẵn sàng 15, kỹ năng ưu tiên 10 |
| Chấm CV trong luồng ứng viên | Dữ liệu CV và JD | Kỹ năng bắt buộc 45, ưu tiên 15, cấp bậc 20, ngoại ngữ 10, ngày sẵn sàng 10 |

```mermaid
flowchart LR
 A[Tiêu chí áp dụng] --> B[Quy đổi trọng số về 100]
 B --> C[Nhân với mức đáp ứng]
 C --> D[Cộng rồi làm tròn]
 D --> E{Đánh giá nội bộ}
 E --> F[Kiểm tra lịch và bằng chứng]
 F --> G[Phân nhóm]
```

Điểm tối đa từng tiêu chí = 100 × trọng số / tổng trọng số đang áp dụng. Điểm đạt = điểm tối đa × mức đáp ứng từ 0 đến 1. Làm tròn tổng đến số nguyên. Bảng hiển thị từng dòng đến một chữ số thập phân nên tổng các dòng có thể lệch nhẹ. Không có trọng số áp dụng thì điểm bằng 0.

| Ví dụ nội bộ | Yêu cầu | Hồ sơ | Điểm |
|---|---|---|---:|
| Kỹ năng bắt buộc | Java mức 1 và Spring mức 1 | Java mức 4 và Spring mức 3 | 75/75 |
| Cấp bậc | Senior | Senior | 25/25 |
| Tổng | Chỉ xét hai tiêu chí, tổng trọng số 40 | Đạt cả hai | 100/100 |

Nếu JD bỏ yêu cầu cấp bậc, kỹ năng chiếm 100 điểm. Cùng hồ sơ, nếu chỉ rảnh 50% trong khi cần 100%, người này vẫn đạt 100 điểm nhưng thuộc nhóm tiềm năng.

## Đánh giá nội bộ

| Tiêu chí | Cách tính mức đáp ứng |
|---|---|
| Kỹ năng bắt buộc | Trung bình của mức hiện có chia mức yêu cầu, tối đa 1 mỗi kỹ năng. Thiếu mức nhưng có lịch sử đã xác minh và chỉ yêu cầu mức 1 thì tính đủ điểm kỹ năng, vẫn cần xác minh hồ sơ. |
| Kinh nghiệm | Trung bình số ngày đã xác minh / (số năm yêu cầu × 365), tối đa 1 từng kỹ năng có yêu cầu số năm. |
| Dự án tương tự | Khi bật, lấy tỷ lệ kỹ năng bắt buộc trùng cao nhất trong các dự án đã xác minh. Không có dự án phù hợp thì bằng 0. |
| Lĩnh vực | Có dự án đã xác minh đúng lĩnh vực thì đạt 1. |
| Cấp bậc | Bằng hoặc cao hơn yêu cầu thì đạt 1. |
| Kỹ năng ưu tiên | Với mỗi kỹ năng lấy mức thấp hơn giữa tỷ lệ cấp độ và tỷ lệ kinh nghiệm nếu có, sau đó lấy trung bình. |
| Lần dùng gần nhất | Tỷ lệ kỹ năng bắt buộc được dùng trong số tháng đã chọn, tính cả ngày đầu khoảng. |

| Nhóm | Điều kiện theo mặc định |
|---|---|
| Chưa đáp ứng | Dưới 65 điểm, thiếu danh sách kỹ năng bắt buộc, tổng trọng số bằng 0 hoặc nhân viên ngừng hoạt động. |
| Tiềm năng | Qua bước trên nhưng dưới 85 điểm hoặc còn thiếu kỹ năng, cấp bậc, xác minh hay thời gian trống. |
| Đáp ứng ngay | Từ 85 điểm và qua tất cả điều kiện. |

Trọng số và hai ngưỡng nội bộ có thể thay đổi theo cấu hình. [Tính điểm](../../lab/v2/internalMatch.js) · [Mặc định](../../lab/v2/matchingRules.js)

## Hồ sơ gợi ý và CV

| Tiêu chí | Hồ sơ gợi ý | CV |
|---|---|---|
| Kỹ năng | Tỷ lệ kỹ năng đạt mức. Kỹ năng ưu tiên cần đạt cả số năm nếu có yêu cầu. | Lấy trung bình tỷ lệ mức hiện có / mức cần, tối đa 1, trên các kỹ năng đủ dữ liệu. Không có kỹ năng đo được thì bằng 0. Ghi riêng độ phủ bằng chứng. |
| Kinh nghiệm | Tỷ lệ kỹ năng đạt số năm trong số kỹ năng yêu cầu số năm. | Không chấm riêng. |
| Cấp bậc | Đạt hoặc cao hơn được đủ điểm. | Thấp hơn một bậc được nửa điểm tiêu chí. Đạt trở lên được đủ điểm. |
| Ngày sẵn sàng | Đúng hạn hoặc sớm hơn được đủ điểm. | Đúng hạn được đủ điểm, muộn từ 1 đến 14 ngày được nửa điểm, muộn hơn hoặc thiếu ngày được 0. |
| Ngoại ngữ | Không chấm riêng. | Số ngoại ngữ đáp ứng / số ngoại ngữ yêu cầu. |

[Hồ sơ gợi ý](../../lab/v2/requests/matching.js) · [Chấm CV](../../lab/v2/candidateFlow.js)

## Effort và tài chính

| Chỉ số | Cách tính | Ví dụ hoặc giới hạn |
|---|---|---|
| Tổng FTE | Số người × Effort mỗi người / 100 | 3 người × 50% = 1,5 FTE. Nhập 50 cho 50%. |
| Tỷ lệ trống | 100% trừ phân bổ và giữ chỗ còn hiệu lực, thấp nhất là 0%. Lấy mức trống thấp nhất trong kỳ. | Chưa sẵn sàng hoặc ngừng hoạt động thì bằng 0%. |
| Thời hạn quy đổi | Số ngày thứ Hai đến thứ Sáu, gồm hai đầu nếu là ngày làm việc, chia 22 | Tách kỳ phân bổ và kỳ tính phí. |
| Doanh thu kỳ | Doanh thu tháng × số tháng tính phí | Fixed Price, Dedicated Team và Hybrid dùng giá trị hợp đồng khi đã nhập số dương. |
| Chi phí kỳ | (Chi phí tháng + chi phí dự án tháng) × số tháng phân bổ + chi phí một lần | Thiếu căn cứ thì chưa kết luận biên. |
| Biên theo kỳ | 100 × (doanh thu kỳ − chi phí kỳ) / doanh thu kỳ | Không chia cho 0. |
| Trần chi phí | Doanh thu kỳ × (1 − GM mục tiêu / 100) | Lấy ngưỡng theo chính sách áp dụng. |
| Đơn giá mục tiêu | Chi phí kỳ / (số tháng tính phí × số người × (1 − GM mục tiêu / 100)) | Làm tròn lên đến cent. Cần GM dưới 100%. |

[Phân bổ](../../lab/v2/capacity.js) · [Tài chính](../../lab/v2/evaluation.js) · [Giới hạn duyệt](../../lab/v2/approvalFinance.js)

## Cần đối chiếu tiếp

- Hàm financials tính đơn giá tham khảo theo GM 30% cố định. Hàm limits dùng GM theo chính sách. Kiểm tra các màn sử dụng hai giá trị khi cấu hình khác 30%.
- Chưa đối chiếu toàn bộ 16 báo cáo với số liệu thực tế, quy đổi ngoại tệ, thưởng và ngoại lệ ngân sách. Finance cần xác nhận bộ tham số O01 trước nghiệm thu.
