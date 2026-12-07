# Giảm gọi API Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement inline; one fresh final reviewer under requesting-code-review.

**Goal:** Giảm lượt gọi /api/bong khi chuyển trang/mở lại dữ liệu, giữ đúng số liệu và phân tách tài khoản.

**Architecture:** Factory gateway theo userId, cache đọc trong bộ nhớ TTL 60 giây/100 kết quả và chia sẻ promise; vô hiệu theo nhóm ghi. React dùng cùng factory giữa các trang, tổng lịch được tải rõ ràng thay vì theo identity mảng lịch.

**Tech Stack:** React/TypeScript, fetch, node:test, Chrome CDP, Sites hiện có; không thêm dependency.

**Spec:** [Thiết kế](../specs/2026-11-23-giam-goi-api-design.md). Người dùng yêu cầu thực hiện đề xuất sau khi đã được giải thích.

## Global Constraints

- Giữ cùng Site/quyền truy cập; không đổi schema hoặc ghi dữ liệu thử production.
- Không thay đổi cách tính tiền và PDF một trang của v9.
- Cache trong bộ nhớ tối đa 60 giây/100 kết quả, riêng instance/tài khoản; không cache HTTP hoặc storage hồ sơ.
- Không cache lỗi, không gộp/tự thử lại thao tác ghi; vô hiệu sau ghi cả khi kết quả không chắc chắn.

## Review Focus

- Đọc đang chờ đến sau thao tác ghi không được phục hồi dữ liệu cũ.
- Đổi tài khoản/đăng xuất/401 không sử dụng kết quả của phiên trước.
- Điều chỉnh tiền không đổi trạng thái lịch vẫn làm mới tổng và báo cáo.
- Thêm/ngừng lịch cố định không bị cache che mất buổi mới hoặc buổi đã ngừng.
- Không có polling; số lượt gọi đo trên cùng luồng, không suy diễn phần trăm toàn ứng dụng.

### Task 1: Gateway cache và vòng đời tài khoản

**Files:** create `app/site-api.ts`, `app/site-api.test.mjs`; modify `app/site-gateways.ts`, `app/site-app.tsx`, `app/page.tsx`.

**Interfaces:** `createSiteGateways(userId, options?)` trả students/sessions/attendance/reports và dispose. Nội bộ `createSiteApi(userId, {fetcher?, now?})` trả call/clear/dispose. Gateway public giữ interface nghiệp vụ.

- [ ] Ghi test transport đếm call: concurrent=1, cache=1, hết hạn=2, kỳ khác=2; lỗi không cache,401 hủy instance, account A/B riêng, ghi luôn gửi.
- [ ] Chạy test, xác nhận đỏ trên gateway v9.
- [ ] Thêm cache/invalidation và factory, truyền userId từ server; dispose khi đăng xuất/pagehide/unmount.
- [ ] Test đọc cũ đến muộn, từng nhóm vô hiệu và giới hạn100; toàn suite/TypeScript xanh.

### Task 2: Bỏ gọi tổng lặp và đo browser

**Files:** modify `legacy/features/calendar/CalendarPage.tsx`; create `scripts/verify-api-calls.mjs`.

**Interfaces:** Calendar refresh tải lịch/học sinh; refreshSummary theo ngày/bộ lọc; callback sau điểm danh refresh cả hai, không phụ thuộc `items`.

- [ ] Tạo Chrome flow đếm request thật: mở lịch, chuyển Học sinh/Lịch/Học phí và mở lại điểm danh; lưu số v9 trước thay đổi.
- [ ] Test assertion số lần gọi mới đỏ trên v9; sửa effect để tổng mở lịch1lần, cache dùng lại giữa các trang.
- [ ] Kiểm sau lưu điểm danh/điều chỉnh/nhận tiền tiền mới xuất hiện; chạy smoke xuất file/mobile và toàn suite/TypeScript.

### Task 3: Review, phát hành và đồng bộ

- [ ] Một reviewer độc lập kiểm diff/spec, sửa lỗi quan trọng bằng test đỏ→xanh nếu có.
- [ ] Build/đóng gói/push/save/deploy bằng Sites helper, giữ audience.
- [ ] Đồng bộ file sang `site/`, cập nhật tài liệu với số đo thực, kiểm hash/diff rồi commit.
