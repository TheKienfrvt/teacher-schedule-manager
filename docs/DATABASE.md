# Dữ liệu Bông

Database hiện tại là Cloudflare D1, binding `DB`; không chuyển MySQL/Supabase trong lần tổ chức mã này. Schema ở `site/src/data-access/d1/schema.ts`, adapter Drizzle ở `database.ts`, câu SQL ứng dụng ở `bong-repository.ts`. Migrations `site/drizzle/0000`–`0002` giữ nguyên nội dung. Chạy `npm run db:migrate:local` tại `site/` để khởi tạo local; `wrangler.local.jsonc` khai báo thư mục migrations và database ID placeholder, không dùng cho triển khai.

| Bảng | Nội dung |
|---|---|
| `teacher_settings` | Cài đặt theo `user_id` duy nhất: `teacher_name`, `theme_id`, `updated_at` |
| `students` | Hồ sơ học sinh do giáo viên sở hữu |
| `rate_history` | Giá theo học sinh và ngày hiệu lực |
| `weekly_rules` | Thứ, giờ Việt Nam, phút, hình thức, khoảng hiệu lực |
| `sessions` | Lịch dự kiến, thông tin buổi lặp, dấu xóa mềm |
| `session_students` | Trạng thái/thực học, giá snapshot và tiền của từng học sinh/buổi |
| `fee_adjustments` | Điều chỉnh thủ công và vết sửa tiền đã chốt |
| `payments` | Nhận/hoàn tiền theo học sinh và kỳ tháng |
| `audit_events` | Nhật ký thay đổi dữ liệu |

Các bảng dùng `user_id` để cô lập giáo viên, không dựa vào RLS Supabase. D1 repository giữ bind tham số và bộ lọc chủ sở hữu ở SQL. Ghi nhiều bảng cùng audit thông qua `repository.commit` → D1 batch; không tách audit sang một lượt ghi độc lập. Đây là việc giữ nguyên ranh giới transaction của bản trước, không bổ sung cam kết xử lý cạnh tranh mới.

Ngày 07/12/2026 thêm migration `0003_zippy_titania.sql`, chỉ tạo `teacher_settings`; không sửa ba migration cũ. Lưu cài đặt dùng upsert theo tài khoản và audit cùng batch. Chạy `npm run db:migrate:local` để áp migration local. Backup nghiệp vụ v1 chưa gồm cài đặt cá nhân.

Database local gốc của workspace này được tạo qua SQL trực tiếp, chưa có bảng lịch sử `d1_migrations`. Ngày 07/12 đã backup SQLite có kiểm integrity và áp riêng file 0003 trong transaction; số dòng của tám bảng nghiệp vụ giữ nguyên. Không chạy lại các CREATE TABLE 0000–0002 trên DB cũ này. Lệnh `db:migrate:local` phù hợp database mới hoặc database đã được quản lý lịch sử migration. Không dùng lệnh local này để phát hành.

Xem [sơ đồ quan hệ chi tiết](luong-xu-ly-va-database.md). Tests áp toàn bộ migrations vào SQLite bộ nhớ có foreign key, mỗi test dùng database riêng. QA Cài đặt dùng `site/work/teacher-settings-qa/.wrangler/state`; không ghi dữ liệu thử vào database local gốc.
