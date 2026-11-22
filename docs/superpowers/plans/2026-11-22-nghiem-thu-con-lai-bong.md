# Nghiệm thu phần còn lại của Bông Implementation Plan

**Điều chỉnh yêu cầu sau đợt nghiệm thu:** Người dùng đã yêu cầu bỏ JSON và tập trung vào xem/xuất chi tiết từng học sinh; luồng này đã phát hành ở v7. Task 4 và các tiêu chí còn mở về JSON/khôi phục production phía dưới là lịch sử của phạm vi cũ, không còn chặn nghiệm thu báo cáo hiện tại. Xem `docs/decisions.md` ngày 22/11 và `SITE.md`.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Hoàn tất các bằng chứng nghiệm thu còn thiếu của Bông v6: hai tài khoản trên Site thật, lịch cố định, điểm danh, học phí, xuất file, sao lưu và tài liệu bàn giao.

**Architecture:** Tiếp tục trên Site Bông hiện có và D1 hiện có. Dùng kết quả local đã ghi làm bằng chứng cho các luồng đã qua; bổ sung kiểm tra tại nơi còn thiếu. Chỉ sửa mã và phát hành phiên bản mới nếu phát hiện lỗi cần sửa.

**Tech Stack:** React, TypeScript, Next/Vinext, Cloudflare D1, Drizzle, ChatGPT Sites, ExcelJS, pdf-lib.

**Spec:** `.codex/TASKS.md` (T-04.3, T-04.5, T-05.1–T-05.4); `docs/superpowers/specs/2026-11-16-lich-lap-va-xoa-diem-danh-design.md`; `docs/superpowers/plans/2026-11-21-hoan-tat-va-phat-hanh-bong.md`.

## Điểm xuất phát — 22/11/2026

- Theo `.codex/PROGRESS.md`, v6 đã phát hành; bản nguồn có 10/10 test qua, TypeScript và build qua. Đây là kết quả đã ghi, chưa chạy lại trong lần lập danh sách này.
- PDF A4 đã render và duyệt; mẫu có điều chỉnh/hoàn tiền đã đối soát với XLSX. Còn thiếu kiểm tra trực tiếp trên điện thoại vật lý và nghiệm thu bằng phiên ChatGPT trên URL thật.
- Kế hoạch phát hành còn một mục chưa nghiệm thu. Danh sách tổng còn sáu task mở, trong đó T-05.4 là đánh giá mở rộng. Số task không phản ánh tỷ lệ thời gian còn lại.
- Kế hoạch ban đầu được lập theo yêu cầu liệt kê việc tiếp theo. Trạng thái thực hiện sau khi người dùng yêu cầu làm nằm ở phần cập nhật bên dưới và các checkbox.

## Cập nhật thực hiện — 22/11/2026

- Đã kiểm tra Site v6, tám bảng D1 và 14 liên kết dữ liệu; không có mồ côi hoặc sai chủ trong dữ liệu hiện có. Chưa đăng nhập và cookie local đều bị chặn bằng 401.
- Test nguồn v6 chạy lại 10/10 qua. Khôi phục mẫu mở rộng vào D1 local riêng đã qua, giữ cả lịch lặp/buổi đã xóa và tổng tiền 230.000đ/140.000đ/90.000đ.
- Người dùng chưa thử được hai tài khoản và điện thoại vật lý. Các bước phụ thuộc hai kết quả này vẫn để mở; khôi phục production cũng chưa được nghiệm thu.
- Mã ứng dụng không đổi, không cần phát hành mới trong phiên này. [Bằng chứng và bàn giao](../../nghiem-thu-bong-v6-2026-11-22.md).
- Sau review độc lập, bổ sung `scripts/verify-weekly-acceptance.mjs` trên preview Vite/D1 riêng, exit 0: đếm theo học sinh/giờ và quy tắc/ngày thay cho chỉ ID, kiểm tiền dự kiến 0đ, không sinh lại sau xóa, ngừng đúng ngày và giờ kết thúc qua nửa đêm. Đây là script QA, không thay đổi ứng dụng online.

## Global Constraints

- Site hiện có: project ID từ `site/.openai/hosting.json`; giữ URL và chế độ truy cập `custom` riêng tư.
- Giữ dữ liệu production; không reset D1 production hoặc chạy smoke tạo dữ liệu thử trên đó.
- Mỗi API dữ liệu phải giới hạn theo `user_id`; lịch dự kiến 0đ; tiền VND/phút là số nguyên; tháng theo `Asia/Ho_Chi_Minh`.
- Chỉ ghi task `[x]` khi đã có bằng chứng nghiệm thu tương ứng.
- Kiểm tra phiên đăng nhập sẵn có lúc thực hiện. Token quản trị Site không thay thế phiên người dùng; thao tác cần đăng nhập hoặc điện thoại vật lý phải ghi rõ khi còn thiếu.
- `sessions.list` có thể sinh buổi dự kiến từ quy tắc thật. Việc mở lịch không bảo đảm chỉ đọc database; không thêm quy tắc hay giao dịch giả để thử trên production.
- Thao tác ghi trên URL thật chỉ được quan sát khi người dùng thực hiện công việc thật, hoặc có chỉ dẫn rõ cho thao tác đó. Không coi kết quả local là bằng chứng ghi production.
- PWA và đồng bộ khi mất mạng là hướng mở rộng tùy chọn. Lịch lặp đã có trong bản hiện tại.

## Review Focus

- Chuyển giữa tài khoản A/B: dữ liệu trên màn hình, báo cáo và bản sao lưu chỉ thuộc tài khoản đang đăng nhập (Task 1, Task 4).
- Mở lại lịch, xóa riêng một buổi hoặc ngừng lịch: không sinh trùng và không khôi phục buổi đã loại (Task 2).
- Xóa điểm danh trong nhóm: chỉ em được chọn trở về dự kiến 0đ, khoản điều chỉnh bị loại, tiền đã thu được giữ, nguồn dạy bù được bảo vệ (Task 2).
- Báo cáo có điều chỉnh/hoàn tiền: màn hình, XLSX và PDF cùng dòng và tổng; chữ Việt, ngày và số tiền đọc được trên điện thoại/A4 (Task 3).
- Sao lưu có lịch lặp và thanh toán: khôi phục vào D1 local riêng giữ liên kết và tổng tiền, không tác động production (Task 4).

---

### Task 1: Nghiệm thu đăng nhập, lưu dữ liệu và tách hai tài khoản

**Files:** Đọc `site/app/api/bong/route.ts`, `site/app/site-gateways.ts`; ghi kết quả vào `.codex/PROGRESS.md`.

**Interfaces:** `POST /api/bong` nhận `{ action, data }`; các action đọc cần đối chiếu là `students.list` và `reports.monthly` với `{ period: '2026-11' }`.

- [ ] Kiểm tra phiên ChatGPT của chủ Site trên URL thật: mở Học sinh/Học phí, tải lại và đối chiếu dữ liệu người dùng đã có. Ghi phiên bản, ngày và kết quả; không đưa nội dung hồ sơ vào log công khai.
- [ ] Kiểm tra bằng tài khoản thứ hai được chia sẻ: chỉ thấy dữ liệu thuộc mình; chuyển/thoát phiên không để lại dữ liệu tài khoản trước. Phiên không đăng nhập bị chặn truy cập dữ liệu.
- [ ] Quan sát thao tác lưu thật khi người dùng có nhu cầu, rồi tải lại để xác nhận lưu bền. Nếu chưa có phiên hoặc thao tác thật, giữ mở đúng phần chưa quan sát.

**Đạt khi:** Có bằng chứng đăng nhập A/B, giới hạn dữ liệu và lưu bền trên bản online; đủ cơ sở xem xét T-05.1/T-05.2. Hai chủ dữ liệu trong D1 đơn thuần chưa đủ kết luận đạt.

### Task 2: Nghiệm thu lịch cố định và xóa điểm danh

**Files:** Đọc `site/legacy/features/students/StudentsPage.tsx`, `site/legacy/features/attendance/AttendancePanel.tsx`, `site/scripts/smoke-weekly-attendance.mjs`; ghi `.codex/PROGRESS.md`.

**Interfaces:** `students.addWeeklyRules`, `students.stopWeeklyRules`, `sessions.list`, `attendance.clear` với `{ sessionStudentId }`.

- [x] Đối chiếu smoke cũ và chạy bổ sung `node scripts/verify-weekly-acceptance.mjs`, exit 0: mở lại không trùng theo học sinh/giờ hoặc quy tắc/ngày, không tái tạo dưới ID khác sau xóa, ngừng đúng ngày, tiền dự kiến 0đ và giờ kết thúc qua nửa đêm đúng.
- [x] Đối chiếu bằng chứng xóa điểm danh một em trong buổi nhóm, loại khoản điều chỉnh, giữ tiền đã thu và chặn xóa nguồn dạy bù. Nếu cần chạy bổ sung: `node scripts/smoke-weekly-attendance.mjs` trong checkout triển khai có preview local; yêu cầu exit 0.
- [ ] Trên Site thật, kiểm tra danh sách quy tắc hiện có và các thao tác người dùng thực sự cần làm. Ghi rõ từng luồng được quan sát online và luồng mới có bằng chứng local.

**Đạt khi:** Các quy tắc trong spec có bằng chứng tương ứng; mục đọc lịch cố định trên URL thật trong Task 3 của kế hoạch phát hành được chốt khi thực sự quan sát được.

### Task 3: Nghiệm thu học phí và file báo cáo trên điện thoại

**Files:** Đọc `site/legacy/features/reports/MonthlyPage.tsx`, `site/legacy/features/reports/report-export.ts`, `site/legacy/features/reports/report-export.test.mjs`, `site/scripts/render-sample-report.mjs`; ghi `.codex/PROGRESS.md`.

**Interfaces:** `reports.monthly`, `payments.create`, `createXlsx`, `createPdf`; màn hình và hai file xuất dùng cùng `MonthlySnapshot`.

- [ ] Trên phiên đăng nhập thật, mở Học phí, chọn tháng/học sinh và tải XLSX/PDF; đối chiếu các dòng và tổng với màn hình. Nhận/hoàn tiền chỉ quan sát trên giao dịch thật theo ràng buộc chung.
- [ ] Mở PDF mẫu đã duyệt trên điện thoại vật lý: tên/ghi chú tiếng Việt, ngày `DD/MM/YYYY`, tiền và dòng cuối đọc được khi phóng to, không mất chữ. Kiểm tra thao tác tải/mở file từ giao diện điện thoại.
- [x] Dùng bằng chứng đối soát đã ghi: phải thu 230.000đ, nhận ròng 140.000đ, còn thu 90.000đ cho mẫu có điều chỉnh và hoàn tiền. Nếu phải tái tạo vì file mẫu không còn, dùng dữ liệu local; mẫu đơn trong `render-sample-report.mjs` có kết quả khác là 150.000đ/100.000đ/50.000đ.

**Đạt khi:** Đủ bằng chứng T-04.3; phần đối soát xuất file của T-04.5 có kết quả. Bằng chứng viewport giả lập được ghi riêng với điện thoại vật lý.

### Task 4: Chốt kiểm tra sao lưu và khả năng khôi phục

**Files:** Đọc `site/scripts/backup-restore-sql.test.mjs`, `site/scripts/restore-backup.mjs`, `site/scripts/fixtures/backup-sample.json`; cập nhật hướng dẫn `SITE.md` và kết quả `.codex/PROGRESS.md` nếu cần.

**Interfaces:** `backup.export`; `node scripts/restore-backup.mjs <file-sao-luu.json> <user-id-local>` tạo database riêng tại `outputs/restore-*`.

- [ ] Tải JSON từ phiên thật và kiểm tra chỉ gồm dữ liệu tài khoản đó. Giữ file riêng tư, không commit file dữ liệu thực.
- [x] Tổng hợp bằng chứng đã có: khôi phục mẫu 1 học sinh/1 buổi, phải thu 150.000đ và nhận 100.000đ; test SQL đã kiểm thứ tự quy tắc lặp trước buổi được sinh.
- [x] Nếu thiếu bằng chứng khôi phục D1 thực tế cho lịch lặp có thanh toán, tạo bản mẫu local có cả hai, chạy script trên D1 local riêng và đối chiếu liên kết/quy tắc cùng tổng tiền. Không dùng thao tác này để thử khôi phục production.

**Đạt khi:** T-04.5 có bằng chứng phạm vi dữ liệu xuất và phục hồi. T-05.3 chỉ đóng khi tiêu chí khôi phục trên môi trường phát hành đã được làm rõ và đáp ứng; hiện công cụ khôi phục mới hỗ trợ local.

### Task 5: Sửa lỗi phát hiện được và cập nhật cùng Site khi cần

**Files:** Chỉ sửa file liên quan lỗi thực tế dưới `site/`; đồng bộ file tương ứng vào `.sites/bong/` sau khi so sánh; ghi `.codex/PROGRESS.md`.

**Interfaces:** Giữ action API và Site ID hiện có; nguồn phát hành là commit đã kiểm tra trong `.sites/bong/`.

- [x] Không phát hiện lỗi sản phẩm trong các kiểm tra đã thực hiện; chưa có bản sửa cần thêm test hồi quy. Một lỗi mã hóa của lệnh QA đã xác định và xử lý ở script kiểm tra, không sửa mã ứng dụng.
- [x] Chạy lại `node --test`: 10/10 qua. Không sửa mã ứng dụng nên giữ bằng chứng TypeScript/build đã có của cùng nguồn v6; không chạy lại hai lệnh này.
- [x] Không phát sinh bản phát hành mới; Site tiếp tục ở v6, commit nguồn `f64a187611ce5b08851062fc30450245c9af53cd`.

**Đạt khi:** Các lỗi cản nghiệm thu đã được xử lý, bản online tương ứng với nguồn đã kiểm; không còn lỗi biết trước bị bỏ qua khi đóng task.

### Task 6: Chốt checklist và bàn giao

**Files:** Cập nhật `.codex/TASKS.md`, `.codex/PROGRESS.md`, `SITE.md`, `docs/superpowers/plans/2026-11-21-hoan-tat-va-phat-hanh-bong.md` theo bằng chứng.

**Interfaces:** T-04.3/T-04.5 là nghiệm thu xuất file; T-05.1–T-05.3 là nghiệm thu online; T-05.4 là đánh giá mở rộng.

- [x] Đánh dấu riêng từng tiêu chí đã đạt; ghi rõ phần còn chờ phiên đăng nhập, thiết bị hoặc quyết định về phục hồi production. Sửa ngày/mốc trạng thái hiện tại để tránh nhầm với nhật ký cũ.
- [x] Ghi đánh giá T-05.4: lịch lặp đã có; PWA và dùng khi mất mạng là tùy chọn cần nhu cầu riêng. Không đưa việc xây thêm hai chức năng này vào điều kiện hoàn tất bản hiện tại.
- [x] Bàn giao danh sách đã nghiệm thu, giới hạn còn lại, cách sao lưu và phiên bản đang dùng trong báo cáo `docs/nghiem-thu-bong-v6-2026-11-22.md`; kiểm tra diff trước khi lưu thay đổi tài liệu vào Git.

**Đạt khi:** Mọi dấu `[x]` truy được về bằng chứng. Nếu còn tiêu chí chưa quan sát được, báo rõ tiêu chí đó thay vì ghi hoàn tất 100%.
