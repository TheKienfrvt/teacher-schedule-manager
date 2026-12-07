# Bông — luồng xử lý và cơ sở dữ liệu

**Phạm vi:** luồng chức năng từ ChatGPT Sites phiên bản 9, giữ nguyên khi tách ba lớp local ngày 06/12/2026. Trong các sơ đồ nghiệp vụ dưới đây, API là viết tắt của chuỗi HTTP adapter → business service → D1 repository; xem [kiến trúc ba lớp](ARCHITECTURE.md). Nghiệm thu hai tài khoản trên Site thật vẫn đang mở.

**Nguồn đối chiếu:** [PRD](../.codex/PRD.md), [thiết kế lịch lặp và xóa điểm danh](superpowers/specs/2026-11-16-lich-lap-va-xoa-diem-danh-design.md), [hướng dẫn Site](../SITE.md), [D1 schema](../site/src/data-access/d1/schema.ts), [API](../site/app/api/bong/route.ts) và [snapshot báo cáo](../site/src/business/domain/monthly-snapshot.ts). Bản hiện tại dùng Sites D1.

## 1. Đăng nhập, học sinh và lịch học

```mermaid
sequenceDiagram
    autonumber
    actor GV as Giáo viên
    participant UI as Giao diện Bông
    participant Auth as ChatGPT Sites Auth
    participant API as POST /api/bong
    participant DB as Cloudflare D1

    GV->>UI: Mở Site
    UI->>Auth: Chuyển hướng đăng nhập ChatGPT
    Auth-->>UI: Trả về Site với phiên đăng nhập
    GV->>UI: Tạo học sinh và đơn giá theo ngày hiệu lực
    UI->>API: students.create
    Note over Auth,API: Sites gắn userId vào request phía server
    API->>API: getChatGPTUser() và kiểm tra userId
    API->>DB: Ghi students, rate_history, audit_events trong batch
    DB-->>API: Đã lưu
    API-->>UI: Thành công

    opt Tạo lịch thủ công cho một hoặc nhiều học sinh
        GV->>UI: Chọn học sinh, giờ, phút và hình thức
        UI->>UI: Cảnh báo lịch chồng giờ, vẫn cho lưu
        UI->>API: sessions.create
        API->>DB: Kiểm tra học sinh cùng user_id
        API->>DB: Ghi sessions, session_students scheduled 0đ, audit_events
        API-->>UI: Thành công
    end

    opt Thêm lịch cố định theo thứ
        GV->>UI: Chọn các thứ, giờ, phút và ngày bắt đầu
        UI->>API: students.addWeeklyRules
        API->>DB: Ghi một weekly_rules cho mỗi thứ và audit_events
        API-->>UI: Thành công
    end
```

## 2. Mở lịch và sinh buổi lặp

```mermaid
sequenceDiagram
    autonumber
    actor GV as Giáo viên
    participant UI as Lịch ngày/tuần/tháng
    participant API as POST /api/bong
    participant DB as Cloudflare D1

    GV->>UI: Mở khoảng ngày cần xem
    UI->>API: sessions.list(startAt, endAt)
    API->>DB: Đọc weekly_rules của user_id còn hiệu lực
    loop Mỗi quy tắc và ngày trong khoảng xem
        API->>API: Tính ngày theo thứ và giờ Việt Nam
        API->>DB: INSERT OR IGNORE sessions theo rule + recurrence_date
        API->>DB: INSERT OR IGNORE session_students scheduled, charge_vnd = 0
    end
    API->>DB: Đọc sessions chưa xóa và các dòng học sinh trong khoảng
    DB-->>API: Các buổi thủ công và buổi lặp
    API-->>UI: Danh sách lịch
    UI-->>GV: Hiển thị lịch và trạng thái từng em

    opt Ngừng một hoặc mọi quy tắc của học sinh
        GV->>UI: Chọn ngày ngừng
        UI->>API: students.stopWeeklyRule(s)
        API->>DB: Đặt end_date = ngày trước ngày ngừng
        API->>DB: Xóa mềm buổi đã sinh từ ngày ngừng nếu mọi dòng còn scheduled
        API->>DB: Ghi audit_events
    end
```

Khóa duy nhất `(weekly_rule_id, recurrence_date)` ngăn sinh trùng khi mở lại lịch. Buổi lặp đã xóa mềm giữ khóa này nên không bị tạo lại; buổi đã chốt được giữ khi ngừng quy tắc.

## 3. Chốt và xóa điểm danh từng học sinh

```mermaid
sequenceDiagram
    autonumber
    actor GV as Giáo viên
    participant UI as Điểm danh
    participant API as POST /api/bong
    participant DB as Cloudflare D1

    GV->>UI: Chọn kết quả của một học sinh trong buổi
    UI->>API: attendance.finalize
    API->>DB: Kiểm tra session_students, sessions và user_id
    alt Đã học
        API->>DB: Lấy đơn giá có hiệu lực hoặc dùng giá riêng đã nhập
        API->>API: Tính charge_vnd từ giá và phút thực học
    else Nghỉ hoặc hủy
        API->>API: charge_vnd = 0
    end
    API->>DB: Cập nhật đúng một session_students và ghi audit_events
    API-->>UI: Thành công

    opt Xóa điểm danh bấm nhầm
        GV->>UI: Xác nhận xóa điểm danh của đúng học sinh
        UI->>API: attendance.clear(sessionStudentId)
        API->>DB: Kiểm tra quyền sở hữu và liên kết dạy bù
        alt Dòng này đã là nguồn của buổi dạy bù
            API-->>UI: Từ chối và giải thích lý do
        else Có thể hoàn tác
            API->>DB: Xóa fee_adjustments gắn với kết quả sai
            API->>DB: Đặt dòng về scheduled, charge_vnd = 0
            API->>DB: Audit lưu dòng và điều chỉnh trước khi xóa
            API-->>UI: Thành công, tải lại lịch và báo cáo
        end
    end
```

Buổi nhóm và điểm danh của học sinh khác không đổi. Giao dịch đã thu trong `payments` cũng được giữ để đối soát hoặc hoàn tiền.

## 4. Báo cáo, thanh toán và xuất chi tiết học sinh

```mermaid
sequenceDiagram
    autonumber
    actor GV as Giáo viên
    participant UI as Trang Học phí
    participant API as POST /api/bong
    participant DB as Cloudflare D1
    participant Calc as buildMonthlySnapshot
    participant Month as buildStudentMonthCalendar
    participant File as XLSX/PDF trên trình duyệt

    GV->>UI: Chọn tháng
    UI->>API: reports.monthly(period)
    API->>DB: Đọc students, điểm danh completed, điều chỉnh và payments theo user_id
    DB-->>API: Các dòng trong kỳ tháng Việt Nam
    API->>Calc: Tính từng học sinh và tổng tháng
    Calc-->>API: MonthlySnapshot
    API-->>UI: MonthlySnapshot
    UI-->>GV: Tổng quan tháng và thẻ từng học sinh
    GV->>UI: Chọn Xem chi tiết của một học sinh
    UI->>Month: period và các buổi đã học của em
    Month-->>UI: Các tuần thứ Hai–Chủ nhật, nhóm ngày Việt Nam
    UI-->>GV: Lịch riêng có giờ, thời lượng, tiền từng ca và tổng tháng

    opt Ghi nhận tiền hoặc hoàn tiền
        GV->>UI: Nhập số tiền, ngày, loại giao dịch
        UI->>API: payments.create
        API->>DB: Kiểm tra học sinh thuộc user_id
        API->>DB: Ghi payments và audit_events trong batch
        UI->>API: reports.monthly(period) để tải lại
    end

    opt Tải bảng kê
        GV->>UI: Chọn Xuất Excel hoặc Xuất PDF trong bảng kê
        UI->>File: Dùng MonthlySnapshot và học sinh đang xem
        File->>Month: Dựng cùng lịch tháng của học sinh
        File-->>GV: Tải file của một học sinh và một tháng
    end
```

Tháng của buổi học dựa vào `actual_start_at` theo `Asia/Ho_Chi_Minh`. Chỉ dòng `completed` tạo học phí và ngày được đánh dấu trên lịch bảng kê. Hàm dựng lịch lọc theo ID em đang xem, không trộn em khác học cùng ngày hoặc trùng tên. Bản xem trước/PDF hiện mỗi ca với giờ bắt đầu–kết thúc, thời lượng thực tế và `chargeVnd` đã chốt; không tính lại tiền lúc xuất. Excel có sheet Lịch tháng trước Bảng kê; PDF chỉ một trang A4 HỌC PHÍ có tên học sinh/tháng, lịch từng ca và tổng số ca/giờ/học phí, không ghi tên giáo viên hoặc trang chi tiết thứ hai. Tổng học phí dùng `dueVnd` sau điều chỉnh, khoản điều chỉnh được ghi riêng nếu có. Khoản `fee_adjustments` loại `manual` tham gia tổng tiền; khoản `correction` giữ dấu vết khi sửa chốt. Khi đổi tháng, đóng bảng kê cũ để chọn lại. Theo yêu cầu ngày 22/11/2026, giao diện báo cáo không còn nút sao lưu JSON.

## 5. Mô hình cơ sở dữ liệu D1

```mermaid
erDiagram
    STUDENTS ||--o{ RATE_HISTORY : co_gia
    STUDENTS ||--o{ WEEKLY_RULES : co_lich_lap
    WEEKLY_RULES o|--o{ SESSIONS : sinh_buoi
    SESSIONS ||--o{ SESSION_STUDENTS : co_hoc_sinh
    STUDENTS ||--o{ SESSION_STUDENTS : tham_gia
    SESSION_STUDENTS ||--o{ FEE_ADJUSTMENTS : co_dieu_chinh
    STUDENTS ||--o{ FEE_ADJUSTMENTS : dieu_chinh_cho
    STUDENTS ||--o{ PAYMENTS : co_thanh_toan

    STUDENTS {
        text id PK
        text user_id
        text name
        text contact
        text notes
        text archived_at
        text created_at
    }
    RATE_HISTORY {
        text id PK
        text user_id
        text student_id FK
        text effective_from
        integer rate_vnd_per_hour
        text created_at
    }
    WEEKLY_RULES {
        text id PK
        text user_id
        text student_id FK
        integer weekday
        text local_time
        integer minutes
        text mode
        text start_date
        text end_date
        text created_at
    }
    SESSIONS {
        text id PK
        text user_id
        text planned_start_at
        text planned_end_at
        integer planned_minutes
        text mode
        text location
        text meeting_url
        text notes
        text weekly_rule_id FK
        text recurrence_date
        text deleted_at
        text created_at
    }
    SESSION_STUDENTS {
        text id PK
        text user_id
        text session_id FK
        text student_id FK
        text status
        text actual_start_at
        integer actual_minutes
        integer rate_snapshot_vnd_per_hour
        integer charge_vnd
        text makeup_for_id
        text created_at
    }
    FEE_ADJUSTMENTS {
        text id PK
        text user_id
        text student_id FK
        text session_student_id FK
        integer amount_vnd
        text reason
        text kind
        text period_month
        text created_at
    }
    PAYMENTS {
        text id PK
        text user_id
        text student_id FK
        text period_month
        text kind
        integer amount_vnd
        text paid_on
        text method
        text note
        text created_at
    }
    AUDIT_EVENTS {
        text id PK
        text user_id
        text entity_type
        text entity_id
        text action
        text detail_json
        text created_at
    }
```

`user_id` là ID do ChatGPT Sites cấp cho người đăng nhập, được lưu trong mỗi bảng; D1 không có bảng `users` riêng. API lấy ID từ phiên đăng nhập và giới hạn truy vấn theo ID đó. `audit_events` lưu `entity_type` và `entity_id` để tham chiếu nhiều loại bản ghi nên không có khóa ngoại trực tiếp. `makeup_for_id` liên kết logic đến một dòng `session_students` khác, có chỉ mục duy nhất nhưng không khai báo khóa ngoại trong migration.

### Khóa và quy tắc dữ liệu quan trọng

| Bảng | Khóa / quy tắc |
| --- | --- |
| `rate_history` | Duy nhất `(student_id, effective_from)`; giá chốt được sao vào `session_students`. |
| `weekly_rules` | Duy nhất `(user_id, student_id, weekday, local_time, start_date)`; `end_date` là ngày cuối còn hiệu lực. |
| `sessions` | Duy nhất `(weekly_rule_id, recurrence_date)` cho buổi sinh từ lịch lặp; `deleted_at` là xóa mềm. |
| `session_students` | Duy nhất `(session_id, student_id)` và `makeup_for_id`; trạng thái `scheduled`, `completed`, `absent` hoặc `cancelled`. |
| `fee_adjustments` | Số tiền có dấu; `kind = manual` được cộng vào báo cáo, `kind = correction` giữ lịch sử sửa chốt. |
| `payments` | `kind = received` cộng tiền đã thu, `kind = refund` trừ tiền đã thu; giao dịch gắn học sinh và kỳ tháng. |

`planned_start_at` và `actual_start_at` là thời điểm ISO UTC; `start_date`, `end_date`, `paid_on` là ngày `YYYY-MM-DD`; `period_month` lưu ngày đầu tháng `YYYY-MM-01`. Tiền VND và số phút được lưu bằng `integer`. Tổng tháng được tính khi gọi API, không lưu thành một bảng tổng riêng.

**Điểm cần rà soát khi nghiệm thu:** PRD yêu cầu ghi lý do khi chốt giá riêng, nhưng API hiện nhận `overrideReason` tùy chọn. PRD ban đầu cũng không nhận tiền vượt phải thu, còn API hiện cho phép ghi khoản nhận lớn hơn số phải thu và báo cáo hiển thị phần cần đối soát. Tài liệu này mô tả hành vi của mã đang chạy; hai quy tắc đó cần được thống nhất trước khi coi là nghiệm thu đầy đủ.
