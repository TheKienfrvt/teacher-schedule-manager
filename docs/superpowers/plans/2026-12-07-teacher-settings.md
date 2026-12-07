# Teacher Settings Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Thêm mục Cài đặt để giáo viên lưu tên và chọn một trong sáu bảng màu giao diện.

**Architecture:** Mở rộng API/service/repository ba lớp hiện có với cấu hình theo tài khoản. Trang Cài đặt dùng gateway riêng; màu được áp dụng bằng CSS custom properties, tên đã lưu dùng cho khu vực tài khoản và Excel.

**Tech Stack:** React/TypeScript, Vinext/Next.js, Cloudflare D1, Drizzle, Node test và SQLite bộ nhớ.

**Spec:** [Thiết kế Cài đặt](../specs/2026-12-07-teacher-settings-design.md)

## Global Constraints

- Một ô Tên giáo viên, tối đa 80 ký tự sau khi bỏ khoảng trắng đầu/cuối; tên lưu phải có nội dung.
- Sáu mã màu hợp lệ: `rose`, `lavender`, `sage`, `sky`, `peach`, `teal`; mặc định `rose`.
- Không thêm thư viện, không animation/transition, không sửa ba migration cũ.
- Chủ dữ liệu lấy từ đăng nhập ChatGPT; tên/màu không dùng chung giữa các tài khoản.
- Làm trong checkout hiện hành để giữ phần tái cấu trúc chưa commit; không stash, commit toàn bộ, push hoặc phát hành các thay đổi có sẵn.

## Review Focus

- Phiên tài khoản thay đổi khi đang tải/lưu: không cập nhật UI bằng kết quả của phiên cũ.
- Lưu thất bại: giữ bản nháp, không ghi nhận sai rằng cấu hình đã được lưu.
- Chọn màu rồi hủy hoặc rời trang: trở lại màu đã lưu.
- Lỗi ghi audit: rollback cả cấu hình; không có bản ghi một phần.
- Tên dài và bộ chọn sáu màu trên 390px: không tràn ngang, focus rõ và thao tác được bằng bàn phím.

### Task 1: Cấu hình bền vững theo tài khoản

**Files:**
- Create: `site/src/business/domain/teacher-settings.ts`
- Create: `site/src/business/contracts/settings-gateway.ts`
- Create: `site/src/business/services/settings-service.ts`
- Modify: `site/src/business/services/bong-service.ts`
- Modify: `site/src/business/contracts/bong-repository.ts`
- Modify: `site/src/data-access/d1/bong-repository.ts`
- Modify: `site/src/data-access/d1/schema.ts`
- Create: migration `site/drizzle/0003_*` và metadata tương ứng
- Create: `site/tests/integration/settings-service.test.mjs`

**Interfaces:**
- `ThemeId = 'rose' | 'lavender' | 'sage' | 'sky' | 'peach' | 'teal'`.
- `TeacherSettings = { teacherName: string | null, themeId: ThemeId }`.
- `TeacherSettingsDraft = { teacherName: string, themeId: ThemeId }`.
- `SettingsGateway.get(): Promise<TeacherSettings>` và `update(draft: TeacherSettingsDraft): Promise<TeacherSettings>`.
- Repository: `findTeacherSettings(userId): Promise<Row | null>` và `upsertTeacherSettings(userId, teacherName, themeId, updatedAt): RepositoryWrite`.

- [x] Viết test gọi `settings.get` cho tài khoản mới và `settings.update` cho tên tiếng Việt; kiểm giá trị đã trim, đọc lại qua repository mới, tài khoản B không đổi được A kể cả payload có `userId` khác.
- [x] Thêm ca tên rỗng/quá 80 ký tự, mã màu lạ, rollback khi audit lỗi; xác nhận không có dữ liệu hoặc audit thừa.
- [x] Chạy `node --experimental-strip-types --test --test-isolation=none tests/integration/settings-service.test.mjs`, quan sát thất bại vì action chưa tồn tại.
- [x] Thực hiện DTO, validation, dispatcher, repository và migration mới; `settings.update` ghi cấu hình cùng audit trong một batch và trả cấu hình chuẩn hóa.
- [x] Chạy lại file test, kỳ vọng toàn bộ qua.

### Task 2: Gateway và các bộ màu

**Files:**
- Modify: `site/src/web/gateways/site-api.ts`
- Modify: `site/src/web/gateways/bong-api.ts`
- Create: `site/src/web/themes.ts`
- Modify: `site/tests/unit/web/bong-api.test.mjs`
- Create: `site/tests/unit/web/themes.test.mjs`

**Interfaces:**
- `createSiteGateways(...)` trả thêm `settings: SettingsGateway`.
- `THEMES` chứa sáu bộ màu có mã `ThemeId`, tên tiếng Việt và bộ CSS custom properties dùng chung toàn giao diện.
- `themeVariables(themeId: ThemeId)` trả bộ biến của màu tương ứng.

- [x] Viết test qua gateway thật với HTTP transport kiểm `settings.get` chia sẻ đọc/cache, `settings.update` chỉ vô hiệu nhóm settings; giữ kiểm tra identity/401 hiện có.
- [x] Viết test sáu bảng màu đủ biến, các cặp chữ chính/nền, chữ phụ/nền và trắng/nút đạt tương phản ít nhất 4,5:1.
- [x] Chạy các test mới, quan sát thất bại vì thiếu settings và THEMES.
- [x] Thêm nhóm cache/settings gateway và sáu bộ màu; không thêm dữ liệu hồ sơ vào storage trình duyệt.
- [x] Chạy lại test gateway và themes, kỳ vọng qua.

### Task 3: Trang Cài đặt và ghép vào ứng dụng

**Files:**
- Create: `site/src/web/features/settings/SettingsPage.tsx`
- Modify: `site/src/web/BongApp.tsx`
- Modify: `site/src/web/styles/index.css`
- Modify: `site/src/web/styles/App.css`
- Modify: `.codex/PRD.md`, `.codex/DESIGN.md`, `.codex/PROGRESS.md`, `SITE.md`, `docs/API.md`, `docs/DATABASE.md`

**Interfaces:**
- SettingsPage nhận cấu hình đã lưu, gateway, callback xem trước màu, callback lưu thành công và callback hủy.
- BongApp sở hữu cấu hình đã lưu và màu đang xem trước; truyền tên đã lưu hoặc tên ChatGPT dự phòng vào MonthlyPage.

- [x] Trước khi sửa UI, mở preview local với DB QA riêng; xác nhận chưa có mục Cài đặt để lưu tên/màu. Không dùng DB local gốc để tạo dữ liệu thử.
- [x] Thêm trang Cài đặt với tên, sáu lựa chọn radio có bảng màu thu nhỏ, nút Lưu cài đặt/Hủy thay đổi và thông báo thành công/lỗi. Rời trang bỏ màu chưa lưu; lưu thất bại giữ bản nháp.
- [x] Thêm điều hướng thứ tư, tải cấu hình theo phiên, áp màu qua custom properties và chuyển các màu thương hiệu đang hard-code sang biến; giữ màu trạng thái ngữ nghĩa.
- [ ] Kiểm trình duyệt 1440px/390px: chọn sáu màu, lưu tên tiếng Việt, tải lại, hủy/rời trang, lỗi lưu, thao tác bàn phím và không tràn ngang. Kiểm Excel nhận tên mới và tài khoản khác nhận cấu hình riêng qua integration tests. **Chưa xác minh tương tác/hình ảnh:** browser host không khả dụng và Chrome hiện có bị auto-review từ chối vì nội dung riêng tư không liên quan; đã thay bằng React SSR và HTTP QA cho phần độc lập.
- [x] Chạy `npm test`, `npm run typecheck`, `npm run build`; ghi đúng kết quả và giới hạn còn lại.
- [x] Cập nhật tài liệu chức năng/API/database và tiến độ, phân biệt local với online. Review toàn bộ thay đổi của tính năng cùng phần mã hiện có liên quan trước bàn giao.

## Phương thức thực hiện đề xuất

**Native:** thực hiện trực tiếp trong phiên này vì ba phần phụ thuộc DTO/gateway/theme và checkout hiện hành có mã chưa commit. Một reviewer độc lập kiểm toàn bộ thay đổi sau khi hoàn tất. Người dùng đã duyệt và thực hiện Native trong phiên này; kết quả ở mục dưới.


## Kết quả 07/12/2026

Người dùng đã duyệt, thực hiện Native. 82/82 tests, TypeScript/lint/build qua (lint một warning cũ). Hai Important từ review đã sửa bằng test đỏ-xanh; Minor maxlength khi dán tên rất dài còn mở. Migration local đã áp sau backup; nguồn và snapshot giữ tại checkout hiện hành, chưa commit/push/phát hành. Không còn chờ duyệt thực hiện.
