# Bông trên ChatGPT Sites

- Site đang chạy: https://bong.cocoa-ape-5096.chatgpt.site
- Phiên bản đã xuất bản: **6** (22/11/2026), mã nguồn commit `f64a187611ce5b08851062fc30450245c9af53cd`.
- Mã nguồn dễ xem trong dự án này: `site/`. Đây là bản sao của mã đã xuất bản; thư mục triển khai Git nằm ở `.sites/bong/`.
- Bản ứng dụng Supabase local cũ đã được gỡ khỏi mã nguồn dự án.

## Xem mã

- `site/app/site-app.tsx`: giao diện chính.
- `site/legacy/features/students/StudentsPage.tsx`: danh sách học sinh và nhập đơn giá.
- `site/legacy/features/attendance/AttendancePanel.tsx`: chốt buổi học, giá riêng và điều chỉnh tiền.
- `site/legacy/features/reports/MonthlyPage.tsx`: học phí tháng, thanh toán, XLSX/PDF và tải sao lưu.
- `site/legacy/features/reports/report-export.ts`: xuất XLSX/PDF từ cùng dữ liệu báo cáo.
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

Các bảng cũ giữ nguyên số dòng qua lần phát hành v5. Bốn hồ sơ học sinh lúc đó thuộc hai chủ dữ liệu (3/1); số dòng toàn database khác số dòng từng người thấy trong ứng dụng. API giới hạn theo `user_id`; việc thao tác trực tiếp trên v6 bằng hai phiên ChatGPT vẫn cần nghiệm thu.

## Sao lưu và khôi phục local

Trong trang **Học phí**, nút **Tải bản sao lưu JSON** xuất dữ liệu của tài khoản đang đăng nhập, gồm lịch cố định và giao dịch. Giữ file này ở nơi riêng tư. Để thử khôi phục vào **D1 local riêng**, mở PowerShell tại `D:\Bong\site`, build Site rồi chạy:

```powershell
npm run build
node scripts/restore-backup.mjs <duong-dan-file-sao-luu.json> <user-id-local>
```

Script tạo database mới trong `outputs/restore-*`; không ghi vào D1 production. Đã thử với `scripts/fixtures/backup-sample.json`: 1 học sinh, 1 buổi, phải thu 150.000đ và đã nhận 100.000đ sau khôi phục. Chưa có thao tác khôi phục production tự động.

Ngày 22/11 đã khôi phục thêm [mẫu có lịch lặp và thanh toán](docs/fixtures/backup-weekly-sample.json) trên nguồn triển khai v6 vào D1 local riêng: giữ đủ quy tắc, ngày ngừng, buổi lặp đã xóa, điều chỉnh và nhận/hoàn tiền. Hai buổi/150 phút cho phải thu 230.000đ, nhận ròng 140.000đ, còn 90.000đ; không có lỗi khóa ngoại. [Lệnh chạy lại và kết quả chi tiết](docs/nghiem-thu-bong-v6-2026-11-22.md).

## Nghiệm thu còn mở

Đăng nhập trên URL thật bằng hai tài khoản, thử trang Học phí, lịch cố định, xóa điểm danh, tải file và tải lại để xác nhận dữ liệu còn. Bản local đã qua kiểm thử; PDF mẫu đã render và duyệt trực quan trên A4 với chữ tiếng Việt và tổng tiền đúng. Chưa thử PDF trên điện thoại vật lý.

Trong lần nghiệm thu 22/11, người dùng chưa thử được hai tài khoản và PDF trên điện thoại nên các mục này vẫn mở. Cần chốt thêm cách phục hồi production: hiện có xuất JSON và khôi phục local riêng; chưa có chức năng nhập lại hoặc quy trình phục hồi production đã nghiệm thu.
