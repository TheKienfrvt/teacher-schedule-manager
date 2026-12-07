# Giảm gọi API Bông — kết quả ngày 06/12/2026

**Cập nhật Git 07/12:** Phần tối ưu đã nằm trong commit `76d5c03`, được push lên [feature/giai-doan-1](https://github.com/TheKienfrvt/teacher-schedule-manager/tree/feature/giai-doan-1). Chưa phát hành lên Site. Trạng thái “chưa commit/push” trong báo cáo dưới đây là ghi nhận tại mốc thực hiện 06/12.

Đã triển khai [thiết kế giảm gọi API](superpowers/specs/2026-11-23-giam-goi-api-design.md) trên mã ba lớp hiện hành tại `site/`. Thay đổi đang ở local; chưa commit, push hoặc phát hành. Giữ các thay đổi tái cấu trúc có sẵn và database local gốc. Các lần ghi thử chỉ dùng database QA riêng.

## Kết quả đo

Chrome headless đếm request `POST /api/bong` thực tế trên cùng một luồng: mở Lịch → Học sinh → Lịch → Học phí → Lịch → mở/đóng/mở lại điểm danh → tuần sau/tuần trước → Học phí → Lịch → mở điểm danh. Các lần đọc nằm trong 60 giây; tạo dữ liệu mẫu bằng Node trước lúc đo, không tính vào số request trình duyệt.

| Action | Trước | Sau |
|---|---:|---:|
| `students.list` | 7 | 1 |
| `sessions.list` | 6 | 2 |
| `attendance.summary` | 12 | 2 |
| `attendance.listForSession` | 3 | 1 |
| `attendance.listMissed` | 3 | 1 |
| `reports.monthly` | 2 | 1 |
| **Tổng** | **33** | **8** |

Giảm **25 request, tương đương 75,76% trong luồng đo này**. Riêng lần mở lịch đầu tiên, tổng học phí giảm từ hai lượt đọc xuống một. Đây không phải số đo giảm độ trễ hoặc phần trăm toàn ứng dụng.

## Cách hoạt động

- `src/web/gateways/site-api.ts`: một instance cho một tài khoản được server xác minh; cache RAM tối đa 60 giây và 100 kết quả, loại kết quả ít dùng trước. Các lượt đọc cùng action/tham số đang chờ dùng chung promise. Lỗi không được cache.
- `src/web/gateways/bong-api.ts`: factory giữ nguyên các hợp đồng nghiệp vụ, dùng chung instance giữa ba trang. Không lưu hồ sơ/học phí vào localStorage, sessionStorage hoặc cache HTTP.
- Thao tác ghi luôn gửi riêng, không gộp và không tự thử lại. Vô hiệu dữ liệu liên quan trước/sau ghi, kể cả khi mất phản hồi nên chưa rõ server đã commit hay chưa. Lượt đọc liên quan chờ các ghi đang chạy; đọc cũ đến muộn phải đọc lại, không trả hoặc tái cache kết quả cũ.
- `CalendarPage.tsx`: tải tổng theo ngày/bộ lọc và tín hiệu làm mới sau điểm danh; không phụ thuộc identity của mảng lịch. Điều chỉnh tiền vẫn làm mới tổng dù trạng thái lịch không đổi. Thanh toán chỉ vô hiệu báo cáo; đổi tuần tái dùng học sinh còn mới.
- `BongApp.tsx` nhận `userId` từ server và remount theo tài khoản. Đăng xuất, pagehide, unmount, 401 hoặc phản hồi sai tài khoản hủy gateway. Sự kiện pageshow với `persisted=true` tải lại trang để xác minh tài khoản.
- `site-session.ts` dùng BroadcastChannel để thông báo đổi tài khoản/đăng xuất cho các tab cùng origin; không gửi hồ sơ hoặc cache qua channel và không có polling.
- Client gửi `x-bong-expected-user-id`; HTTP adapter so với tài khoản đăng nhập **trước khi lấy service hoặc xử lý action**. Nếu khác, trả 409. Mọi phản hồi đã đăng nhập có `x-bong-user-id`; client không nhận dữ liệu thành công thiếu/sai identity. Header client chỉ là điều kiện chống thao tác nhầm phiên, không dùng để cấp quyền.

## Review và sửa lỗi

Một reviewer độc lập kiểm mã và các tình huống ngoài đường chạy thuận lợi, tìm ba lỗi Important; không có Critical hoặc Minor. Cả ba được tái hiện trước khi sửa:

1. **Tab cũ dùng phiên tài khoản mới:** test gateway/HTTP thất bại trước khi có kiểm tra identity. Đã thêm kiểm tra hai chiều và thông báo giữa các tab; server không thực thi thao tác ghi nếu tài khoản đã đổi.
2. **Đọc lịch đang chờ tạo lại buổi vừa ngừng:** hai test gateway + SQLite thật dừng lượt đọc sau snapshot quy tắc, ngừng một/toàn bộ lịch rồi cho đọc tiếp. SQL sinh buổi và dòng tham gia giờ kiểm tra chủ dữ liệu, học sinh còn hoạt động và ngày hiệu lực của quy tắc ngay trong INSERT. Không đổi schema/migration.
3. **Đã lưu điều chỉnh nhưng tải chi tiết lỗi làm tổng bị cũ:** Chrome CDP chủ động làm hỏng request chi tiết sau khi ghi thành công; bản cũ giữ tổng lệch 5.000đ. Sau sửa, cả bốn thao tác điểm danh khởi chạy tải chi tiết và làm mới tổng độc lập. Nếu tải chi tiết lỗi, ẩn điều khiển cũ và báo rõ đã lưu, không cần lưu lại.

Không tổ chức vòng review thứ hai; các sửa lỗi được kiểm bằng test đỏ → xanh và toàn suite xanh theo quy trình thực thi.

## Kiểm tra cuối

| Kiểm tra | Kết quả |
|---|---|
| `npm test` | **72/72**, không fail/skip; baseline trước tối ưu 36/36 |
| TypeScript | `npm run typecheck` và `tsc --noEmit --incremental false` exit 0 |
| Lint | Exit 0, không lỗi; giữ một warning cũ ở `scripts/smoke-browser.mjs:23` |
| Build Vinext/Worker | Exit 0, đủ năm giai đoạn; vẫn có cảnh báo bundle lớn/plugin timing như trước |
| Chrome đếm request | **33 → 8**, assertion mới đã thất bại trên nguồn baseline và qua trên nguồn cuối |
| Chrome ghi dữ liệu | Chốt hai em, điều chỉnh, nhận tiền; số hiển thị và báo cáo khớp server sau điều hướng |
| Lỗi tải lại sau commit | Hỏng request chi tiết có chủ đích; tổng vẫn mới, thông báo không gợi ý lưu lại |
| Lịch cố định | Thêm/ngừng làm mới đúng cửa sổ lịch đã cache |
| Phiên làm việc | 401 xóa giao diện riêng tư; đăng xuất ở tab thứ nhất xóa dữ liệu hiển thị ở tab thứ hai |
| Khôi phục trang | Phát sự kiện pagehide/pageshow persisted và xác nhận tải lại bằng instance mới |
| XLSX/PDF/mobile | Chrome tải file thật đúng học sinh/kỳ/tổng, PDF một trang; 1440px và 390px qua, đã xem ảnh |

Chạy lại test tự động từ `site/` bằng các lệnh trong [README](../README.md). Bộ đo browser là `site/scripts/verify-api-calls.mjs`; cần một checkout QA với D1 local đã áp migration và preview loopback. Chạy từ checkout QA: đặt `BONG_API_QA=1`, rồi gọi script bằng đường dẫn tuyệt đối. Script tạo dữ liệu mẫu, nên không chạy vào database local đang sử dụng. `--baseline` vẫn áp assertion của bản tối ưu và được kỳ vọng thất bại trên nguồn cũ sau khi lưu số đo.

Nguồn trước thay đổi, JSON số đo, log đỏ/xanh, bản QA và ảnh được giữ trong thư mục Git-ignored `.superpowers/sdd/2026-11-23-giam-goi-api/`. Chỉ các file ứng dụng đã thay đổi được đồng bộ vào QA; đối chiếu hash trước bàn giao.

Đã xác nhận **9/9 file ứng dụng** khớp hash giữa nguồn và QA; dependencies, schema, migrations và manifest Site khớp snapshot trước tối ưu. Preview QA đã dừng sau kiểm tra. Log dev sau các lượt HMR có cảnh báo nhiều renderer cùng context của React/Vinext; các assertion Chrome vẫn qua, chưa kết luận nguyên nhân từ cảnh báo này. Build Worker cuối exit 0.

## Điều chỉnh kế hoạch và giới hạn

| Quyết định | Lý do | Hệ quả/giới hạn |
|---|---|---|
| Dùng đường dẫn `src/web` thay `app/site-*` và `legacy` trong kế hoạch cũ | Mã đã tách ba lớp | Import/build/browser được kiểm lại |
| Làm tại nhánh hiện hành, không stash/commit hoặc tạo worktree từ HEAD | Có phần tái cấu trúc chưa commit mà bản tối ưu phụ thuộc | Các thay đổi cùng ở working tree; giữ snapshot trước tối ưu để đối chiếu |
| Thực hiện thiết kế/kế hoạch sẵn có, không mở vòng brainstorm mới | Người dùng chọn thiết kế và yêu cầu thực hiện | Giữ TTL, giới hạn cache, stack và nghiệp vụ đã định |
| Dùng Node/PowerShell cho snapshot, ledger và log | Host Windows; giữ nguyên Git hiện tại | Giữ bằng chứng local thay vì xóa scratch sau các commit chưa có |
| Giữ local, tách publication khỏi lần triển khai này | Yêu cầu trực tiếp là thực hiện thiết kế; không dùng lệnh phát hành trong tài liệu cũ làm quyền xuất bản toàn bộ refactor | Bản online chưa nhận thay đổi |
| Đo handler của persisted page events | Test chủ động phát sự kiện | Chưa chứng minh Chrome thực tế đưa trang vào BFCache |
| Cho phép dữ liệu nghiệp vụ ở tab khác cũ tối đa TTL khi đọc lại | Theo thiết kế, không thêm polling | Đổi tài khoản/đăng xuất được xử lý riêng; sửa bài học thông thường không phát thông báo dữ liệu |
| Không dùng kết quả local thay nghiệm thu production | Không có hai phiên ChatGPT thật hoặc tải production trong lượt này | Hai tài khoản thật, điện thoại vật lý, độ trễ/tải đồng thời D1 production vẫn chưa kiểm |

Các biện pháp kiểm tra identity và chống sinh lại lịch là sửa tính đúng đắn khi có cạnh tranh; không thay cách tính tiền, dữ liệu đã chốt, PDF, quyền truy cập Site hoặc database schema.
