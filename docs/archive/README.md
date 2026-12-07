# Mã nháp cũ đã lưu trước khi dọn thư mục

`site-draft-2026-12-06.zip` là bản lưu **local, không đưa lên Git**, giữ 10 file nguồn đã sửa/chưa track trong checkout cũ `.sites/bong`, kèm patch và commit nền. Các file trong ZIP đã được đối chiếu SHA-256 với bản gốc trước khi xóa thư mục. Đây là mã tham khảo lịch sử; nguồn chạy hiện tại ở `site/`.

Ngày 07/12/2026, bộ duyệt tự động chặn việc push archive do quyền push code chưa bao gồm nội dung có thể riêng tư trong ZIP. File được giữ nguyên trên máy và thêm vào `.gitignore`; Git chỉ lưu hướng dẫn này cùng mã ứng dụng/tài liệu. Không xóa bản sao local.

Bản sao lưu đầy đủ hơn nằm ở `D:\Bong\backups\legacy-workspace-2026-12-06.zip`: 1.667 file gồm mã và Git history của checkout cũ, trạng thái D1 local cũ, outputs, ghi chú thực thi và QA. Mỗi file có SHA-256 trong `preservation-manifest.json` bên trong ZIP và đã được đọc lại để xác minh. Chỉ bỏ dependencies và build/cache có thể tạo lại. `backups/` bị loại khỏi Git vì có thể chứa dữ liệu riêng tư.
