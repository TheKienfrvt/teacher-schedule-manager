# TASKS — Danh sách việc theo thứ tự

**Quy ước:** `[ ]` chưa nghiệm thu, `[x]` đã nghiệm thu và có bằng chứng trong [PROGRESS.md](PROGRESS.md). Mỗi task ghi kết quả có thể xem, cách kiểm tra và phụ thuộc. Site phiên bản 9 đã phát hành ngày 23/11/2026; phần kiểm tra cần đăng nhập trên URL thật vẫn mở.

## Trạng thái hiện tại — 23/11/2026

**Điều chỉnh phạm vi theo người dùng:** Bỏ nút sao lưu JSON; Học phí chọn học sinh, xem lịch tháng của riêng em. Bản xem trước và PDF hiện giờ bắt đầu–kết thúc, thời lượng và tiền đã chốt từng ca, cùng tổng ca/giờ/học phí; giữ cách tính tiền hiện tại. PDF gọn một trang A4, bỏ tên giáo viên và trang chi tiết thứ hai; Excel giữ bảng kê đầy đủ. Bỏ yêu cầu nghiệm thu khôi phục production khỏi T-05.3; kết quả thử khôi phục trước đây được giữ như bằng chứng lịch sử.

**Local:** Giai đoạn 1–3 đã qua các kiểm thử đã ghi; 18/20 task giai đoạn 1–4 được đánh dấu nghiệm thu local. Giai đoạn 4 đã kiểm tra mẫu dữ liệu xuất chung, XLSX, PDF A4 và khôi phục mẫu mở rộng có lịch lặp/điều chỉnh/nhận/hoàn tiền; còn cần thử PDF trên điện thoại và chốt review bảo mật file theo phiên người dùng. Lịch cố định và xóa điểm danh có smoke local riêng. Nguồn v9 có 22/22 test qua; đã kiểm Chrome desktop/390px, tải file và render/duyệt PDF một trang với tên dài, nhiều ca, tháng sáu hàng/rỗng và điều chỉnh. TypeScript/build qua ngày 23/11, review độc lập không phát hiện lỗi ảnh hưởng yêu cầu.

**Online:** Site Bông phiên bản 9 đã phát hành với lịch từng ca và PDF học phí một trang, đã bỏ nút JSON. Quyền chia sẻ vẫn riêng tư theo Site hiện có. Chưa đánh dấu xong T-05.1–T-05.3 vì thiếu kiểm tra thao tác bằng phiên ChatGPT thật trên bản mới. Chi tiết ở [PROGRESS.md](PROGRESS.md).

**Còn mở:** Người dùng chưa thử được hai tài khoản và PDF trên điện thoại. T-04.3/T-04.5 và T-05.1–T-05.3 vẫn mở cho các tiêu chí tương ứng; khôi phục production đã rút khỏi phạm vi theo yêu cầu mới. [Bảng bằng chứng v6](../docs/nghiem-thu-bong-v6-2026-11-22.md).

## Đổi hướng phát hành — 15/11/2026

Theo xác nhận mới của người dùng, **toàn bộ bản online chỉ dùng ChatGPT Sites**: giao diện và API chạy trên Site, dữ liệu có cấu trúc lưu trong Sites D1, khách truy cập dùng đăng nhập ChatGPT và Site mặc định riêng tư. Mã React/Vite + Supabase hiện tại là nguồn nghiệp vụ/giao diện để chuyển sang Site; không tạo Supabase online. Chỉ đưa bản lịch + chốt tiền lên khi đã chuyển đủ thao tác và kiểm tra dữ liệu lưu bền, phân quyền theo người dùng trên Site thật.

**Mốc 15/11/2026:** Bản pilot riêng tư đã được phát hành trên Sites; xem URL, kiểm thử và phần chưa xác minh trong [PROGRESS.md](PROGRESS.md). Chưa nghiệm thu T-05.1/T-05.2 vì thiếu thao tác đăng nhập và ghi dữ liệu trên URL production bằng tài khoản chủ Site. Bản đủ báo cáo tháng, thanh toán, XLSX/PDF và khôi phục vẫn theo tiêu chí giai đoạn 3–4.

## Review giai đoạn 2 — 11/11/2026

**Đã nghiệm thu 11/20 task giai đoạn 1–4 = 55%**; nếu tính cả giai đoạn 0 là 14/23 = 60,9%. SQL **101/101 bài qua**, frontend **58/58 bài qua**; lint và build qua. Chrome thật đã chốt từng em, dạy bù đúng em và điều chỉnh có lý do trên desktop lẫn viewport mobile 390px; dữ liệu thử được dọn. Sửa sau chốt thực hiện bằng khoản điều chỉnh tiền có lý do và audit; giờ/phút của dòng đã chốt được giữ nguyên. [Bằng chứng và giới hạn](PROGRESS.md).

**Cổng duyệt:** Dừng trước giai đoạn 3 để người dùng duyệt. Chưa thử trên điện thoại vật lý, dữ liệu lớn hoặc môi trường phát hành.

## Review giai đoạn 1 — 11/11/2026

**Đã nghiệm thu 7/20 task giai đoạn 1–4 = 35%**; nếu tính cả giai đoạn 0 là 10/23 = 43,5%. Toàn bộ T-01.1–T-01.7 đã đạt tiêu chí local: đăng nhập/đăng xuất, học sinh và giá riêng, lịch nhóm, cảnh báo trùng vẫn lưu, sửa/xóa mềm có audit, lịch dự kiến 0đ. Browser smoke chạy thao tác ghi trên desktop và viewport mobile 390px bằng tài khoản thử tự dọn; giao diện mobile không tràn ngang và nút Lưu không bị thanh điều hướng che. Frontend **53/53 test qua**, lint sạch, build qua; SQL/RLS **67/67 qua**; smoke API và browser đều qua. [Bằng chứng và giới hạn](PROGRESS.md).

**Cổng duyệt:** Dừng trước giai đoạn 2. Cần người dùng đồng ý sau khi đọc review này để bắt đầu chức năng chốt buổi và học phí. Chưa thử trên điện thoại vật lý, chưa triển khai HTTPS/CSP/backup cho dữ liệu thật; những việc đó nằm ở giai đoạn phát hành và sao lưu.

## Review tiến độ — 10/11/2026 (mốc lịch sử trước nghiệm thu)

**Bổ sung review bảo mật/hiệu năng — 10/11/2026:** Đã xác minh người dùng bằng Supabase Auth trước khi mở trang riêng; RLS A/B và dọn tài khoản có lịch qua kiểm thử local. Danh sách học sinh và lịch được cache trong `sessionStorage` theo tài khoản, tự hết hạn sau 5 phút, xóa khi đăng xuất/không xác minh được tài khoản/đổi tài khoản và vô hiệu sau thao tác ghi; khi storage bị chặn, app vẫn đọc API bình thường. Truy vấn học sinh/giá gộp một lượt; lịch chỉ tải khoảng ngày/tuần/tháng đang xem, có chỉ mục hỗ trợ. Giao diện hiện không dùng animation, transition hay transform trang trí. Frontend **52/52 test qua**, lint sạch, build qua; SQL local **67/67 qua** và smoke Auth/RLS/API chạy lại thành công. Đã kiểm tra lịch/học sinh trên Chrome desktop và viewport mobile 390px. Vẫn cần thử thao tác ghi UI đầu cuối, kiểm tra bảo mật khi triển khai HTTPS/CSP, dữ liệu lớn và backup trước khi dùng dữ liệu thật. Chi tiết ở [PROGRESS.md](PROGRESS.md).

**Tỷ lệ nghiệm thu giai đoạn 1–4: 3/20 task = 15%.** Đây là tỷ lệ theo dấu `[x]`, không phải tỷ lệ dòng mã đã viết. Giai đoạn 0 đã xong 3/3; nếu tính cả giai đoạn 0 thì 6/23 task = 26,1%. T-01.1 và T-01.3 đã có bằng chứng trình duyệt local trên desktop/mobile; các task học sinh và lịch còn chờ thao tác ghi đầu cuối trên trình duyệt.

| Nhóm | Trạng thái qua review | Việc còn lại để nghiệm thu |
|---|---|---|
| T-01.1 | Đã nghiệm thu: build qua; ảnh Chrome desktop 1440px/mobile 390px từ app thật, không tràn ngang. | Tiếp tục tinh chỉnh giao diện ở các task nghiệp vụ khi cần. |
| T-01.2 | Đã nghiệm thu migration/RLS nền; SQL local 67/67 qua, smoke API qua cả dọn tài khoản có lịch. | Kiểm tra lại trên môi trường triển khai trước khi dùng dữ liệu thật. |
| T-01.3 | Đã nghiệm thu: browser smoke đăng nhập, chỉ xem dữ liệu chủ sở hữu, đăng xuất ẩn trang và xóa cache; RLS A/B qua API. | Kiểm tra lại cấu hình Auth/HTTPS khi triển khai. |
| T-01.4 | Có trang học sinh, RPC tạo học sinh/giá, lịch sử giá; test UI sửa hồ sơ và giá hiệu lực đã qua. | Kiểm tra trọn luồng qua trình duyệt thật trước khi nghiệm thu. |
| T-01.5–01.6 | Có form lịch nhóm, RPC tạo/sửa/xóa mềm, lọc ngày/tuần/tháng và cảnh báo trùng; test UI/API và dọn tài khoản có lịch đã qua. | Chạy luồng UI đầu cuối, kiểm tra bố cục và thao tác trên hai kích thước. |
| T-02–04 | Mới có hàm thuần và test đơn vị cho tiền, giá, tham gia, kỳ tháng, tổng kết. | Chưa có migration/chốt buổi/thanh toán/báo cáo thực tế, XLSX, PDF, sao lưu và thử khôi phục. |

**Thứ tự xử lý sau review:** (1) hoàn tất kiểm tra trực quan và luồng đầu cuối giai đoạn 1; (2) đo truy vấn với dữ liệu lớn và xử lý giới hạn phân trang nếu phát sinh; (3) sau khi review phase 1 và được người dùng đồng ý, làm tuần tự giai đoạn 2, 3, 4. Lỗi dọn tài khoản, giá hiệu lực và cảnh báo lint đã được xử lý; kết quả mới nhất ở [PROGRESS.md](PROGRESS.md).

## Kế hoạch chia phiên — đã được duyệt 10/11/2026

Đã chia 20 task giai đoạn 1–4 thành **15 phiên** trong [kế hoạch phiên 10/11/2026](../docs/superpowers/plans/2026-11-10-cac-phien-giai-doan-1-4.md). Phase 1 có 4 phiên (sửa nền, Auth/học sinh, lịch, review); phase 2 có 3 phiên (chốt tiền, hủy/bù, review); phase 3 có 4 phiên (giao dịch, báo cáo, giao diện thanh toán, review); phase 4 có 4 phiên (mẫu xuất/XLSX, PDF, khôi phục, review). Mỗi phiên chỉ cập nhật các task gốc khi đã đạt tiêu chí.

**Điểm dừng hiện tại:** Mốc chờ duyệt trước phase 3 đã được yêu cầu mới thay thế. Phase 3 đã kiểm local; bản online v9 cần nghiệm thu bằng tài khoản thật.

## Giai đoạn 0 — Chốt tài liệu và quy tắc

- [x] **T-00.1 — Tạo bộ sáu tài liệu nền.** Bàn giao `PRD.md`, `ARCHITECTURE.md`, `DESIGN.md`, `RULES.md`, `TASKS.md`, `PROGRESS.md`. Kiểm tra: đủ file và nội dung không mâu thuẫn về học nhóm, lịch chồng giờ, đơn giá riêng, tài khoản giáo viên. Phụ thuộc: prompt và kế hoạch đã chú thích.
- [x] **T-00.2 — Chốt các mặc định nghiệp vụ còn mở trong PRD mục 8.** Ghi quyết định có ngày vào `docs/decisions.md` khi bắt đầu mã. Kiểm tra: xử lý phí nghỉ, giá mới, tiền dư, thời gian riêng trong nhóm và xóa lịch dự kiến đã rõ. Phụ thuộc: T-00.1.
- [x] **T-00.3 — Duyệt phạm vi giai đoạn 1.** Kiểm tra: giáo viên xác nhận bản đầu gồm đăng nhập, học sinh/giá, lịch nhóm, sửa/xóa lịch và cảnh báo trùng; học phí/xuất file thuộc giai đoạn sau. Phụ thuộc: T-00.1; có thể chốt cùng T-00.2.

## Giai đoạn 1 — Bản lịch chạy local

- [x] **T-01.1 — Khởi tạo dự án React/Vite/TypeScript.** Bàn giao app chạy local với layout nền hồng pastel theo `DESIGN.md`, cấu hình môi trường mẫu và hướng dẫn chạy. Kiểm tra: mở trên điện thoại và máy tính, chữ/nút rõ, build thành công. Phụ thuộc: T-00.3.
- [x] **T-01.2 — Thiết kế migration và RLS nền.** Tạo `profiles`, `students`, `rate_history`, `sessions`, `session_students`, `audit_events` với ràng buộc sở hữu. Kiểm tra: tài khoản A không đọc/ghi dữ liệu B; không ghép học sinh B vào buổi A. Phụ thuộc: T-01.1.
- [x] **T-01.3 — Đăng nhập chỉ cho giáo viên.** Bàn giao màn hình đăng nhập, đăng xuất, chặn trang riêng khi chưa đăng nhập. Kiểm tra: người chưa đăng nhập không thấy dữ liệu; sau đăng nhập thấy đúng dữ liệu mình. Phụ thuộc: T-01.2.
- [x] **T-01.4 — Quản lý học sinh và đơn giá.** Tạo/sửa hồ sơ, giá VND/giờ và ngày hiệu lực, xem lịch sử. Kiểm tra: An 100.000đ/giờ, Bình 120.000đ/giờ hiển thị tách biệt; giá không âm. Phụ thuộc: T-01.3.
- [x] **T-01.5 — Tạo/sửa/xóa ghi chú lịch.** Chọn một hoặc nhiều học sinh, ngày/giờ, 30/60/90/120 phút hoặc nhập phút khác, hình thức và địa điểm/link. Xóa mềm lịch chưa chốt. Kiểm tra: An+Bình 18:00–19:30 nằm trong một mục; sửa thành 19:00; xóa thì không còn ở lịch thường nhưng còn dấu vết. Phụ thuộc: T-01.4.
- [x] **T-01.6 — Lịch ngày/tuần/tháng và cảnh báo trùng.** Hiển thị lịch nhóm và mục riêng; cảnh báo trùng không chặn. Lịch tuần/tháng có ô ngày, số buổi, giờ và tên học sinh; chọn ngày để xem giờ bắt đầu/kết thúc, học sinh, hình thức, địa điểm/link và ghi chú. Trên điện thoại, lịch tháng có thêm danh sách ngày học kèm giờ và tên đầy đủ. Kiểm tra: thêm mục 18:30–19:30 khi đã có 18:00–19:00, thấy cảnh báo đúng khoảng giờ và vẫn lưu được; chọn ngày khác trong cùng tuần/tháng không gọi lại API. Phụ thuộc: T-01.5.
- [x] **T-01.7 — Review giai đoạn 1.** Kiểm tra luồng từ đăng nhập đến quản lý lịch trên điện thoại/máy tính; kiểm thử RLS, trạng thái lịch 0đ và giao diện hồng pastel dễ đọc theo `DESIGN.md`. Ghi lỗi và kết quả trong `PROGRESS.md`. Phụ thuộc: T-01.1 đến T-01.6.

**Bàn giao giai đoạn 1:** App chạy local và dữ liệu thử, chỉ giáo viên thao tác; học phí tháng và xuất file chưa có.

## Giai đoạn 2 — Xác nhận học và học phí từng em

- [x] **T-02.1 — Trạng thái tham gia từng học sinh.** Xác nhận đã học/nghỉ/hủy cho từng em; nhập giờ bắt đầu và phút thực học riêng, có nút áp dụng chung cho nhóm. Kiểm tra: trong buổi An+Bình, An học 90 phút còn Bình nghỉ thì chỉ An được chốt học. Phụ thuộc: T-01.7, T-00.2.
- [x] **T-02.2 — Tính và chốt tiền.** Dùng đơn giá có hiệu lực hoặc giá riêng có lý do; lưu snapshot và tính số nguyên VND từng dòng. Kiểm tra: An 100.000đ × 90 phút = 150.000đ; Bình 120.000đ × 90 phút = 180.000đ; lịch `scheduled` = 0đ; 100.001đ × 30 phút = 50.001đ. Phụ thuộc: T-02.1.
- [x] **T-02.3 — Hủy, dạy bù, sửa sau chốt và audit.** Dạy bù liên kết đúng em cần bù; thay tiền có lý do và điều chỉnh. Kiểm tra: một em nghỉ không hủy tiền em khác; buổi bù chỉ đếm một lần; buổi đã thu không xóa cứng. Phụ thuộc: T-02.2.
- [x] **T-02.4 — Review giai đoạn 2.** Kiểm thử giá đổi giữa tháng, phút thực tế khác dự kiến, học nhóm, qua nửa đêm và sửa đã chốt. Phụ thuộc: T-02.1 đến T-02.3.

## Giai đoạn 3 — Tổng kết tháng và thanh toán

- [x] **T-03.1 — Tổng kết từng học sinh.** Lọc kỳ theo giờ bắt đầu thực tế tại Việt Nam; hiện các dòng, phút, giá, tiền. Kiểm tra: không cộng tiền Bình vào An; buổi bắt đầu 30/11 và kết thúc 01/12 thuộc tháng 11. Phụ thuộc: T-02.4.
- [x] **T-03.2 — Tổng quan mọi học sinh.** Hiện số buổi, phút, phải thu, đã thu, còn thu từng em và tổng. Kiểm tra: tổng danh sách khớp cộng từng báo cáo. Phụ thuộc: T-03.1.
- [x] **T-03.3 — Giao dịch thanh toán và điều chỉnh.** Ghi nhiều khoản nhận/hoàn theo em và kỳ; không âm thầm sửa lịch sử. Kiểm tra: An phải thu 320.000đ, đã nhận 200.000đ, còn 120.000đ. Phụ thuộc: T-03.1.
- [x] **T-03.4 — Review giai đoạn 3.** Đối soát tiền và RLS cho dữ liệu tháng/thanh toán; xử lý tình huống điều chỉnh sau khi đã thu. Phụ thuộc: T-03.2, T-03.3.

## Giai đoạn 4 — Xuất báo cáo và sao lưu

- [x] **T-04.1 — Mẫu dữ liệu xuất chung.** Một bộ dữ liệu chuẩn cho màn hình, XLSX và PDF. Kiểm tra: mọi dòng và tổng giống nhau. Phụ thuộc: T-03.4.
- [x] **T-04.2 — Xuất XLSX.** Giữ cột số tiền kiểu số, định dạng VND và ngày Việt Nam. Kiểm tra: mở file, cộng cột tiền được, tiếng Việt đúng. Phụ thuộc: T-04.1.
- [ ] **T-04.3 — Xuất PDF.** Font Unicode, bố cục dùng được trên điện thoại và giấy A4. Kiểm tra: dấu tiếng Việt và tổng tiền khớp XLSX/màn hình. Phụ thuộc: T-04.1.
- [x] **T-04.4 — Sao lưu/xuất dữ liệu và thử khôi phục.** Viết hướng dẫn vận hành và phục hồi bộ dữ liệu thử. Kiểm tra: dữ liệu học sinh, lịch, giá và thanh toán sau khôi phục đối soát được. Phụ thuộc: T-03.4.
- [ ] **T-04.5 — Review giai đoạn 4.** Theo phạm vi 22/11: chọn “Xem chi tiết”, đối chiếu bảng kê của đúng học sinh với Excel/PDF, kiểm tra bảo mật file theo tài khoản. Phụ thuộc: T-04.2, T-04.3.

## Giai đoạn 5 — Phát hành và cải tiến

- [ ] **T-05.1 — Chuyển bản pilot sang Sites.** Dùng Sites D1 cho học sinh/đơn giá, lịch nhóm, thực học, tiền và audit; dùng đăng nhập ChatGPT, xác minh chủ dữ liệu ở mọi API. Giữ quy tắc tiền/thời gian đã review, có migration D1 và kiểm thử dữ liệu hai tài khoản. Không dùng Supabase online. Phụ thuộc: T-02.4.
- [ ] **T-05.2 — Đưa bản dùng thử lên ChatGPT Sites.** Chỉ mở các chức năng đã review; ẩn phần tổng kết/thanh toán còn đang làm. Build và phát hành Site riêng tư. Kiểm tra đăng nhập, học sinh, lịch, chốt từng em, đăng xuất, dữ liệu còn sau tải lại, và cô lập hai tài khoản trên URL thật; ghi URL và kết quả trong `PROGRESS.md`. Phụ thuộc: T-05.1. Chỉ đánh dấu xong khi Site chạy online với D1.
- [ ] **T-05.3 — Nâng bản online lên đủ chức năng.** Sau review giai đoạn 3–4, cập nhật cùng Site; kiểm tra thanh toán, tổng kết tháng, chọn/xem/xuất bảng kê riêng từng học sinh và lưu dữ liệu trên môi trường phát hành. Theo yêu cầu 22/11, không còn tiêu chí JSON/khôi phục production. Phụ thuộc: T-03.4, T-04.5 và T-05.2.
- [x] **T-05.4 — Đánh giá mở rộng.** Đã đánh giá ngày 22/11/2026: lịch lặp đã có; chưa có nhu cầu cụ thể cho PWA và đồng bộ khi mất mạng, ghi nhận là tùy chọn cho lần nâng cấp sau. Tạo task xây dựng riêng khi có nhu cầu. Việc đánh giá được thực hiện sớm trong đợt nghiệm thu; triển khai mở rộng sau T-05.2. Bằng chứng: `docs/nghiem-thu-bong-v6-2026-11-22.md`.

## Quy tắc cập nhật task

Sau mỗi task, đánh dấu `[x]` khi đã quan sát tiêu chí nghiệm thu và cập nhật `PROGRESS.md` với ngày, thay đổi, kiểm tra và lỗi còn lại. Nếu yêu cầu người dùng đổi, sửa ID/nội dung task liên quan trước khi tiếp tục; không đánh dấu xong chỉ vì đã tạo file hoặc viết mã mà chưa kiểm tra.
