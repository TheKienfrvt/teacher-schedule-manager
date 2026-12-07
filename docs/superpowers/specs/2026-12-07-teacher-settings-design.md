# Cài đặt tên giáo viên và bảng màu

## Yêu cầu và phạm vi

Ngày 07/12/2026, người dùng yêu cầu cho giáo viên nhập tên và chọn tone màu đã phối đẹp; sau đó xác định đặt các chức năng này trong mục **Cài đặt**. Thêm mục điều hướng thứ tư, dùng được trên máy tính và điện thoại. Giáo viên chủ động vào Cài đặt; không thêm bước bắt buộc sau đăng nhập.

Giữ Bông là tên ứng dụng. Tên giáo viên được hiển thị riêng trong khu vực tài khoản, bảng kê trên màn hình và Excel. PDF tiếp tục theo đặc tả đã chốt trước đây.

## Cách tiếp cận

- Cấu hình ở lần đăng nhập đầu tiên: đã đề xuất nhưng người dùng chọn đặt trong Cài đặt.
- Trang Cài đặt trong ứng dụng: cách được người dùng chỉ định; có phần Tên giáo viên và phần Màu giao diện, không làm gián đoạn thao tác lịch.
- Lưu trên trình duyệt: triển khai đơn giản nhưng tên/màu không theo giáo viên sang thiết bị khác.

Đề xuất kỹ thuật của người thực hiện là lưu **theo tài khoản** trong D1 hiện có. Người dùng chưa chỉ định riêng cách lưu; đây là mặc định đề xuất để đồng bộ điện thoại/máy tính, cần được duyệt cùng kế hoạch.

## Hành vi

- Một ô Tên giáo viên, tối đa 80 ký tự sau khi bỏ khoảng trắng đầu/cuối; tên lưu phải có nội dung. Khi chưa cấu hình, dùng tên ChatGPT hiện có.
- Sáu bộ màu: **Hồng phấn** (`rose`, mặc định), **Tím lavender** (`lavender`), **Xanh sage** (`sage`), **Xanh biển** (`sky`), **Cam đào** (`peach`), **Xanh ngọc** (`teal`).
- Chọn bộ màu xem trước trực tiếp nền, sidebar, nút, viền và chữ trong ứng dụng. Có nhãn và dấu chọn, dùng được bằng bàn phím.
- Nút **Lưu cài đặt** lưu tên và màu cùng nhau; nút **Hủy thay đổi** trả về cấu hình đã lưu. Rời Cài đặt khi chưa lưu cũng trả về màu đã lưu.
- Lưu thành công có thông báo; lỗi lưu giữ nội dung đang nhập và cho thử lại. Tải lại trang giữ tên/màu đã lưu. Đổi tài khoản không hiện cấu hình của tài khoản trước.
- Màu lỗi/cảnh báo/thành công giữ ý nghĩa và nhãn chữ. Giữ yêu cầu không animation/transition của thiết kế hiện tại.

## Kỹ thuật và ranh giới

Giữ React/TypeScript, Vinext, Cloudflare D1 và kiến trúc ba lớp hiện có; không thêm thư viện. Thêm bảng `teacher_settings(user_id PRIMARY KEY, teacher_name, theme_id, updated_at)` bằng migration mới, không sửa ba migration cũ.

API `settings.get` và `settings.update` đi qua `POST /api/bong`, xác thực ChatGPT và kiểm tra expected-user như các action hiện có. Không nhận chủ dữ liệu từ payload. Service kiểm tra tên/mã bảng màu; repository đọc/ghi theo `user_id`, lưu cùng audit trong một batch.

Thêm nhóm cache `settings` độc lập. Đổi tên/màu không vô hiệu cache lịch/học phí. Bảng màu nằm ở lớp web và áp dụng bằng CSS custom properties; business chỉ biết các mã màu hợp lệ.

Đợt này làm trên nguồn local hiện hành vốn có nhiều thay đổi chưa commit. Không đưa các thay đổi trước đó lên production. Định dạng backup nghiệp vụ hiện có giữ nguyên; cài đặt cá nhân chưa thuộc bộ backup đó.

## Nghiệm thu

SQLite tạm chứng minh cấu hình tồn tại sau khi tạo service mới, không lẫn tài khoản, dữ liệu sai không được ghi và lỗi audit rollback cả cài đặt. Kiểm tra tương phản chữ chính/phụ và chữ trắng trên nút của cả sáu bảng màu đạt tối thiểu 4,5:1.

Trình duyệt local kiểm mở Cài đặt, nhập tên tiếng Việt, xem trước từng màu, hủy/rời trang, lưu và tải lại; kiểm desktop và màn hình 390px, thao tác bằng bàn phím và tên trong Excel. Chạy toàn bộ test hiện có, TypeScript và production build. Không dùng kết quả local thay nghiệm thu hai tài khoản ChatGPT thật trên production.
