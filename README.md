# Bông — lịch học và học phí

Ứng dụng phiên bản 8 đang chạy trên [ChatGPT Sites](https://bong.cocoa-ape-5096.chatgpt.site), dùng đăng nhập ChatGPT và database D1 của Sites. Trong Học phí, chọn **Xem chi tiết** để xem lịch tháng đánh dấu ngày đã học của riêng học sinh, rồi **Xuất Excel/PDF** cùng lịch và bảng kê chi tiết. Xem [trạng thái nghiệm thu](.codex/PROGRESS.md).

## Mã nguồn

Mở thư mục `D:\Bong\site` để xem bản mã nguồn đã xuất bản. Thư mục Git dùng để triển khai ở `D:\Bong\.sites\bong`; sửa file local sẽ không tự cập nhật Site online. Xem [SITE.md](SITE.md) để biết vị trí giao diện, API, schema và cách xem database.

Xem [luồng xử lý và mô hình database](docs/luong-xu-ly-va-database.md) để theo dõi các bước từ đăng nhập, đặt lịch, điểm danh đến báo cáo và các quan hệ D1.

Bản Supabase local cũ đã ngừng sử dụng. Tài liệu lịch sử trong `.codex/` và `docs/` ghi lại quá trình phát triển, không phải hướng dẫn chạy phiên bản hiện tại.
