# Bông trên ChatGPT Sites

- Site đang chạy: https://bong.cocoa-ape-5096.chatgpt.site
- Phiên bản đã xuất bản: **8** (22/11/2026), mã nguồn commit `5e6aee76bdb4af7afd56162e90990817dc42e868`.
- Mã nguồn dễ xem trong dự án này: `site/`. Đây là bản sao của mã đã xuất bản; thư mục triển khai Git nằm ở `.sites/bong/`.
- Bản ứng dụng Supabase local cũ đã được gỡ khỏi mã nguồn dự án.

## Xem mã

- `site/app/site-app.tsx`: giao diện chính.
- `site/legacy/features/students/StudentsPage.tsx`: danh sách học sinh và nhập đơn giá.
- `site/legacy/features/attendance/AttendancePanel.tsx`: chốt buổi học, giá riêng và điều chỉnh tiền.
- `site/legacy/features/reports/MonthlyPage.tsx`: học phí tháng, thanh toán, XLSX/PDF và tải sao lưu.
- `site/legacy/features/reports/report-export.ts`: xuất XLSX/PDF từ cùng dữ liệu báo cáo.
- `site/legacy/domain/student-month-calendar.ts`: dựng lịch tháng theo ngày đã học và đúng ID học sinh, dùng chung cho màn hình và file xuất.
- `site/legacy/features/reports/StudentMonthCalendar.tsx`: lịch tháng riêng trong bảng kê.
- `site/legacy/domain/vnd-input.ts`: tự thêm dấu chấm hàng nghìn khi nhập VND.
- `site/app/api/bong/route.ts`: API của ứng dụng.
- `site/db/schema.ts`: định nghĩa bảng dữ liệu.
- `site/drizzle/`: migration 0000–0002, gồm bảng giao dịch và quy tắc lịch cố định.
- `site/.openai/hosting.json`: mã dự án Sites và binding D1 `DB`.

Muốn xem các file này, mở thư mục `D:\Bong` trong VS Code rồi mở `site/`. Sửa mã local không tự thay đổi Site online; phải xuất bản phiên bản mới.

## Xem dữ liệu đang chạy

Database của Site là Cloudflare D1 do ChatGPT Sites quản lý, binding tên `DB`. Ngày 21/11/2026, sau khi phát hành v5, đã đọc số dòng database production qua công cụ Sites:

| Bảng | Số dòng | Nội dung |
| --- | ---: | --- |
| `students` | 4 | Hồ sơ học sinh |
| `rate_history` | 4 | Lịch sử đơn giá |
| `sessions` | 4 | Lịch buổi học |
| `session_students` | 4 | Từng học sinh trong buổi học và tiền đã chốt |
| `fee_adjustments` | 1 | Điều chỉnh tiền |
| `audit_events` | 15 | Nhật ký thay đổi |
| `payments` | 0 | Khoản nhận/hoàn tiền |
| `weekly_rules` | 0 | Quy tắc lịch cố định |

Bạn có thể vào **Sites** trong ChatGPT, tìm **Bông**, mở **Settings** và tìm mục database. Nếu giao diện tài khoản không hiện phần xem bảng, hãy yêu cầu Codex đọc bảng D1 cụ thể. Dữ liệu production nằm trên Sites; không nằm trong file `site/db/schema.ts` hay database Supabase local.

Các bảng cũ giữ nguyên số dòng qua lần phát hành v5. Bốn hồ sơ học sinh lúc đó thuộc hai chủ dữ liệu (3/1); số dòng toàn database khác số dòng từng người thấy trong ứng dụng. API giới hạn theo `user_id`; việc thao tác trực tiếp trên bản online hiện tại bằng hai phiên ChatGPT vẫn cần nghiệm thu.

## Xem và xuất chi tiết học sinh

1. Vào **Học phí**, chọn tháng cần xem.
2. Tại thẻ của học sinh, bấm **Xem chi tiết**. Đầu bảng kê là lịch tháng thứ Hai–Chủ nhật; ngày đã học được tô hồng, kèm số buổi và giờ/tên của riêng em đó. Phía dưới có chi tiết thời lượng, đơn giá, thành tiền, điều chỉnh và thanh toán.
3. Bấm **Xuất Excel** hoặc **Xuất PDF** trong bảng kê. Excel mở ở sheet **Lịch tháng**, tiếp theo là **Bảng kê**; PDF có trang lịch trước phần chi tiết. Cả hai lấy cùng dữ liệu học sinh và tháng đang chọn.

Lịch chỉ đánh dấu các buổi đã chốt học theo ngày bắt đầu thực học ở Việt Nam. Trên điện thoại, ô ngày hiện số buổi gọn để giữ đủ bảy cột; phần chi tiết ở dưới vẫn hiện giờ học. Ngày nhiều buổi có hai dòng xem trước và số buổi còn lại; bảng kê giữ đủ các buổi.

Khi đổi tháng, chọn lại học sinh để mở bảng kê mới. Theo yêu cầu ngày 22/11, nút tải bản sao lưu JSON đã được bỏ khỏi giao diện; khôi phục production không còn là điều kiện nghiệm thu của luồng báo cáo này.

## Nghiệm thu còn mở

Đăng nhập trên URL thật bằng hai tài khoản, thử trang Học phí, lịch cố định, xóa điểm danh, tải file và tải lại để xác nhận dữ liệu còn. Bản local đã qua kiểm thử; PDF mẫu đã render và duyệt trực quan trên A4 với chữ tiếng Việt và tổng tiền đúng. Chưa thử PDF trên điện thoại vật lý.

Trong lần nghiệm thu 22/11, người dùng chưa thử được hai tài khoản và PDF trên điện thoại nên các mục này vẫn mở. Các kết quả khôi phục mẫu trước đó được lưu trong [báo cáo nghiệm thu v6](docs/nghiem-thu-bong-v6-2026-11-22.md) như lịch sử kiểm tra.
