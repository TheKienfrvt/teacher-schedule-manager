# Hoàn thiện Bông Sites Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement this plan task by task.

**Goal:** Hoàn thiện báo cáo tháng, thanh toán, xuất bảng kê và sao lưu trên cùng Site Bông.

**Architecture:** D1 lưu giao dịch nhận/hoàn dạng bổ sung, không sửa lịch sử. API dựng một snapshot báo cáo theo học sinh và tháng Việt Nam; màn hình, XLSX và PDF cùng đọc snapshot ấy. Sao lưu có tệp dữ liệu riêng của tài khoản và quy trình khôi phục thử trong môi trường local.

**Tech Stack:** React/TypeScript, Vinext, Cloudflare D1, Drizzle, thư viện xuất XLSX/PDF chạy trong trình duyệt.

**Spec:** `.codex/PRD.md`, `.codex/TASKS.md`; yêu cầu mới nhất của người dùng ưu tiên hơn các cổng duyệt cũ.

## Global Constraints

- Tiền VND và phút là số nguyên; lịch dự kiến không tính học phí.
- Phân kỳ theo `Asia/Ho_Chi_Minh`; nhóm tách từng học sinh.
- Mọi truy vấn và thao tác ghi kiểm tra `user_id` phía server.
- Giữ lịch sử thanh toán, điều chỉnh và audit.
- Ghi vào `PROGRESS.md` đúng mức kiểm tra đã quan sát.

## Review Focus

- Buổi qua nửa đêm cuối tháng chỉ vào kỳ của giờ bắt đầu.
- Nhận nhiều lần và hoàn tiền đối soát đúng số còn thu.
- Điều chỉnh sau thanh toán không xóa lịch sử nhận tiền.
- Tài khoản khác không đọc hoặc ghi giao dịch không thuộc mình.
- XLSX và PDF khớp màn hình, chữ tiếng Việt không lỗi font.

## Task 1: Báo cáo tháng và thanh toán

- [x] Tạo migration `payments`, schema và API ghi khoản nhận/hoàn có audit.
- [x] Tạo API snapshot tháng từ dòng điểm danh, điều chỉnh và thanh toán.
- [x] Viết kiểm thử nghiệp vụ cho nhóm, ranh giới tháng, nhiều khoản và tiền dư.
- [x] Thêm trang báo cáo tháng, chi tiết từng em và form ghi giao dịch.
- [x] Kiểm tra TypeScript, build, API local và dữ liệu không bị lẫn chủ sở hữu.

## Task 2: Xuất XLSX/PDF

- [x] Dùng cùng snapshot tháng cho màn hình và cả hai file.
- [x] Xuất bảng kê từng em với ngày, giờ, phút, đơn giá, tiền, điều chỉnh, thanh toán và tổng.
- [x] Kiểm tra giá trị số trong XLSX, tiếng Việt và bố cục PDF; so tổng với màn hình.

## Task 3: Sao lưu và khôi phục

- [x] Tạo API xuất dữ liệu thuộc tài khoản đã đăng nhập, gồm học sinh, giá, lịch, điểm danh, điều chỉnh, giao dịch.
- [x] Tạo quy trình khôi phục vào D1 local trống; thử với bộ dữ liệu mẫu và đối soát số dòng/tổng.
- [x] Viết hướng dẫn vận hành và giới hạn của bản sao lưu trong `SITE.md`.

## Task 4: Phát hành và nghiệm thu

- [x] Đồng bộ mã nguồn Site, build và triển khai lên Site hiện có.
- [x] Kiểm tra trạng thái triển khai, schema và số dòng D1 trên bản online.
- [x] Cập nhật `TASKS.md`, `PROGRESS.md`, `SITE.md` theo bằng chứng thực tế; để mở phần cần phiên đăng nhập thật.
