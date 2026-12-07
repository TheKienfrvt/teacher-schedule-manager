# Kiểm tra tái cấu trúc ba lớp — 06/12/2026

**Cập nhật Cài đặt 07/12/2026:** **82/82 test**, TypeScript và build qua; lint một warning cũ. Kiểm SQLite cho lưu bền/cô lập tài khoản/validation/rollback, gateway cache và sáu bảng màu tương phản >=4,5:1. HTTP QA local riêng qua sáu bộ màu, auth, expected-user, từ chối dữ liệu sai. Hai lỗi Important từ review độc lập đã có test hồi quy đỏ→xanh: báo cáo chờ xác minh tên đã lưu, và audit không chứa giá trị tên/màu trong backup. React SSR kiểm biểu mẫu thật; chưa kiểm tương tác hoặc ảnh desktop/mobile vì browser host không khả dụng và binding Chrome không liên quan bị auto-review từ chối. Một Minor còn mở: dán tên gần 80 ký tự kèm khoảng trắng có thể bị HTML maxlength cắt trước trim. Không triển khai online. Chi tiết tại [.codex/PROGRESS](../.codex/PROGRESS.md).

**Cập nhật sau tối ưu API:** toàn suite hiện **72/72**, TypeScript/lint/build qua; Chrome cùng luồng giảm **33 → 8 request**. Đã sửa ba lỗi Important từ review độc lập bằng test đỏ → xanh, kiểm tải file/mobile, đăng xuất hai tab và lỗi tải chi tiết sau commit. Báo cáo bên dưới giữ bằng chứng của lượt tái cấu trúc trước đó; xem [báo cáo tối ưu riêng](OPTIMIZATION_API_2026-12-06.md) cho mã và kết quả mới nhất. Chưa phát hành hoặc ghi production.

**Phạm vi:** Bông local tại `D:\Bong\site`; baseline Git `1795b6468b7ce5bbb92b3c0630dbedac9981e9c8`. Không commit, push, đồng bộ `.sites/bong`, phát hành hoặc ghi production. Hai tài liệu kế hoạch chưa track ngày 23/11 được giữ nguyên.

**Môi trường:** Windows PowerShell, Node 24.21.0, TypeScript 5.9.3, Vinext 1.0.0-beta.5/Vite 8.0.13, Wrangler 4.92.0. Tests tích hợp dùng SQLite bộ nhớ với cả ba migrations hiện có. HTTP/browser smoke dùng bản sao QA tại `site/work/three-layer-qa` và D1 local riêng; database local gốc không được dùng để ghi thử.

## Yêu cầu bổ sung: dọn thư mục cũ và đổi presentation thành web

- Đã đổi `site/src/presentation/` thành `site/src/web/`, `tests/unit/presentation/` thành `tests/unit/web/`; cập nhật imports, styles, script xuất báo cáo, HTTP tests, kiểm tra kiến trúc và tài liệu.
- Đã xóa các thư mục cũ ở gốc `web`, `supabase`, `.sites`, `node_modules`, `.npm-cache`, `.superpowers`; dọn `site/work`, `site/outputs` và cache/build cũ. Build sau đó tạo lại `site/dist` từ mã hiện hành. Giữ `site/node_modules`, `site/.wrangler/state`, `.git`, `.codex` và tài liệu người dùng.
- Lần xóa hàng loạt đầu bị bộ duyệt tự động từ chối vì bản sao lưu chỉ có mã nháp. Đã xử lý bằng cách sao lưu **1.667 file** gồm mã, Git history, DB local cũ và outputs vào `backups/legacy-workspace-2026-12-06.zip` (116 MB, Git ignored); đọc lại ZIP kiểm SHA-256 từng file và kiểm lại file nguồn trước khi xóa. Lần xóa có bản sao lưu đầy đủ được chấp thuận và hoàn tất.
- Kiểm lại sau đổi tên/dọn: `npm test` **36/36**, `npm run typecheck` exit 0, `npm run lint` exit 0 với một warning cũ, `npm run build` exit 0 đủ năm giai đoạn. Kiểm tra kiến trúc từng thất bại do chưa có `src/web`, sau di chuyển đã qua cả ba ca. Không thêm test chỉ để kiểm tên thư mục.
- Không chạy lại browser smoke sau đổi tên; bằng chứng browser phía dưới thuộc lượt tái cấu trúc trước. Không commit, push, triển khai hoặc ghi production trong lượt dọn này.

| Yêu cầu | File/chức năng | Kiểm tra thực tế | Trạng thái |
|---|---|---|---|
| Tách ba lớp | `src/web`, `business`, `data-access`, `composition` | 3 ca kiến trúc: hướng import, không SQL/D1 trong business, không DAL trong presentation, các import đã di chuyển tồn tại | PASS |
| Giữ nghiệp vụ tiền và báo cáo | `business/domain`, services | 22 test hồi quy ban đầu + 7 ca service/repository với SQLite: học nhóm, giá snapshot, quyền, lịch lặp, clear, kỳ Việt Nam/correction, rollback, dữ liệu sai | PASS |
| Giữ HTTP API | `presentation/http/bong-handler.ts`, `app/api/bong/route.ts` | 4 ca HTTP: auth trước DB, envelope/no-store, mã lỗi, thiếu binding, che lỗi DB, JSON sai | PASS |
| Kiểu dữ liệu | Mã TS và cấu hình import mới | `npm run typecheck` → exit 0; reviewer chạy độc lập `tsc --noEmit --incremental false` → exit 0 | PASS |
| Hồi quy đầy đủ | `tests/**/*.test.mjs`, `scripts/*.test.mjs` | `npm test` → **36/36**, 0 fail/skip | PASS |
| Lint | Mã ứng dụng và tooling | `npm run lint` → exit 0, 0 errors; 1 warning có sẵn `@typescript-eslint/no-unused-expressions` tại `scripts/smoke-browser.mjs:23` | PASS, warning cũ |
| Production build | Vinext/Worker | `npm run build` → exit 0, qua đủ 5 giai đoạn; có routes `/`, `/api/bong` | PASS |
| Migrations local | `drizzle/0000`–`0002`, `wrangler.local.jsonc` | Apply cả 3 migrations vào QA → thành công; `npm run db:migrate:local` chạy lại → không còn migration cần áp | PASS |
| API thực tế | HTTP → service → D1 adapter | `node scripts/smoke-pilot.mjs` → auth, học sinh, học nhóm, chốt, snapshot giá, bù buổi, sửa và điều chỉnh qua | PASS |
| Lịch lặp/clear | Services và SQL đã tách | `node scripts/smoke-weekly-attendance.mjs` → qua | PASS |
| Báo cáo và quyền | Monthly report/payment | `node scripts/smoke-monthly.mjs` → ranh giới tháng, nhận/hoàn, điều chỉnh, backup, chống truy cập chéo chủ qua. Bản QA đổi duy nhất đường config Wrangler sang `wrangler.local.jsonc` để dùng DB thử riêng | PASS |
| Giao diện và xuất file | Presentation/import/styles/font | Chrome headless qua `node scripts/smoke-browser.mjs` ở 1440×1100 và 390×844: chọn/chuyển học sinh, đổi tháng, focus, không tràn ngang, nhãn tiền/giờ/phút, tải XLSX/PDF một trang đúng em/kỳ/tổng tiền. Chạy lại với hai bảng kê được chọn đều có buổi đã học; ảnh desktop/mobile đã xem | PASS |
| Review độc lập | Toàn bộ working tree gồm file mới | 47 câu SQL khác nhau khớp bản gốc, bộ lọc ownership/batch không đổi; 29 file nguồn di chuyển giữ nguyên nội dung ngoài import; không có Critical/Important/Minor | PASS |

## Điều kiện môi trường và cảnh báo

Sandbox ban đầu chặn Node tạo process test và Vite tạo process con (`spawn EPERM`). Dùng `--test-isolation=none` cho Node tests; build/preview/Chrome/CLI D1 local chạy với quyền đã được auto-review chấp thuận. Đây không phải lỗi ứng dụng. Build còn cảnh báo bundle client lớn hơn 500 kB và plugin timing; không thay chiến lược tải mã trong nhiệm vụ tổ chức thư mục.

Không sửa migrations, dependency list hoặc lockfile. Thêm scripts kiểm tra và lệnh migrations local; cấu hình mới chỉ trỏ tới database ID placeholder và `drizzle/`. Không dùng config này để triển khai.

## Chưa kiểm tra

- Hai tài khoản ChatGPT thật trên Site online và điện thoại vật lý.
- Tải đồng thời, tranh chấp trên D1 production và khôi phục production.
- Tính năng bài học/học sinh tham gia/chấm câu hỏi/MySQL trong mẫu `3lop.md`: **N/A** vì nhiệm vụ hiện tại tái cấu trúc Bông, không xây sản phẩm bài học mới.

Ảnh smoke ban đầu lưu ở `site/work/three-layer-qa/outputs/`. Theo yêu cầu dọn tiếp theo, đã sao lưu cả QA vào `backups/legacy-workspace-2026-12-06.zip` rồi dọn thư mục tạm; database local gốc vẫn giữ nguyên. Preview QA đã dừng. Hướng dẫn cấu trúc và lệnh chạy nằm trong [README](../README.md), [kiến trúc](ARCHITECTURE.md), [API](API.md), [database](DATABASE.md).
