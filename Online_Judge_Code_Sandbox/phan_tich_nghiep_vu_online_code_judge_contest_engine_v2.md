# Phân tích nghiệp vụ hệ thống Online Code Judge & Contest Engine

> **Mục đích:** Tổng hợp nghiệp vụ, vai trò, luồng xử lý, quy tắc chấm
> điểm, bảo mật và hạ tầng của nền tảng luyện lập trình và tổ chức thi
> lập trình.
>
> **Lưu ý về phạm vi nguồn:** Tài liệu Markdown gốc
> `PHÂN TÍCH CHI TIẾT ĐỀ TÀI 07: ONLINE CODE JUDGE & DOCKER SANDBOX` mô
> tả nền tảng luyện lập trình, Monaco Editor, Judge Engine, Docker
> Sandbox, AI Tutor và các biện pháp bảo mật. Phần **Contest Engine**
> (ACM-ICPC, IOI/Olympiad, Scoreboard Freeze và vòng đời kỳ thi) được
> tổng hợp từ ảnh mục 5.2 do người dùng cung cấp. Những phần ghi là **đề
> xuất/mở rộng** là phân tích thiết kế bổ sung, không mặc định đã được
> đặc tả đầy đủ trong tài liệu gốc.

------------------------------------------------------------------------

## 1. Tổng quan bài toán

Hệ thống là nền tảng hỗ trợ:

1.  **Luyện tập lập trình trực tuyến (Practice Mode):** Người học xem
    đề, viết code, chạy thử, nộp bài và nhận kết quả chấm tự động.
2.  **Tổ chức cuộc thi lập trình (Contest Mode):** Giảng viên/người tổ
    chức tạo kỳ thi, chọn bài, thiết lập thời gian và quy tắc tính điểm;
    thí sinh tham gia, nộp bài và được xếp hạng.
3.  **Hỗ trợ học tập bằng AI (AI Tutor):** Người học có thể yêu cầu giải
    thích lỗi hoặc nhận gợi ý thuật toán khi bài nộp gặp vấn đề, theo mô
    tả tài liệu gốc.

### 1.1. Bài toán kỹ thuật cốt lõi

Người dùng có thể gửi mã nguồn tùy ý bằng các ngôn ngữ như Python, C++,
Java hoặc JavaScript/Go (tùy phạm vi runtime được triển khai). Mã nguồn
có thể chứa vòng lặp vô hạn, tiêu thụ RAM quá mức, tạo quá nhiều tiến
trình, truy cập file trái phép hoặc tìm cách kết nối ra ngoài.

Do đó hệ thống cần: - Thực thi code trong môi trường cách ly. - Giới hạn
CPU, RAM, thời gian, số tiến trình và quyền truy cập. - So sánh output
với đáp án/test case. - Lưu bài nộp và kết quả. - Điều phối nhiều yêu
cầu chấm mà không làm quá tải Backend.

------------------------------------------------------------------------

## 2. Phân biệt hai chế độ hoạt động

  -----------------------------------------------------------------------
  Tiêu chí                Practice Mode           Contest Mode
  ----------------------- ----------------------- -----------------------
  Mục đích                Tự luyện tập            Tham gia kỳ thi có tổ
                                                  chức

  Chọn bài                Người học tự chọn       Người tổ chức cấu hình
                                                  trước

  Thời gian               Không nhất thiết có hạn Có thời điểm bắt
                          chót tổng thể           đầu/kết thúc hoặc thời
                                                  lượng

  Nộp bài                 Theo quy tắc luyện tập  Phải tuân thủ quy tắc
                                                  kỳ thi

  Chấm code               Judge Engine            Dùng chung Judge Engine

  Kết quả                 Verdict, lịch sử bài    Verdict, điểm thi,
                          nộp                     penalty và thứ hạng

  Bảng xếp hạng           Không bắt buộc          Có thể có leaderboard
                                                  và freeze
  -----------------------------------------------------------------------

**Điểm quan trọng:** Practice và Contest không cần hai hệ thống chấm
code riêng. Cả hai có thể sử dụng chung Judge Engine. Contest Engine
quản lý kỳ thi, thời gian, quy tắc tính điểm và bảng xếp hạng.

------------------------------------------------------------------------

## 3. Actor và thành phần nội bộ

### 3.1. Actor/người dùng

  ---------------------------------------------------------------------
  Actor                              Trách nhiệm nghiệp vụ
  ---------------------------------- ----------------------------------
  Learner (Học viên)                 Xem đề, viết code, chạy thử,
                                     submit, xem kết quả và lịch sử bài
                                     nộp

  Contestant (Thí sinh)              Tham gia kỳ thi, làm các bài được
                                     phân công, theo dõi thời gian và
                                     kết quả được phép hiển thị

  Admin/Instructor (Quản trị         Quản lý đề bài, test case, cấu
  viên/Giảng viên)                   hình kỳ thi, thời gian và quy tắc
                                     chấm

  Reviewer (Tùy chọn mở rộng)        Đánh giá thủ công các bài cần con
                                     người nhận xét; không bắt buộc với
                                     chấm code tự động

  AI Tutor (dịch vụ tích hợp)        Giải thích lỗi và đưa gợi ý học
                                     tập theo phạm vi được cấp
  ---------------------------------------------------------------------

Một người dùng có thể đồng thời là Learner và Contestant tùy ngữ cảnh.
Có thể gộp hai vai trò này thành một tài khoản học viên/thí sinh trong
thiết kế quyền nếu phù hợp.

### 3.2. Thành phần kỹ thuật nội bộ --- không phải Actor đăng nhập

  ---------------------------------------------------------------------
  Thành phần                         Trách nhiệm
  ---------------------------------- ----------------------------------
  Backend API                        Xác thực, tiếp nhận yêu cầu, quản
                                     lý dữ liệu và điều phối

  Judge Engine                       Điều phối quy trình đánh giá mã
                                     nguồn và tổng hợp verdict

  Judge Worker                       Nhận nhiệm vụ chấm và thực hiện
                                     compile/run

  Docker Sandbox                     Môi trường cách ly để thực thi
                                     code

  Redis/BullMQ                       Hàng đợi các tác vụ chấm

  Contest Engine                     Quản lý vòng đời kỳ thi, scoring
                                     và leaderboard

  PostgreSQL                         Lưu dữ liệu nghiệp vụ, bài nộp và
                                     kết quả

  WebSocket                          Gửi trạng thái/kết quả chấm theo
                                     thời gian thực đến giao diện
  ---------------------------------------------------------------------

Judge Worker và Judge Engine là thành phần nội bộ, không phải Role người
dùng trong Use Case Diagram.

------------------------------------------------------------------------

## 4. Nghiệp vụ quản lý đề bài (Problem Management)

### 4.1. Tạo và quản lý đề bài

Admin/Instructor quản lý: - Tiêu đề và mô tả bài toán. - Định dạng Input
và Output. - Ràng buộc dữ liệu (constraints). - Ví dụ Input/Output công
khai. - Ngôn ngữ lập trình được hỗ trợ. - Time Limit và Memory Limit. -
Bộ test case dùng để chấm. - Đáp án/Reference Solution nếu hệ thống có
lưu.

### 4.2. Test Case

Cần phân biệt: - **Sample Test Case:** Ví dụ công khai để người học hiểu
cách nhập/xuất. - **Hidden Test Case:** Dữ liệu kiểm tra ẩn, dùng đánh
giá lời giải thực tế. - **Subtask Test Case:** Các test case được gom
thành nhóm theo điều kiện/độ khó và điểm tương ứng trong chế độ
IOI/Olympiad.

Không nên hiển thị đáp án hoặc hidden test data cho người học. Giao diện
có thể hiển thị trạng thái test hoặc thông tin lỗi ở mức được cho phép.

### 4.3. Chấm kết quả

Các verdict được mô tả trong tài liệu gốc:

  Verdict                         Ý nghĩa
  ------------------------------- -----------------------------------------------
  AC --- Accepted                 Vượt qua toàn bộ test case theo tiêu chí chấm
  WA --- Wrong Answer             Output không khớp kết quả mong đợi
  TLE --- Time Limit Exceeded     Vượt giới hạn thời gian
  MLE --- Memory Limit Exceeded   Vượt giới hạn bộ nhớ
  RE --- Runtime Error            Chương trình gặp lỗi khi chạy
  CE --- Compilation Error        Không biên dịch được

------------------------------------------------------------------------

## 5. Nghiệp vụ viết code, chạy thử và nộp bài (Submission)

### 5.1. Luồng Practice Mode

1.  Học viên mở danh sách bài tập và chọn một Problem.
2.  Hệ thống hiển thị mô tả, constraints và sample input/output.
3.  Học viên viết code trên Monaco Editor.
4.  Học viên có thể chạy thử với sample/custom input nếu hệ thống hỗ
    trợ.
5.  Khi nhấn Submit, Frontend gửi ProblemId, ngôn ngữ và source code đến
    Backend.
6.  Backend xác thực, kiểm tra dữ liệu đầu vào và lưu Submission.
7.  Backend đưa tác vụ chấm vào Redis/BullMQ.
8.  Judge Worker nhận tác vụ, tạo Sandbox, biên dịch (nếu cần) và thực
    thi code.
9.  Worker chạy chương trình với test case, thu thập output, exit code,
    thời gian và bộ nhớ.
10. Judge Engine tổng hợp verdict.
11. Backend cập nhật Submission và gửi kết quả về giao diện, ví dụ qua
    WebSocket.
12. Học viên xem kết quả và lịch sử các lần nộp.

### 5.2. Lưu source code

Code người học có thể được lưu dưới dạng văn bản: - Frontend gửi source
code dưới dạng chuỗi. - Backend nhận trường dữ liệu dạng string. -
PostgreSQL có thể lưu vào cột `TEXT`. - Mỗi lần Submit nên tạo một bản
ghi Submission mới để giữ lịch sử, không ghi đè lần nộp trước.

Ví dụ các thuộc tính thường có trong Submission: - `id` - `user_id` -
`problem_id` - `contest_id` (nullable nếu bài nộp không thuộc kỳ thi) -
`language` - `source_code` - `status` - `verdict` -
`execution_time_ms` - `memory_used_kb` - `created_at` - `judged_at`

Đây là gợi ý mô hình dữ liệu; schema thực tế cần điều chỉnh theo
database và yêu cầu của nhóm.

### 5.3. Trạng thái Submission đề xuất

Có thể quản lý các trạng thái xử lý như: - `PENDING`: Đã tiếp nhận, chờ
Worker. - `PROCESSING`: Đang được chấm. - `COMPLETED`: Đã có kết quả
chấm. - `FAILED`: Hệ thống không thể hoàn tất xử lý do lỗi hạ
tầng/worker.

Verdict (AC/WA/TLE/...) là kết quả đánh giá code, khác với trạng thái
vận hành của tác vụ. Ví dụ một Submission có status `COMPLETED` và
verdict `WA`.

------------------------------------------------------------------------

## 6. Nghiệp vụ Contest Engine --- Tổ chức kỳ thi

> Phần này được tổng hợp từ mục 5.2 trong ảnh người dùng cung cấp. Nội
> dung ảnh nêu ba điểm chính: hai chuẩn tính điểm ACM-ICPC và
> IOI/Olympiad; quy tắc Scoreboard Freeze 60 phút cuối; và sơ đồ tạo kỳ
> thi với các trạng thái DRAFT, SCHEDULED, tự động mở khi đến giờ thi.

### 6.1. Tạo và cấu hình kỳ thi

Theo sơ đồ trong ảnh: 1. Giảng viên tạo kỳ thi. 2. Kỳ thi ở trạng thái
`DRAFT`. 3. Giảng viên chọn bộ đề và cấu hình thời gian. 4. Kỳ thi
chuyển sang `SCHEDULED`. 5. Đến giờ thi, hệ thống tự động mở kỳ thi/đề
thi.

Các thông tin cấu hình nên được xác định rõ trong thiết kế: - Tên và mô
tả kỳ thi. - Danh sách bài toán. - Thời điểm bắt đầu và kết thúc hoặc
thời lượng. - Quy tắc tính điểm (ACM-ICPC hoặc IOI/Olympiad). - Quy tắc
tham gia và đối tượng được phép thi. - Quy định nộp bài và thời điểm
khóa nộp.

Các mục chi tiết ngoài DRAFT/SCHEDULED là đề xuất để hoàn thiện yêu cầu,
không phải tất cả đều được thể hiện trong ảnh.

### 6.2. Các trạng thái kỳ thi

Ảnh thể hiện rõ: - `DRAFT`: Giảng viên đang tạo kỳ thi, chọn đề và cấu
hình thời gian. - `SCHEDULED`: Đã cấu hình và chờ đến thời điểm bắt
đầu. - Đến giờ thi: hệ thống tự động mở kỳ thi/đề thi.

Các trạng thái `RUNNING`, `FINISHED`, `CANCELLED` có thể được bổ sung
trong thiết kế vòng đời để biểu diễn kỳ thi đang diễn ra, đã kết thúc
hoặc bị hủy. Đây là phần đề xuất hoàn thiện, không khẳng định ảnh đã
liệt kê đầy đủ các trạng thái này.

### 6.3. Tham gia kỳ thi

Luồng nghiệp vụ tổng quát: 1. Thí sinh xem các kỳ thi được phép tham
gia. 2. Thí sinh vào kỳ thi khi kỳ thi mở. 3. Hệ thống hiển thị danh
sách bài toán và thời gian còn lại. 4. Thí sinh chọn bài, viết code và
Submit. 5. Submission được liên kết với kỳ thi và bài toán tương ứng. 6.
Judge Engine chấm code. 7. Contest Engine nhận verdict và cập nhật
điểm/penalty. 8. Bảng xếp hạng được cập nhật theo quy tắc và trạng thái
công khai.

### 6.4. Chuẩn ACM-ICPC

Theo mô tả trong ảnh: - Xếp hạng theo số bài giải được (Solved Count). -
Nếu bằng số bài giải, xét tổng thời gian phạt (Penalty Time). - Mỗi bài
được giải thành công đóng góp thời điểm AC và số lần nộp lỗi trước lần
AC. - Bài chưa từng AC không bị tính phạt do các lần nộp sai của bài đó.

Công thức được thể hiện trong ảnh:

`Penalty = Σ (T_AC + 20 phút × số lần nộp lỗi trước đó)`

Trong đó: - `T_AC`: thời điểm bài được Accepted tính từ thời điểm bắt
đầu kỳ thi. - Số lần nộp lỗi chỉ tính các lần trước lần AC của chính bài
đó. - Mức phạt trong ảnh là 20 phút cho mỗi lần nộp lỗi.

Thứ tự xếp hạng: 1. Số bài AC giảm dần. 2. Nếu bằng nhau, Penalty Time
tăng dần (ít hơn xếp trên).

Ví dụ: - Thí sinh A giải 3 bài, tổng penalty 160 phút. - Thí sinh B giải
3 bài, tổng penalty 115 phút. - B xếp trên A vì có cùng số bài giải
nhưng penalty thấp hơn.

### 6.5. Chuẩn IOI/Olympiad --- chấm theo Subtask

Theo mô tả trong ảnh: - Một bài toán được chia thành nhiều Subtask. -
Mỗi Subtask có ràng buộc dữ liệu và điểm riêng. - Điểm thí sinh là tổng
điểm cao nhất đạt được trên từng Subtask độc lập.

Ví dụ minh họa trong ảnh: - Subtask 1: `N ≤ 100`, 30 điểm. - Subtask 2:
`N ≤ 10^5`, 70 điểm. - Nếu chỉ vượt Subtask 1: nhận 30 điểm. - Nếu vượt
cả hai: nhận 100 điểm.

Điều này yêu cầu Judge Engine hỗ trợ chạy và tổng hợp kết quả theo nhóm
test case, thay vì chỉ trả một kết quả AC/WA duy nhất cho toàn bộ bài.

### 6.6. Scoreboard Freeze

Theo mô tả trong ảnh: - Trong 60 phút cuối kỳ thi, bảng xếp hạng công
khai tự động đóng băng. - Thí sinh vẫn có thể nộp bài. - Bài nộp trong
giai đoạn này chỉ hiển thị trạng thái như `Pending/Chờ bế mạc` trên bảng
công khai để giữ bí mật giải thuật và thứ hạng. - Sau khi kỳ thi kết
thúc, hệ thống có thể công bố kết quả cuối cùng sau khi xử lý các bài
nộp còn chờ.

Freeze là đóng băng thông tin trên bảng xếp hạng công khai, không đồng
nghĩa với việc dừng Judge Engine hoặc ngừng nhận bài nộp.

### 6.7. Bảng xếp hạng (Leaderboard)

Contest Engine tổng hợp dữ liệu Submission đã được chấm để: - Tính số
bài AC và penalty theo ACM-ICPC; hoặc - Tính tổng điểm Subtask theo
IOI/Olympiad. - Sắp xếp thí sinh theo quy tắc tương ứng. - Áp dụng
Scoreboard Freeze cho dữ liệu công khai. - Công bố kết quả sau khi kỳ
thi kết thúc.

Cần phân biệt bảng xếp hạng công khai với dữ liệu kết quả nội bộ: trong
thời gian Freeze, hệ thống vẫn cần lưu kết quả chấm thật để tính thứ
hạng cuối cùng.

------------------------------------------------------------------------

## 7. Mối quan hệ giữa Contest Engine và Judge Engine

Hai thành phần có trách nhiệm khác nhau:

  ---------------------------------------------------------------------
  Judge Engine                       Contest Engine
  ---------------------------------- ----------------------------------
  Nhận source code và cấu hình bài   Nhận thông tin kỳ thi và quy tắc
  toán                               tính điểm

  Biên dịch/chạy code                Quản lý thời gian kỳ thi

  Chạy test case                     Xác định Submission thuộc
                                     Contest/Problem nào

  Trả AC/WA/TLE/MLE/RE/CE            Chuyển verdict thành điểm/penalty

  Đo thời gian và bộ nhớ             Cập nhật leaderboard và áp dụng
                                     Freeze
  ---------------------------------------------------------------------

Luồng tích hợp: 1. Contestant submit code cho một bài thuộc Contest. 2.
Backend lưu Submission, gắn với Contest và Problem. 3. Backend đẩy
Submission vào queue. 4. Judge Worker thực thi code trong Docker
Sandbox. 5. Judge Engine trả verdict và thông số thực thi. 6. Contest
Engine nhận kết quả, áp dụng scoring rule. 7. Leaderboard được cập nhật
theo quy tắc và chính sách Freeze.

Practice Mode cũng gọi Judge Engine nhưng không nhất thiết phải gọi
Contest Engine.

------------------------------------------------------------------------

## 8. Bảo mật và cách ly thực thi code

Tài liệu gốc nêu Docker Engine API kết hợp Linux Cgroups và Namespaces
để tạo Sandbox cho mỗi lần nộp bài. Các giới hạn được nêu gồm CPU tối đa
1 core, RAM tối đa 128 MB, Time Limit 1 giây và tắt network trong
Container.

### 8.1. Các biện pháp bảo mật trong tài liệu gốc

  -----------------------------------------------------------------------
  Nguy cơ                           Biện pháp được mô tả
  --------------------------------- -------------------------------------
  Infinite Loop                     Timeout 1.0 giây; quá giờ trả TLE

  OOM/RAM Bomb                      Cgroups:
                                    `--memory=128m --memory-swap=128m`;
                                    vượt giới hạn trả MLE

  Fork Bomb                         Giới hạn số tiến trình
                                    `--pids-limit=32`

  Truy cập file hệ thống            Chạy non-root `--user 1000:1000`,
                                    filesystem `--read-only`, vùng ghi
                                    tạm `/tmp` bằng tmpfs

  Kết nối/tấn công ra ngoài         Tắt network bằng `--network=none`
  -----------------------------------------------------------------------

### 8.2. Nguyên tắc triển khai

-   Không thực thi code người dùng trực tiếp trong Backend API.
-   Không để code trong Sandbox truy cập trực tiếp Database, Redis hoặc
    Docker Daemon.
-   Worker kiểm soát tham số tạo Container; không nhận cấu hình Docker
    tùy ý từ người dùng.
-   Thu thập kết quả, giới hạn output và dọn dẹp Container sau khi hoàn
    tất.
-   Bảo vệ Docker Daemon/API vì quyền điều khiển Docker có thể tương
    đương quyền rất cao trên Host.

### 8.3. Tăng cường bảo mật --- đề xuất

Có thể cân nhắc: - Drop Linux capabilities không cần thiết. - Seccomp và
AppArmor. - Giới hạn dung lượng filesystem và stdout/stderr. - Cô lập
Worker khỏi các dịch vụ nhạy cảm. - Đánh giá gVisor hoặc Firecracker nếu
mức độ rủi ro và quy mô triển khai yêu cầu cao hơn.

Docker không đồng nghĩa an toàn tuyệt đối; cần kiểm thử cấu hình và
threat model thực tế.

------------------------------------------------------------------------

## 9. Hàng đợi, Worker và xử lý đồng thời

### 9.1. Vì sao cần Queue?

Nếu nhiều học viên Submit cùng lúc, không nên tạo số lượng Container
không giới hạn. Redis/BullMQ có thể giữ các yêu cầu chấm trong hàng đợi,
còn Worker Pool xử lý theo năng lực máy chủ.

### 9.2. Luồng xử lý

1.  Backend tiếp nhận và lưu Submission.
2.  Backend đưa SubmissionId vào Queue.
3.  Worker lấy nhiệm vụ khi có năng lực xử lý.
4.  Worker tạo Sandbox với giới hạn tài nguyên.
5.  Worker thực thi và gửi kết quả.
6.  Backend cập nhật Submission.
7.  Nếu Worker gặp sự cố, hệ thống cần cơ chế phát hiện và xử lý tác vụ
    chưa hoàn tất.

### 9.3. Các vấn đề cần thiết kế

-   Giới hạn số Worker và Container chạy đồng thời.
-   Giới hạn độ dài Queue hoặc áp dụng chính sách từ chối/điều tiết khi
    quá tải.
-   Timeout cho cả quá trình compile/run và tác vụ Worker.
-   Retry có kiểm soát.
-   Idempotency để tránh xử lý trùng hoặc ghi đè kết quả sai.
-   Phân biệt lỗi chương trình của thí sinh với lỗi hạ tầng của Worker.
-   Dọn dẹp Container kể cả khi Worker bị lỗi.

------------------------------------------------------------------------

## 10. Lưu trữ dữ liệu và lịch sử

### 10.1. Các nhóm dữ liệu

  -----------------------------------------------------------------------
  Nhóm                    Ví dụ                   Nơi lưu phù hợp
  ----------------------- ----------------------- -----------------------
  Dữ liệu nghiệp vụ       User, Problem, Contest, PostgreSQL
                          Submission, điểm        

  Mã nguồn bài nộp        Source code dạng văn    PostgreSQL `TEXT` hoặc
                          bản                     Object Storage khi quy
                                                  mô lớn

  Dữ liệu test            Input, expected output, Database hoặc kho lưu
                          nhóm Subtask            trữ phù hợp; phải bảo
                                                  vệ dữ liệu ẩn

  Tác vụ chấm             Queue, trạng thái xử lý Redis/BullMQ và trạng
                                                  thái bền vững trong
                                                  Database

  File tạm                File source, binary     Filesystem/container
                          biên dịch, input/output tạm
                          tạm                     

  Backup/log              Backup database, log    Kho lưu trữ độc lập
                          vận hành                theo chính sách
  -----------------------------------------------------------------------

### 10.2. Lịch sử Submission

Mỗi lần Submit nên là một bản ghi riêng. Ví dụ cùng một người và một
bài: - S001: WA - S002: TLE - S003: AC

Nhờ đó hệ thống có thể hiển thị lịch sử, cho xem lại source code, thống
kê tiến độ và hỗ trợ rejudge khi có yêu cầu.

### 10.3. Các vấn đề dữ liệu cần kiểm soát

-   Giới hạn kích thước source code và output.
-   Phân quyền xem source code và kết quả.
-   Bảo vệ hidden test case và đáp án.
-   Backup định kỳ, kiểm thử phục hồi.
-   Chính sách thời hạn lưu trữ và xóa dữ liệu.
-   Theo dõi dung lượng Database, index và log.

------------------------------------------------------------------------

## 11. Hạ tầng, máy chủ và khả năng phục hồi

Hệ thống cần tài nguyên để chạy Backend, Queue, Database và các Worker
thực thi code. Ban đầu các thành phần có thể đặt chung trên một VM để
giảm chi phí; khi tải tăng, nên tách Worker khỏi Backend để code người
dùng không chiếm hết tài nguyên phục vụ API.

### 11.1. Các loại dịch vụ hạ tầng có thể dùng

  ---------------------------------------------------------------------
  Nhu cầu                            Ví dụ dịch vụ
  ---------------------------------- ----------------------------------
  Máy ảo chạy Backend/Worker/Docker  Google Compute Engine, AWS EC2,
                                     Azure Virtual Machines

  PostgreSQL được quản lý            Google Cloud SQL, Amazon RDS,
                                     Azure Database for PostgreSQL

  Object storage/backup              Google Cloud Storage, Amazon S3,
                                     Azure Blob Storage

  Monitoring/alerting                Google Cloud Monitoring,
                                     CloudWatch, Azure Monitor
  ---------------------------------------------------------------------

Việc chọn dịch vụ phải xác minh khả năng chạy Docker và cấu hình
sandbox. Không phải mọi dịch vụ Container/Serverless đều cho phép điều
khiển Docker Daemon hoặc thiết lập cách ly tùy ý.

### 11.2. Ba khái niệm cần phân biệt

-   **Scalability:** Tăng tài nguyên hoặc số Worker khi số người
    dùng/tác vụ tăng.
-   **Availability:** Duy trì dịch vụ khi một thành phần gặp sự cố,
    thông qua dự phòng và chuyển đổi.
-   **Durability:** Bảo vệ dữ liệu không bị mất, thông qua backup và
    phục hồi.

Backup không tự động tạo High Availability. Một máy chủ dự phòng cũng
không thay thế chính sách backup.

### 11.3. Các nghiệp vụ hạ tầng đề xuất

  Mã       Nghiệp vụ             Mô tả
  -------- --------------------- --------------------------------
  INF-01   Resource Monitoring   Theo dõi CPU, RAM, Disk
  INF-02   Queue Management      Theo dõi số tác vụ chờ
  INF-03   Worker Management     Quản lý trạng thái Worker
  INF-04   Data Backup           Sao lưu dữ liệu
  INF-05   Data Recovery         Phục hồi dữ liệu
  INF-06   Failure Recovery      Khôi phục tác vụ bị gián đoạn
  INF-07   Capacity Management   Theo dõi và mở rộng tài nguyên
  INF-08   Alert Management      Cảnh báo sự cố/quá tải

------------------------------------------------------------------------

## 12. Những thách thức lớn nhất cần giải quyết

  -----------------------------------------------------------------------
  Thách thức              Tác động                Hướng giải quyết
  ----------------------- ----------------------- -----------------------
  Bảo mật Sandbox         Code độc hại có thể ảnh Docker hardening,
                          hưởng Host              Cgroups, Namespaces,
                                                  network isolation

  Độ chính xác chấm bài   Lời giải sai có thể     Test case chất lượng,
                          được chấp nhận hoặc lời output checker rõ ràng,
                          giải đúng bị từ chối    kiểm thử Judge

  Quá tải tài nguyên      API/Worker/Host có thể  Queue, concurrency
                          chậm hoặc sập           limit, resource limit,
                                                  monitoring

  Worker lỗi giữa chừng   Submission bị treo hoặc Trạng thái, retry có
                          xử lý lặp               kiểm soát, idempotency

  Đa ngôn ngữ             Mỗi ngôn ngữ có         Runtime image/version
                          compiler/runtime khác   được quản lý
                          nhau                    

  Lưu trữ tăng trưởng     Database/backup đầy,    Giới hạn dữ liệu,
                          chi phí tăng            retention, backup và
                                                  capacity planning

  Contest scoring sai     Thứ hạng và kết quả kỳ  Kiểm thử scoring rule
                          thi không chính xác     ACM/IOI bằng bộ tình
                                                  huống chuẩn

  Scoreboard Freeze sai   Lộ thông tin hoặc công  Tách dữ liệu nội bộ và
                          bố sai kết quả          dữ liệu public, kiểm
                                                  thử thời điểm freeze
  -----------------------------------------------------------------------

### 12.1. Các tình huống kiểm thử quan trọng

-   Code vòng lặp vô hạn → TLE.
-   Code tiêu thụ RAM quá giới hạn → MLE.
-   Code tạo quá nhiều tiến trình → bị giới hạn.
-   Code cố truy cập file/network trái phép → bị sandbox hạn chế.
-   Nhiều người Submit đồng thời → Queue điều tiết.
-   Worker bị dừng giữa quá trình chấm → tác vụ được phát hiện và xử lý
    lại an toàn.
-   Học viên nộp sai rồi nộp AC → penalty ACM tính đúng số lần sai trước
    AC.
-   Bài không bao giờ AC → không cộng penalty cho bài đó theo quy tắc mô
    tả.
-   Chỉ vượt một số Subtask → nhận điểm tương ứng.
-   Submit trong thời gian Scoreboard Freeze → không làm lộ kết quả trên
    bảng công khai.
-   Kỳ thi đến giờ bắt đầu/kết thúc → trạng thái và quyền Submit thay
    đổi đúng quy tắc.

------------------------------------------------------------------------

## 13. Phân chia phạm vi triển khai theo giai đoạn

### Giai đoạn 1 --- Core Online Judge

-   Quản lý Problem và Test Case.
-   Monaco Editor.
-   Submit và lưu source code.
-   Queue và Judge Worker.
-   Docker Sandbox với giới hạn bảo mật.
-   Verdict AC/WA/TLE/MLE/RE/CE.
-   Lịch sử Submission.

### Giai đoạn 2 --- Contest Engine

-   Tạo kỳ thi và quản lý trạng thái.
-   Chọn bài toán, cấu hình thời gian.
-   Tham gia kỳ thi và đồng hồ đếm ngược.
-   ACM-ICPC scoring.
-   IOI/Olympiad subtask scoring.
-   Leaderboard.
-   Scoreboard Freeze.
-   Chốt và công bố kết quả.

### Giai đoạn 3 --- Reliability và mở rộng

-   Monitoring và cảnh báo.
-   Backup/Recovery.
-   Worker Pool và giới hạn đồng thời.
-   Retry/idempotency.
-   Tách Backend và Worker khi cần.
-   Hardening Sandbox và kiểm thử tải.

### Giai đoạn 4 --- Hỗ trợ học tập mở rộng

-   AI Tutor giải thích lỗi và gợi ý.
-   Thống kê tiến độ luyện tập.
-   Phân tích lịch sử bài nộp.
-   Các tính năng hỗ trợ học tập khác nếu nằm trong phạm vi sản phẩm.

------------------------------------------------------------------------

## 14. Kết luận

Hệ thống gồm hai nghiệp vụ lõi:

1.  **Online Judge:** Quản lý đề bài, nhận mã nguồn, thực thi code trong
    Sandbox, chấm test case và trả verdict.
2.  **Contest Engine:** Tổ chức kỳ thi, quản lý thời gian, nhận kết quả
    từ Judge Engine, tính điểm theo ACM-ICPC hoặc IOI/Olympiad và quản
    lý bảng xếp hạng/Scoreboard Freeze.

Các thành phần kỹ thuật như Docker Sandbox, Redis/BullMQ, Judge Worker,
PostgreSQL và WebSocket hỗ trợ thực hiện hai nhóm nghiệp vụ này.

**Nguyên tắc kiến trúc quan trọng nhất:** Contest Engine không tự chạy
code; Judge Engine không tự quản lý kỳ thi. Contest Engine sử dụng kết
quả chấm từ Judge Engine để tính điểm và xếp hạng.

Trước khi triển khai, nhóm cần chốt các quy tắc còn chưa được đặc tả đầy
đủ như quyền tham gia kỳ thi, thời điểm khóa nộp, xử lý bài nộp sát giờ
kết thúc, tie-break khi bằng điểm, cách tính điểm từng Subtask, chính
sách rejudge và cách hiển thị kết quả trong thời gian Freeze.

------------------------------------------------------------------------

# PHẦN BỔ SUNG --- ĐẶC TẢ CHI TIẾT 8 NHÓM NGHIỆP VỤ CONTEST ENGINE

> Phần này mở rộng 8 nhóm nghiệp vụ đã được liệt kê trong mục 6.8. Đây
> là cách phân rã để phân tích yêu cầu và thiết kế hệ thống, không có
> nghĩa mỗi nhóm phải là một microservice riêng.
>
> **Phân biệt nguồn:** Ảnh mục 5.2 người dùng cung cấp trực tiếp nêu
> ACM-ICPC, IOI/Olympiad, Scoreboard Freeze 60 phút cuối và sơ đồ tạo kỳ
> thi với DRAFT/SCHEDULED/tự động mở khi đến giờ. Các quy tắc chi tiết
> khác được ghi là đề xuất cần xác nhận, không tự động xem là yêu cầu
> chính thức.

## A. Tổng quan 8 nhóm nghiệp vụ

  --------------------------------------------------------------------------
                    STT Nhóm nghiệp vụ   Mục tiêu         Actor thao tác
                                                          chính
  --------------------- ---------------- ---------------- ------------------
                      1 Contest          Tạo và quản lý   Admin/Instructor
                        Management       vòng đời kỳ thi  

                      2 Contest          Chọn đề, thời    Admin/Instructor
                        Configuration    gian và quy tắc  
                                         thi              

                      3 Contest          Cho thí sinh     Contestant
                        Participation    tham gia và làm  
                                         bài              

                      4 Contest Judging  Gửi bài thi qua  Contestant khởi
                                         hệ thống chấm    tạo; hệ thống xử
                                         code             lý

                      5 Scoring Engine   Tính             Hệ thống
                                         điểm/penalty     
                                         theo chuẩn thi   

                      6 Leaderboard      Tổng hợp và hiển Contestant,
                        Management       thị thứ hạng     Admin/Instructor

                      7 Scoreboard       Đóng băng bảng   Hệ thống
                        Freeze           công khai giai   
                                         đoạn cuối        

                      8 Contest          Đóng kỳ thi và   Hệ thống,
                        Finalization     công bố kết quả  Admin/Instructor
                                         cuối             
  --------------------------------------------------------------------------

## 1. Contest Management --- Quản lý kỳ thi

### 1.1. Mục tiêu

Quản lý hồ sơ kỳ thi và trạng thái xuyên suốt từ lúc giảng viên tạo kỳ
thi đến khi kỳ thi kết thúc.

### 1.2. Actor

-   **Admin/Instructor:** Tạo, xem, chỉnh sửa và quản lý kỳ thi.
-   **Contestant:** Xem các kỳ thi mà mình được phép tham gia.

### 1.3. Các chức năng

1.  Tạo kỳ thi mới.
2.  Nhập tên, mô tả, thông tin và hướng dẫn kỳ thi.
3.  Xem danh sách kỳ thi.
4.  Xem chi tiết kỳ thi.
5.  Chỉnh sửa thông tin khi kỳ thi chưa bắt đầu.
6.  Theo dõi trạng thái kỳ thi.
7.  Hủy hoặc dời lịch nếu chính sách cho phép --- **đề xuất cần xác
    nhận**.

### 1.4. Vòng đời trạng thái

Ảnh mục 5.2 thể hiện: - `DRAFT`: Giảng viên tạo kỳ thi, chọn bộ đề và
cấu hình thời gian. - `SCHEDULED`: Đã cấu hình, chờ đến thời điểm bắt
đầu. - Đến giờ thi: hệ thống tự động mở kỳ thi.

Có thể mô hình hóa thêm `RUNNING`, `FINISHED`, `CANCELLED` để thể hiện
kỳ thi đang diễn ra, đã kết thúc hoặc bị hủy. Đây là trạng thái đề xuất
để hoàn thiện vòng đời; cần đối chiếu sơ đồ đầy đủ trước khi coi là yêu
cầu gốc.

### 1.5. Quy tắc nghiệp vụ

-   Chỉ tài khoản có quyền tổ chức kỳ thi mới được tạo/chỉnh sửa.
-   Không nên cho sửa danh sách bài, scoring rule hoặc thời gian sau khi
    kỳ thi bắt đầu, trừ quy trình điều chỉnh đặc biệt có lưu vết.
-   Mọi thay đổi quan trọng nên ghi nhận người thực hiện và thời điểm.
-   Mỗi kỳ thi có một định danh duy nhất.

### 1.6. Dữ liệu đầu vào/đầu ra

-   **Đầu vào:** Tên, mô tả, người tạo và thông tin cơ bản của kỳ thi.
-   **Đầu ra:** Hồ sơ Contest và trạng thái hiện tại.
-   **Dữ liệu gợi ý:**
    `Contest(id, title, description, status, created_by, created_at, updated_at)`.

------------------------------------------------------------------------

## 2. Contest Configuration --- Cấu hình kỳ thi

### 2.1. Mục tiêu

Thiết lập nội dung và luật chơi để kỳ thi có thể được lên lịch và vận
hành nhất quán.

### 2.2. Actor

Admin/Instructor.

### 2.3. Các chức năng

1.  Chọn các Problem sẽ xuất hiện trong kỳ thi.
2.  Gán mã/thứ tự hiển thị cho bài, ví dụ A, B, C.
3.  Thiết lập thời điểm bắt đầu và kết thúc hoặc thời lượng kỳ thi.
4.  Chọn phương thức tính điểm: ACM-ICPC hoặc IOI/Olympiad.
5.  Cấu hình khoảng thời gian Scoreboard Freeze.
6.  Kiểm tra cấu hình trước khi chuyển sang `SCHEDULED`.

### 2.4. Quy tắc nghiệp vụ

-   Không lên lịch nếu chưa có bài thi hoặc chưa có thời gian hợp lệ.
-   Với IOI/Olympiad, bài được chọn phải có Subtask và điểm tương ứng.
-   Với ACM-ICPC, cần xác định mức penalty cho mỗi lần nộp sai. Ảnh nêu
    20 phút.
-   Ảnh nêu Freeze trong 60 phút cuối. Cho phép thay đổi thời lượng
    Freeze là quyết định mở rộng cần xác nhận.
-   Cần chốt múi giờ dùng để hiển thị và xác định thời điểm mở/đóng kỳ
    thi.
-   Sau khi kỳ thi bắt đầu, cấu hình ảnh hưởng đến công bằng thi nên
    được khóa hoặc điều chỉnh qua quy trình có audit log.

### 2.5. Dữ liệu đầu vào/đầu ra

-   **Đầu vào:** Danh sách Problem, thời gian, scoring mode, Freeze
    duration và các chính sách thi.
-   **Đầu ra:** Bộ cấu hình kỳ thi đã được xác thực.
-   **Dữ liệu gợi ý:**
    `ContestProblem(contest_id, problem_id, problem_code, display_order, max_score)`;
    các trường `start_at`, `end_at`, `scoring_type`,
    `freeze_duration_minutes`, `penalty_per_wrong_submission` trong
    Contest hoặc bảng cấu hình riêng.

------------------------------------------------------------------------

## 3. Contest Participation --- Tham gia kỳ thi

### 3.1. Mục tiêu

Đảm bảo thí sinh có thể truy cập đúng kỳ thi, đúng thời gian và thực
hiện các hoạt động làm bài.

### 3.2. Actor

Contestant.

### 3.3. Các chức năng

1.  Xem danh sách kỳ thi.
2.  Xem thông tin, thời gian và điều kiện tham gia.
3.  Truy cập kỳ thi khi hệ thống đã mở.
4.  Xem danh sách bài thi.
5.  Xem đồng hồ đếm ngược/thời gian còn lại.
6.  Chọn bài và mở trình soạn thảo code.
7.  Theo dõi các Submission của bản thân.
8.  Chuyển qua lại giữa các bài trong kỳ thi.

### 3.4. Luồng nghiệp vụ

1.  Thí sinh đăng nhập.
2.  Thí sinh mở trang kỳ thi.
3.  Backend kiểm tra trạng thái Contest và quyền tham gia.
4.  Nếu hợp lệ, hệ thống hiển thị danh sách bài và thời gian còn lại.
5.  Thí sinh chọn Problem, viết code và Submit.
6.  Hệ thống tiếp nhận yêu cầu nếu thỏa điều kiện nộp bài.

### 3.5. Quy tắc nghiệp vụ cần chốt

-   Kỳ thi mở công khai hay yêu cầu đăng ký/danh sách được mời?
-   Có giới hạn số thí sinh không?
-   Một tài khoản có được tham gia nhiều lần không?
-   Thí sinh có được xem verdict của bài mình ngay trong kỳ thi không?
-   Thí sinh có được xem leaderboard trong kỳ thi không?
-   Thời lượng là chung theo lịch Contest hay bắt đầu tính riêng từ lúc
    từng người vào thi? Sơ đồ ảnh cho thấy kỳ thi tự động mở theo lịch;
    cách tính riêng cần được xác nhận nếu muốn hỗ trợ.
-   Hệ thống xử lý ra sao nếu thí sinh mất kết nối rồi quay lại?

### 3.6. Dữ liệu đầu vào/đầu ra

-   **Đầu vào:** User, Contest và yêu cầu tham gia.
-   **Đầu ra:** Lượt tham gia hợp lệ và quyền truy cập bài thi.
-   **Dữ liệu gợi ý:**
    `ContestParticipant(contest_id, user_id, registered_at, participation_status, started_at)`;
    chỉ thêm `started_at` nếu thời gian thi tính riêng theo thí sinh.

------------------------------------------------------------------------

## 4. Contest Judging --- Chấm bài trong kỳ thi

### 4.1. Mục tiêu

Kết nối bài nộp trong Contest với Judge Engine để biên dịch, thực thi và
đánh giá code.

### 4.2. Actor và thành phần

-   **Contestant:** Gửi yêu cầu Submit.
-   **Backend/Judge Engine/Judge Worker:** Xử lý tự động.
-   Judge Engine và Worker là thành phần nội bộ, không phải Actor đăng
    nhập.

### 4.3. Các chức năng

1.  Nhận source code, ngôn ngữ, Contest và Problem.
2.  Kiểm tra quyền tham gia và thời hạn nộp.
3.  Lưu Submission gắn với Contest/Problem/Contestant.
4.  Đẩy tác vụ vào Queue.
5.  Worker tạo Docker Sandbox.
6.  Biên dịch và chạy chương trình với bộ Test Case.
7.  Thu thập verdict, thời gian, bộ nhớ và kết quả từng test/subtask.
8.  Lưu kết quả và chuyển dữ liệu cho Scoring Engine.

### 4.4. Verdict

-   `AC`: Accepted.
-   `WA`: Wrong Answer.
-   `TLE`: Time Limit Exceeded.
-   `MLE`: Memory Limit Exceeded.
-   `RE`: Runtime Error.
-   `CE`: Compilation Error.

### 4.5. Quy tắc nghiệp vụ

-   Bài nộp Practice không được tính vào Contest.
-   Submission Contest phải gắn đúng Contest và Problem.
-   Cần cố định phiên bản đề, test và cấu hình chấm áp dụng cho kỳ thi.
-   Phân biệt lỗi code của thí sinh với lỗi hạ tầng Worker.
-   Cần chốt bài được gửi trước hạn nhưng hoàn tất chấm sau hạn có được
    tính hay không.
-   Rejudge có thể làm thay đổi điểm và thứ hạng, do đó phải có chính
    sách.

### 4.6. Dữ liệu đầu vào/đầu ra

-   **Đầu vào:** Source code, language, user, contest, problem.
-   **Đầu ra:** Verdict, execution time, memory usage và kết quả
    test/subtask.
-   **Dữ liệu gợi ý:**
    `Submission(contest_id, problem_id, user_id, source_code, language, status, verdict, submitted_at, judged_at)`;
    kết quả chi tiết có thể lưu ở `SubmissionTestResult` hoặc
    `SubmissionSubtaskResult`.

------------------------------------------------------------------------

## 5. Scoring Engine --- Tính điểm kỳ thi

### 5.1. Mục tiêu

Chuyển kết quả chấm của Judge Engine thành điểm thi hoặc penalty theo
scoring mode đã cấu hình.

### 5.2. Actor

Hệ thống tự động.

### 5.3. ACM-ICPC

Theo nội dung ảnh: - Ưu tiên số bài giải được (`Solved Count`) cao
hơn. - Nếu bằng số bài giải, ưu tiên tổng Penalty Time thấp hơn. - Công
thức: `Penalty = Σ (T_AC + 20 phút × số lần nộp lỗi trước đó)`. - Chỉ
tính các lần nộp lỗi trước lần AC của chính bài đó. - Bài chưa AC không
bị cộng penalty theo mô tả trong ảnh.

Ví dụ: Hai thí sinh đều giải 3 bài; A có penalty 160 phút, B có penalty
115 phút. B xếp trên A.

### 5.4. IOI/Olympiad

Theo nội dung ảnh: - Một Problem chia thành nhiều Subtask. - Mỗi Subtask
có điều kiện dữ liệu và điểm riêng. - Điểm thí sinh là tổng điểm cao
nhất đạt được trên từng Subtask độc lập.

Ví dụ: - Subtask 1: `N ≤ 100`, 30 điểm. - Subtask 2: `N ≤ 10^5`, 70
điểm. - Chỉ đạt Subtask 1: 30 điểm. - Đạt cả hai: 100 điểm.

### 5.5. Quy tắc cần xác nhận

-   Một Subtask chỉ đạt khi tất cả test trong nhóm AC hay có chấm điểm
    từng phần?
-   Kết quả nhiều Submission được hợp nhất theo điểm cao nhất mỗi
    Subtask như thế nào?
-   Tie-break khi bằng tổng điểm hoặc penalty là gì?
-   Rejudge thì tính lại điểm và thứ hạng ra sao?

### 5.6. Dữ liệu đầu vào/đầu ra

-   **Đầu vào:** Verdict, kết quả test/subtask, thời điểm Submit,
    scoring configuration.
-   **Đầu ra:** Solved Count, Penalty Time hoặc Total Score.
-   **Dữ liệu gợi ý:**
    `ContestScore(contest_id, user_id, solved_count, penalty_time, total_score, last_calculated_at)`;
    có thể truy xuất chi tiết theo bài/Subtask từ các bảng kết quả
    Submission.

------------------------------------------------------------------------

## 6. Leaderboard Management --- Quản lý bảng xếp hạng

### 6.1. Mục tiêu

Tổng hợp điểm/penalty và hiển thị thứ hạng theo luật của kỳ thi.

### 6.2. Actor

-   Contestant: xem bảng xếp hạng công khai theo quyền.
-   Admin/Instructor: theo dõi kết quả.
-   Hệ thống: tính thứ tự và cung cấp dữ liệu.

### 6.3. Các chức năng

1.  Lấy điểm từ Scoring Engine.
2.  Sắp xếp theo ACM-ICPC hoặc IOI/Olympiad.
3.  Hiển thị thứ hạng.
4.  Hiển thị thông tin tổng quan: số bài AC, penalty hoặc tổng điểm.
5.  Cập nhật bảng khi có kết quả chấm mới.
6.  Hiển thị kết quả cuối sau khi kỳ thi kết thúc.

### 6.4. Quy tắc nghiệp vụ

-   ACM-ICPC: Solved Count giảm dần, Penalty tăng dần.
-   IOI/Olympiad: Total Score giảm dần.
-   Cần xác định tie-break bổ sung khi các tiêu chí chính bằng nhau.
-   Cần xác định thông tin nào công khai: tên, username, mã thí sinh,
    trạng thái từng bài hay điểm chi tiết.
-   Dữ liệu public phải tuân thủ Scoreboard Freeze; dữ liệu nội bộ không
    nhất thiết bị đóng băng.

### 6.5. Dữ liệu đầu vào/đầu ra

-   **Đầu vào:** Điểm/penalty của Contestant và chính sách hiển thị.
-   **Đầu ra:** Danh sách xếp hạng công khai hoặc nội bộ.
-   **Dữ liệu gợi ý:** Có thể tính động từ `ContestScore`, hoặc lưu
    snapshot leaderboard để phục vụ chốt kết quả/audit khi cần.

------------------------------------------------------------------------

## 7. Scoreboard Freeze --- Đóng băng bảng xếp hạng

### 7.1. Mục tiêu

Không để thí sinh theo dõi các thay đổi trên bảng xếp hạng công khai
trong giai đoạn cuối, nhằm giữ bí mật diễn biến cuộc thi.

### 7.2. Actor

Hệ thống tự động áp dụng; Contestant chịu tác động của chính sách hiển
thị.

### 7.3. Quy tắc được nêu trong ảnh

-   Trong 60 phút cuối, leaderboard công khai tự động đóng băng.
-   Thí sinh vẫn được nộp bài.
-   Bài nộp trong giai đoạn này có thể chỉ hiển thị `Pending/Chờ bế mạc`
    trên bảng công khai.
-   Mục đích là giữ bí mật giải thuật và thứ hạng đến lễ trao giải.

### 7.4. Luồng xử lý

1.  Xác định thời điểm bắt đầu Freeze = thời điểm kết thúc Contest trừ
    60 phút.
2.  Khi đến thời điểm đó, chuyển public leaderboard sang trạng thái
    Frozen.
3.  Judge Engine vẫn tiếp tục nhận và chấm bài.
4.  Kết quả thực tế vẫn được lưu nội bộ.
5.  Public leaderboard không hiển thị các thay đổi bị che trong giai
    đoạn Freeze.
6.  Sau khi kỳ thi kết thúc và kết quả được chốt, công bố bảng cuối.

### 7.5. Quy tắc cần xác nhận

-   Freeze ẩn toàn bộ thay đổi thứ hạng/điểm hay chỉ ẩn các Submission
    mới?
-   Thí sinh có được xem verdict của chính bài mình không?
-   Admin/Jury có quyền xem leaderboard nội bộ không?
-   Submission nộp trước Freeze nhưng chấm xong sau khi Freeze bắt đầu
    được hiển thị thế nào?
-   Khi Contest kết thúc nhưng Queue còn bài đang xử lý, thời điểm công
    bố cuối là lúc nào?

### 7.6. Nguyên tắc dữ liệu

Freeze chỉ tác động đến dữ liệu hiển thị công khai. Không xóa, bỏ qua
hoặc ngừng ghi nhận kết quả chấm thật.

------------------------------------------------------------------------

## 8. Contest Finalization --- Kết thúc và công bố kết quả

### 8.1. Mục tiêu

Đóng kỳ thi, xử lý các bài nộp hợp lệ còn tồn đọng, tính điểm cuối và
công bố thứ hạng chính thức.

### 8.2. Actor

-   Hệ thống tự động theo lịch.
-   Admin/Instructor có thể theo dõi hoặc kết thúc sớm nếu được cấp
    quyền --- đề xuất cần xác nhận.

### 8.3. Các chức năng

1.  Đến giờ kết thúc, ngừng tiếp nhận Submission mới theo chính sách.
2.  Xác định Submission được tiếp nhận hợp lệ trước hạn.
3.  Xử lý các Submission còn trong Queue theo quy tắc đã công bố.
4.  Hoàn tất Scoring Engine.
5.  Tính thứ hạng cuối cùng.
6.  Gỡ trạng thái Freeze.
7.  Chuyển Contest sang trạng thái kết thúc.
8.  Công bố kết quả cuối để thí sinh và người tổ chức tra cứu.
9.  Lưu kết quả và lịch sử điều chỉnh.

### 8.4. Quy tắc cần xác nhận

-   Submission gửi trước hạn nhưng Worker hoàn tất sau hạn có được tính
    không?
-   Có khoảng ân hạn để Queue hoàn tất không?
-   Có cho phép rejudge trước khi công bố chính thức không?
-   Sau khi công bố, ai có quyền điều chỉnh kết quả?
-   Có cần xuất báo cáo kết quả không?

### 8.5. Dữ liệu đầu vào/đầu ra

-   **Đầu vào:** Thời điểm kết thúc, Submission hợp lệ, kết quả chấm và
    scoring configuration.
-   **Đầu ra:** Contest đã kết thúc, điểm cuối và leaderboard chính
    thức.
-   **Dữ liệu gợi ý:** `Contest.ended_at`, `Contest.finalized_at`,
    `Contest.status`, bảng tổng hợp điểm và audit log.

------------------------------------------------------------------------

## B. Luồng phối hợp 8 nhóm nghiệp vụ

``` text
Admin/Instructor
      |
      v
[1. Contest Management]
      |
      v
[2. Contest Configuration]
      |
      v
DRAFT -> SCHEDULED -> đến giờ thi
                           |
                           v
                 [3. Contest Participation]
                           |
                    Contestant Submit
                           |
                           v
                  [4. Contest Judging]
                           |
                    Judge Engine/Worker
                           |
                    Verdict/Test Results
                           |
                           v
                    [5. Scoring Engine]
                           |
                           v
                [6. Leaderboard Management]
                           |
                Đến thời điểm Scoreboard Freeze?
                       /          \
                     Có            Chưa
                     |               |
                     v               |
             [7. Scoreboard Freeze]  |
                     |               |
                     +-------+-------+
                             |
                       Đến giờ kết thúc
                             |
                             v
                 [8. Contest Finalization]
                             |
                    Công bố kết quả cuối
```

## C. Phân biệt 8 nhóm nghiệp vụ với Actor và thành phần kỹ thuật

Tám nhóm trên là các **nhóm chức năng/nghiệp vụ**, không phải tám Actor
và cũng không bắt buộc tương ứng với tám microservice.

  -----------------------------------------------------------------------
  Nhóm                    Thành phần xử lý chính  Ghi chú
  ----------------------- ----------------------- -----------------------
  1\. Contest Management  Backend/Contest module  Quản lý Contest và
                                                  trạng thái

  2\. Contest             Backend/Contest module  Quản lý bài, lịch và
  Configuration                                   luật thi

  3\. Contest             Backend API             Kiểm tra quyền và thời
  Participation                                   gian tham gia

  4\. Contest Judging     Judge Engine/Worker +   Thực thi code; Contest
                          Docker                  module điều phối liên
                                                  kết

  5\. Scoring Engine      Contest module          Tính điểm từ kết quả
                                                  Judge

  6\. Leaderboard         Contest module/query    Sắp xếp và cung cấp
  Management              layer                   bảng xếp hạng

  7\. Scoreboard Freeze   Contest                 Điều khiển chính sách
                          module/scheduler        hiển thị public

  8\. Contest             Contest                 Chốt điểm và công bố
  Finalization            module/background job   kết quả
  -----------------------------------------------------------------------

Không cần tách mỗi nhóm thành một service ngay từ đầu. Có thể triển khai
dưới dạng module trong cùng Backend, giữ ranh giới trách nhiệm rõ ràng;
chỉ cân nhắc tách dịch vụ khi có lý do về tải, mở rộng hoặc vận hành.

## D. Checklist câu hỏi cần chốt trước khi viết SRS

1.  Kỳ thi mở công khai hay cần đăng ký/được mời?
2.  Thời lượng thi chung theo lịch hay tính riêng từ lúc mỗi thí sinh
    bắt đầu?
3.  Thí sinh được chạy thử code bằng sample/custom input trong Contest
    không?
4.  Thí sinh có thấy verdict của bài mình trong lúc thi không?
5.  Submission vào Queue trước hạn nhưng chấm xong sau hạn có được tính
    không?
6.  ACM-ICPC có áp dụng penalty 20 phút cho mỗi lần sai trước AC và
    không phạt bài không AC như ảnh không?
7.  Một Subtask IOI chỉ đạt khi tất cả test trong nhóm AC hay có điểm
    thành phần?
8.  Điểm cao nhất trên từng Subtask được hợp nhất qua nhiều lần Submit
    như thế nào?
9.  Tie-break khi bằng số bài/penalty hoặc tổng điểm là gì?
10. Freeze ẩn verdict cá nhân hay chỉ ẩn dữ liệu trên leaderboard công
    khai?
11. Admin/Jury có xem bảng nội bộ trong thời gian Freeze không?
12. Có cần duyệt kết quả trước khi công bố chính thức không?
13. Có cho phép rejudge sau kỳ thi không?
14. Có hỗ trợ hủy kỳ thi, dời lịch hoặc kết thúc sớm không?
