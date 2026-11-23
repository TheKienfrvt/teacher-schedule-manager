# PDF học phí một trang Implementation Plan

> Use superpowers:executing-plans, test-driven-development and verification-before-completion; one independent final review before publishing.

**Goal:** Theo yêu cầu kèm ảnh, PDF gọn một trang A4: tiêu đề HỌC PHÍ, tên học sinh, tháng, lịch đánh dấu ngày đã học và một ô học phí dễ đọc. Bỏ tên giáo viên, chú giải/tổng thanh toán cũ và toàn bộ trang chi tiết thứ hai.

**Architecture:** Sửa trình xuất PDF và bản xem trước theo ca. Tái sử dụng lịch học sinh, ngày Việt Nam và `student.totals.dueVnd` (học phí sau điều chỉnh). Mỗi ca dùng `chargeVnd` đã chốt và số phút thực tế, không tính lại từ giá/giờ. Hàm PDF không nhận tên giáo viên, giữ một trang; phân bổ chiều cao hàng theo số ca để hiện từng ca.

**Tech Stack:** TypeScript, pdf-lib/fontkit, React, Sites hiện có.

**Spec:** Yêu cầu và ba ảnh của người dùng ngày 22/11/2026; dùng màu hồng và font Việt Nam hiện có.

**Bổ sung 23/11/2026:** Người dùng xác nhận giữ cách tính tiền hiện tại, hiển thị từng ca trong ô lịch trên PDF và bản xem trước: giờ bắt đầu–kết thúc, thời lượng và tiền đã chốt của ca. Cuối tháng có tổng số ca, tổng thời gian và học phí; điều chỉnh tháng nếu có được ghi riêng để đối soát. Không đổi đơn giá sang giá cố định/ca.

## Global Constraints

- Lịch chỉ đánh dấu học sinh đang xem và ngày đã chốt học, theo múi giờ Việt Nam.
- Luôn một trang A4, kể cả tháng có sáu hàng, không có buổi học hoặc tên dài tối đa 120 ký tự.
- PDF không chứa tên giáo viên, kể cả metadata; bỏ các nhãn Phải thu/Đã thu ròng/Còn thu và trang chi tiết.
- Giá trị Học phí lấy từ số phải thu trong snapshot sau điều chỉnh; không tự đổi số liệu tiền.
- Không đổi schema hoặc ghi dữ liệu thử production; giữ đúng Site và quyền riêng tư hiện có.

## Review Focus

- Tên dài liền chữ, tháng sáu hàng và nhiều buổi cùng ngày vẫn nằm trong lề.
- Tháng không có buổi học vẫn đủ ngày và học phí 0đ.
- Số học phí lớn hoặc có điều chỉnh/đã thanh toán vẫn ghi đúng `dueVnd`.
- Không có tên giáo viên, trang thứ hai hoặc phần tổng thanh toán cũ trong nội dung PDF.

## Steps

- [x] Test đỏ cho đúng một trang, metadata Học phí, tên dài/tháng sáu hàng và tháng rỗng.
- [x] Thiết kế lại PDF, bỏ tham số tên giáo viên khỏi hàm xuất và cập nhật lời gọi.
- [x] Test/TypeScript, tải file bằng Chrome, tạo và render mẫu thường/tên dài/tháng rỗng; kiểm nội dung và bố cục.
- [x] Review độc lập, sửa lỗi nếu có; build/đóng gói và phát hành cùng Site.
- [x] Đồng bộ `site/`, cập nhật tài liệu/phiên bản, kiểm tra diff và lưu Git.

## Kết quả 23/11/2026

- 22/22 test qua, TypeScript/build exit 0; Chrome 1440px/390px kiểm đầy đủ tiền, giờ, thời lượng và tải file đúng học sinh.
- Render/duyệt PDF một trang: thường, tên dài/năm ca một ngày, tháng rỗng và điều chỉnh. Mẫu Bách Anh 10 ca, 20 giờ, 2.000.000đ khớp từng ca 200.000đ/2 giờ. Review cuối không phát hiện lỗi ảnh hưởng yêu cầu.
- Sites **v9**, source `f7f2331d8894cc7eee6fa8381b3b0d77d5836221`, deployment `appgdep_6b03c3a690c08191a19ff45102cd15b1` succeeded tại https://bong.cocoa-ape-5096.chatgpt.site; quyền custom/một người xem ngoài giữ nguyên.
- Hai phiên ChatGPT thật và điện thoại vật lý chưa nghiệm thu; nằm ngoài bằng chứng local của thay đổi này.
