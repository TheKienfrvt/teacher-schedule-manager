# Tổ chức lại Bông theo ba lớp

Ngày: 06/12/2026. Nguồn yêu cầu: người dùng yêu cầu đọc `D:\Prompt\3lop.md`, sửa trực tiếp toàn bộ cấu trúc trong `D:\Bong`, tự thực hiện, chưa push Git.

Yêu cầu bổ sung cùng ngày: dọn các thư mục cũ và đổi tên `presentation/`. Dùng tên `site/src/web/` cho lớp giao diện; đây chỉ là đổi tên đường dẫn, không đổi vai trò kiến trúc. Yêu cầu dọn mới thay thế quy định giữ các thư mục cũ ở bản thiết kế ban đầu. Trước khi xóa, lưu mã nháp và toàn bộ trạng thái local cần giữ trong bản ZIP loại khỏi Git, kiểm SHA-256.

## Phạm vi và quyết định

Áp dụng nguyên tắc kiến trúc tại mục 6 của tài liệu vào ứng dụng Bông hiện có. Tài liệu đính kèm là mẫu đặc tả, không phải yêu cầu thay Bông thành website hoạt động bài học. Giữ Next.js/Vinext, React, TypeScript, đăng nhập ChatGPT, D1, schema và migrations hiện có. Không thêm Laravel/MySQL, cổng học sinh, nội dung bài học hoặc dữ liệu thật.

Hai cách đã cân nhắc: chỉ di chuyển thư mục (ít thay đổi nhưng SQL vẫn lẫn nghiệp vụ); hoặc di chuyển đồng thời tách controller → service → repository (đáp ứng ranh giới ba lớp). Chọn cách thứ hai bằng quyết định kỹ thuật của người thực hiện theo ủy quyền tự thực hiện. Không chuyển công nghệ vì không cần cho việc tái cấu trúc.

## Cấu trúc

```text
site/
  app/                         Next.js entrypoints, HTTP adapter
  src/
    web/                       Presentation: React screens, components, styles, HTTP gateways, export
    business/
      contracts/               DTO/gateway/repository contracts
      domain/                  Pure money, time, reporting rules
      services/                Use cases; no SQL, D1, env or HTTP
    data-access/
      d1/                      Parameterized SQL, batch persistence, schema
    composition/               Wire D1 adapter and business service
  tests/
    unit/                      Pure rules and export regression tests
    integration/               Service + repository + isolated SQLite
    architecture/              Enforce allowed import directions
  drizzle/                     Existing immutable migrations
  scripts/                     Existing runtime and smoke tooling
```

Next.js `app`, Sites worker/config, vendored UI support and assets keep framework-compatible paths. Actual Bông components and styles move into presentation. Business owns shared contracts; presentation and data access can import business, business cannot import either of them. Controller authenticates, parses the request, calls the composed service, translates errors. Only data access contains application SQL. Service decides transitions, pricing, monthly boundaries and grouping, then batches related writes and audits atomically through repository contracts.

## Compatibility and acceptance

- Keep POST `/api/bong`, action names, payloads, responses, error statuses and Vietnamese UI unchanged.
- Keep per-user SQL filters, safe integer VND rounding, historical rates, manual vs correction adjustments, group attendance, recurrence deduplication and audit batch boundaries.
- Preserve existing two untracked November 23 planning files; edit current checkout, no staging, commit, push, publication or production data writes.
- Keep historical planning documents as historical evidence. Update current README, SITE, architecture guide and active developer pointers.
- Follow-up cleanup: remove obsolete root `web/`, `supabase/`, `.sites/`, root dependencies/cache and temporary QA after verified archival. Preserve current `site/node_modules`, `site/.wrangler`, `.git`, `.codex`, source and user documents.
- Verify old regression tests, new service/repository integrations, import boundaries, TypeScript, lint and production build. Run local HTTP/browser smoke if the installed environment permits, and report actual limitations.

## Risks

Moved imports and test resource paths can break at runtime even when source compiles. Integration tests use real SQLite migrations behind a small D1-compatible test transport; they do not prove deployed D1 concurrency. Live account separation and physical mobile testing remain separate from local refactoring verification.
