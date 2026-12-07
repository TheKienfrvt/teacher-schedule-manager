# Bông — lịch học và học phí

Ứng dụng dành cho giáo viên: quản lý học sinh, lịch dạy, điểm danh, học phí và thanh toán; xuất bảng kê XLSX và PDF một trang A4. Dùng React/TypeScript, Next.js/Vinext, đăng nhập ChatGPT và Cloudflare D1.

Mã nguồn đã được tổ chức lại theo ba lớp ngày **06/12/2026** và bổ sung **Cài đặt tên giáo viên/bảng màu** ngày **07/12/2026**. Đã push theo từng phiên lên [nhánh feature/giai-doan-1](https://github.com/TheKienfrvt/teacher-schedule-manager/tree/feature/giai-doan-1). Lớp giao diện ở `web/`; các thay đổi chưa được phát hành lên [Site online](https://bong.cocoa-ape-5096.chatgpt.site). Phiên bản online gần nhất được ghi nhận trong tài liệu là v9 ngày 23/11/2026.

Đã thực hiện giảm gọi API bằng cache RAM riêng theo tài khoản và vô hiệu dữ liệu sau ghi. Luồng Chrome mẫu giảm **33 → 8 request**, suite tối ưu **72/72**; sau bổ sung Cài đặt, toàn suite **82/82**, TypeScript và build qua. Xem [số đo API và giới hạn kiểm tra](docs/OPTIMIZATION_API_2026-12-06.md) cùng [báo cáo kiểm tra hiện hành](docs/TEST_REPORT.md).

```text
site/app/                    Entry points Next.js và HTTP
site/src/web/                Giao diện, HTTP adapter/gateway, định dạng và xuất file
site/src/business/           Nghiệp vụ, services và hợp đồng
site/src/data-access/d1/     SQL, schema và adapter D1
site/src/composition/        Khởi tạo repository và services
site/tests/                 Unit, integration và kiểm tra ranh giới kiến trúc
site/drizzle/               Migrations hiện có, không đổi schema
site/scripts/               Công cụ chạy, build và smoke test
docs/                       Kiến trúc, hợp đồng API và báo cáo kiểm tra
```

## Chạy và kiểm tra

Mở terminal tại `D:\Bong\site`; dùng Node.js từ 22.13 trở lên (lượt kiểm tra này dùng Node 24.21.0). Khi đã có dependencies:

```powershell
npm test
npm run typecheck
npm run lint
npm run build
npm run dev
```

Preview mặc định ở `http://127.0.0.1:5173`; đăng nhập thử qua `/signin-with-chatgpt?return_to=/`. Cần khởi tạo D1 local bằng migrations trước khi thao tác dữ liệu; xem [hướng dẫn trong site](site/README.md). Các test tự động dùng SQLite tách biệt, không cần database production. Nếu thiếu dependencies, dùng `npm run install:ci` trước.

Xem [kiến trúc và quy tắc đặt mã](docs/ARCHITECTURE.md), [API](docs/API.md), [database](docs/DATABASE.md), [báo cáo kiểm tra](docs/TEST_REPORT.md) và [hướng dẫn chức năng](SITE.md). `site/` là nguồn ứng dụng hiện hành; sửa local không tự cập nhật Site online.

Đã dọn các thư mục ứng dụng cũ ở gốc `web/`, `supabase/`, `.sites/`, dependencies Supabase ở gốc, cache npm cũ và thư mục QA tạm. Giữ dependencies và database local của `site/`. Phần mã nháp và trạng thái cũ được giữ trong `backups/legacy-workspace-2026-12-06.zip` (loại khỏi Git); bản ZIP chỉ chứa mã nháp ở [docs/archive](docs/archive/README.md).

Tài liệu có ngày trong `docs/superpowers/` là lịch sử từng lần thay đổi.
