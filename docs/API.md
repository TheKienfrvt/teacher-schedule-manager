# API Bông — hợp đồng giữ nguyên khi tách lớp

Mọi thao tác dùng `POST /api/bong`, JSON `{ "action": "students.list", "data": {} }`. Máy chủ lấy `userId` từ đăng nhập ChatGPT; không lấy chủ dữ liệu từ payload. Thành công: `{ "data": ... }` với `cache-control: no-store`; thao tác ghi thường trả `{ "data": null }`. Gateway và DTO cụ thể ở `site/src/business/contracts/`.

Từ bản tối ưu local 06/12, gateway gửi `x-bong-expected-user-id` để ngăn tab cũ thao tác dưới phiên tài khoản mới. Server so khớp với tài khoản đăng nhập trước khi lấy service; khác tài khoản trả **409**, không thực hiện action. Header này không cấp quyền hoặc thay chủ dữ liệu. Client cũ không gửi header vẫn dùng hợp đồng action/payload cũ. Mọi phản hồi đã đăng nhập có `x-bong-user-id` của phiên thực; client mới hủy cache và ẩn giao diện riêng tư nếu identity khác/thiếu trên phản hồi thành công, hoặc nhận 401. Mọi phản hồi, kể cả lỗi, có `cache-control: no-store`.

| Nhóm | Action | Dữ liệu chính |
|---|---|---|
| Cài đặt | `settings.get`, `settings.update` | Đọc hoặc lưu `teacherName` (1–80 ký tự sau trim, một dòng) và `themeId` (`rose`, `lavender`, `sage`, `sky`, `peach`, `teal`) |
| Học sinh | `students.list`, `students.create`, `students.update`, `students.addRate` | Tên/liên hệ/ghi chú; ngày hiệu lực và giá; `id` khi sửa |
| Lịch cố định | `students.addWeeklyRule`, `students.addWeeklyRules` | `studentId`, `weekday` hoặc `weekdays`, `time`, `minutes`, `mode`, `startDate` |
| Ngừng lịch | `students.stopWeeklyRule`, `students.stopWeeklyRules` | `ruleId` hoặc `studentId`, `stopFrom` |
| Lịch học | `sessions.list`, `sessions.create`, `sessions.update`, `sessions.softDelete` | Khoảng `startAt/endAt`; lịch có `studentIds`, phút/hình thức/địa điểm, `id` khi sửa/xóa |
| Điểm danh | `attendance.listForSession`, `attendance.listMissed`, `attendance.finalize`, `attendance.revise`, `attendance.clear` | `sessionId`/`studentId` hoặc `sessionStudentId`, trạng thái/thực học/giá riêng/bù buổi |
| Điều chỉnh | `attendance.addAdjustment` | `studentId`, `sessionStudentId`, `amountVnd`, `reason` |
| Tổng hợp | `attendance.summary`, `reports.monthly` | `selectedDate` và học sinh tùy chọn; hoặc `period` dạng `YYYY-MM` |
| Thanh toán | `payments.create` | `studentId`, `period`, `kind`, `amountVnd`, `paidOn`, `method`, `note` |
| Công cụ | `backup.export` | Xuất dữ liệu của riêng tài khoản; không thêm nút backup vào UI |

Lỗi `{ "error": "Thông báo tiếng Việt" }`: 400 dữ liệu hoặc điều kiện nghiệp vụ không hợp lệ; 401 chưa đăng nhập; 404 tài nguyên không thuộc tài khoản/không tồn tại hoặc action không hỗ trợ; 503 chưa có binding D1; 500 lỗi ngoài dự kiến. Giữ hành vi JSON không parse được trả lỗi chung 500 như bản trước. Không trả SQL/stack trace cho trình duyệt.

HTTP adapter: `site/src/web/http/bong-handler.ts`. Quy tắc từng action: `site/src/business/services/`. Kết quả kiểm tra: [TEST_REPORT.md](TEST_REPORT.md).

`settings.get` trả `{ teacherName: null, themeId: "rose" }` khi chưa cấu hình, không tạo bản ghi. `settings.update` ghi cùng audit và trả cấu hình chuẩn hóa. Hai action giữ envelope, xác thực/no-store/expected-user hiện có. Cache `settings` riêng, không vô hiệu cache lịch/học phí khi đổi cài đặt. `backup.export` vẫn gồm tám bảng nghiệp vụ cũ, chưa gồm `teacher_settings`.
