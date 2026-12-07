# Bông trên ChatGPT Sites

**Cập nhật Git 07/12/2026:** Ba phiên mã đã push lên [feature/giai-doan-1](https://github.com/TheKienfrvt/teacher-schedule-manager/tree/feature/giai-doan-1): `ab88b60` (nghiệp vụ/D1), `76d5c03` (giao diện/cache API), `dc904af` (Cài đặt). Phiên tài liệu cập nhật hướng dẫn và bằng chứng; chưa phát hành Site mới. Các dòng bên dưới ghi trạng thái lịch sử tại từng mốc triển khai.

**Bổ sung local 07/12/2026:** Mục **Cài đặt** cho nhập tên giáo viên, chọn một trong sáu bảng màu, xem trước và lưu theo tài khoản. Hủy hoặc rời trang bỏ màu chưa lưu. Tên dùng trên ứng dụng và bảng kê Excel. Migration `0003_zippy_titania.sql` thêm bảng `teacher_settings`; chạy `npm run db:migrate:local` tại `site/` trước khi dùng phần lưu. Chưa phát hành lên Site online.

- Site đang chạy: https://bong.cocoa-ape-5096.chatgpt.site
- Phiên bản đã xuất bản: **9** (23/11/2026), mã nguồn commit `f7f2331d8894cc7eee6fa8381b3b0d77d5836221`.
- Mã nguồn local hiện hành: `site/`; giao diện ở `site/src/web/`. Ngày 06/12/2026 đã tách ba lớp và dọn các thư mục cũ; ngày 07/12 đã push Git theo từng phiên, chưa phát hành Site mới. Checkout cũ `.sites/bong/` đã được sao lưu trước khi xóa, không còn là nơi chỉnh mã.
- Bản ứng dụng Supabase local cũ đã được gỡ khỏi mã nguồn dự án.
- Bản local ngày 06/12 đã có cache API theo tài khoản, gộp lượt đọc đang chờ và làm mới dữ liệu theo thao tác. Luồng mẫu **33 → 8 request**, **72/72 test**; [kết quả chi tiết](docs/OPTIMIZATION_API_2026-12-06.md). Chưa phát hành lên URL trên.

## Xem mã

- `site/src/web/BongApp.tsx`: giao diện chính.
- `site/src/web/gateways/site-api.ts`, `bong-api.ts`, `site-session.ts`: cache/gateway theo tài khoản và vòng đời giữa các tab.
- `site/src/web/features/students/StudentsPage.tsx`: danh sách học sinh và nhập đơn giá.
- `site/src/web/features/attendance/AttendancePanel.tsx`: chốt buổi học, giá riêng và điều chỉnh tiền.
- `site/src/web/features/reports/MonthlyPage.tsx`: học phí tháng, thanh toán và xuất XLSX/PDF từng học sinh.
- `site/src/web/features/reports/report-export.ts`: xuất XLSX/PDF từ cùng dữ liệu báo cáo.
- `site/src/web/formatting/student-month-calendar.ts`: dựng lịch tháng của riêng học sinh, dùng chung cho màn hình và file xuất.
- `site/src/web/formatting/study-session-labels.ts`: định dạng tiền đã chốt, thời lượng và giờ Việt Nam của từng ca.
- `site/src/web/features/reports/StudentMonthCalendar.tsx`: lịch tháng riêng trong bảng kê.
- `site/src/web/formatting/vnd-input.ts`: tự thêm dấu chấm hàng nghìn khi nhập VND.
- `site/app/api/bong/route.ts` → `site/src/web/http/bong-handler.ts`: entrypoint và HTTP adapter.
- `site/src/business/services/`: kiểm tra nghiệp vụ và điều phối các action.
- `site/src/data-access/d1/bong-repository.ts`: truy vấn SQL và batch, được gắn vào service qua `site/src/composition/bong.ts`.
- `site/src/data-access/d1/schema.ts`: định nghĩa bảng dữ liệu.
- `site/src/web/features/settings/SettingsPage.tsx`: Cài đặt; `site/src/web/themes.ts`: sáu bảng màu.
- `site/drizzle/`: migration 0000–0003, gồm bảng giao dịch, lịch cố định và cài đặt giáo viên.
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
2. Tại thẻ của học sinh, bấm **Xem chi tiết**. Đầu bảng kê là lịch tháng thứ Hai–Chủ nhật; ngày đã học được tô hồng. Mỗi ca hiện giờ bắt đầu–kết thúc, thời lượng và tiền đã chốt của riêng em. Cuối lịch có tổng số ca, tổng thời gian và học phí tháng. Phía dưới vẫn có chi tiết đơn giá, điều chỉnh và thanh toán.
3. Bấm **Xuất Excel** hoặc **Xuất PDF** trong bảng kê. Excel mở ở sheet **Lịch tháng**, tiếp theo là **Bảng kê**. PDF chỉ một trang A4 với tiêu đề **HỌC PHÍ**, tên học sinh, tháng, lịch từng ca và tổng học phí; không có tên giáo viên hoặc trang chi tiết thứ hai. Cả hai lấy cùng dữ liệu học sinh và tháng đang chọn.

Lịch chỉ đánh dấu các buổi đã chốt học theo ngày bắt đầu thực học ở Việt Nam. Bản xem trước trên điện thoại vẫn hiện giờ, thời lượng và tiền từng ca; có thể dùng ký hiệu gọn như `1h30`, `200k`. PDF hiện đủ số tiền VND và tự phân bổ chiều cao tuần theo số ca. Giữ nguyên cách tính hiện tại: tiền mỗi ca là `chargeVnd` đã chốt, không tính lại theo đơn giá mới. Học phí tháng dùng `dueVnd` sau điều chỉnh; khoản điều chỉnh nếu có được ghi riêng để đối chiếu.

Khi đổi tháng, chọn lại học sinh để mở bảng kê mới. Theo yêu cầu ngày 22/11, nút tải bản sao lưu JSON đã được bỏ khỏi giao diện; khôi phục production không còn là điều kiện nghiệm thu của luồng báo cáo này.

## Nghiệm thu còn mở

Đăng nhập trên URL thật bằng hai tài khoản, thử trang Học phí, lịch cố định, xóa điểm danh, tải file và tải lại để xác nhận dữ liệu còn. Bản local đã qua kiểm thử; PDF mẫu đã render và duyệt trực quan trên A4 với chữ tiếng Việt và tổng tiền đúng. Chưa thử PDF trên điện thoại vật lý.

Trong lần nghiệm thu 22/11, người dùng chưa thử được hai tài khoản và PDF trên điện thoại nên các mục này vẫn mở. Các kết quả khôi phục mẫu trước đó được lưu trong [báo cáo nghiệm thu v6](docs/nghiem-thu-bong-v6-2026-11-22.md) như lịch sử kiểm tra.
