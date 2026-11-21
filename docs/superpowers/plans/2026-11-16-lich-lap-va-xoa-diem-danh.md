# Lịch lặp và xóa điểm danh Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Lặp lịch theo thứ cho từng học sinh và hoàn tác điểm danh bấm nhầm của riêng một học sinh.

**Architecture:** D1 lưu quy tắc lặp theo học sinh. API tạo các buổi dự kiến trong khoảng lịch được xem với khóa duy nhất theo quy tắc và ngày; các ngoại lệ không bị tạo lại. Nút xóa điểm danh đặt trong từng dòng học sinh và API đưa dòng đó về `scheduled`, giữ audit.

**Tech Stack:** Next/Vinext, React, TypeScript, Cloudflare D1, Drizzle migration.

**Spec:** `docs/superpowers/specs/2026-11-16-lich-lap-va-xoa-diem-danh-design.md`

## Global Constraints

- Buổi tự tạo là `scheduled`, học phí 0đ.
- Ngừng lịch không làm thay đổi buổi đã chốt hoặc thanh toán.
- Không tạo lại buổi dự kiến đã xóa riêng.
- Giữ nguyên thay đổi chưa commit đang có trong workspace.

## Review Focus

- Mở cùng tuần nhiều lần: không tạo trùng.
- Xóa riêng một buổi lặp: không tái tạo khi mở lại.
- Ngừng lịch từ một ngày: không tạo buổi sau ngày đó.
- Xóa điểm danh của một học sinh trong buổi nhóm: các em khác không đổi.
- Xóa điểm danh có điều chỉnh tiền hoặc buổi bù: không để báo cáo sai hay liên kết bù hỏng.

---

### Task 1: Hoàn tác điểm danh

**Files:** `site/app/api/bong/route.ts`, `site/app/site-gateways.ts`, `site/legacy/features/attendance/attendance-gateway.ts`, `site/legacy/features/attendance/AttendancePanel.tsx`

**Interfaces:** `AttendanceGateway.clear(sessionStudentId: string): Promise<void>` gọi `attendance.clear`.

- [x] Thêm kiểm tra API cho quyền sở hữu, buổi bù, audit và các khoản điều chỉnh.
- [x] Thực hiện `attendance.clear`: trả dòng về `scheduled`, xóa khoản điều chỉnh gắn với kết quả sai, giữ dữ liệu cũ trong audit.
- [x] Thêm nút “Xóa điểm danh” theo từng học sinh đã chốt, có xác nhận và tải lại lịch/báo cáo.
- [x] Chạy build và smoke kiểm tra điểm danh nhóm, điều chỉnh và báo cáo tháng.

### Task 2: Lịch cố định theo thứ

**Files:** `site/db/schema.ts`, `site/drizzle/*`, `site/app/api/bong/route.ts`, `site/app/site-gateways.ts`, `site/legacy/features/students/students-gateway.ts`, `site/legacy/features/students/StudentsPage.tsx`, `site/scripts/backup-restore-sql.mjs`

**Interfaces:** `WeeklyRule` gồm id, studentId, weekday, time, minutes, mode, startDate, endDate; `StudentsGateway.addWeeklyRule`, `stopWeeklyRule`; `students.list` trả `weeklyRules`.

- [x] Tạo migration D1 cho quy tắc lặp và khóa duy nhất trên buổi được sinh; cập nhật sao lưu/khôi phục.
- [x] Viết kiểm tra tính ngày theo thứ, biên khoảng xem, ngừng học và tạo lại.
- [x] Thêm API tạo/ngừng quy tắc và sinh buổi dự kiến khi `sessions.list`; ghi dấu ngoại lệ khi xóa/sửa buổi sinh tự động.
- [x] Thêm form lịch cố định và nút ngừng tại trang Học sinh.
- [x] Chạy kiểm tra ngày/giờ, build, smoke lịch và báo cáo.
