# Giảm lượt gọi API của Bông

Người dùng đã xem kết quả rà soát v9 và yêu cầu thực hiện ba bước đã đề xuất: gộp yêu cầu trùng, cache ngắn hạn theo tài khoản và chỉ làm mới dữ liệu bị ảnh hưởng sau khi lưu. Tiếp tục cùng Site, giao diện và cách tính tiền.

## Cách thực hiện

Chọn cache trong bộ nhớ của một instance gateway theo userId được server xác minh, tối đa 60 giây và 100 kết quả. Không lưu hồ sơ/học phí vào localStorage hoặc sessionStorage. Các lượt đọc cùng action/tham số đang chờ dùng một promise; lỗi không được cache. Thay tài khoản tạo instance mới và remount giao diện; đăng xuất/pagehide hủy instance. API vẫn xác minh người dùng phía server và giữ no-store, không dùng cache HTTP dùng chung.

Mọi thao tác ghi luôn gửi lên server, không gộp/không tự thử lại. Sau khi ghi (kể cả lỗi mạng có thể đã commit), vô hiệu đúng nhóm đọc liên quan. Đọc cũ đang chờ không được tái lưu hoặc trả kết quả cũ sau vô hiệu; nó đọc lại trạng thái mới. Chốt/sửa/xóa điểm danh và điều chỉnh tiền làm mới tổng và báo cáo; nhận/hoàn tiền làm mới báo cáo. Lịch cố định làm mới danh sách học sinh/lịch/điểm danh. Không đổi dữ liệu đã chốt hoặc schema.

Tách tải tổng học phí khỏi thay đổi mảng lịch: chỉ đọc theo ngày/bộ lọc khi mở; sau thay đổi điểm danh tải lại rõ ràng. Đổi tuần không tải lại học sinh còn mới; quay lại trang/kỳ đã đọc trong 60 giây tái sử dụng kết quả. Tải lại trang tạo cache mới. Thiết bị/tab khác có thể thấy dữ liệu cũ tối đa thời gian cache khi điều hướng; không thêm polling.

## Các phương án

- Không cache, chỉ sửa effect: giảm được một lượt lặp nhưng vẫn tải lại khi chuyển trang. Không đủ ba bước người dùng yêu cầu.
- Cache bộ nhớ ngắn hạn và vô hiệu theo thao tác: được chọn, không thêm thư viện, ranh giới tài khoản rõ và dễ đo request.
- Cache lưu bền/đồng bộ nền: cần vòng đời và đồng bộ nhiều tab phức tạp hơn; chưa cần cho yêu cầu này.

## Bằng chứng cần có

Test đếm transport thật của gateway với đồng hồ điều khiển: trùng, khác kỳ, hết hạn, lỗi/401, đổi tài khoản, vô hiệu sau từng nhóm ghi, đọc cũ đến muộn, cache giới hạn. Chrome đếm /api/bong trước/sau cùng luồng điều hướng và mở lại điểm danh; kiểm thao tác thanh toán/điểm danh làm mới tiền. Chạy lại test, TypeScript, smoke giao diện/file xuất và build trước khi phát hành.
