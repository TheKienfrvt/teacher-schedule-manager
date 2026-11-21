# Lịch học lặp và xóa điểm danh

## Mục đích

Giáo viên nhập lịch cố định một lần cho từng học sinh. Ví dụ Minh Hoàng học thứ Hai lúc 18:00 thì các tuần sau vẫn có buổi thứ Hai cùng giờ, cho đến khi giáo viên ngừng lịch lặp trong hồ sơ em. Giáo viên có thể xóa kết quả điểm danh nhập nhầm.

## Cách làm

- **Đã chọn:** lưu quy tắc lặp theo từng học sinh, gồm thứ trong tuần, giờ, số phút, hình thức, ngày bắt đầu và ngày ngừng. Khi mở lịch ngày/tuần/tháng, máy chủ tạo các buổi dự kiến trong khoảng xem, chỉ một lần cho mỗi quy tắc và ngày. Không cần tác vụ chạy nền.
- Phương án khác là tạo sẵn nhiều tháng lịch. Cách này tăng số dòng dữ liệu và phải sửa/xóa hàng loạt khi học sinh đổi giờ hoặc ngừng học, nên không chọn.

## Hành vi

- Tại **Học sinh**, giáo viên thêm một hoặc nhiều lịch cố định cho bất kỳ thứ nào (thứ Hai đến Chủ nhật), đặt giờ, thời lượng và ngày bắt đầu. Có thể chọn nhiều thứ học cùng giờ trong một lần lưu, chẳng hạn thứ Bảy và Chủ nhật; các thứ khác giờ được nhập riêng. Có nút **Ngừng lịch** cho từng lịch cố định; có thể ngừng toàn bộ lịch cố định của học sinh từ ngày chọn. Lịch đã học và số tiền đã chốt được giữ lại.
- Buổi sinh tự động là **Dự kiến · 0đ**. Chỉ khi giáo viên chốt **Đã học** mới tính học phí. Buổi nghỉ/hủy vẫn 0đ. Có thể chỉnh hoặc xóa riêng một buổi dự kiến mà không đổi các tuần khác. Hệ thống không tạo trùng buổi khi mở lại lịch, và không ghi đè buổi đã sửa/chốt.
- Tại **Điểm danh**, mỗi học sinh đã chốt có nút **Xóa điểm danh** để xử lý trường hợp bấm nhầm. Nút chỉ trả kết quả của đúng học sinh đó về trạng thái **Dự kiến / chưa điểm danh**, giữ buổi học và điểm danh của các em khác. Xác nhận trước khi xóa. Các khoản điều chỉnh gắn với kết quả bị xóa được loại khỏi tính tiền; audit lưu trạng thái cũ và số tiền cũ. Nếu buổi này đã được dùng làm nguồn dạy bù, hệ thống chặn xóa và giải thích lý do. Tiền đã thu vẫn nằm trong sổ thanh toán để giáo viên đối soát/hoàn tiền.
- Sao lưu/khôi phục bao gồm quy tắc lặp; dữ liệu cũ vẫn dùng được. Giao diện trên điện thoại hiển thị và thao tác được.

## Giới hạn và kiểm tra

Không tự chốt có mặt hoặc tự thu tiền. Lịch lặp không tự ghép nhiều học sinh vào cùng một buổi nhóm; giáo viên vẫn có thể tạo buổi nhóm thủ công. Kiểm tra lịch thứ Hai sang tuần sau, nhiều thứ trong tuần, ngày ngừng, mở cùng khoảng nhiều lần, xóa một buổi dự kiến, xóa điểm danh đã tính tiền, dạy bù và báo cáo tháng.
