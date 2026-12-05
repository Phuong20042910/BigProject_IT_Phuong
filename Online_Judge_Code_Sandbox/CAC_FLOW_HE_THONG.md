# Các luồng nghiệp vụ hệ thống Online Code Judge & Contest Engine

Tài liệu này phân rã các luồng từ tài liệu phân tích nghiệp vụ và các màn hình frontend hiện có. Các bước là mô hình nghiệp vụ dự kiến; frontend hiện dùng dữ liệu giả lập, không đồng nghĩa các dịch vụ phía sau đã được triển khai. Những quy tắc chưa được nguồn xác định được ghi là **cần chốt**.

## 1. Phạm vi và vai trò

- **Học viên/thí sinh:** luyện tập, tham gia thi, nộp bài và xem kết quả.
- **Người ra đề:** soạn đề, quản lý test case và chuẩn bị bài cho kỳ thi.
- **Người tổ chức:** cấu hình, vận hành và công bố kết quả kỳ thi.
- **Hội đồng/giám thị:** duyệt đề, giám sát và xem xét dấu hiệu bất thường.
- **Quản trị tổ chức và nền tảng:** quản lý người dùng, tài nguyên và vận hành hệ thống.
- **Judge Engine, worker, sandbox và Contest Engine:** thành phần xử lý nội bộ, không phải người dùng đăng nhập.

Một người có thể đảm nhiệm nhiều vai trò. Quyền thực tế cần được kiểm tra ở backend theo tổ chức và ngữ cảnh.

```mermaid
flowchart LR
    A[Soạn và duyệt đề] --> B[Luyện tập]
    A --> C[Tạo và tổ chức kỳ thi]
    B --> D[Chấm bài]
    C --> D
    D --> E[Kết quả bài nộp]
    E --> B
    E --> F[Tính điểm và xếp hạng]
    F --> G[Công bố kết quả]
```

### Tổng hợp 8 luồng chính của hệ thống (Đề tài 07)

| Nhóm | Luồng | Mục chi tiết trong tài liệu |
| :--- | :--- | :--- |
| **Nhóm A — Luồng lõi** *(Core Online Judge & Contest)* | **Luồng 1:** Nhận diện Tổ chức (Tenant), Xác thực & Phân quyền | Mục 2 |
| | **Luồng 2:** Soạn đề, Kiểm chuẩn & Công bố đề *(Problem Authoring Flow)* | Mục 4 |
| | **Luồng 3:** Chạy thử mã nguồn — `Run Code` *(Dry-Run Flow)* | Mục 3.1 – 3.2 |
| | **Luồng 4:** Nộp bài chính thức & Chấm trong Docker Sandbox — `Submit & Judge` *(Trái tim hệ thống)* | Mục 3.3 & Mục 7 |
| | **Luồng 5:** Tổ chức Kỳ thi, Tính điểm, Đóng băng & Công bố *(Contest Engine Flow)* | Mục 5 |
| **Nhóm B — Luồng vận hành & mở rộng** *(Enterprise Features)* | **Luồng 6:** Sửa Test Case lỗi & Tái chấm hàng loạt *(Bulk Re-judge Flow)* | Mục 8 |
| | **Luồng 7:** Giám sát phòng thi & Quét đạo văn mã nguồn *(Anti-Cheat Flow)* | Mục 6.1 & Mục 9 |
| | **Luồng 8:** Hỗ trợ AI Tutor & Hồ sơ Năng lực Ứng viên *(AI & B2B Analytics Flow)* | Mục 3.4 & Mục 10 |

## 2. Truy cập và phân quyền

**Vai trò:** tất cả người dùng. **Điều kiện:** có tài khoản và quyền phù hợp theo chính sách hệ thống.

1. Người dùng đăng nhập và chọn tổ chức/ngữ cảnh nếu được phép.
2. Hệ thống xác thực, xác định vai trò và hiển thị chức năng tương ứng.
3. Mỗi yêu cầu đọc hoặc thay đổi dữ liệu được kiểm tra quyền theo tài nguyên và tổ chức.
4. Nếu thông tin đăng nhập không hợp lệ, phiên hết hạn hoặc quyền không đủ, hệ thống từ chối và thông báo phù hợp.

**Kết quả:** người dùng truy cập được các chức năng được cấp. Frontend hiện có chuyển vai trò và tổ chức phục vụ demo; cơ chế xác thực và phân quyền thực tế cần thiết kế riêng.

## 3. Luyện tập

### 3.1. Chọn bài và làm bài

**Vai trò:** học viên. **Điều kiện:** bài được công bố và người dùng có quyền truy cập.

1. Học viên mở danh sách, tìm hoặc lọc bài, rồi chọn một bài.
2. Hệ thống hiển thị đề, định dạng input/output, ràng buộc, ví dụ và giới hạn tài nguyên.
3. Học viên chọn ngôn ngữ, viết hoặc sửa mã trong editor.
4. Học viên có thể chạy thử, nộp bài hoặc xem lịch sử bài nộp.

**Ngoại lệ:** bài không tồn tại, chưa công bố hoặc người dùng không có quyền: hệ thống không cung cấp nội dung hạn chế.

### 3.2. Chạy thử

1. Học viên chọn dữ liệu mẫu hoặc nhập dữ liệu tùy chỉnh nếu chức năng này được hỗ trợ, sau đó yêu cầu chạy.
2. Hệ thống kiểm tra ngôn ngữ, mã nguồn, kích thước dữ liệu và giới hạn sử dụng; tạo tác vụ chạy trong môi trường cách ly.
3. Worker biên dịch nếu cần, thực thi và trả output, lỗi cùng thông tin tài nguyên được phép xem.
4. Học viên xem kết quả và sửa code. Lỗi biên dịch, quá thời gian hoặc lỗi hệ thống được hiển thị tương ứng.

**Cần chốt:** chạy thử có tạo bản ghi lịch sử riêng không, giới hạn tần suất và thông tin tài nguyên được công bố.

### 3.3. Nộp bài và xem lịch sử

1. Học viên gửi mã nguồn, ngôn ngữ và mã bài. Backend xác thực, kiểm tra tính hợp lệ và quyền nộp.
2. Hệ thống tạo một submission mới, đưa tác vụ vào hàng đợi và trả mã theo dõi.
3. Judge xử lý theo flow ở mục 7; giao diện hiển thị trạng thái và kết quả khi có.
4. Học viên mở lịch sử, xem mã nguồn và chi tiết kết quả trong phạm vi được phép, sau đó có thể sửa và nộp lại.

Mỗi lần nộp giữ lịch sử riêng. Không tiết lộ input, đáp án hoặc thông tin của hidden test ngoài chính sách được phép. Nếu tiếp nhận thất bại, hệ thống thông báo để người dùng thử lại; nếu lỗi xử lý sau khi nhận, submission được ghi nhận là lỗi hệ thống.

### 3.4. AI Tutor

1. Học viên yêu cầu giải thích lỗi hoặc gợi ý từ ngữ cảnh bài và bài nộp được phép sử dụng.
2. Hệ thống kiểm tra quyền và chính sách trong ngữ cảnh hiện tại, gửi yêu cầu tới dịch vụ AI nếu được bật.
3. Học viên nhận phản hồi hoặc thông báo dịch vụ không khả dụng.

**Cần chốt:** dữ liệu được gửi cho AI, giới hạn sử dụng, mức độ gợi ý và việc có cho phép AI trong kỳ thi hay không.

## 4. Quản lý đề bài

### 4.1. Tạo và cấu hình đề

**Vai trò:** người ra đề. **Điều kiện:** có quyền tạo đề trong phạm vi tương ứng.

1. Tạo bản nháp, nhập tiêu đề, mô tả, định dạng vào/ra, ràng buộc và ví dụ.
2. Cấu hình ngôn ngữ, giới hạn thời gian và bộ nhớ, cùng phương thức so sánh kết quả.
3. Tạo hoặc tải test case; phân biệt sample công khai và hidden test. Với bài IOI, nhóm test vào subtask và cấu hình điểm.
4. Lưu bản nháp; hệ thống kiểm tra các trường bắt buộc và báo lỗi cấu hình.

### 4.2. Kiểm tra, duyệt và công bố

1. Người ra đề kiểm tra bộ test và có thể chạy lời giải tham chiếu, benchmark hoặc checker nếu được hỗ trợ.
2. Gửi đề để hội đồng xem xét. Hội đồng kiểm tra nội dung, test và cấu hình.
3. Nếu cần sửa, hội đồng trả lại kèm nhận xét; người ra đề chỉnh sửa và gửi lại.
4. Khi được chấp thuận, người có quyền công bố đề hoặc đưa phiên bản đề vào kỳ thi.

**Kết quả:** đề sẵn sàng sử dụng theo quyền truy cập. **Cần chốt:** trạng thái duyệt, ai được công bố, cách quản lý phiên bản và ảnh hưởng của việc sửa đề sau khi đã có submission.

## 5. Tổ chức kỳ thi

### 5.1. Tạo và cấu hình

1. Người tổ chức tạo kỳ thi ở trạng thái `DRAFT`, nhập tên và thông tin cơ bản.
2. Chọn bài và phiên bản đề; cấu hình thời gian, đối tượng tham gia và quy tắc nộp.
3. Chọn cách tính điểm ACM-ICPC hoặc IOI, cấu hình hiển thị bảng xếp hạng và freeze nếu áp dụng.
4. Hệ thống kiểm tra cấu hình. Khi hợp lệ, người tổ chức chuyển kỳ thi sang `SCHEDULED`.
5. Đến thời điểm bắt đầu, hệ thống mở kỳ thi theo lịch. Các trạng thái đang diễn ra, kết thúc và hủy là phần cần hoàn thiện trong thiết kế vòng đời.

**Ngoại lệ:** cấu hình thiếu, thời gian không hợp lệ hoặc bài không sẵn sàng thì không thể lên lịch. Cần chốt điều kiện sửa, hủy và thông báo cho thí sinh.

### 5.2. Tham gia và nộp bài

1. Thí sinh xem kỳ thi được phép tham gia; đăng ký hoặc được cấp quyền theo cấu hình.
2. Khi kỳ thi mở, hệ thống kiểm tra quyền và thời gian, hiển thị đề cùng thời gian còn lại.
3. Thí sinh chọn bài, viết code và nộp. Backend kiểm tra kỳ thi, người tham gia, bài, ngôn ngữ và thời điểm nhận bài.
4. Submission được gắn với thí sinh, kỳ thi và bài; Judge chấm theo mục 7.
5. Kết quả hợp lệ được chuyển cho Contest Engine để tính điểm và cập nhật thông tin hiển thị.

Nếu chưa đến giờ, đã hết giờ hoặc không đủ quyền, hệ thống từ chối thao tác tương ứng. **Cần chốt:** thời điểm xác định hạn nộp, chính sách tham gia muộn và kết quả thí sinh được xem trong khi thi.

### 5.3. Tính điểm và xếp hạng

- **ACM-ICPC:** xếp theo số bài giải được giảm dần, sau đó penalty tăng dần. Với ví dụ trong tài liệu, mỗi bài AC có penalty bằng thời điểm AC tính từ đầu kỳ thi cộng 20 phút cho mỗi lần nộp lỗi trước AC; bài chưa AC không cộng penalty.
- **IOI/Olympiad:** bài có các subtask với điểm riêng; tài liệu mô tả tổng điểm cao nhất đạt được trên từng subtask độc lập.

Sau khi nhận kết quả chấm, hệ thống áp dụng luật của kỳ thi, tính điểm, cập nhật thứ hạng và cung cấp bảng phù hợp với quyền xem. **Cần chốt:** verdict nào bị phạt, xử lý hòa, quy tắc tổng hợp điểm qua nhiều lần nộp và ảnh hưởng của chấm lại.

### 5.4. Freeze và công bố

1. Nếu áp dụng freeze, đến thời điểm cấu hình hệ thống hạn chế thông tin mới trên bảng công khai. Tài liệu nguồn nêu ví dụ 60 phút cuối.
2. Thí sinh vẫn nộp bài và Judge vẫn chấm; thông tin công khai hiển thị theo chính sách freeze.
3. Hết giờ, hệ thống ngừng nhận các bài không hợp lệ theo quy định và tiếp tục xử lý bài đã nhận hợp lệ.
4. Người tổ chức kiểm tra các tác vụ còn chờ, xử lý bất thường hoặc chấm lại nếu cần, sau đó mở bảng và công bố kết quả chính thức theo quy trình được duyệt.

**Cần chốt:** ai nhìn thấy kết quả trong freeze, cách mở bảng, thời hạn xử lý khiếu nại và người có quyền xác nhận kết quả.

## 6. Giám sát và quản trị

### 6.1. Giám sát và rà soát

1. Giám thị mở kỳ thi hoặc phòng thi được phân công và xem tình trạng thí sinh, bài nộp và cảnh báo theo quyền.
2. Khi có dấu hiệu bất thường, giám thị xem chi tiết, ghi nhận và chuyển cho người có thẩm quyền xử lý.
3. Với kết quả so sánh mã nguồn, hội đồng xem các cặp bài và ngữ cảnh liên quan trước khi đưa ra quyết định.
4. Lưu quyết định và lý do theo quy trình tổ chức.

**Cần chốt:** loại sự kiện được thu thập, chính sách riêng tư, ngưỡng cảnh báo, quy trình khiếu nại và quyền xem dữ liệu.

### 6.2. Quản trị tổ chức và nền tảng

1. Quản trị tổ chức mời hoặc quản lý người dùng, cấp vai trò và theo dõi hạn mức được cấp.
2. Quản trị nền tảng quản lý tổ chức, theo dõi hàng đợi, worker và sức khỏe dịch vụ.
3. Khi có sự cố hoặc vượt hạn mức, người có quyền kiểm tra trạng thái và thực hiện thao tác khắc phục theo chính sách.
4. Các thay đổi quản trị quan trọng cần có lịch sử và người thực hiện.

Các màn hình tenant, platform, hồ sơ ứng viên, giám sát và so sánh mã hiện xuất hiện trong frontend demo; phạm vi vận hành thực tế cần xác định thêm.

## 7. Chấm bài và xử lý lỗi

**Đầu vào:** submission hợp lệ hoặc yêu cầu chạy thử, ngôn ngữ, mã nguồn, cấu hình bài và bộ test tương ứng.

1. Backend lưu yêu cầu và đưa tác vụ vào hàng đợi; trạng thái đề xuất là `PENDING`.
2. Worker nhận tác vụ, chuyển sang `PROCESSING`, chuẩn bị môi trường cách ly và biên dịch nếu ngôn ngữ yêu cầu.
3. Nếu biên dịch thất bại, ghi verdict `CE`. Nếu thành công, chạy từng test theo giới hạn tài nguyên.
4. Thu thập output, mã thoát, thời gian và bộ nhớ; so sánh theo checker và tổng hợp kết quả hoặc điểm subtask.
5. Lưu kết quả, chuyển trạng thái sang `COMPLETED`, thông báo cho giao diện và chuyển kết quả bài thi sang Contest Engine.
6. Dọn tài nguyên sandbox. Nếu worker hoặc hạ tầng lỗi, ghi nhận lỗi, xử lý thử lại theo chính sách và chuyển `FAILED` khi không thể hoàn tất.

Verdict thường gặp: `AC` đúng, `WA` sai kết quả, `TLE` quá thời gian, `MLE` quá bộ nhớ, `RE` lỗi chạy, `CE` lỗi biên dịch. Trạng thái xử lý khác verdict: một bài `COMPLETED` vẫn có thể có verdict `WA`.

**Cần chốt:** giới hạn retry, chống xử lý trùng, cách chấm lại và cập nhật bảng điểm, cách phân biệt lỗi hạ tầng với lỗi chương trình, cũng như cơ chế cách ly thực tế.

## 8. Sửa Test Case lỗi & Tái chấm hàng loạt — Bulk Re-judge (Luồng 6)

**Vai trò:** người ra đề, quản trị tổ chức/nền tảng. **Điều kiện:** phát hiện test case sai dữ liệu, sai đáp án mẫu hoặc lỗi checker làm ảnh hưởng đến kết quả các bài đã nộp.

1. Người ra đề/Quản trị tải lại bộ test case hoặc checker đã sửa cho bài toán tương ứng.
2. Kích hoạt lệnh **Bulk Re-judge** (cho một bài toán hoặc toàn bộ kỳ thi).
3. Backend tìm toàn bộ các submission bị ảnh hưởng và đẩy lại vào hàng đợi Redis/BullMQ với **độ ưu tiên thấp (`LOW`)** để không làm nghẽn bài nộp trực tiếp của thí sinh đang thi (`HIGH`).
4. Judge Worker chấm lại từng submission theo bộ test mới và ghi nhận kết quả cập nhật.
5. Nếu thuộc kỳ thi, Contest Engine tự động tính lại điểm, penalty (ACM-ICPC) hoặc điểm subtask (IOI) và cập nhật lại bảng xếp hạng.
6. Hệ thống ghi nhận audit log (ai kích hoạt, lý do, số lượng bài thay đổi verdict/thứ hạng) và thông báo khi hoàn tất.

**Cần chốt:** có cho phép re-judge sau khi kỳ thi đã `FINALIZED` không, lưu lịch sử verdict cũ/mới thế nào và giới hạn số job re-judge chạy đồng thời.

## 9. Giám sát phòng thi & Quét đạo văn mã nguồn — Anti-Cheat (Luồng 7)

Luồng chống gian lận gồm 2 pha tách biệt theo thời điểm:

### 9.1. Giám sát phòng thi thời gian thực (Proctoring Telemetry — trong lúc thi)

**Vai trò:** thí sinh (nguồn sự kiện), giám thị (`Proctor`).

1. Khi kỳ thi bật Proctoring, trình duyệt thí sinh ghi nhận các sự kiện bất thường: rời tab/mất focus (`TAB_SWITCH`, `WINDOW_BLUR`), dán đoạn code lớn bất thường từ clipboard ngoài (`LARGE_PASTE`), hoặc gửi thông tin IP/Device Fingerprint.
2. Client gửi sự kiện về Backend theo batch hoặc thời gian thực; Backend cộng dồn **Risk Score** và phát hiện trùng lặp IP/thiết bị giữa nhiều tài khoản đang thi đồng thời.
3. Khi vượt ngưỡng cảnh báo, Backend đẩy thông báo qua WebSocket lên Dashboard của giám thị kèm timeline vi phạm và đoạn code vừa dán (nếu có).
4. Giám thị xem xét và thực hiện hành động: gửi tin nhắn cảnh cáo trực tiếp tới màn hình thí sinh, đánh dấu theo dõi, hoặc **hủy kết quả bài thi (`Disqualify`)** kèm lý do lưu audit log.

### 9.2. Quét đạo văn mã nguồn bằng AST (Plagiarism Detection — sau lúc thi)

**Vai trò:** giám thị, hội đồng hoặc quản trị tổ chức.

1. Sau khi kỳ thi kết thúc (hoặc khi được kích hoạt thủ công), hệ thống đẩy tác vụ quét đạo văn chạy nền cho danh sách bài nộp hợp lệ của từng bài toán.
2. Engine phân tích mã nguồn thành **Cây cú pháp trừu tượng (AST)** (ví dụ qua Tree-sitter), loại bỏ comment/khoảng trắng và chuẩn hóa tên định danh (biến, hàm) để tránh bị qua mặt bằng cách đổi tên biến.
3. Áp dụng thuật toán **Winnowing (k-gram hashing)** để tính độ tương đồng giữa các cặp bài nộp và sinh **Ma trận tương đồng (Similarity Matrix)**.
4. Các cặp có độ tương đồng vượt ngưỡng (ví dụ $\ge 85\%$) được gắn cờ đỏ; giám thị mở màn hình so sánh song song 2 bài code (bôi đỏ khối logic trùng khớp) trước khi ra quyết định kỷ luật hoặc bỏ qua (`False Positive`).

**Cần chốt:** danh sách sự kiện được phép thu thập theo chính sách riêng tư, công thức tính Risk Score, ngưỡng cảnh báo đạo văn theo từng ngôn ngữ và quy trình khiếu nại.

## 10. Hỗ trợ AI Tutor & Hồ sơ Năng lực Ứng viên — AI & B2B Analytics (Luồng 8)

### 10.1. AI Tutor theo ngữ cảnh (mở rộng Mục 3.4)

1. Học viên bấm **"Hỏi AI"** khi bài nộp bị `WA`, `TLE`, `MLE`, `RE` hoặc `CE`.
2. Backend kiểm tra 2 điều kiện bắt buộc:
   - Bài toán **không** thuộc kỳ thi đang ở trạng thái `RUNNING`/`FROZEN` (nếu đang thi, trả về `403 Forbidden` để chống gian lận).
   - Tổ chức (Tenant) vẫn còn **quota lượt gọi AI** trong tháng.
3. Backend tổng hợp ngữ cảnh gồm đề bài, mã nguồn hiện tại và thông tin lỗi (ẩn dữ liệu hidden test), gửi tới dịch vụ LLM kèm chỉ dẫn phong cách *Socratic* (giải thích nguyên nhân lỗi, gợi ý hướng tối ưu, không đưa thẳng code đáp án) và stream phản hồi (SSE) về giao diện.

### 10.2. Hồ sơ Năng lực Ứng viên: Biểu đồ Radar 5 chiều & Code Playback (Tuyển dụng B2B)

**Vai trò:** ứng viên (ghi nhận trong lúc làm bài), quản trị tổ chức / nhà tuyển dụng (xem báo cáo).

1. **Ghi nhận Code Playback:** Trong lúc ứng viên làm bài trên Monaco Editor (khi kỳ thi bật tính năng này), Frontend định kỳ gửi các gói thay đổi mã nguồn (*keystroke deltas* gắn mốc thời gian) về Backend/Object Storage.
2. **Tổng hợp Biểu đồ Radar 5 chiều:** Sau khi hoàn tất bài thi, hệ thống tổng hợp dữ liệu chấm và hành vi để đánh giá 5 trục năng lực: *Hiệu quả thuật toán (Time Efficiency)*, *Tối ưu bộ nhớ (Memory Efficiency)*, *Tốc độ hoàn thành (Speed)*, *Độ sạch mã nguồn (Code Style)* và *Xử lý biên ngoại lệ (Corner Cases)*.
3. **Xem lại & Đánh giá:** Nhà tuyển dụng mở hồ sơ ứng viên để xem biểu đồ Radar (có thể đối chiếu với mức trung bình đợt tuyển) và tua phát lại quá trình gõ code như video (kèm các mốc sự kiện Run/Submit và biểu đồ nhịp độ gõ phím) để đánh giá luồng tư duy giải quyết vấn đề.

**Cần chốt:** công thức trọng số của từng trục Radar, thời hạn lưu trữ dữ liệu Code Playback và cơ chế thông báo cho ứng viên trước khi bật ghi nhận.

## 11. Thứ tự xây dựng đề xuất

1. Quản lý đề, test case và quyền truy cập cơ bản.
2. Luyện tập, tiếp nhận submission và chấm trong sandbox.
3. Tạo kỳ thi, tham gia, tính điểm và bảng xếp hạng.
4. Freeze, công bố, vận hành tin cậy và chấm lại.
5. Giám sát, quản trị mở rộng và AI Tutor theo phạm vi được thống nhất.

Thứ tự này có thể điều chỉnh theo mục tiêu sản phẩm. Nguồn tham chiếu chính là `phan_tich_nghiep_vu_online_code_judge_contest_engine_v2.md` cùng cấu trúc màn hình trong `frontend/src`.
