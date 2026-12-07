# Kiến trúc Bông — ba lớp

Cập nhật 06/12/2026. Áp dụng mục 6 của `D:\Prompt\3lop.md` cho Bông hiện có; giữ sản phẩm lịch học/học phí và stack đang dùng. Theo yêu cầu tiếp theo, lớp Presentation dùng tên thư mục `web/`. Các phần Laravel/MySQL, website bài học và các lệnh giao vai trò trong file là ví dụ của mẫu, không thay thế yêu cầu trực tiếp của người dùng.

## Ranh giới và vị trí mã

| Thành phần | Thư mục | Trách nhiệm |
|---|---|---|
| Presentation | `site/app/`, `site/src/web/` | Routes, trang, component, HTTP adapter, gọi API, định dạng và xuất XLSX/PDF |
| Business Logic | `site/src/business/domain/`, `services/`, `contracts/` | Kiểm tra nghiệp vụ, quyền sở hữu, chuyển trạng thái, tiền/tháng, lịch lặp, hợp đồng giao tiếp và lưu trữ |
| Data Access | `site/src/data-access/d1/` | SQL có bind tham số, D1 batch, schema và Drizzle adapter |
| Composition root | `site/src/composition/bong.ts` | Gắn D1 repository vào business service; đây là phần khởi tạo, không phải lớp nghiệp vụ thứ tư |

```mermaid
flowchart TD
  UI[React screens] --> GW[Presentation HTTP gateways]
  GW --> HTTP[POST /api/bong + ChatGPT auth]
  HTTP --> Service[Business services]
  Service --> Contract[Repository contract]
  Contract --> Repo[D1 repository]
  Repo --> DB[(D1)]
  Root[Composition root] -. gắn implementation .-> Service
  Root -. khởi tạo .-> Repo
```

`app/page.tsx`, `app/layout.tsx` và `app/api/bong/route.ts` giữ đúng vị trí Next.js. Route xác thực bằng `getChatGPTUser`; HTTP adapter chuyển envelope/lỗi. Không truy vấn SQL trong route hay component. `bong-service.ts` phân phối action sang `students-service`, `sessions-service`, `attendance-service` và `reports-service`.

Business chỉ nhập từ business; không biết `env`, D1, React, HTTP, Drizzle hoặc presentation. Presentation dùng gateway contracts/DTOs của business. D1 repository triển khai `BongRepository`; các thao tác ghi trả token `RepositoryWrite` không lộ prepared statement. Service gom ghi dữ liệu và audit vào `commit`, adapter thực hiện cùng D1 batch. Mỗi token chỉ thuộc repository tạo ra nó.

Các component giao diện dùng lại ở `site/components/ui`, connector trong `site/lib`, worker, `scripts/` và cấu hình Sites giữ vị trí tương thích bộ khung. Mã Bông đang dùng đã rời `legacy/`; không tạo thư mục mẫu rỗng hoặc lớp không có trách nhiệm.

Gateway phía web được tạo riêng cho `userId` từ server và giữ giữa ba trang. `gateways/site-api.ts` quản lý cache RAM 60 giây/100 kết quả, chia sẻ promise đọc và vô hiệu theo nhóm ghi; `site-session.ts` thông báo đổi tài khoản/đăng xuất giữa các tab mà không lưu hồ sơ. HTTP adapter kiểm tra tài khoản mong đợi trước khi thực thi action. Những phần này thuộc web; business không phụ thuộc cache hoặc BroadcastChannel. Xem [kết quả tối ưu](OPTIMIZATION_API_2026-12-06.md).

## Quy tắc nghiệp vụ giữ nguyên

- Giáo viên là người dùng đăng nhập duy nhất. SQL đọc/ghi lọc `user_id`; service kiểm tra tài nguyên thuộc tài khoản trước khi xử lý.
- Lịch dự kiến không phát sinh tiền. Học nhóm có một dòng `session_students` cho từng em, trạng thái và đơn giá riêng.
- Tiền số nguyên VND: `floor((rate × minutes + 30) / 60)` bằng BigInt; tổng không vượt safe integer. Báo cáo lấy tiền đã chốt, không áp đơn giá mới vào lịch cũ.
- Phân kỳ theo thời điểm bắt đầu thực học ở `Asia/Ho_Chi_Minh`. Điều chỉnh `manual` cộng vào khoản phải thu; `correction` lưu vết thay đổi, không cộng lần hai.
- Lịch lặp sinh khi xem lịch, giữ khóa `(weekly_rule_id, recurrence_date)` kể cả buổi xóa mềm. Ngừng lịch chỉ ẩn buổi tương lai chưa chốt. INSERT kiểm tra lại quy tắc còn hiệu lực và chủ/học sinh hiện tại để lượt đọc đang chờ không sinh lại buổi đã ngừng.
- API action/payload, schema và migrations không đổi. Xem [API](API.md), [database](DATABASE.md) và [luồng chức năng](luong-xu-ly-va-database.md).

## Thêm hoặc sửa chức năng

Thêm hợp đồng/DTO trong business, nghiệp vụ trong service/domain, SQL trong repository, rồi nối từ presentation. Không import data access trong business hoặc presentation. Kiểm tra hướng import bằng `npm run test:architecture`, toàn bộ hồi quy bằng `npm test`; chạy typecheck/build trước khi bàn giao. Kiểm thử tích hợp dùng migrations thật với SQLite, kiểm tra cả kết quả ghi và rollback.

Nguồn ứng dụng hiện hành ở `D:\Bong\site`; đã bỏ checkout cũ `.sites/bong` và các thư mục Supabase/web cũ ở gốc. Trước khi xóa, toàn bộ phần mã, Git history, dữ liệu và outputs cũ ngoài dependencies/build có thể tạo lại đã được sao lưu với kiểm SHA-256 vào `backups/legacy-workspace-2026-12-06.zip`, được loại khỏi Git. Giữ database local hiện tại tại `site/.wrangler` và dependencies `site/node_modules`. Không có commit, push, phát hành hay ghi dữ liệu production trong lần này.
