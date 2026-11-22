# Hoàn tất và phát hành Bông Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Đưa báo cáo tháng, thanh toán, XLSX/PDF, sao lưu, lịch cố định và xóa điểm danh từ mã local lên chính Site Bông hiện có, sau khi kiểm tra đủ các luồng quan trọng.

**Architecture:** Lấy `site/` làm bản mã chức năng mới, đồng bộ có kiểm tra sang checkout triển khai `.sites/bong/`; giữ nguyên Site ID, đăng nhập ChatGPT và D1. Hai migration mới chỉ thêm bảng/cột/chỉ mục; Sites áp dụng migration production khi phát hành. Không xây lại tính năng đã có nếu kiểm thử hiện tại qua.

**Tech Stack:** Next/Vinext, React, TypeScript, Cloudflare D1, Drizzle, ChatGPT Sites.

**Spec:** `docs/superpowers/plans/2026-11-15-hoan-thien-bong-site.md`; `docs/superpowers/specs/2026-11-16-lich-lap-va-xoa-diem-danh-design.md`.

**Cập nhật nghiệm thu 22/11/2026:** Site đã ở v6. Test nguồn phát hành chạy lại 10/10 qua; khôi phục mẫu có lịch lặp/điều chỉnh/nhận/hoàn tiền vào D1 local riêng đã qua, tổng 230.000đ/140.000đ/90.000đ. Người dùng chưa thử được hai tài khoản và điện thoại nên mục cuối Task 3 vẫn mở. Khôi phục production chưa được nghiệm thu. Xem `docs/nghiem-thu-bong-v6-2026-11-22.md`; các mô tả checkout chưa commit phía dưới là bối cảnh khi lập kế hoạch ngày 21/11.

## Global Constraints

- Site hiện có: project ID từ `site/.openai/hosting.json`; giữ URL và chế độ truy cập `custom` riêng tư.
- Giữ dữ liệu production; không reset D1 production hoặc chạy smoke tạo dữ liệu thử trên đó.
- Mỗi API dữ liệu phải giới hạn theo `user_id`; lịch dự kiến 0đ; tiền VND/phút là số nguyên; tháng theo `Asia/Ho_Chi_Minh`.
- `site/` và `.sites/bong/` hiện khác nhau, cả hai checkout đều có thay đổi chưa commit. Kiểm tra diff trước khi đồng bộ; không xóa thay đổi chưa được đối chiếu.
- Chỉ ghi task `[x]` khi đã có bằng chứng nghiệm thu tương ứng, không lấy mốc 11/20 cũ làm tỷ lệ hiện tại.

## Review Focus

- Migration 0001/0002 chạy trên D1 đã có dữ liệu mà vẫn giữ các hồ sơ và lịch cũ.
- Buổi nhóm xóa điểm danh một em không đổi em còn lại; khoản điều chỉnh bị loại khỏi tiền, khoản đã thu vẫn giữ.
- Lịch cố định không sinh trùng khi mở lại; xóa một buổi hoặc ngừng quy tắc không tái tạo buổi đó.
- Báo cáo gán buổi qua nửa đêm cho tháng bắt đầu, tách đúng từng học sinh và cộng đúng nhận/hoàn/điều chỉnh.
- XLSX/PDF dùng cùng snapshot; JSON sao lưu có quy tắc lặp và khôi phục được vào D1 local trống.

---

### Task 1: Chốt một nguồn mã triển khai

**Files:** `site/**`, `.sites/bong/**`, đặc biệt `app/`, `legacy/`, `db/schema.ts`, `drizzle/0001_simple_secret_warriors.sql`, `drizzle/0002_curious_abomination.sql`, `.openai/hosting.json`.

**Interfaces:** Bản triển khai phải có các action `reports.monthly`, `payments.create`, `backup.export`, `attendance.clear`, `students.addWeeklyRules`, `students.stopWeeklyRules`.

- [x] So sánh hai checkout và commit online v4; ghi danh sách file mới/sửa, xác nhận `site/` là bản đầy đủ và không có thay đổi độc nhất trong `.sites/bong/` cần giữ.
- [x] Đồng bộ mã ứng dụng, migration, test, font và lockfile vào `.sites/bong/`; giữ nguyên `.openai/hosting.json` và thư mục runtime; kiểm tra diff cuối cùng không bỏ sót action hoặc migration.
- [x] Kiểm tra journal và SQL của 0001/0002 là migration mới nối sau 0000, không sửa migration đã áp dụng; commit nguồn triển khai thành một commit có thể truy vết.

### Task 2: Nghiệm thu local trên nguồn sẽ phát hành

**Files:** `.sites/bong/legacy/domain/monthly-snapshot.test.mjs`, `.sites/bong/scripts/backup-restore-sql.test.mjs`, `.sites/bong/scripts/smoke-monthly.mjs`, `.sites/bong/scripts/smoke-weekly-attendance.mjs`, `.sites/bong/scripts/smoke-browser.mjs`, `.sites/bong/scripts/render-sample-report.mjs`.

**Interfaces:** D1 local dùng binding `DB`; các smoke API gọi `/api/bong` của preview local.

- [x] Chạy test nghiệp vụ/xuất file và `npx tsc --noEmit`; không phát sinh lỗi mã cần sửa.
- [x] Build bằng workflow Sites; áp dụng 0002 trên D1 local có dữ liệu, kiểm tra số dòng không đổi; thử 0000–0002 trên D1 local trống.
- [x] Mở preview local rồi chạy `smoke-monthly`, `smoke-weekly-attendance` và `smoke-browser`.
- [x] Tạo PDF/XLSX mẫu, kiểm tra bằng test cấu trúc và số liệu, khôi phục JSON vào D1 local riêng; giới hạn duyệt trực quan PDF ghi trong `PROGRESS.md`.
- [x] Không cần sửa mã sản phẩm sau kiểm thử; commit `ecdab34` là bản nguồn đã kiểm tra.

### Task 3: Phát hành cùng Site riêng tư

**Files:** `.sites/bong/.openai/hosting.json`, `.sites/bong/drizzle/*`.

**Interfaces:** Dùng đúng project ID và commit SHA của Task 1 qua workflow Sites; không tạo Site mới.

- [x] Sau khi Task 2 qua, push commit nguồn cuối đã kiểm tra; lưu version và triển khai lên Site hiện có, giữ access mode `custom` và người xem hiện có.
- [x] Xác nhận deployment `succeeded`, URL cũ vẫn hoạt động, D1 production có schema của 0001/0002 và số dòng bảng cũ không giảm bất thường.
- [ ] Kiểm tra đăng nhập, điều hướng Học phí, danh sách lịch cố định và quyền đọc theo tài khoản trên URL thật; ghi rõ luồng nào chỉ được xác minh local để tránh tạo dữ liệu thử trong production.

### Task 4: Chốt tài liệu và Git

**Files:** `.codex/TASKS.md`, `.codex/PROGRESS.md`, `SITE.md`, `README.md`, `docs/superpowers/plans/2026-11-15-hoan-thien-bong-site.md`, `docs/superpowers/plans/2026-11-16-lich-lap-va-xoa-diem-danh.md`.

- [x] Cập nhật task theo bằng chứng mới: phân biệt “đã có mã”, “đã kiểm local” và “đã chạy production”; ghi version/commit/deployment và các giới hạn còn lại.
- [x] Kiểm tra diff/staging và trạng thái Git repo gốc; commit phần chuyển nguồn `web/`/Supabase sang `site/` cùng tài liệu. Không đưa runtime, dữ liệu thật hoặc khóa vào commit.
