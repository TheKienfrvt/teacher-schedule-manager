# Nghiệm thu Bông v6 — 22/11/2026

**Ghi chú phạm vi sau báo cáo:** Người dùng tiếp tục yêu cầu bỏ JSON khỏi giao diện và chỉ cần xem/xuất chi tiết từng học sinh; yêu cầu này đã phát hành ở v7. Phần khôi phục production bên dưới ghi lại giới hạn tại mốc v6, đã rút khỏi tiêu chí nghiệm thu báo cáo hiện tại. Xem [hướng dẫn hiện tại](../SITE.md).

## Kết quả đã kiểm tra trong phiên này

| Hạng mục | Bằng chứng | Kết luận |
| --- | --- | --- |
| Site đang dùng | Sites trả về phiên bản 6, URL `https://bong.cocoa-ape-5096.chatgpt.site`, quyền `custom`, một người xem ngoài | Bản online tồn tại và giữ phạm vi chia sẻ hiện có |
| Chưa đăng nhập | Trang chủ và `POST /api/bong` với `students.list` đều HTTP 401 | Chặn truy cập không có phiên |
| Cookie dùng cho local | Gửi `__sites_local_auth=1` tới hai địa chỉ trên vẫn HTTP 401 | Cookie local không mở được Site production |
| Dữ liệu D1 hiện có | Đọc đủ trang của tám bảng; 14 liên kết được đối chiếu theo khóa và `user_id` | Không có liên kết mồ côi hoặc sai chủ trong dữ liệu đang có; chưa chứng minh cô lập API bằng hai phiên đăng nhập |
| Test trên nguồn đã phát hành | `node --test` trong `.sites/bong/`: 10/10 qua, 0 lỗi, exit 0 | Test nghiệp vụ, xuất file và tạo SQL khôi phục qua |
| Khôi phục mẫu mở rộng | Script thật áp dụng migration 0000–0002 rồi nhập mẫu vào D1 local mới | Cả tám bảng khớp dữ liệu mẫu sau đổi `user_id`, `PRAGMA foreign_key_check` không có lỗi |
| XLSX/PDF mẫu đã có | Đọc XLSX xác nhận ô tổng là số; trích PDF kiểm chữ Việt/ngày; xem lại ảnh A4 đã render | Phải thu 230.000đ, đã thu ròng 140.000đ, còn thu 90.000đ ở cả hai file; chưa thử điện thoại vật lý |
| Lịch lặp kiểm tra bổ sung | `node scripts/verify-weekly-acceptance.mjs` trên preview Vite cổng 5187, D1 local riêng: exit 0 | Không trùng theo học sinh/giờ và quy tắc/ngày, không sinh lại dưới ID khác sau xóa, tiền dự kiến 0đ, ngừng đúng ngày, buổi qua nửa đêm kết thúc đúng |

Các lệnh kiểm tra trong bảng không tạo hoặc sửa dữ liệu production. Không có sửa mã ứng dụng hoặc phát hành mới trong phiên này.

## Dữ liệu production tại thời điểm đọc

| Bảng | Số dòng |
| --- | ---: |
| `students` | 4 |
| `rate_history` | 4 |
| `sessions` | 4 |
| `session_students` | 4 |
| `fee_adjustments` | 1 |
| `payments` | 0 |
| `weekly_rules` | 0 |
| `audit_events` | 15 |

Bốn học sinh thuộc hai chủ dữ liệu, phân bố 3/1. Số dòng trùng với mốc phát hành v5 đã ghi. Hai bảng mới chưa có dữ liệu nên chưa có bằng chứng người dùng đã lưu thanh toán hoặc quy tắc lịch lặp trên production.

## Khôi phục mẫu có lịch lặp và thanh toán

Mẫu giả được lưu tại [backup-weekly-sample.json](fixtures/backup-weekly-sample.json), không chứa dữ liệu người dùng. Tại `D:\Bong\.sites\bong`, với build hiện có:

```powershell
node scripts/restore-backup.mjs '../../docs/fixtures/backup-weekly-sample.json' 'sample-restored-owner'
```

Lần kiểm tra này tạo database riêng tại `outputs/restore-1795348804128`. Có thể đọc kết quả bằng lệnh local sau; khi chạy lại script, thay đường dẫn bằng thư mục mới mà script trả về:

```powershell
node node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to outputs/restore-1795348804128 --command 'PRAGMA foreign_key_check;' --json
```

Đã đối chiếu mọi trường có trong mẫu với từng dòng được đọc lại từ D1, yêu cầu toàn bộ `user_id` đổi sang `sample-restored-owner`. Số dòng sau khôi phục: 1 học sinh, 1 lịch sử giá, 1 quy tắc lặp, 3 buổi, 3 dòng điểm danh, 1 khoản điều chỉnh, 2 giao dịch và 1 audit.

Quy tắc thứ Hai 18:00 giữ ngày kết thúc 29/11/2026; buổi 23/11 đã xóa vẫn có dấu `deleted_at` và khóa ngày lặp. Hai buổi đã học có tổng 150 phút, tiền gốc 250.000đ; điều chỉnh −20.000đ; nhận 150.000đ và hoàn 10.000đ. Đọc lại D1 rồi dùng `buildMonthlySnapshot` của bản đã phát hành cho kết quả phải thu 230.000đ, nhận ròng 140.000đ, còn 90.000đ. Lần kiểm này chứng minh dữ liệu ngoại lệ được giữ; hành vi không sinh lại buổi đã xóa dựa thêm trên smoke lịch lặp đã chạy trước đó.

## Lịch lặp và xóa điểm danh

Đã đọc và đối chiếu các assertion trong `site/scripts/smoke-weekly-attendance.mjs` với spec. Review độc lập phát hiện phép đếm/tìm ID cũ chưa đủ chứng minh không có buổi mới cùng ngày/giờ. Vì vậy đã bổ sung [script nghiệm thu local](../scripts/verify-weekly-acceptance.mjs), chạy qua trên preview Vite với database riêng `outputs/restore-1795349078192`. Script từ chối địa chỉ ngoài loopback vì có tạo dữ liệu giả. Không đổi mã ứng dụng.

- Kiểm tra mới đếm buổi theo học sinh/giờ, kiểm thêm quy tắc/ngày trong bản sao lưu; mở lại chỉ có một buổi. Sau xóa, mở lại hai lần vẫn không có buổi cùng học sinh/giờ dù mang ID khác.
- Kiểm tra mới xác nhận buổi được sinh có trạng thái `scheduled`, `chargeVnd=0`; sau ngừng từ 23/11 không có buổi ngày 23/11 hoặc 30/11.
- Kiểm tra mới xác nhận buổi Chủ nhật 23:30 có 60 phút và `planned_end_at` tương ứng thứ Hai 00:30 tại Việt Nam; mở ngày thứ Hai vẫn thấy buổi giao ngày. Nhiều thứ trong tuần có bằng chứng smoke cũ.
- Xóa điểm danh riêng một em đưa em đó về `scheduled`, tiền 0đ và bỏ điều chỉnh; em khác vẫn giữ trạng thái.
- Khoản đã nhận giữ nguyên để đối soát; không xóa được dòng đang là nguồn dạy bù.

Hai dòng cuối dùng bằng chứng smoke local exit 0 đã ghi ở lần phát hành v5; mã liên quan không đổi. Lần thử bổ sung đầu tiên qua Worker build trả 401 vì cookie local chỉ được xử lý ở middleware Vite; chuyển sang đúng preview Vite rồi toàn bộ kiểm tra bổ sung qua, không sửa xác thực ứng dụng.

Đây là bằng chứng local và đối chiếu mã. Danh sách quy tắc và thao tác tương ứng bằng phiên đăng nhập trên Site thật vẫn chưa nghiệm thu.

## Các tiêu chí còn mở

Người dùng trả lời **“Chưa thử được”** cho cả kiểm tra hai tài khoản và PDF trên điện thoại trong phiên này. Không đánh dấu đạt thay cho câu trả lời đó.

1. **Hai tài khoản trên URL thật:** mở Học sinh/Học phí bằng từng tài khoản, đối chiếu phạm vi dữ liệu và tải lại. Với các thao tác lưu thực sự cần dùng, xác nhận dữ liệu còn sau tải lại. Chưa có phiên điều khiển trình duyệt người dùng trong bộ công cụ hiện tại.
2. **Luồng online mới:** danh sách lịch cố định, nhận/hoàn tiền, xóa điểm danh và tải XLSX/PDF/JSON theo phiên người dùng. Chưa tạo giao dịch hay quy tắc giả để thử production.
3. **Điện thoại vật lý:** tải và mở PDF, kiểm chữ Việt, đọc đủ nội dung và đối chiếu tổng tiền với màn hình. PDF A4 đã đạt phần kiểm tra trực quan trên máy tính.
4. **Khôi phục production:** ứng dụng mới có xuất JSON và công cụ khôi phục D1 local riêng. Chưa có chức năng nhập lại vào production hoặc quy trình khôi phục production được nghiệm thu; bộ công cụ Sites hiện có chỉ hỗ trợ đọc bảng. Không đưa dữ liệu sao lưu vào migration để khôi phục. T-05.3 vẫn mở theo tiêu chí hiện có.

## Đánh giá mở rộng T-05.4

Lịch lặp đã được triển khai. Chưa có nhu cầu cụ thể mới cho cài đặt PWA hoặc đồng bộ khi mất mạng. Hai hướng này được ghi nhận là tùy chọn cho lần nâng cấp sau; task đánh giá đã thực hiện, không tạo thêm yêu cầu xây dựng trong đợt nghiệm thu hiện tại.
