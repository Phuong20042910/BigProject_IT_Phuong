# Backend Online Judge (Flows 1, 2, 3)

NestJS + TypeScript + PostgreSQL + Prisma + Docker Sandbox Runner.

## Thiết kế schema cho Luồng 5–8

Schema Prisma có thêm **17 model**, dùng lại `Tenant`, `User`, `Problem`, `Subtask` và `TestCase` hiện có.

| Luồng | Số bảng mới | Model |
| --- | ---: | --- |
| 5 · Kỳ thi và tính điểm | 7 | `Contest`, `ContestProblem`, `ContestParticipant`, `Submission`, `SubmissionJudgment`, `ContestScore`, `ContestSnapshot` |
| 6 · Tái chấm | 3 | `ProblemTestRevision`, `RejudgeBatch`, `RejudgeItem` |
| 7 · Giám sát và đạo văn | 4 | `ProctorEvent`, `ProctorAction`, `PlagiarismScan`, `PlagiarismMatch` |
| 8 · AI và năng lực | 3 | `AiTutorInteraction`, `CodePlayback`, `CandidateAssessment` |

Khi triển khai service, dùng lịch thi và quyền theo tenant để kiểm tra bài thuộc kỳ thi và người nộp đã đăng ký. Chấm lại tạo lượt `SubmissionJudgment` mới theo phiên bản test/checker. Tạo snapshot khi freeze và khi công bố để API công khai có thể phục vụ bảng điểm đúng thời điểm.

Mỗi batch có khóa chống trùng theo tenant và người tạo. Mỗi item chỉ xuất hiện một lần trong batch. Service cần kiểm tra phạm vi batch, sắp thứ tự hai ID trước khi lưu cặp tương đồng và ghi điểm/rank mới trong lần chốt kết quả. Thiết kế hiện tại giữ lý do tái chấm và thao tác giám thị ngay trên bản ghi nghiệp vụ.

Migration tạo baseline cho schema cũ và hiện thực hóa các bảng đã khai báo trong schema Prisma. Backend triển khai nghiệp vụ Luồng 5. Các bảng Luồng 6–8 chuẩn bị cấu trúc dữ liệu cho giai đoạn sau. FE dùng mock trong trình duyệt.

## Migration Database

- Database mới chạy `npm exec -- prisma migrate deploy`, sau đó `npm run prisma:generate`. Cấu hình `DATABASE_URL` qua môi trường hoặc file `.env`.
- Database đã có bảng do `db push` cần đối chiếu cấu trúc với các file SQL trước. Nếu các bảng cũ khớp hoàn toàn baseline và chưa có nhóm bảng kỳ thi, đánh dấu baseline bằng `npm exec -- prisma migrate resolve --applied 20261211000100_baseline`, sau đó chạy `migrate deploy`.
- Với database đã có nhóm bảng kỳ thi, kiểm tra schema thực tế và lịch sử migration trước khi áp dụng. Các lệnh trên dành cho database có cấu trúc tương ứng với trạng thái được mô tả.

## API Luồng 5 · Kỳ thi

Các route dưới đây có prefix `/api/v1`. Dùng Bearer token có tenant hiện hành. PS quản lý bản nháp do mình tạo, TA quản lý kỳ thi trong tenant, CT đăng ký và PR có thể xem BXH nội bộ trong tenant.

| Method | Route | Hành vi |
| --- | --- | --- |
| POST | `/admin/contests` | Tạo `DRAFT`. Body có `title`, `startsAt`, `endsAt`, `scoringType` và tùy chọn `description`, `problemIds`, `freezeMinutes`, `wrongPenaltyMinutes`, `proctoring`, `codePlayback`. Thời gian ISO 8601 kèm múi giờ. |
| PUT | `/admin/contests/:id` | Sửa lịch và cấu hình khi còn nháp. Giữ danh sách bài nếu bỏ qua `problemIds`. |
| PUT | `/admin/contests/:id/problems` | Thay danh sách `{ "problemIds": [...] }` và cấp mã A–Z theo thứ tự. Chấp nhận đề đã công bố, thuộc tenant hoặc công khai toàn hệ thống. |
| POST | `/admin/contests/:id/schedule` | Lên lịch kỳ nháp có đề hợp lệ và giờ mở trong tương lai. |
| GET | `/contests`, `/contests/:id` | Xem danh sách và chi tiết trong tenant. Kỳ nháp chỉ hiện cho người có quyền quản lý. |
| POST | `/contests/:id/register` | Đăng ký trước giờ mở. Gọi lại trả lượt đăng ký hiện có. |
| GET | `/contests/:id/enter` | Vào thi sau khi đăng ký, ghi thời điểm vào lần đầu và trả `serverTime`. |
| GET | `/contests/:id/problems/:code` | Xem đề và test mẫu của kỳ đang mở. |
| POST | `/submissions` | Nộp bằng `contestId`, `problemId`, `language`, `sourceCode`. Chấm đồng bộ qua Docker và trả verdict, điểm subtask, thời gian/bộ nhớ. Test ẩn và đầu ra từ test ẩn giữ nội bộ. |
| GET | `/contests/:id/submissions/:submissionId` | Xem trạng thái chấm mới nhất của bài nộp thuộc tài khoản hiện tại. |
| GET | `/contests/:id/leaderboard?internal=true` | BXH công khai mặc định. Người có quyền xem nội bộ có thể bật `internal` để xem điểm mới nhất trong thời gian freeze. |
| POST | `/admin/contests/:id/submissions/:submissionId/retry` | TA thử chấm lại một bài lỗi hệ thống hoặc một lượt bị gián đoạn quá 30 phút. |
| POST | `/admin/contests/:id/finalize` | TA công bố sau giờ kết thúc khi mọi lượt nộp có kết quả hợp lệ. Lưu bảng điểm và snapshot chính thức trong cùng transaction. Gọi lại trả trạng thái đã công bố. |

Trạng thái `RUNNING`, `FROZEN` và `ENDED` được xác định theo giờ máy chủ lúc gọi API. Trong freeze, thí sinh vẫn nộp đến `endsAt`; bảng công khai dùng snapshot từ các lượt nộp và verdict đã có tại mốc freeze. ACM tính số bài AC và thời gian phạt từ lần AC đầu, bỏ CE khỏi số lần sai. IOI cộng điểm tốt nhất của từng subtask qua các lượt nộp. Chấm chính thức yêu cầu `SANDBOX_MODE=docker`. Bản này xử lý chấm đồng bộ, mỗi thí sinh có tối đa một lượt chưa có verdict trong kỳ và TA có đường khôi phục lỗi hệ thống.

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
