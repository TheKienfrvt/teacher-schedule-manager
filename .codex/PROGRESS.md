# PROGRESS — Nhật ký tiến độ

## Chia phiên Git và push — 07/12/2026

- Theo yêu cầu mới của người dùng, chia thay đổi đang có thành các commit nhỏ và push sau từng phiên; yêu cầu này thay thế việc giữ chưa commit ở các phiên trước. Không triển khai Site trong đợt Git này.
- Phiên 1 `ab88b60`: tách nghiệp vụ, hợp đồng, D1 repository và composition; bản index tách riêng qua 24/24 test, TypeScript và build.
- Phiên 2 `76d5c03`: nối giao diện/HTTP ba lớp, bỏ legacy, cache API theo tài khoản; bản index qua 72/72 test, TypeScript và build.
- Phiên 3 `dc904af`: Cài đặt tên/sáu bảng màu, API/migration/test và hai sửa lỗi từ review; bản index qua 82/82 test, TypeScript/lint/build, lint một warning cũ.
- Ba phiên mã trên đã push và có tại origin/feature/giai-doan-1; phiên 4 bổ sung tài liệu và hướng dẫn bản nguồn nháp local; ZIP không đưa lên Git. Các bản kiểm tra dùng snapshot index và junction dependencies trong .superpowers/git-push-sessions, không thay working tree đang mở.
- Lần push đầu với tên nhánh rút gọn đã tới main do cấu hình push.default=upstream và nhánh local theo dõi origin/main. Main đã nhận lịch sử local cũ và phiên 1 đã kiểm thử. Sau khi phát hiện, đã tạo đúng nhánh feature/giai-doan-1 bằng refspec đầy đủ, đổi upstream sang origin/feature/giai-doan-1 và dùng đích rõ ràng cho mọi lần push tiếp theo. Không force-push hoặc viết lại lịch sử main.
- Database, backups, .superpowers, node_modules và runtime QA được giữ ngoài Git. Không sửa ba migration cũ hoặc dependencies. Các giới hạn UI và năm lỗi nghiệp vụ chưa sửa ở mục Cài đặt bên dưới vẫn được giữ nguyên.

- Bộ duyệt tự động đã chặn push phiên tài liệu khi có ZIP mã nháp vì nội dung archive có thể riêng tư chưa được cấp quyền truyền riêng. Commit tài liệu chưa lên remote được sửa để bỏ ZIP khỏi Git; file local giữ nguyên và được ignore. Code/tài liệu tiếp tục được push; không dùng cách vòng để truyền archive.

## Cài đặt tên giáo viên và bảng màu — 07/12/2026

- Thêm mục Cài đặt trong thanh điều hướng, sửa tên giáo viên và chọn Hồng phấn/Tím lavender/Xanh sage/Xanh biển/Cam đào/Xanh ngọc. Có xem trước, Lưu và Hủy; rời trang bỏ màu chưa lưu. Tên đã lưu dùng cho khu vực tài khoản và Excel; PDF giữ bố cục hiện có.
- Bổ sung settings.get/settings.update, gateway/cache riêng, service kiểm dữ liệu và D1 repository lọc user_id; cài đặt và audit cùng batch. Audit chỉ ghi tên trường thay đổi, không lưu giá trị tên/màu cá nhân.
- Migration 0003 chỉ tạo teacher_settings. QA dùng database riêng. Database local gốc không có migration tracking; đã backup SQLite nhất quán vào backups/before-settings-schema-1796649311576.sqlite, kiểm integrity, áp riêng SQL 0003 trong transaction và xác nhận số dòng tám bảng nghiệp vụ không đổi, bảng cài đặt còn rỗng. Không ghi profile thử vào DB gốc, không truy cập production.
- Kiểm cuối: **82/82 test**, TypeScript exit 0, lint exit 0 với một warning cũ tại smoke-browser.mjs:23, build exit 0 (còn cảnh báo chunk >500 kB và plugin timing). HTTP QA qua auth, expected-user, lưu/đọc cả sáu màu, chống dữ liệu sai; sáu bảng màu qua kiểm tra tương phản >=4,5:1.
- Review độc lập nêu hai Important, đã sửa bằng test RED→GREEN: chặn báo cáo lấy nhầm tên ChatGPT khi cài đặt chưa tải được; bỏ tên/màu khỏi chi tiết audit đi vào backup nghiệp vụ. Một Minor còn lại: maxLength HTML tính cả khoảng trắng khi dán tên rất dài, có thể cắt tên trước trim.
- Chưa kiểm tương tác/hình ảnh ở 390px/1440px: browser host không khả dụng, bộ duyệt tự động từ chối điều khiển Chrome đang mở Facebook để tránh nội dung riêng tư không liên quan. Dùng React SSR và HTTP làm bằng chứng riêng, không thay nghiệm thu trình duyệt. Hai tài khoản ChatGPT thật/online vẫn chưa nghiệm thu.
- Giữ checkout hiện hành và snapshot baseline bằng PowerShell vì phụ thuộc refactor chưa commit; không commit/push/phát hành. Preview QA đã được dừng sau kiểm tra; giữ dữ liệu QA và ledger trong thư mục ignored. Câu hỏi “sửa cả hàm” có bao gồm năm lỗi nghiệp vụ đã nêu vẫn chờ trả lời; đợt này hoàn thiện các hàm của Cài đặt, không tuyên bố năm lỗi đó đã được sửa.

## Dọn thư mục cũ, đổi lớp giao diện thành web — 06/12/2026

- Theo yêu cầu bổ sung, đổi site/src/presentation thành site/src/web; tests/unit/presentation thành tests/unit/web. Cập nhật đầy đủ imports, kiểm tra kiến trúc, scripts và tài liệu.
- Dọn web, supabase, .sites, node_modules ở gốc, cache .npm-cache, scratch .superpowers và QA/output/cache cũ. Giữ dependencies và DB local của site, Git và tài liệu người dùng.
- .sites/bong có 10 file mã nháp chưa commit: giữ ZIP mã nguồn ở docs/archive. Toàn bộ mã/Git history/trạng thái local/outputs cũ đã sao lưu thành backups/legacy-workspace-2026-12-06.zip, 1.667 file, 116 MB; xác minh SHA-256 từng file trong ZIP và file nguồn trước khi xóa. backups/ được loại khỏi Git.
- Bộ duyệt tự động chặn lần xóa đầu vì bản sao lưu chưa đủ; sau khi sao lưu đầy đủ và kiểm chứng, lần xóa lại được chấp thuận và hoàn tất.
- Sau đổi tên/dọn: 36/36 tests, TypeScript và build qua. Lint exit 0, một warning cũ. Không chạy lại browser smoke. HEAD và index Git giữ nguyên; không push/phát hành.

## Tổ chức ba lớp — 06/12/2026

- Áp dụng kiến trúc trong D:\Prompt\3lop.md vào Bông hiện có; giữ sản phẩm/stack. Sửa trực tiếp local, không commit, push hoặc phát hành.
- Di chuyển 35 file đang dùng; tách HTTP adapter → bốn nhóm service → D1 repository 47 thao tác có tên. Giữ SQL, quyền user_id, audit batch, tiền và migrations.
- Baseline 22/22; sau tách lớp 36/36 test, TypeScript và build qua. Lint exit 0, một warning có sẵn tại smoke-browser.mjs:23. Review độc lập không có Critical/Important/Minor.
- QA dùng database tách biệt đã áp migrations 0000–0002. Smoke API học nhóm/snapshot/bù/sửa tiền, lịch lặp/clear và tháng/thanh toán/quyền đều qua. Chrome headless 1440px/390px qua chọn học sinh, đổi tháng, nhãn giờ/tiền/phút, tải XLSX/PDF một trang với hai bảng kê có buổi học.
- Cập nhật tài liệu hiện hành; thêm db:migrate:local dùng đúng thư mục drizzle. Không đổi dependency/lockfile; không ghi production hoặc DB local gốc. Hai file kế hoạch 23/11 chưa track được giữ nguyên.
- Chưa nghiệm thu hai tài khoản ChatGPT thật, điện thoại vật lý, cạnh tranh/tải D1 production. Chi tiết: [TEST_REPORT](../docs/TEST_REPORT.md).

## PDF học phí một trang và lịch từng ca — 23/11/2026

- Theo yêu cầu mới, PDF chỉ một trang A4 với tiêu đề HỌC PHÍ, tên học sinh, tháng, lịch và tổng học phí; bỏ tên giáo viên khỏi tham số xuất/metadata, bỏ trang chi tiết thứ hai và phần tổng thanh toán cũ. Excel giữ hai sheet Lịch tháng/Bảng kê cùng dữ liệu chi tiết.
- Người dùng xác nhận giữ cách tính tiền hiện tại. Bản xem trước và PDF hiện đủ từng ca với giờ bắt đầu–kết thúc theo Việt Nam, thời lượng thực tế và tiền `chargeVnd` đã chốt. Cuối lịch có tổng ca, tổng thời gian và học phí `dueVnd` sau điều chỉnh; điều chỉnh nếu có ghi riêng. Trên điện thoại vẫn hiện tiền/giờ/thời lượng từng ca bằng nhãn gọn, không giấu thông tin.
- TDD: kiểm một trang thất bại trên PDF cũ hai trang; kiểm nhãn từng ca thất bại khi chưa có helper; sau sửa toàn bộ **22/22 test qua**, TypeScript exit 0. Test vị trí chữ phát hiện tên dài nhiều từ đẩy chữ ra ô; đã sửa cách co tên, phân bổ chiều cao tuần theo số ca và kiểm lại xanh. Ca 90 phút/200.000đ giữ tiền đã chốt, không tự nhân lại; kiểm cả giờ qua nửa đêm và tiền không tròn.
- Chrome thật tại 1440px/390px kiểm chọn/chuyển học sinh, đổi tháng, tiền/giờ/thời lượng mọi ca khớp snapshot, không tràn ngang và tải XLSX/PDF đúng em/kỳ. Mẫu PDF thường, tên dài 119 ký tự/năm ca một ngày, tháng sáu hàng/rỗng và có điều chỉnh đều một trang; đã render/duyệt trực quan. Mẫu Bách Anh tháng 10/2026 có 10 ca × 2 giờ × 200.000đ, tổng **20 giờ và 2.000.000đ**, hiện đủ tiền/giờ từng ca. Lần smoke đầu sau đổi ngày bị timeout vì preview đã dừng; xác nhận không có server, khởi động lại đúng preview rồi chạy qua.
- Review độc lập cuối không phát hiện lỗi ảnh hưởng yêu cầu; build Sites exit 0. Phát hành **v9**, nguồn `f7f2331d8894cc7eee6fa8381b3b0d77d5836221`, deployment `appgdep_6b03c3a690c08191a19ff45102cd15b1` báo **succeeded** tại https://bong.cocoa-ape-5096.chatgpt.site. Giữ quyền `custom` và một người xem ngoài, không đổi schema hoặc ghi dữ liệu thử production. Đã đồng bộ mã nguồn về `site/`.
- Kiểm bằng hai phiên ChatGPT thật và điện thoại vật lý vẫn là các tiêu chí riêng chưa nghiệm thu; không dùng kết quả Chrome local để đánh dấu hoàn tất các mục đó.

## Lịch tháng riêng trong bảng kê — 22/11/2026

- Theo hai ảnh tham chiếu, thêm lịch trọn tháng thứ Hai–Chủ nhật ở đầu bảng kê riêng. Chỉ tô ngày có buổi đã chốt học của đúng ID học sinh, theo ngày bắt đầu tại Việt Nam; hiện số buổi, giờ và tên của em. Giữ các ngày không học trong lưới, phần chi tiết và tổng tiền phía dưới.
- `buildStudentMonthCalendar` dùng chung cho React, sheet Excel Lịch tháng đầu tiên và trang PDF lịch đầu tiên; Bảng kê/chi tiết đứng sau. Không lấy buổi dự kiến/nghỉ/hủy, không trộn em khác cùng ngày hoặc tên trùng. Thêm `allowImportingTsExtensions` trong cấu hình TypeScript `noEmit` để cùng mô hình chạy được ở Node test và trình duyệt.
- TDD: test mới đỏ trên bản cũ vì thiếu mô hình, sheet lịch và trang PDF; sau thực hiện, toàn bộ **17/17 test qua**, TypeScript và build Sites exit 0. Kiểm tra gồm tháng bắt đầu Chủ nhật và có sáu hàng, tháng nhuận/rỗng, nhiều buổi một ngày, biên tháng theo Việt Nam và lọc đúng học sinh.
- Chrome thật kiểm dấu ngày khớp snapshot khi chọn/chuyển em và đổi tháng, tải XLSX/PDF có lịch, tổng tiền giữ nguyên, không tràn 390px. Đã xem ảnh desktop/mobile. PDF mẫu An học 15–16/11 lúc 18:00, tổng 200.000đ, không có Bình lúc 17:00; đã render và duyệt cả trang lịch lẫn chi tiết, cùng mẫu tên dài/năm buổi trong ngày.
- Review độc lập kiểm 1.200 tháng (2000–2099) cho đúng ngày/thứ/hàng cuối; phát hiện hàng Excel quá cao với tên dài/nhiều buổi và tên liền chữ tràn điện thoại. Đã tái hiện test đỏ, sửa xem trước tối đa hai buổi + số còn lại và bẻ từ trong thẻ/bảng kê, rồi kiểm lại xanh. Tất cả buổi và tên đầy đủ vẫn giữ ở phần chi tiết.
- Phát hành **v8**, nguồn `5e6aee76bdb4af7afd56162e90990817dc42e868`, deployment `appgdep_6b02f163c0148191ab18ca1f6e49b587` báo **succeeded** tại URL cũ. Không đổi schema hoặc tạo dữ liệu thử production. Kiểm tra trực tiếp bằng hai phiên thật và điện thoại vật lý vẫn là các tiêu chí riêng chưa nghiệm thu.

## Bỏ JSON và tập trung vào bảng kê từng học sinh — 22/11/2026

- Theo yêu cầu mới của người dùng, bỏ nút tải sao lưu JSON và phần gọi sao lưu khỏi giao diện/gateway Học phí. Luồng mới: chọn tháng → “Xem chi tiết” của học sinh → mở, cuộn và chuyển focus tới bảng kê của đúng em → “Xuất Excel” hoặc “Xuất PDF”. Ban đầu chưa chọn học sinh thì chưa hiển thị bảng kê; đổi tháng đóng bảng kê cũ và chặn xuất nhầm kỳ.
- Cập nhật PRD, TASKS, quyết định nghiệp vụ và hướng dẫn: JSON/khôi phục production đã rút khỏi tiêu chí nghiệm thu báo cáo theo yêu cầu mới. Các bằng chứng khôi phục trước đây là lịch sử.
- TDD trình duyệt: test mới thất bại trên bản cũ tại assertion còn nút JSON, sau sửa đã qua. Chrome thật tải XLSX/PDF sau khi chuyển học sinh; XLSX có đúng tên và tổng tiền của em được chọn, PDF đọc được và cùng tên học sinh/kỳ. Đã kiểm chọn lại cùng em, chuyển em, đổi tháng xóa chi tiết cũ, focus/cuộn đúng và không tràn ngang ở 390px. Đã xem ảnh desktop/mobile từ local.
- Review độc lập không phát hiện lỗi nghiêm trọng. Đã xử lý nhận xét về tải lại cùng tháng: giữ bảng kê khi làm mới số liệu, tạm khóa nút xuất để tránh mất vị trí xem. Kiểm tra trình duyệt chạy lại qua; nguồn cuối `node --test` **10/10 qua**, `tsc --noEmit` và build Sites đều exit 0.
- Phát hành **v7**, nguồn `efd1808e2c6b277498ee75daaa61481d5b00bdef`, deployment `appgdep_6b02deb2cccc819191d49cd42d5ee4a3` báo **succeeded** tại URL cũ `https://bong.cocoa-ape-5096.chatgpt.site`. Quyền truy cập giữ theo Site hiện có; không đổi schema hoặc tạo dữ liệu thử production. Hai phiên đăng nhập thật và điện thoại vật lý vẫn chưa nghiệm thu.

## Nghiệm thu tiếp theo theo kế hoạch — 22/11/2026

- Sites xác nhận Bông vẫn ở **v6**, URL cũ, quyền `custom` và một người xem ngoài. Trang chủ/API không đăng nhập đều HTTP 401; gửi cookie thử local `__sites_local_auth=1` lên production vẫn 401.
- Đọc đủ tám bảng D1 hiện có: 4 học sinh, 4 giá, 4 buổi, 4 dòng tham gia, 1 điều chỉnh, 15 audit; thanh toán và quy tắc lặp đều 0 dòng. Hai chủ dữ liệu có 3/1 học sinh. Kiểm 14 liên kết theo khóa và chủ dữ liệu không có mồ côi hoặc sai chủ; đây là kiểm tra dữ liệu qua công cụ quản trị, chưa thay thế nghiệm thu API bằng hai phiên người dùng.
- Trên checkout nguồn v6 `.sites/bong/`, `node --test` chạy lại **10/10 qua**, exit 0. Đối chiếu smoke lịch lặp/xóa điểm danh với spec xác nhận đã có các assertion cần thiết; dùng lại bằng chứng smoke exit 0 đã ghi vì mã ứng dụng không đổi.
- Thêm mẫu giả `docs/fixtures/backup-weekly-sample.json`; chạy script khôi phục thật trên D1 local riêng `outputs/restore-1795348804128`. Cả tám bảng khớp mọi trường của mẫu sau đổi chủ dữ liệu, không có lỗi khóa ngoại; giữ ngày ngừng lịch và dấu xóa của một buổi lặp. Đọc lại D1 và tạo snapshot cho 2 buổi/150 phút: tiền gốc 250.000đ, điều chỉnh −20.000đ, nhận 150.000đ, hoàn 10.000đ, phải thu **230.000đ**, nhận ròng **140.000đ**, còn **90.000đ**.
- Đọc lại XLSX/PDF mẫu mở rộng hiện có: ô tổng Excel là số, PDF giữ chữ Việt/ngày Việt Nam và cùng tổng 230.000đ/140.000đ/90.000đ; đã xem lại ảnh A4. Một lệnh kiểm ban đầu thất bại vì PowerShell đổi chữ Việt trong script truyền qua pipe thành dấu `?`; xác nhận nguyên nhân rồi chạy script UTF-8 từ file và kiểm tra qua. Không phải lỗi dữ liệu file xuất.
- Người dùng trả lời **“Chưa thử được”** cho kiểm tra hai tài khoản trên Site thật và PDF trên điện thoại. Giữ mở T-04.3, T-04.5, T-05.1–T-05.3. Khôi phục production cũng chưa có công cụ/quy trình được nghiệm thu; không dùng migration để nhập dữ liệu sao lưu.
- T-05.4 đã đánh giá: lịch lặp đã có; PWA và đồng bộ khi mất mạng là tùy chọn khi có nhu cầu riêng. Không sửa mã ứng dụng hoặc phát hành mới. [Báo cáo nghiệm thu và cách chạy lại mẫu khôi phục](../docs/nghiem-thu-bong-v6-2026-11-22.md).
- Review độc lập phát hiện assertion lịch cũ chỉ so ID nên chưa chứng minh được không có buổi mới cùng ngày/giờ. Đã thêm `scripts/verify-weekly-acceptance.mjs` và chạy trên preview Vite/D1 riêng: **exit 0**, không trùng theo học sinh/giờ hoặc quy tắc/ngày, không tạo lại dưới ID khác sau xóa, tiền dự kiến 0đ, ngừng đúng ngày và buổi 23:30 kết thúc 00:30 hôm sau. Lần thử đầu qua Worker build trả 401 do cookie local chỉ có ở middleware Vite; chuyển sang đúng preview thì qua. Reviewer cũng đọc độc lập bản khôi phục local và xác nhận tám bảng khớp mọi trường, 0 lỗi khóa ngoại.

## Xuất báo cáo và phát hành phiên bản 6 — 22/11/2026

- Render PDF mẫu bằng Poppler và duyệt trang A4: tên, ghi chú tiếng Việt, ngày học, thanh toán và tổng tiền rõ, không chồng hoặc cắt chữ. Phát hiện ngày thanh toán còn dạng `YYYY-MM-DD`; đã sửa màn hình, XLSX và PDF sang `DD/MM/YYYY`. Test XLSX mới thất bại trước sửa và qua sau sửa.
- Trên đúng checkout triển khai: `node --test` **10/10 qua**, `npx tsc --noEmit` **exit 0**, build Sites **exit 0**. Mẫu xuất cùng snapshot có phải thu 150.000đ, đã nhận 100.000đ, còn thu 50.000đ; ba giá trị trong XLSX là số, PDF hiển thị đúng và dùng font tiếng Việt. Khôi phục bản sao lưu mẫu vào D1 local riêng đã được kiểm ở lần trước.
- Mẫu đối soát mở rộng trên checkout triển khai có hai buổi, điều chỉnh −20.000đ, nhận 150.000đ và hoàn 10.000đ. Snapshot, XLSX và PDF cùng cho phải thu 230.000đ, đã thu ròng 140.000đ, còn thu 90.000đ; các ô tổng trong XLSX là số. PDF một trang A4 đã render và duyệt, đủ dòng, chữ có dấu và không bị cắt. Giao diện dùng chính snapshot này để hiện từng dòng và tổng; chưa kiểm trực quan trên điện thoại vật lý.
- Site Bông phiên bản **6**, nguồn commit `f64a187611ce5b08851062fc30450245c9af53cd`, deployment `appgdep_6b025aa9c3ac81919eee9be162f7e9d5` báo `succeeded` tại URL cũ. Sites xác nhận quyền `custom` với một người xem ngoài và tám bảng D1; trang chủ và API không đăng nhập đều trả 401. Chưa có phiên trình duyệt ChatGPT để nghiệm thu bằng hai tài khoản hoặc thử thao tác ghi trên production.

## Kiểm tra tiếp bản online — 22/11/2026

- Công cụ Sites xác nhận Bông vẫn ở phiên bản 5 tại `https://bong.cocoa-ape-5096.chatgpt.site`, quyền truy cập `custom` với một người xem ngoài; D1 production hiện có đủ tám bảng, gồm `payments` và `weekly_rules`.
- Truy cập không có phiên ChatGPT tới trang chủ và gọi `POST /api/bong` đều trả HTTP 401. Mã nguồn bản đã phát hành có điều hướng **Học phí**, danh sách lịch cố định trong **Học sinh**, và API lấy `userId` từ phiên ChatGPT để giới hạn truy vấn; đây là kiểm tra mã nguồn, chưa chứng minh hành vi của phiên đăng nhập trên production.
- Phiên công cụ này không có trình duyệt đăng nhập ChatGPT để kiểm tra trực tiếp giao diện và dữ liệu của hai tài khoản. Vì vậy mục nghiệm thu cuối của Task 3 trong kế hoạch phát hành và T-05.1–T-05.3 vẫn để mở. Chưa tạo hoặc sửa dữ liệu production.

## Phát hành Site phiên bản 5 — 21/11/2026

- Đã đồng bộ bản `site/` vào nguồn triển khai `.sites/bong/`, commit `ecdab34c0e5e438e4d26f2cc641159cc6949385b`. ChatGPT Sites phát hành phiên bản **5**, deployment `appgdep_6b0191a9f61c8191925e86e4a31308f2` báo `succeeded` tại https://bong.cocoa-ape-5096.chatgpt.site. Quyền truy cập vẫn là `custom`, có một người xem ngoài.
- Bản phát hành có báo cáo học phí tháng, nhận/hoàn tiền, XLSX/PDF, tải sao lưu JSON, lịch học cố định theo thứ và xóa điểm danh từng em. `payments` và `weekly_rules` là hai bảng D1 mới; `sessions` có thêm khóa quy tắc lặp và ngày lặp.
- Local trên đúng nguồn triển khai: 6/6 test nghiệp vụ qua, `npx tsc --noEmit` qua, build Sites qua. Migration 0002 áp dụng trên D1 local đang có 7 học sinh, 5 buổi, 7 dòng tham gia, 5 giao dịch và các số dòng này giữ nguyên. D1 local trống chạy lần lượt 0000–0002 thành công. Smoke báo cáo tháng, lịch lặp/xóa điểm danh và Chrome desktop/mobile 390px đều exit 0.
- Đã tạo XLSX/PDF mẫu: bài test mở XLSX xác nhận ô tiền kiểu số và chữ tiếng Việt; bài test PDF xác nhận font Unicode và khổ A4. Khôi phục bản sao lưu mẫu vào D1 local riêng cho kết quả 1 học sinh, 1 buổi, phải thu 150.000đ và đã nhận 100.000đ. Chưa render được trang PDF để duyệt trực quan vì máy không có Poppler; Chrome headless chỉ chụp nền của trình xem PDF.
- Sau phát hành, D1 production có đủ 8 bảng. Số dòng các bảng cũ không đổi so với ngay trước phát hành: `students` 4, `rate_history` 4, `sessions` 4, `session_students` 4, `fee_adjustments` 1, `audit_events` 15; hai bảng mới hiện 0 dòng. Bốn học sinh thuộc hai chủ dữ liệu (3/1). API không đăng nhập trả 401.
- **Còn cần nghiệm thu trên URL thật bằng phiên ChatGPT:** mở trang Học phí, thêm/ngừng lịch cố định, ghi nhận/hoàn tiền, xóa điểm danh, tải XLSX/PDF và xác nhận dữ liệu còn sau tải lại ở hai tài khoản. Token đọc Site của công cụ không tạo phiên đăng nhập người dùng cho API riêng tư, nên các thao tác này mới được kiểm ở local. Chưa thử trên điện thoại vật lý hoặc với dữ liệu lớn.

## Đổi hướng hosting — 15/11/2026

**Kiểm tra production sau phát hành:** Người dùng chọn kết quả “Đăng nhập, thêm và tải lại đều được” cho tài khoản chủ Site. Đã đọc D1 production qua Sites và thấy 1 dòng trong bảng `students`, thuộc 1 chủ dữ liệu; không đọc/in nội dung hồ sơ. Theo yêu cầu, đã mời tài khoản ChatGPT thứ hai với quyền `viewer`; Sites xác nhận danh sách quyền đã có 1 người xem ngoài, chế độ truy cập vẫn là `custom` riêng tư. Đang chờ người được mời thử đăng nhập, thêm học sinh và tải lại; sau đó sẽ đối chiếu phân tách dữ liệu.

Theo xác nhận tiếp theo, bản online chỉ dùng ChatGPT Sites (giao diện/API, D1 và đăng nhập ChatGPT), không tạo Supabase online. Đã phát hành **bản pilot riêng tư** tại https://bong-goc-day-hoc-20261115.cocoa-ape-5096.chatgpt.site (version 1, deployment `appgdep_6af928f7fce88191872826ebb6cbfa8e`, source commit `bca6bee6ac3168829804802352684c559b7c3043`). Nguồn Site ở `.sites/bong/` và ID nằm trong `.sites/bong/.openai/hosting.json`; thư mục này được giữ riêng khỏi Git repo gốc. Site dùng lại giao diện lịch/học sinh, thêm API và migration D1 cho bản pilot; bản Supabase local vẫn là nguồn đối chiếu nghiệp vụ. `npx tsc --noEmit`, build Vinext, migration D1 local, smoke API và Chrome desktop/mobile 390px đều qua. Kiểm tra smoke gồm 401 khi chưa đăng nhập, lịch nhóm, chốt riêng, giá snapshot, dạy bù, sửa chốt, điều chỉnh tiền. Native deployment báo `succeeded`, DB production có đủ 6 bảng; HTTP không đăng nhập trả 401 đúng với Site riêng tư. Mục tổng kết chưa review không có trong điều hướng của Site pilot. Nghiệm thu hai tài khoản và chia sẻ xem phần cập nhật phía trên.

**Cập nhật:** 11/11/2026 · **Giai đoạn hiện tại:** 2 — thực học và tiền từng em đã review local
**Tình trạng sản phẩm:** T-01.1–T-02.4 đã nghiệm thu trong môi trường local; 11/20 task giai đoạn 1–4. Chưa phát hành. Dừng trước giai đoạn 3 theo cổng duyệt đã thống nhất.

**Kế hoạch 10/11/2026:** Đã đọc lại bộ tài liệu Markdown và lập [kế hoạch 15 phiên cho giai đoạn 1–4](../docs/superpowers/plans/2026-11-10-cac-phien-giai-doan-1-4.md). Người dùng đã đồng ý bắt đầu. Cổng duyệt sau từng phase vẫn áp dụng.

## Review giai đoạn 2 — 11/11/2026

- Thêm RPC `finalize_attendance` chốt từng em trong giao dịch: xác minh chủ sở hữu, trạng thái, giờ/phút, giá theo ngày hiệu lực ở Việt Nam hoặc giá riêng có lý do, làm tròn nửa VND lên bằng số nguyên và lưu snapshot. Dòng dự kiến vẫn 0đ. Không cho chốt lại dòng đã chốt, sửa/xóa lịch có dòng đã chốt, hoặc giáo viên khác thao tác.
- Thêm `fee_adjustments` với RLS chỉ đọc theo chủ sở hữu và RPC ghi khoản có dấu, lý do, kỳ tháng và audit. Tiền gốc của dòng đã chốt không đổi; sửa tiền sau chốt bằng khoản điều chỉnh cộng/trừ để giữ lịch sử. Buổi nghỉ/hủy 0đ trừ khi giáo viên nhập phí đặc biệt. Chưa hỗ trợ sửa lại giờ/phút hoặc trạng thái của dòng đã chốt; cần cân nhắc trước khi dùng dữ liệu thật nếu giáo viên có thể nhập sai thông tin thực học.
- Dạy bù liên kết với dòng nghỉ/hủy của **cùng học sinh**, một dòng gốc chỉ được liên kết một lần. UI trên lịch cho chốt từng em, áp dụng giờ/phút chung rồi sửa riêng, chọn buổi bù, xem giá/tiền và nhập điều chỉnh. Cache lịch được vô hiệu sau chốt.
- SQL `npx supabase test db`: **101/101 qua** ở 10 file, gồm An 150.000đ/Bình nghỉ 0đ, Bình học bù, giá tương lai không đổi snapshot cũ, 100.001đ × 30 phút = 50.001đ, giờ qua nửa đêm, giá riêng thiếu lý do, dạy bù sai em/trùng và RLS A/B. Frontend `npm test`: **58/58 qua** ở 18 file; lint và build qua; smoke Auth/API nền qua.
- `node scripts/smoke-local-phase2.mjs` và `--mobile-writes` đều **exit 0** với Chrome/Supabase local: chốt An/Bình riêng, dạy bù cho Bình, điều chỉnh −10.000đ cho An còn 140.000đ, kiểm tra snapshot và kỳ điều chỉnh bằng API. Tài khoản thử được dọn. Viewport mobile 390px không tràn ngang; đã xem [form mobile](../docs/previews/phase2-attendance-form-mobile.png) và [dòng đã chốt](../docs/previews/phase2-attendance-mobile.png).
- Giới hạn: chưa thử trên điện thoại vật lý, dữ liệu lớn, hoặc môi trường phát hành. Chưa làm thanh toán/báo cáo tháng (giai đoạn 3) và xuất file/backup (giai đoạn 4). Đã áp dụng hai migration mới lên Supabase local; chưa thử `db reset` từ database trống trong phiên này.

## Bổ sung lịch tháng/tuần — 11/11/2026

- Theo yêu cầu mới, lịch tháng dùng lưới ngày; lịch tuần hiện bảy ngày. Ô có lịch hiển thị số buổi, giờ và học sinh. Chọn ngày để xem từng buổi gồm giờ bắt đầu/kết thúc, học sinh, hình thức, địa điểm/link, ghi chú và trạng thái dự kiến 0đ. Có nút chuyển tuần/tháng trước/sau và lọc học sinh.
- Trên điện thoại 390px, lịch tuần thành danh sách ngày; lịch tháng giữ lưới gọn và thêm danh sách ngày có lịch với giờ, tên học sinh đầy đủ. Chọn ngày trong cùng khoảng xem không gọi lại API. Ảnh Chrome thật: [tháng desktop](../docs/previews/phase1-calendar-month-desktop.png), [tháng mobile](../docs/previews/phase1-calendar-month-mobile.png), [tuần mobile](../docs/previews/phase1-calendar-mobile.png).
- `npm test` **54/54 qua**; lint, build, `git diff --check` qua. Browser smoke `--mobile-writes` **exit 0**, gồm chọn ngày 12/11 qua danh sách tháng, xem link học, quay lại ngày 10/11, thao tác ghi trên mobile và dọn tài khoản thử. Không đổi phạm vi phase 2–4; tổng task nghiệm thu vẫn 7/20 (35%).

## Review giai đoạn 1 — 11/11/2026

- `node scripts/smoke-local-browser.mjs` và `node scripts/smoke-local-browser.mjs --mobile-writes` đều **exit 0** với Chrome/Supabase local. Tài khoản thử được tự dọn. Trình duyệt đã tạo/sửa học sinh, thêm giá tương lai và xác nhận giá hiện hành không đổi; tạo lịch nhóm trùng giờ, thấy cảnh báo, vẫn lưu, sửa sang 19:00, xóa mềm, đối chiếu ba audit; đăng xuất xóa cache. Luồng ghi chạy ở desktop và viewport mobile 390px.
- Ảnh mobile đã xem trực quan: [lịch](../docs/previews/phase1-calendar-mobile.png), [học sinh](../docs/previews/phase1-students-mobile.png), [form học sinh](../docs/previews/phase1-student-form-mobile.png), [form lịch](../docs/previews/phase1-calendar-form-mobile.png). Kiểm tra độ rộng trang không vượt viewport và nút Lưu không bị thanh điều hướng cố định che khi cuộn tới cuối. Ảnh desktop ở [lịch](../docs/previews/phase1-calendar-desktop.png) và [học sinh](../docs/previews/phase1-students-desktop.png).
- Đã thêm nhãn chữ **“Dự kiến · 0đ · Học nhóm”** cho lịch nhóm chưa chốt. Test giao diện kiểm tra thời lượng tùy chọn 45 phút và link online; test ngày/tuần/tháng, lọc học sinh, cảnh báo trùng, giá riêng và giá âm đã có. `npm test` **53/53 qua** ở 17 file; lint không cảnh báo; production build qua.
- `npx supabase test db` **67/67 qua**; `node scripts/smoke-local-auth.mjs` **exit 0**, xác nhận RLS A/B, lịch nhóm `scheduled` 0đ, sửa/xóa mềm và audit. `git diff --check` sạch.
- **Nghiệm thu:** đánh dấu T-01.4–T-01.7, đưa giai đoạn 1 lên 7/7 task. Toàn bộ giai đoạn 1–4 hiện 7/20 = 35%. Dừng trước phase 2 để người dùng duyệt. Giới hạn còn lại: chưa thử trên điện thoại vật lý, chưa đo tải dữ liệu lớn hoặc kiểm tra cấu hình HTTPS/CSP/backup của môi trường phát hành.

## Kiểm tra trình duyệt và nghiệm thu T-01.1, T-01.3 — 10/11/2026

- `scripts/smoke-local-browser.mjs` tạo tài khoản thử local, tạo An/Bình và một lịch nhóm, đăng nhập qua Chrome thật, xem lịch/học sinh ở desktop 1440px và mobile 390px, đăng xuất và xác nhận cache riêng tư đã xóa. Script tự dọn tài khoản thử; **exit 0**. Cả hai trang ở 390px có `document.scrollWidth` bằng viewport, ảnh đã xem trực quan: [lịch desktop](../docs/previews/phase1-calendar-desktop.png), [lịch mobile](../docs/previews/phase1-calendar-mobile.png), [học sinh desktop](../docs/previews/phase1-students-desktop.png), [học sinh mobile](../docs/previews/phase1-students-mobile.png).
- Lần thử đầu cho thấy `.env.local` có UTF-8 BOM khiến Vite bỏ qua biến URL đầu file. Đã bỏ BOM trong file local (không in khóa), khởi động lại Vite và xác nhận hai biến được nạp. File này nằm trong `.gitignore`, không chứa trong bản bàn giao.
- Chuyển xử lý sự kiện Auth ra khỏi callback đồng bộ của Supabase để tránh cuộc gọi API trong callback gây treo; có test cho trì hoãn callback. Bỏ qua `INITIAL_SESSION` vì app đã gọi `getUser()` lúc khởi động, và bỏ qua `TOKEN_REFRESHED` để tránh gọi API thừa. [Supabase nêu lỗi deadlock này](https://supabase.com/kb/troubleshooting/why-is-my-supabase-api-call-not-returning-PGzXw0).
- `node scripts/smoke-local-auth.mjs` chạy lại **exit 0**; `npm test` **52/52 qua**, `npm run lint` không cảnh báo, `npm run build` qua với cấu hình Supabase thật (JS 131,31 kB gzip). `git diff --check` sạch. T-01.1 và T-01.3 đạt tiêu chí; T-01.4–01.7 còn mở.

## Gia cố bảo mật và hiệu năng theo yêu cầu — 10/11/2026

**Tiếp tục kiểm tra:** Đã sửa phản hồi API lịch đến sai thứ tự khi chuyển tuần/tháng nhanh: chỉ cửa sổ đang xem được cập nhật lên màn hình. Test hồi quy qua. `npm test` hiện **52/52 qua** ở 17 file; `npm run lint` không cảnh báo, `npm run build` qua. Smoke Auth/RLS/API local chạy lại **exit 0** và dọn tài khoản thử. Ảnh mobile chụp bằng cờ `--window-size` đơn thuần bị cắt vì Chrome áp viewport tối thiểu 500px; ảnh đó đã bỏ và được thay bằng ảnh CDP đặt viewport thật 390px ở mục trên.

- Auth: trang riêng chỉ mở sau `getUser()` xác minh tài khoản; không tin riêng ID từ session lưu trong trình duyệt. Sự kiện làm mới token không gây tải lại dữ liệu. RLS trên database vẫn là lớp phân quyền chính.
- Cache: `sessionStorage` lưu danh sách học sinh và các cửa sổ lịch theo ID giáo viên, TTL 5 phút; gộp các lượt đọc đồng thời; xóa khi đăng xuất, hết phiên/không xác minh được tài khoản hoặc đổi tài khoản; vô hiệu sau tạo/sửa/xóa. Khi trình duyệt chặn storage, app tiếp tục đọc API. Dữ liệu tài chính chưa được cache. Cache giảm request trong cùng tab, không bảo đảm đồng bộ tức thời với tab/thiết bị khác trong tối đa 5 phút.
- API: học sinh kèm lịch sử giá được đọc bằng một truy vấn; lịch chỉ hỏi khoảng thời gian đang xem thay vì toàn bộ lịch. Thêm `planned_end_at` và chỉ mục để lọc buổi giao với khoảng xem, kể cả buổi qua nửa đêm. Kiểm tra số VND trước khi chuyển `bigint` sang JavaScript `number`.
- Giao diện: bỏ transform trang trí; rà mã hiện tại không thấy animation, transition, transform hay timer tạo chuyển động.
- Mốc kiểm tra trước khi sửa phản hồi lịch đến sai thứ tự: `npm test` **51/51 qua** ở 17 file, `npm run lint` **exit 0, không cảnh báo**, `npm run build` **exit 0**. SQL local **67/67 qua** và smoke Auth A/B/RLS/API **exit 0** tại Phiên 1.1, chưa thay SQL từ lần đó. `git diff --check` sạch.
- Còn lại: chưa thử thao tác ghi học sinh/lịch đầu cuối trong trình duyệt và trên thiết bị vật lý; chưa đo hiệu năng với dữ liệu lớn; chưa thiết lập HTTPS/CSP/header bảo mật cho môi trường triển khai, backup/khôi phục; các chức năng tài chính giai đoạn 2–4 chưa xây.

## Phiên 1.1 — 10/11/2026

- Xác nhận migration `202611100008_defer_participant_student_fk.sql` và test `007_teacher_cleanup.sql` đã có trong workspace giải quyết quan hệ xóa giáo viên có lịch. Test cũng xác nhận không xóa cứng học sinh còn gắn lịch khi giáo viên đang hoạt động.
- `npx supabase test db`: **67/67 qua**. `node scripts/smoke-local-auth.mjs`: **exit 0**, gồm đăng nhập A/B, RLS, lịch nhóm, sửa/xóa mềm, audit và dọn tài khoản thử.
- `npx supabase db reset`: **exit 0**, áp dụng đủ 8 migration từ database local; sau reset, SQL test lại **67/67 qua** và smoke API lại **exit 0**.
- Supabase CLI cần `SUPABASE_TELEMETRY_DISABLED=1` và quyền gọi Docker ngoài sandbox; các lệnh đã chạy được sau khi cấp quyền thực thi cần thiết. Không ghi khóa hoặc token vào repository.
- Lỗi dọn tài khoản có lịch đã được kiểm tra lại là hết trong môi trường local. Chưa thay đổi trạng thái nghiệm thu T-01.1 vì còn kiểm tra giao diện ở Phiên 1.4.

## Review theo yêu cầu người dùng — 10/11/2026 (mốc trước Phiên 1.1)

Các kết quả 60/60, lỗi dọn tài khoản và cảnh báo lint dưới đây là ảnh chụp tại thời điểm review ban đầu. Trạng thái mới nhất nằm ở hai mục phía trên.

- **Tiến độ nghiệm thu giai đoạn 1–4:** 1/20 task = **5%** (`T-01.2`). Nếu kể cả giai đoạn 0: 4/23 task = 17,4%. Đây là tỷ lệ task đạt tiêu chí trong `TASKS.md`, không đo lượng mã đã viết.
- **Giai đoạn 1 đã có mã:** guard đăng nhập/đăng xuất; màn hình và RPC học sinh/đơn giá; tạo/sửa/xóa mềm lịch nhóm; lọc lịch ngày/tuần/tháng theo danh sách; cảnh báo trùng giờ cho phép lưu. Các task T-01.1, T-01.3–01.7 vẫn chưa đánh dấu vì chưa kiểm tra đầy đủ luồng trên trình duyệt và hai kích thước màn hình.
- **Giai đoạn 2–3:** có các hàm TypeScript thuần và test cho làm tròn tiền, chọn giá theo hiệu lực, tham gia từng em, kỳ tháng và tổng hợp. Chưa có thao tác chốt buổi, payment, adjustment, giao diện báo cáo hay bảo vệ dữ liệu tương ứng trên database.
- **Giai đoạn 4:** chưa có XLSX, PDF, backup hoặc thử khôi phục.
- **Bằng chứng kiểm tra gần nhất:** `npx supabase test db` **60/60 qua** sau 6 migration; test riêng Auth/Calendar **4/4 qua**, test StudentsPage **2/2 qua**; `npm run build` qua sau khi tích hợp lịch. Smoke API qua đăng nhập A/B, RLS, tạo lịch nhóm 0đ, sửa, xóa mềm và audit, nhưng **exit code 1 ở bước xóa tài khoản thử sau khi đã tạo lịch**. Đây là lỗi chưa xử lý, không tính smoke test là qua.
- **Kiểm tra bị hạn chế:** `npm test` toàn bộ mới nhất không khởi động được vì sandbox chặn tiến trình con (`spawn EPERM`). Lần yêu cầu chạy với quyền cần thiết bị auto-review từ chối do **giới hạn sử dụng**, không phải kết luận hành động không an toàn. `npm run lint` chạy được, exit 0 nhưng báo **4 cảnh báo** về `useEffect`/dependency tại `StudentsPage.tsx` và `CalendarPage.tsx`.

### Việc cần sửa theo ưu tiên

1. **Cao — dọn tài khoản có lịch:** xác định lỗi cụ thể khiến Admin API không xóa được tài khoản thử sau tạo lịch; kiểm tra khóa ngoại/trigger, thêm test hồi quy SQL và chạy lại smoke API. Lỗi HTTP 500 khi xóa tài khoản chỉ có hồ sơ/giá đã được sửa ở migration `202611100006_teacher_cleanup.sql`, nhưng trường hợp đã có lịch vẫn còn lỗi chưa rõ mã HTTP.
2. **Cao — giá hiển thị:** danh sách học sinh đang dùng bản ghi giá có ngày hiệu lực mới nhất, kể cả ngày tương lai; cần chọn giá có hiệu lực tại ngày xem. Kiểm tra `bigint` chuyển sang `number` an toàn cho tiền.
3. **Cao — nghiệm thu giai đoạn 1:** thử trọn luồng đăng nhập → học sinh/giá → lịch nhóm/trùng giờ → sửa/xóa trên trình duyệt và màn hình điện thoại/máy tính; xác minh dữ liệu A/B; ghi bằng chứng rồi mới đánh dấu T-01.1, T-01.3–01.7.
4. **Vừa — chất lượng mã:** giải quyết 4 cảnh báo lint; test sửa hồ sơ/thêm giá và sửa/xóa lịch ở UI; cập nhật README theo chức năng hiện có. Kiểm tra truy vấn danh sách lịch khi dữ liệu lớn trước khi dùng thật.
   Các thay đổi sau commit nền hiện chưa được commit; tạo mốc khôi phục sau khi kiểm tra lại.
5. **Tiếp theo — giai đoạn 2–4:** hoàn thiện schema/RPC chốt tham gia và tiền, điều chỉnh/thanh toán, báo cáo, XLSX/PDF, backup và thử khôi phục theo thứ tự `TASKS.md`.

## Đã hoàn thành

| ID | Kết quả | Bằng chứng |
|---|---|---|
| T-00.1 | Đã tạo sáu tài liệu nền từ prompt và kế hoạch có chú thích: PRD, kiến trúc, thiết kế giao diện, quy tắc viết mã, task và tiến độ. | Các file [PRD.md](PRD.md), [ARCHITECTURE.md](ARCHITECTURE.md), [DESIGN.md](DESIGN.md), [RULES.md](RULES.md), [TASKS.md](TASKS.md), [PROGRESS.md](PROGRESS.md) trong `.codex/`. |
| Cập nhật thiết kế | Đã đổi định hướng giao diện sang hồng pastel dịu, dễ thương cho món quà tặng bạn gái; đã đồng bộ tiêu chí giao diện trong PRD và task giai đoạn 1. | [DESIGN.md](DESIGN.md), [PRD.md](PRD.md), [TASKS.md](TASKS.md). |
| Rà soát tài liệu 09/11/2026 | Đã sửa năm liên kết nội bộ bị hỏng và thống nhất vị trí sáu tài liệu trong `.codex/`. Chưa thay đổi trạng thái task hoặc quy tắc nghiệp vụ. | Kiểm tra lại mọi liên kết Markdown nội bộ: không còn đường dẫn lỗi. |
| T-00.2 | Người dùng đã đồng ý cả năm mặc định nghiệp vụ tại PRD mục 8. | [Quyết định ngày 09/11/2026](../docs/decisions.md); xác nhận trực tiếp trong cuộc trao đổi. |
| T-00.3 | Người dùng đã yêu cầu triển khai toàn bộ giai đoạn 1–4; phạm vi giai đoạn 1 được chấp nhận như trong TASKS. | [Quyết định ngày 09/11/2026](../docs/decisions.md); xác nhận trực tiếp trong cuộc trao đổi. |

Các tài liệu đã phản ánh bốn điểm người dùng chú thích: **chỉ giáo viên thao tác; đơn giá riêng từng học sinh; mục lịch dự kiến có thể sửa/xóa và chưa tính tiền; một buổi có nhiều em hoặc các mục lịch chồng giờ**.

Đã kiểm tra sự hiện diện của cả sáu file, rà lại các quy tắc trên giữa PRD/kiến trúc/thiết kế/task và kiểm tra các hàng bảng Markdown không bị thiếu dấu `|` cuối dòng. Đây là kiểm tra tài liệu, **không phải kiểm thử ứng dụng**.

## Đang chờ/chưa làm — mốc lịch sử trước phát hành

- Giai đoạn 3–4 chờ cổng duyệt sau review giai đoạn 2; giai đoạn 5 (phát hành) chưa được giao. Chưa có bản xuất file hay triển khai.

## Hoàn thành — T-01.1

- Đã khởi tạo Git trên nhánh `feature/giai-doan-1`, tạo Vite/React/TypeScript, giao diện khung hồng pastel và hướng dẫn chạy/cấu hình mẫu.
- Mốc ban đầu: `npm test` 22/22 qua trước khi bổ sung Auth, học sinh, lịch và migration; kết quả kiểm tra mới hơn nằm ở phần review trên.
- Đã kiểm tra bằng Chrome headless thật trên desktop 1440px và viewport mobile 390px; ảnh ở mục kiểm tra trình duyệt phía trên. Không có tràn ngang, chữ/nút chính đọc được; `npm run build` qua.

## Hoàn thành — T-01.2

- Đã tạo sáu bảng nền, khóa ngoại cùng chủ sở hữu, RLS và RPC tạo/sửa/xóa mềm lịch trong migration. Đăng ký công khai đã tắt trong cấu hình Auth local.
- Ngày 10/11/2026: `npx supabase db reset` dựng lại database từ đủ tám migration; SQL test 67/67 qua và smoke Auth/RLS/API chạy lại qua.

## Hoàn thành — T-01.3

- Chrome headless đăng nhập bằng tài khoản giáo viên thử local, chỉ thấy An/Bình và lịch của chính tài khoản đó, đăng xuất quay về form và xóa cache riêng tư. Test component chặn trang khi chưa xác minh và SQL/API RLS A/B đã qua. Tài khoản thử được dọn sau khi chạy.

## Lỗi và rủi ro đã biết

| Mục | Trạng thái | Hướng xử lý |
|---|---|---|
| Gói hosting/database miễn phí | Quota và điều khoản có thể thay đổi. | Kiểm tra lại tài liệu chính thức trước khi triển khai và dùng dữ liệu thật. |
| Chưa có backup production định kỳ | Có nút tải JSON và đã thử khôi phục local; chưa vận hành sao lưu production định kỳ. | Thiết lập lịch sao lưu/khôi phục theo nhu cầu vận hành. |

## Bước tiếp theo

1. Nghiệm thu bản online v8 bằng phiên ChatGPT của chủ Site và người xem được mời: Học phí, lịch cố định, xóa điểm danh, xem/xuất lịch tháng và bảng kê riêng, tải lại dữ liệu. Người dùng chưa thử được hai tài khoản trong phiên 22/11.
2. Thử tải/mở PDF trên điện thoại vật lý; phần A4 đã render và duyệt. Theo yêu cầu mới, JSON/khôi phục production đã rút khỏi tiêu chí nghiệm thu báo cáo.
