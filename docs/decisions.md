# Quyết định nghiệp vụ

## 23/11/2026 — PDF học phí một trang và thông tin từng ca

Người dùng yêu cầu bỏ tên giáo viên và trang chi tiết thứ hai khỏi PDF, chỉ giữ một trang A4 HỌC PHÍ có tên học sinh, tháng, lịch học và tổng tiền. Sau khi được hỏi về cách tính theo ca, người dùng xác nhận: “Giữ cách tính hiện tại, hiện tiền và thời gian từng ca trên lịch”. Vì vậy bản xem trước/PDF dùng tiền `chargeVnd` đã chốt, giờ bắt đầu–kết thúc và thời lượng thực tế của từng ca; không đổi sang mức giá cố định/ca. Hiện đủ mọi ca trong ngày và tổng số ca/tổng thời gian/học phí tháng. Học phí tháng là `dueVnd` sau điều chỉnh, khoản điều chỉnh được ghi riêng nếu có. Chi tiết thanh toán và đơn giá vẫn giữ trên màn hình/Excel. Quyết định này thay thế bố cục PDF hai trang và giới hạn hai ca xem trước ở mốc dưới.

## 22/11/2026 — Lịch tháng riêng trong bảng kê học sinh

Theo hai ảnh tham chiếu, bảng kê riêng cần lịch cả tháng theo cột thứ Hai–Chủ nhật, tô các ngày học và chỉ hiện tên/giờ của học sinh đang xem. Dữ liệu đánh dấu lấy từ các buổi đã chốt học, theo ngày bắt đầu thực học tại Việt Nam; lịch dự kiến/nghỉ/hủy không thành ngày đã học. Lịch đứng trước phần chi tiết; Excel có sheet Lịch tháng đầu tiên và PDF có trang lịch đầu tiên, rồi đến bảng kê và số tiền. Nhiều buổi cùng ngày được gộp đếm; phần xem trước tối đa hai buổi và số còn lại, chi tiết giữ đủ mọi buổi.

## 22/11/2026 — Xem và xuất chi tiết từng học sinh

Người dùng yêu cầu bỏ bản sao lưu JSON khỏi giao diện Học phí, chỉ cần xem chi tiết rồi xuất báo cáo chi tiết học sinh. Trang ban đầu hiển thị tổng quan và thẻ học sinh; bấm “Xem chi tiết” mở bảng kê của đúng em và đưa màn hình tới bảng kê, nơi có “Xuất Excel” và “Xuất PDF”. Khi đổi tháng, đóng bảng kê cũ để chọn lại. JSON và khôi phục production được rút khỏi điều kiện nghiệm thu của luồng báo cáo hiện tại.

## 16/11/2026 — Lịch lặp và xóa điểm danh bấm nhầm

Người dùng duyệt lịch học cố định theo từng thứ cho mỗi học sinh, có thể chọn nhiều thứ cùng giờ trong một lần nhập, và ngừng lịch từ hồ sơ học sinh. Buổi tự tạo là lịch dự kiến 0đ, chỉ tính tiền sau khi chốt đã học. Xóa điểm danh chỉ hoàn tác kết quả của đúng học sinh bị bấm nhầm; buổi học và kết quả của học sinh khác được giữ lại. Thiết kế chi tiết: [lịch lặp và xóa điểm danh](superpowers/specs/2026-11-16-lich-lap-va-xoa-diem-danh-design.md).

## 11/11/2026 — Cổng duyệt giai đoạn 2

Người dùng yêu cầu tiếp tục giai đoạn 2 sau review giai đoạn 1. Giai đoạn 2 được triển khai và review local theo kế hoạch 15 phiên. Cổng duyệt trước giai đoạn 3 vẫn áp dụng.

## 10/11/2026 — Cổng duyệt kế hoạch triển khai

Người dùng yêu cầu đọc các file Markdown, chia task giai đoạn 1–4 thành các phiên/phase để review và **chỉ tiếp tục build sau khi người dùng đồng ý**. Kế hoạch chờ duyệt nằm tại [các phiên giai đoạn 1–4](superpowers/plans/2026-11-10-cac-phien-giai-doan-1-4.md). Phạm vi 1–4 đã duyệt trước đây không tự động cho phép bắt đầu phiên mới trong lúc chờ duyệt kế hoạch này.

## 09/11/2026 — Phạm vi triển khai

Người dùng yêu cầu triển khai toàn bộ giai đoạn 1–4 trong `.codex/TASKS.md`. Giai đoạn 1 được thực hiện trước theo thứ tự phụ thuộc; giai đoạn 5 (phát hành) chưa thuộc phạm vi này.

## 09/11/2026 — Năm quy tắc mặc định trong PRD mục 8

Người dùng đã đồng ý cả năm quy tắc:

1. Học nhóm cho phép thời gian thực học riêng từng em, có thao tác áp dụng chung rồi sửa riêng.
2. Nghỉ sát giờ không tự thu phí; khoản phí đặc biệt chỉ được nhập thủ công và phải có lý do.
3. Giá mới có ngày hiệu lực do giáo viên chọn; buổi chưa học dùng giá có hiệu lực lúc bắt đầu thực học, trừ giá riêng có lý do.
4. Bản đầu không ghi tiền ứng trước hoặc số thanh toán vượt tổng phải thu của học sinh trong kỳ.
5. Xóa lịch dự kiến là xóa mềm có lưu dấu vết; buổi đã tính tiền không xóa cứng.

Các chi tiết thời gian, làm tròn và phân kỳ tháng tiếp tục theo `.codex/PRD.md` mục 6.
