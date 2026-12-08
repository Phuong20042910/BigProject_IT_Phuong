# Backend Online Judge (Flows 1, 2, 3)

NestJS + TypeScript + PostgreSQL + Prisma + Docker Sandbox Runner.

## Phạm vi đã triển khai

### Luồng 1 — Tenant, Xác thực & Phân quyền (Multi-Tenant RBAC)
- `GET /api/v1/tenants/resolve?slug=<slug>` — Nhận diện tổ chức đang hoạt động
- `GET /api/v1/tenants` — Danh sách tổ chức
- `POST /api/v1/auth/register` — Đăng ký tài khoản (mặc định vai trò `CT`)
- `POST /api/v1/auth/login` — Đăng nhập, trả JWT Access Token + Refresh Token + danh sách membership
- `POST /api/v1/auth/refresh` — Xoay vòng Refresh Token
- `POST /api/v1/auth/switch-tenant` — Chuyển workspace tổ chức (cấp token mới theo role của tenant đích)
- `POST /api/v1/auth/logout` — Thu hồi Refresh Token
- `GET /api/v1/auth/me` — Thông tin người dùng hiện tại & vai trò

### Luồng 2 — Soạn đề, Subtask, Test Case, Kiểm chuẩn & Duyệt/Công bố
- **Công khai / Học viên:**
  - `GET /api/v1/problems` — Danh sách đề `PUBLISHED` (lọc `search`, `difficulty`, `tag`, `scoringType`)
  - `GET /api/v1/problems/:id` — Chi tiết đề `PUBLISHED` + `SAMPLE` test + `subtasks` + `hiddenTestCount` (không lộ hidden test)
- **Quản trị / Ra đề / Hội đồng duyệt (`/api/v1/admin/problems` — yêu cầu Bearer JWT đúng role hoặc `x-admin-api-key`):**
  - `GET /api/v1/admin/problems` — Danh sách tất cả đề trong tenant
  - `POST /api/v1/admin/problems` — Tạo bản nháp đề (`DRAFT`) kèm `samples` và `subtasks`
  - `GET /api/v1/admin/problems/:id` — Xem toàn bộ đề nháp (kèm test ẩn & lời giải chuẩn)
  - `PUT / PATCH /api/v1/admin/problems/:id` — Cập nhật đề (`DRAFT` / `REJECTED`)
  - `POST /api/v1/admin/problems/:id/subtasks` & `DELETE /api/v1/admin/problems/:id/subtasks/:subtaskId` — Quản lý Subtask (IOI)
  - `POST / GET /api/v1/admin/problems/:id/test-cases`, `PUT / DELETE /api/v1/admin/problems/:id/test-cases/:testCaseId` — Quản lý Sample & Hidden test case
  - `POST /api/v1/admin/problems/:id/verify-solution` — Chạy lời giải chuẩn qua Sandbox trên toàn bộ test case để đánh dấu `isVerified`
  - `POST /api/v1/admin/problems/:id/submit-review` — Chuyển `DRAFT`/`REJECTED` → `IN_REVIEW`
  - `POST /api/v1/admin/problems/:id/review` — Hội đồng (`PR`/`TA`/`SA`) duyệt (`APPROVE` → `APPROVED`) hoặc trả lại (`REJECT` → `REJECTED`)
  - `PATCH / POST /api/v1/admin/problems/:id/publish` — Công bố đề (`PUBLISHED`)

### Luồng 3 — Chạy thử mã nguồn (`Run Code` / Dry-Run)
- `POST /api/v1/judge/run` — Thực thi code với sample hoặc `customInput` trong Docker Sandbox cô lập (`--network=none`, `--read-only`, `--cap-drop=ALL`, `--memory`, `--cpus=1`, `--pids-limit=32`, `--user 1000:1000`, timeout). Không tạo `Submission`, không tính penalty, có rate-limit.

## Chạy local

1. Khởi chạy PostgreSQL (và Redis) từ thư mục `Online_Judge_Code_Sandbox/`:
   ```powershell
   docker compose up -d
   ```
2. Sao chép `.env.example` thành `.env` trong `backend/`.
3. Tạo schema & seed dữ liệu mẫu:
   ```powershell
   cd backend
   npm install
   npx prisma generate
   npx prisma migrate dev --name flows_1_2_3
   npm run db:seed
   npm run dev
   ```
4. Tài khoản demo sau khi seed (mật khẩu chung: `Password123!`):
   - `student@hust.edu.vn` (`CT`)
   - `setter@hust.edu.vn` (`PS`, `CT`)
   - `proctor@hust.edu.vn` (`PR`)
   - `admin@hust.edu.vn` (`TA`, `PS`, `PR`)
   - `root@codejudge.io` (`SA`)
