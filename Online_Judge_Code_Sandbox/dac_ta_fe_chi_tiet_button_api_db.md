
# Đặc tả chi tiết FE còn thiếu & Luồng Nút bấm → FE → BE API → Database

> **Phạm vi tài liệu:** Bổ sung phần thiết kế Frontend (FE) còn thiếu và ánh xạ chi tiết **Từng nút bấm → Xử lý FE → API Backend → Bảng Database** cho 8 luồng nghiệp vụ (Nhóm A & Nhóm B), đối chiếu với [phan_tich_nghiep_vu_online_code_judge_contest_engine_v2.md](./phan_tich_nghiep_vu_online_code_judge_contest_engine_v2.md).
>
> **Quy ước phân biệt:**
> - Các bảng/trường cốt lõi bám sát đặc tả v2 (`Contest`, `ContestProblem`, `ContestParticipant`, `Submission`, `SubmissionTestResult`, `SubmissionSubtaskResult`, `ContestScore`).
> - Các phần mở rộng Enterprise (`Tenant`, `Anti-Cheat`, `B2B Analytics`) được đánh dấu **[Mở rộng]** để phân biệt với phạm vi lõi v2.

---

## Trạng thái tích hợp trong repo

Mặc định frontend dùng màn hình demo và dữ liệu mock. Để bật màn hình gọi API, tạo `frontend/.env.local` và khởi động lại Next.js sau khi sửa cấu hình.

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_DEMO_MODE=false
```

Khởi động PostgreSQL và backend, áp dụng migration theo [hướng dẫn backend](backend/README.md), sau đó chạy `npm run dev` trong `backend` và `frontend` ở hai terminal. Nếu đổi origin frontend, cấu hình `CORS_ORIGINS` ở backend. Base URL FE chỉ gồm host và port vì lớp gọi API đã thêm `/api/v1`. Bỏ cấu hình `NEXT_PUBLIC_DEMO_MODE=false` để quay về demo.

| Luồng | Màn hình và kết nối đã triển khai |
| --- | --- |
| 1 · Tổ chức và xác thực | `/login` tải tổ chức, đăng ký và đăng nhập. Phiên lưu theo tab, gọi `/auth/me`, làm mới token khi gặp 401, đổi tenant và đăng xuất. |
| 2 · Ngân hàng và duyệt đề | `/problems`, `/setter`, `/review` dùng danh sách và chi tiết thật. Form nối tạo/sửa đề, thêm/xóa subtask, xem/thêm/sửa/xóa test, kiểm chuẩn, gửi duyệt, duyệt hoặc từ chối và công bố. API quản trị chi tiết kiểm tra đề thuộc tenant của tài khoản. |
| 3 · Chạy thử | IDE luyện tập nối `POST /judge/run` cho mẫu hoặc input nhập tay, hiển thị trạng thái, stdout và thông tin so khớp. |
| 4 · Nộp chính thức | IDE kỳ thi nối `POST /submissions` với `contestId` và đường đọc `GET /contests/:id/submissions/:submissionId`. Phản hồi hiện tại là `{ id, contestId, problemId, judgment }`. Nộp chính thức trong luyện tập và lịch sử toàn bộ bài nộp chưa có endpoint tương ứng. |
| 5 · Kỳ thi | `/contests` nối tạo/sửa nháp và bộ đề, lên lịch, đăng ký, vào thi, lấy đề theo mã A–Z, lấy BXH công khai/nội bộ, chốt kết quả và thử lại bài lỗi hệ thống cho TA. FE dùng giờ máy chủ khi hiển thị đếm ngược; BE quyết định hạn nộp và freeze. |
| 6–8 · Vận hành mở rộng | Bulk rejudge, proctoring, quét đạo văn, AI Tutor và hồ sơ/CSV vẫn thao tác được trong demo. Các tính năng này chưa có API nghiệp vụ để chuyển sang chế độ live. |

Các bảng từ phần dưới mô tả thiết kế nghiệp vụ. Khi tích hợp, đối chiếu đường dẫn, quyền và payload đã triển khai trong [API Luồng 5](backend/README.md#api-luồng-5--kỳ-thi).

---

## Phần 1: Tổng hợp những chỗ FE đang còn thiếu cần bổ sung

1. **Chế độ Multi-Tenant trên FE [Mở rộng]:**
   - Chưa có màn hình/bộ nhận diện Tenant (qua subdomain `org.domain.com` hoặc chọn Workspace sau khi đăng nhập) và gắn `X-Tenant-ID` / context vào mọi request.
2. **Tách rõ UI/UX giữa `Run Code` (Dry-Run) và `Submit` (Chấm chính thức):**
   - `Run Code` chỉ chạy sample/custom input, không lưu `Submission`, không tính penalty.
   - `Submit` khóa chống double-click, tạo `Submission` (`PENDING` → `PROCESSING` → `COMPLETED`/`FAILED`), cập nhật verdict realtime qua WebSocket (có polling fallback).
3. **Ẩn/Khóa dữ liệu nhạy cảm trên Client:**
   - Tuyệt đối không hiển thị Input/Expected Output của **Hidden Test Case** (chỉ hiện Pass/Fail, `ms`, `KB`).
   - **AI Tutor** phải tự động ẩn/khóa khi user đang ở trong **Contest Mode**.
4. **Hiển thị đầy đủ 2 chuẩn chấm điểm (`ACM-ICPC` vs `IOI/Olympiad`):**
   - **ACM-ICPC:** Bảng xếp hạng cần hiển thị `Solved Count`, `Penalty` và từng ô bài (`+` số lần sai + phút AC, `-` số lần sai).
   - **IOI/Olympiad:** Chi tiết bài nộp phải bóc tách theo từng **Subtask** (điểm đạt / điểm tối đa).
5. **Trạng thái `Scoreboard Freeze` (60 phút cuối) & Đồng bộ giờ Server:**
   - Đồng hồ đếm ngược phải tính theo `serverTimeOffset = serverNow - Date.now()`.
   - Khi vào 60 phút Freeze: Public Leaderboard hiện banner đóng băng, các ô nộp mới hiển thị `Pending / Chờ bế mạc`; Admin/Jury có toggle xem bảng nội bộ (không bị che).
6. **Cụm màn hình Vận hành Enterprise (Nhóm B):**
   - Giao diện sửa Test Case + **Bulk Re-judge** (có modal xác nhận & theo dõi tiến độ Queue).
   - Giao diện **Anti-Cheat** (cảnh báo rời tab/fullscreen khi thi + báo cáo đạo văn cho Admin) **[Mở rộng]**.
   - Giao diện **B2B Analytics / Hồ sơ năng lực ứng viên** **[Mở rộng]**.

---

## Phần 2: Chi tiết từng nút bấm (FE → BE API → Database) theo 8 Luồng

### LUỒNG 1: Nhận diện Tổ chức (Tenant), Xác thực & Phân quyền

**Chỗ FE cần có:** Trang `/login`, `/register`, `/select-tenant` (nếu user thuộc nhiều tổ chức), Guard phân quyền theo Route (`Learner/Contestant` vs `Admin/Instructor` vs `Reviewer`).

| Màn hình | Nút / Thao tác | FE xử lý & Điều hướng | BE API & Logic xử lý | Database (Bảng & Thao tác) |
| :--- | :--- | :--- | :--- | :--- |
| **Landing / Login** | Tự động nhận diện Tenant *(khi vào `org.domain.com`)* | Đọc `hostname`/slug từ URL → lưu `tenantSlug` vào store → hiển thị logo/tên tổ chức trên form Login. | `GET /api/tenants/resolve?slug={slug}`<br>Kiểm tra tổ chức tồn tại & trạng thái `ACTIVE`. | **Đọc:** `Tenant (id, slug, name, logo_url, status)` |
| **Login** | Nút **`Đăng nhập`** | Validate email/password → disable nút (loading) → nhận `accessToken`, `refreshToken`, `user`, `role` → lưu auth state → nếu `Admin/Instructor` chuyển `/admin/dashboard`, nếu `Learner/Contestant` chuyển `/problems`. | `POST /api/auth/login`<br>Verify password hash, kiểm tra user thuộc Tenant, sinh JWT Access Token + Refresh Token (lưu Redis). | **Đọc:** `User (id, email, password_hash, full_name)`, `TenantMember (tenant_id, user_id, role)` **[Mở rộng]** |
| **Register** | Nút **`Đăng ký`** | Validate email, mật khẩu, xác nhận mật khẩu → gọi API → hiện thông báo & chuyển `/login` hoặc tự đăng nhập. | `POST /api/auth/register`<br>Kiểm tra trùng email trong Tenant, hash password, gán role mặc định `LEARNER`. | **Ghi:** `User`, `TenantMember` **[Mở rộng]** |
| **Chọn Tổ chức** | Nút **`Vào Workspace`** *(nếu thuộc nhiều Tenant)* | Cập nhật `activeTenantId` → gắn header `X-Tenant-ID` cho toàn bộ Axios/Fetch instance → điều hướng về trang chính. | `POST /api/auth/switch-tenant`<br>Xác thực quyền thành viên, cấp token mới gắn `tenant_id`. | **Đọc:** `TenantMember` |
| **Header / Profile** | Nút **`Đăng xuất`** | Xóa token & state local → ngắt kết nối WebSocket → chuyển `/login`. | `POST /api/auth/logout`<br>Thu hồi Refresh Token trong Redis. | *(Redis session/token)* |

---

### LUỒNG 2: Soạn đề, Kiểm chuẩn & Công bố đề (Problem Authoring Flow)

**Chỗ FE cần có:** Trang `/admin/problems/new` và `/admin/problems/:id/edit` với Markdown + LaTeX Live Preview, trình quản lý Sample/Hidden Test Case, cấu hình Subtask (IOI), và nút chạy kiểm chuẩn bằng Reference Solution.

| Màn hình | Nút / Thao tác | FE xử lý & Điều hướng | BE API & Logic xử lý | Database (Bảng & Thao tác) |
| :--- | :--- | :--- | :--- | :--- |
| **Admin Problem List** | Nút **`+ Tạo bài mới`** | Điều hướng sang `/admin/problems/new` (trạng thái mặc định `DRAFT`). | *(Chưa gọi API hoặc tạo bản nháp)* | — |
| **Problem Editor** | Nút **`Lưu nháp`** | Validate tiêu đề, mô tả Markdown, `time_limit_ms`, `memory_limit_kb`, ngôn ngữ hỗ trợ → hiện toast `"Đã lưu nháp"`. | `POST /api/admin/problems` (tạo) hoặc `PUT /api/admin/problems/:id` (sửa)<br>Sanitize & lưu thông tin đề bài với `status = 'DRAFT'`. | **Ghi:** `Problem (id, tenant_id, title, description, input_format, output_format, constraints, time_limit_ms, memory_limit_kb, allowed_languages, scoring_mode, status, created_by)` |
| **Tab Test Cases** | Nút **`+ Thêm Sample / Hidden Test`** hoặc **`Upload Zip`** | Cho phép chọn `is_sample = true/false`, nhập `input`, `expected_output` (hoặc upload file `.zip` cặp `.in`/`.out`), gắn `subtask_id` nếu là bài IOI. | `POST /api/admin/problems/:id/test-cases`<br>Parse & validate định dạng test, lưu input/output (hoặc đẩy Object Storage nếu file lớn). | **Ghi:** `TestCase (id, problem_id, subtask_id, is_sample, input_data, expected_output, order_index)` |
| **Tab Subtask (IOI)** | Nút **`+ Thêm Subtask`** | Nhập tên Subtask, điều kiện (`N <= 100`), điểm (`score = 30`) → validate tổng điểm các Subtask = 100 (hoặc `max_score`). | `POST /api/admin/problems/:id/subtasks`<br>Lưu cấu hình nhóm test và trọng số điểm. | **Ghi:** `Subtask (id, problem_id, name, constraints_note, max_score, order_index)` |
| **Tab Kiểm chuẩn** | Nút **`Chạy kiểm chuẩn (Verify Solution)`** | Nhập/chọn `reference_solution` + ngôn ngữ → disable nút → lắng nghe WebSocket kết quả chạy thử toàn bộ test case để chứng minh đề & test không lỗi. | `POST /api/admin/problems/:id/verify-solution`<br>Lưu `reference_solution` và đẩy job vào Redis/BullMQ cho Judge Worker chạy qua toàn bộ test case trong Docker Sandbox. | **Cập nhật:** `Problem (reference_solution, reference_language, is_verified)` |
| **Problem Editor** | Nút **`Công bố đề (Publish)`** | Kiểm tra đã có ít nhất 1 Sample & 1 Hidden test (và đã verify nếu bật bắt buộc) → hiện popup xác nhận → đổi badge sang `PUBLISHED`. | `PATCH /api/admin/problems/:id/publish`<br>Kiểm tra điều kiện hợp lệ, đổi `status = 'PUBLISHED'`. | **Cập nhật:** `Problem (status = 'PUBLISHED', updated_at)` |

---

### LUỒNG 3: Chạy thử mã nguồn — Run Code (Dry-Run Flow)

**Chỗ FE cần có:** Console Panel dưới Monaco Editor gồm Tab `Sample / Custom Input` và Tab `Output`.

| Màn hình | Nút / Thao tác | FE xử lý & Điều hướng | BE API & Logic xử lý | Database (Bảng & Thao tác) |
| :--- | :--- | :--- | :--- | :--- |
| **Coding IDE** | Chọn **`Ngôn ngữ`** | Cập nhật `language` → đổi syntax Monaco Editor → nạp code draft từ `localStorage` hoặc template mặc định. | *(Xử lý thuần FE)* | — |
| **Coding IDE** | Nút **`Reset Code`** | Hiện popup xác nhận → xóa draft trong `localStorage` → khôi phục template mặc định. | *(Xử lý thuần FE)* | — |
| **Coding IDE** | Nút **`Run Code`** *(hoặc `Ctrl + Enter`)* | 1. Disable nút `Run Code`, hiện spinner.<br>2. Lấy `source_code`, `language`, và `custom_input` (hoặc sample đang chọn).<br>3. Chuyển Console sang tab **Result**.<br>4. Nhận stdout/stderr, `time_ms`, `memory_kb` và so sánh trực quan với `expected_output` (nếu chạy sample). | `POST /api/judge/run`<br>Không lưu `Submission`. Đẩy tác vụ ưu tiên ngắn vào Docker Sandbox (hoặc worker pool dry-run) với `--network=none`, `--read-only`, timeout ngắn → trả trực tiếp stdout/stderr/exit code. | **Không ghi `Submission`** *(chỉ đọc `Problem` để lấy `time_limit_ms`, `memory_limit_kb` và sample nếu cần)* |

---

### LUỒNG 4: Nộp bài chính thức & Chấm trong Docker Sandbox — Submit & Judge

**Chỗ FE cần có:** Nút `Submit` chống bấm đúp, hiển thị tiến trình `PENDING` → `PROCESSING` → Verdict realtime qua WebSocket (kèm fallback polling), trang chi tiết Submission.

| Màn hình | Nút / Thao tác | FE xử lý & Điều hướng | BE API & Logic xử lý | Database (Bảng & Thao tác) |
| :--- | :--- | :--- | :--- | :--- |
| **Coding IDE** | Nút **`Submit`** *(hoặc `Ctrl + Shift + Enter`)* | 1. Validate code không rỗng; disable nút `Submit`.<br>2. Gửi request → nhận `submission_id` và `status = 'PENDING'`.<br>3. Hiện badge `PENDING` / `PROCESSING` trên Console.<br>4. Subscribe WebSocket room `submission:{id}` (nếu WS mất kết nối sau 3s, tự bật polling `GET /api/submissions/:id`).<br>5. Nhận event kết quả → cập nhật Verdict (`AC/WA/TLE/MLE/RE/CE`), `execution_time_ms`, `memory_used_kb`, và danh sách test/subtask (chỉ hiện Pass/Fail cho hidden test).<br>6. Enable lại nút `Submit`. | `POST /api/submissions`<br>1. Xác thực user, kiểm tra rate-limit & `Problem`.<br>2. Tạo bản ghi `Submission` với `status = 'PENDING'`.<br>3. Đẩy `submission_id` vào **Redis / BullMQ**.<br>4. **Judge Worker** lấy job → tạo **Docker Sandbox** (`--memory=128m`, `--pids-limit=32`, `--network=none`, `--read-only`) → compile & chạy từng test.<br>5. **Judge Engine** tổng hợp Verdict → cập nhật DB → bắn **WebSocket** về FE. | **Ghi mới:** `Submission (id, user_id, problem_id, contest_id, language, source_code, status, verdict, execution_time_ms, memory_used_kb, created_at, judged_at)`<br>**Ghi mới:** `SubmissionTestResult` / `SubmissionSubtaskResult` |
| **Tab Lịch sử nộp / Trang Submissions** | Click vào một **`Submission`** | Mở Drawer/Trang `/submissions/:id` → hiển thị source code (Monaco Read-only), thông số chạy, chi tiết lỗi `CE` hoặc kết quả từng test/subtask. | `GET /api/submissions/:id`<br>Kiểm tra quyền xem (chủ sở hữu hoặc Admin); lọc bỏ `input_data`/`expected_output` của hidden test trước khi trả về. | **Đọc:** `Submission`, `SubmissionTestResult`, `SubmissionSubtaskResult` |
| **Submission Detail** | Nút **`Mở lại trong Editor`** | Đổ `source_code` và `language` của submission đó vào Monaco Editor của bài tương ứng. | *(Xử lý thuần FE)* | — |

---

### LUỒNG 5: Tổ chức Kỳ thi, Tính điểm, Đóng băng & Công bố (Contest Engine Flow)

**Chỗ FE cần có:** Trang `/admin/contests` (Builder `DRAFT` → `SCHEDULED`), `/contests` (Lobby), `/contests/:id` (Contest Workspace với đồng hồ server-sync), `/contests/:id/leaderboard` (ACM/IOI + Freeze banner).

| Màn hình | Nút / Thao tác | FE xử lý & Điều hướng | BE API & Logic xử lý | Database (Bảng & Thao tác) |
| :--- | :--- | :--- | :--- | :--- |
| **Admin Contest Builder** | Nút **`Lưu nháp (DRAFT)`** | Nhập tên, mô tả, thời gian `start_at`, `end_at`, chọn `scoring_type` (`ACM_ICPC` hoặc `IOI`), `freeze_duration_minutes` (mặc định 60), `penalty_per_wrong_submission` (mặc định 20). | `POST /api/admin/contests` hoặc `PUT /api/admin/contests/:id`<br>Lưu cấu hình ở trạng thái `DRAFT`. | **Ghi:** `Contest (id, tenant_id, title, description, status='DRAFT', start_at, end_at, scoring_type, freeze_duration_minutes, penalty_per_wrong_submission, created_by)` |
| **Admin Contest Builder** | Nút **`Thêm bài vào kỳ thi`** | Chọn Problem đã `PUBLISHED`, gán `problem_code` (`A`, `B`, `C`), `display_order`, `max_score` (nếu IOI). | `POST /api/admin/contests/:id/problems`<br>Nếu `IOI`, kiểm tra Problem đã có Subtask chưa. | **Ghi:** `ContestProblem (contest_id, problem_id, problem_code, display_order, max_score)` |
| **Admin Contest Builder** | Nút **`Lên lịch (Schedule)`** | Validate đã có ít nhất 1 bài & `start_at < end_at` → hiện popup xác nhận → đổi trạng thái sang `SCHEDULED`. | `POST /api/admin/contests/:id/schedule`<br>Chuyển `status = 'SCHEDULED'`, đăng ký scheduler tự động chuyển `RUNNING` khi đến `start_at`. | **Cập nhật:** `Contest (status = 'SCHEDULED')` |
| **Contest Lobby** | Nút **`Đăng ký / Tham gia`** | Gọi API đăng ký → đổi nút thành `"Đã đăng ký"` + hiện đếm ngược đến `start_at`. | `POST /api/contests/:id/register`<br>Kiểm tra quyền & điều kiện tham gia, ghi nhận thí sinh. | **Ghi:** `ContestParticipant (contest_id, user_id, registered_at, participation_status)` |
| **Contest Lobby** | Nút **`Vào thi`** *(khi `RUNNING`)* | Gọi API vào phòng thi → nhận `serverTime` để tính `serverTimeOffset` → chuyển `/contests/:id`. | `GET /api/contests/:id/enter`<br>Kiểm tra `status == 'RUNNING'` và quyền thí sinh; trả danh sách bài + `server_time`. | **Đọc/Cập nhật:** `Contest`, `ContestProblem`, `ContestParticipant (started_at)` |
| **Contest Workspace** | Thanh bài **`A, B, C...`** | Chuyển `activeProblemId` ngay trong workspace, giữ nguyên đồng hồ đếm ngược chung; ẩn hoàn toàn nút **AI Tutor**. | `GET /api/contests/:id/problems/:code` | **Đọc:** `ContestProblem`, `Problem` |
| **Contest Workspace** | Nút **`Submit`** *(trong lúc thi)* | Gửi kèm `contest_id`. Khi hết giờ (`now + offset >= end_at`), tự động khóa nút `Submit`. | `POST /api/submissions` (có `contest_id`)<br>Judge Engine chấm xong → **Contest Engine** nhận verdict → tính `ContestScore` (ACM penalty hoặc IOI max subtask) → cập nhật Leaderboard (che public nếu đang Freeze). | **Ghi/Cập nhật:** `Submission`, `ContestScore (contest_id, user_id, solved_count, penalty_time, total_score, last_calculated_at)` |
| **Leaderboard** | Xem **`Bảng xếp hạng`** | • **ACM:** Rank, Tên, Solved, Penalty, cột `A, B, C...`<br>• **IOI:** Rank, Tên, Total Score, điểm từng bài.<br>• **Khi Freeze:** Hiện banner *"Đang đóng băng 60 phút cuối"*, bài nộp mới hiện `Pending`.<br>• **Admin:** Có nút toggle `"Xem bảng nội bộ"`. | `GET /api/contests/:id/leaderboard`<br>Kiểm tra thời gian Freeze (`end_at - freeze_duration_minutes`): nếu là thí sinh, trả snapshot/dữ liệu đã che; nếu là Admin xem nội bộ, trả dữ liệu thật. | **Đọc:** `ContestScore`, `Contest`, `Submission` |
| **Admin Contest Panel** | Nút **`Chốt & Công bố kết quả`** | Kiểm tra không còn submission tồn đọng trong Queue → xác nhận → gỡ Freeze trên giao diện công khai. | `POST /api/admin/contests/:id/finalize`<br>Hoàn tất tính điểm, gỡ trạng thái Freeze, chuyển `status = 'FINISHED'`. | **Cập nhật:** `Contest (status = 'FINISHED', ended_at, finalized_at)` |

---

### LUỒNG 6: Sửa Test Case lỗi & Tái chấm hàng loạt (Bulk Re-judge Flow)

**Chỗ FE cần có:** Trong Admin Panel của Problem/Contest, cần có nút `Rejudge` (theo bài hoặc cả kỳ thi), hộp thoại cảnh báo tác động thứ hạng, và thanh theo dõi tiến độ Queue.

| Màn hình | Nút / Thao tác | FE xử lý & Điều hướng | BE API & Logic xử lý | Database (Bảng & Thao tác) |
| :--- | :--- | :--- | :--- | :--- |
| **Admin Test Case** | Nút **`Cập nhật Test Case`** | Sửa `input_data` / `expected_output` của test bị lỗi → hiện cảnh báo `"Dữ liệu test đã đổi, hãy chạy Bulk Re-judge để đồng bộ điểm"`. | `PUT /api/admin/test-cases/:testId`<br>Cập nhật test case và ghi nhận thay đổi. | **Cập nhật:** `TestCase`<br>**Ghi:** `AuditLog` |
| **Admin Problem / Contest** | Nút **`Tái chấm hàng loạt (Bulk Re-judge)`** | 1. Mở Modal xác nhận (chọn phạm vi: tất cả bài nộp của Problem hoặc của Contest; cảnh báo có thể đổi Leaderboard).<br>2. Gửi request → nhận `batch_id` & tổng số submission cần chấm lại.<br>3. Hiển thị Progress Bar (`đã chấm / tổng số`) cập nhật qua WebSocket/Polling. | `POST /api/admin/contests/:id/rejudge` *(hoặc `/problems/:id/rejudge`)*<br>1. Reset trạng thái các `Submission` hợp lệ về `PENDING`.<br>2. Đẩy hàng loạt job vào **Redis/BullMQ** (ưu tiên thấp hơn hoặc tách queue để không nghẽn bài nộp mới).<br>3. Worker chấm xong → **Contest Engine** tính lại `ContestScore` & Leaderboard. | **Cập nhật:** `Submission (status, verdict, judged_at)`, `ContestScore`<br>**Ghi:** `AuditLog (actor_id, action='BULK_REJUDGE', target_id, created_at)` |

---

### LUỒNG 7: Giám sát phòng thi & Quét đạo văn mã nguồn (Anti-Cheat Flow) **[Mở rộng]**

**Chỗ FE cần có:**
- **Phía Thí sinh (Contest Workspace):** Listener bắt sự kiện `visibilitychange` (chuyển tab), `blur` (mất focus cửa sổ), `fullscreenchange` (thoát toàn màn hình), paste code lượng lớn → hiện cảnh báo nhẹ cho thí sinh và âm thầm gửi log về BE.
- **Phía Admin:** Tab `Giám sát phòng thi` (realtime log vi phạm) và Tab `Quét đạo văn (Plagiarism)` (chạy so sánh cặp bài nộp giống nhau).

| Màn hình | Nút / Thao tác | FE xử lý & Điều hướng | BE API & Logic xử lý | Database (Bảng & Thao tác) |
| :--- | :--- | :--- | :--- | :--- |
| **Contest Workspace (Thí sinh)** | *(Tự động khi rời tab / thoát fullscreen / paste bất thường)* | Ghi nhận timestamp & loại sự kiện → gửi ngầm về BE (debounce/batch để tránh spam) → hiện toast cảnh báo thí sinh. | `POST /api/contests/:id/proctor-events`<br>Lưu sự kiện giám sát gắn với thí sinh & kỳ thi. | **Ghi:** `ProctorLog (id, contest_id, user_id, event_type, metadata, created_at)` **[Mở rộng]** |
| **Admin Monitor** | Tab **`Giám sát phòng thi`** | Hiển thị danh sách thí sinh có số lần vi phạm cao, lọc theo loại sự kiện, cập nhật realtime qua WebSocket. | `GET /api/admin/contests/:id/proctor-logs` | **Đọc:** `ProctorLog`, `User` **[Mở rộng]** |
| **Admin Plagiarism** | Nút **`Quét đạo văn (Run Plagiarism Check)`** | Chọn Problem (hoặc toàn Contest) + ngưỡng tương đồng (ví dụ `>= 80%`) → disable nút, hiện trạng thái đang quét. | `POST /api/admin/contests/:id/plagiarism-scan`<br>Đẩy job phân tích AST / token similarity (kiểu MOSS/JPlag) trên các `Submission` đạt `AC` của kỳ thi. | **Đọc:** `Submission (source_code)`<br>**Ghi:** `PlagiarismReport (id, contest_id, problem_id, submission_a_id, submission_b_id, similarity_percent, matched_blocks)` **[Mở rộng]** |
| **Admin Plagiarism** | Click **`Xem so sánh Side-by-Side`** | Mở Modal chia 2 khung Monaco Editor (trái: Thí sinh A, phải: Thí sinh B) và highlight các đoạn code giống nhau. | `GET /api/admin/plagiarism/:reportId` | **Đọc:** `PlagiarismReport`, `Submission` **[Mở rộng]** |

---

### LUỒNG 8: Hỗ trợ AI Tutor & Hồ sơ Năng lực Ứng viên (AI & B2B Analytics Flow)

**Chỗ FE cần có:**
- **AI Tutor Drawer** (chỉ mở trong **Practice Mode**, ẩn trong Contest Mode) cho phép hỏi giải thích lỗi hoặc xin gợi ý thuật toán.
- **Dashboard Tiến độ & Hồ sơ Năng lực (Candidate Profile / B2B Analytics)** **[Mở rộng]** hiển thị biểu đồ kỹ năng, tỷ lệ AC theo chủ đề, lịch sử Contest, và nút xuất báo cáo.

| Màn hình | Nút / Thao tác | FE xử lý & Điều hướng | BE API & Logic xử lý | Database (Bảng & Thao tác) |
| :--- | :--- | :--- | :--- | :--- |
| **Coding IDE (Practice)** | Nút **`Giải thích lỗi` / `Gợi ý thuật toán`** | *(Khóa/ẩn nếu `contest_id != null`)*<br>Gửi `problem_id`, `source_code`, `language`, `verdict`/error log mới nhất → hiện skeleton loading → render câu trả lời Markdown/code của AI trong Drawer. | `POST /api/ai-tutor/assist`<br>Kiểm tra không ở trong Contest đang thi; gọi LLM API với system prompt chỉ gợi ý/giải thích (không giải hộ full code), có rate-limit theo user/ngày. | **Ghi:** `AITutorLog (id, user_id, problem_id, prompt_type, response, created_at)` **[Mở rộng]** |
| **Learner Profile** | Mở trang **`Tiến độ học tập`** | Hiển thị biểu đồ số bài đã giải theo độ khó (`Easy/Medium/Hard`), theo Tag thuật toán, chuỗi ngày luyện tập (streak) và lịch sử bài nộp. | `GET /api/analytics/my-progress`<br>Tổng hợp từ `Submission` và `Problem`. | **Đọc:** `Submission`, `Problem`, `ContestScore` |
| **Admin / Recruiter B2B** | Mở **`Hồ sơ Năng lực Ứng viên`** **[Mở rộng]** | Xem bảng tổng hợp ứng viên theo điểm Contest, tốc độ giải (`execution_time`), số lần thử trước khi AC, điểm mạnh/yếu theo từng nhóm thuật toán, cảnh báo Anti-Cheat. | `GET /api/admin/analytics/candidates/:userId` | **Đọc:** `User`, `Submission`, `ContestScore`, `ProctorLog`, `PlagiarismReport` |
| **Admin / Recruiter B2B** | Nút **`Xuất báo cáo (Export CSV/PDF)`** **[Mở rộng]** | Tải file báo cáo kết quả kỳ thi hoặc hồ sơ năng lực ứng viên về máy. | `GET /api/admin/analytics/export?contestId=...&format=csv` | **Đọc:** `ContestScore`, `Submission`, `User` |
