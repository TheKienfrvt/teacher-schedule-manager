# Lịch tháng trong bảng kê học sinh Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans for implementation, verification-before-completion before completion, and one independent review before publication. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Bảng kê riêng có lịch trọn tháng như lịch tháng hiện có, đánh dấu ngày đã học và chỉ hiện tên/giờ của học sinh đang chọn; Excel/PDF có cùng lịch.

**Architecture:** Dùng dữ liệu `MonthlyStudentReport.lines` đã chốt, không lấy toàn bộ lịch dự kiến. Một hàm dựng lịch theo ngày Việt Nam được dùng chung cho React và hai định dạng xuất. Giữ các dòng chi tiết và tổng tiền từ cùng snapshot.

**Tech Stack:** React/TypeScript, ExcelJS, pdf-lib, Sites/D1 hiện có.

**Spec:** Yêu cầu và hai ảnh tham chiếu của người dùng ngày 22/11/2026; `.codex/PRD.md` về bảng kê theo học sinh/tháng.

## Global Constraints

- Tuần bắt đầu thứ Hai, kết thúc Chủ nhật; chỉ ngày trong tháng đang chọn.
- Đánh dấu ngày theo giờ bắt đầu thực học tại `Asia/Ho_Chi_Minh`; buổi qua nửa đêm thuộc ngày bắt đầu.
- Chỉ hiện buổi của đúng ID học sinh đang xem, kể cả khi có tên trùng.
- Ngày không học vẫn hiện trong lưới; buổi dự kiến/nghỉ/hủy không được đánh dấu thành đã học.
- Giữ số liệu học phí, điều chỉnh và thanh toán từ snapshot; không thay schema hoặc ghi dữ liệu thử production.
- Tiếp tục Site hiện có với quyền riêng tư và triển khai từ checkout riêng `.sites/bong/`, rồi đồng bộ sang `site/`.

## Review Focus

- Tháng bắt đầu Chủ nhật, tháng 28/29/30/31 ngày và đủ hàng cuối.
- Hai học sinh học cùng ngày hoặc trùng tên không bị trộn lịch.
- Nhiều buổi cùng ngày: hiện đúng số buổi, phần chi tiết giữ đủ các buổi.
- Màn hình 390px và tên dài: lịch không tràn ngang; PDF không chồng/cắt chữ.
- Excel giữ ô tiền kiểu số; lịch ở đầu file và các tổng không thay đổi.

### Task 1: Mô hình lịch và kiểm thử

**Files:** `legacy/domain/student-month-calendar.ts`, `legacy/domain/student-month-calendar.test.mjs`, `legacy/features/reports/report-export.test.mjs` trong checkout Site.

- [x] Viết và chạy test đỏ cho lịch thứ Hai–Chủ nhật, lọc học sinh/kỳ, ngày Việt Nam qua nửa đêm, nhiều buổi một ngày và tháng nhuận/rỗng.
- [x] Thực hiện `buildStudentMonthCalendar(period, student)` trả các tuần gồm ngày thật hoặc ô trống, kèm các buổi của em đó.
- [x] Test mô hình qua; viết test đỏ cho sheet lịch tháng và trang đầu PDF có lịch.

### Task 2: Hiển thị và xuất cùng lịch tháng

**Files:** `legacy/features/reports/StudentMonthCalendar.tsx`, `MonthlyPage.tsx`, `report-export.ts`, `legacy/App.css`, `scripts/smoke-browser.mjs`.

- [x] Thêm lịch ở đầu chi tiết, tô ngày đã học với số buổi và giờ/tên của em; giữ chi tiết phía dưới.
- [x] Excel có sheet Lịch tháng trước Bảng kê; PDF có trang lịch trước phần chi tiết. Dùng chung mô hình Task 1, không lấy dữ liệu em khác.
- [x] Chạy test, TypeScript và smoke trình duyệt: ngày đánh dấu khớp snapshot, chuyển học sinh/tháng, file xuất và độ rộng 390px.
- [x] Tạo mẫu, render các trang PDF và xem ảnh desktop/mobile; sửa các lỗi bố cục quan sát được.

### Task 3: Review và phát hành

**Files:** `.codex/PROGRESS.md`, `.codex/PRD.md`, `SITE.md`, bản sao `site/`.

- [x] Review độc lập thay đổi; sửa lỗi quan trọng nếu có, kiểm thử lại phần sửa. Bổ sung test đỏ/xanh cho hàng Excel nhiều buổi/tên dài và chống tràn tên trên 390px; toàn bộ 17/17 qua, TypeScript và smoke qua.
- [x] Build, lưu nguồn/đóng gói bằng workflow Sites, phát hành cùng project; v8, nguồn `5e6aee76bdb4af7afd56162e90990817dc42e868`, deployment `appgdep_6b02f163c0148191ab18ca1f6e49b587` báo `succeeded`.
- [x] Đồng bộ mã, cập nhật tài liệu với phiên bản/commit, kiểm tra diff và lưu Git.
