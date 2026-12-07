# ARCHITECTURE — Kiến trúc Bông hiện tại

Cập nhật 07/12/2026: mã tổ chức theo ba lớp trong `site/src/`, có Cài đặt tên giáo viên/sáu bảng màu và đã push lên nhánh `feature/giai-doan-1`. Chưa phát hành Site mới; v9 là mốc online gần nhất ghi nhận ngày 23/11/2026.

Nguồn kỹ thuật hiện hành: [kiến trúc](../docs/ARCHITECTURE.md), [API](../docs/API.md), [database](../docs/DATABASE.md), [luồng xử lý](../docs/luong-xu-ly-va-database.md) và [báo cáo kiểm tra](../docs/TEST_REPORT.md). Nguồn nghiệp vụ: [PRD.md](PRD.md).

- `site/app/` và `site/src/web/`: Next.js routes, xác thực HTTP, React, HTTP gateways, định dạng và xuất file.
- `site/src/business/`: hợp đồng, quy tắc thuần và services học sinh/lịch/điểm danh/báo cáo/cài đặt; không import D1, SQL, React hoặc framework.
- `site/src/data-access/d1/`: SQL tham số hóa, D1 batch, schema và Drizzle adapter.
- `site/src/composition/`: gắn repository implementation vào service.
- `site/tests/`: unit, integration với SQLite và kiểm tra hướng import.

Giữ Next.js/Vinext, React/TypeScript, đăng nhập ChatGPT và D1. SQL dùng `user_id` để cô lập dữ liệu giáo viên; Supabase/RLS là kiến trúc lịch sử.

Giữ lịch dự kiến tách điểm danh, một dòng mỗi học sinh/buổi, tiền nguyên VND và snapshot giá. Công thức `floor((rate × minutes + 30) / 60)` dùng BigInt; phân kỳ tại `Asia/Ho_Chi_Minh`. Manual cộng vào tiền, correction chỉ lưu dấu vết. Không sửa migrations.

Kiểm tra tại `site/`: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`. `npm run db:migrate:local` khởi tạo D1 local; bản online không tự cập nhật từ local. Checkout cũ `.sites/bong` đã sao lưu rồi xóa theo yêu cầu, nguồn hiện hành là `site/`.
