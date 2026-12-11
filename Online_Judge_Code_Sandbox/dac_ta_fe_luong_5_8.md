# Đặc tả triển khai frontend cho Luồng 5–8

**Trạng thái hiện tại.** Luồng 5 chạy được với backend qua chế độ API. Luồng 6–8 vẫn chạy trên bản demo mock. Xem biến môi trường, danh sách màn hình đã nối và các phần còn chờ API trong [đặc tả tích hợp FE–BE](dac_ta_fe_chi_tiet_button_api_db.md#trạng-thái-tích-hợp-trong-repo).

Tài liệu dùng để chia công việc FE và nghiệm thu bản demo. Đọc cùng [luồng nghiệp vụ](CAC_FLOW_HE_THONG.md) và [đặc tả API/DB](dac_ta_fe_chi_tiet_button_api_db.md). Tên route dưới đây bám theo Next.js App Router của repo. Các quyền và hành vi đánh dấu **Đề xuất** là lựa chọn để dựng demo.

## Màn hình có thể dùng lại

| Luồng | Điểm vào hiện có | Công việc FE trước |
| --- | --- | --- |
| 5 · Kỳ thi | `/contests`, `/contests/[id]`, `/problems/[id]?contestId=…`, `/contests/[id]/scoreboard` | Tái sử dụng form tạo kỳ thi, trang chi tiết, IDE, stepper và BXH. Thay thao tác đổi trạng thái demo bằng các hành động hợp lệ theo vai trò và thời điểm. |
| 6 · Tái chấm | `/setter/[id]` và `/contests/[id]` | Dùng lại tab Test case và hộp thoại tái chấm. Dùng chung UI xem phạm vi, xác nhận và theo dõi batch. |
| 7 · Giám sát | `/proctor`, `/plagiarism` và IDE kỳ thi | Dùng lại danh sách thí sinh, timeline, ma trận tương đồng và so sánh code. Bổ sung chọn kỳ thi, phiên kết nối và xử lý kết quả theo ID. |
| 8 · AI và hồ sơ | Tab AI Tutor trong IDE luyện tập, `/candidates` | Dùng lại khung chat, biểu đồ radar và trình phát code. Bổ sung dữ liệu theo bài/kỳ thi, trạng thái lỗi và xuất báo cáo. |

**Vai trò demo.** CT là thí sinh, PS là người ra đề, PR là giám thị/hội đồng và TA là quản trị tổ chức. Giữ `RoleGuard` hiện tại rồi kiểm tra thêm quyền trên từng hành động và tài nguyên. Chế độ `ALL` chỉ phục vụ trình diễn. Mọi màn hình quản lý dùng kỳ thi, bài hoặc thí sinh thuộc tenant đang chọn.

## Luồng 5 · Tổ chức kỳ thi, tính điểm, đóng băng và công bố

**Đường đi.** PS/TA tạo kỳ thi → CT đăng ký → CT vào IDE và nộp bài → CT xem BXH công khai → PR/TA đối soát → TA công bố. Đề xuất cho PR xem BXH nội bộ khi được phân công, và TA thực hiện công bố. Dùng `/contests` cho danh sách và quản lý theo vai trò. Link BXH lấy `contestId` từ kỳ thi hiện tại.

| Màn hình / vai trò | Nút hoặc thao tác | Khi bấm và trạng thái UI |
| --- | --- | --- |
| Danh sách / PS, TA | **Tạo kỳ thi** | Mở form. Nhập tên, mô tả, giờ bắt đầu, thời lượng hoặc giờ kết thúc, kiểu ACM/IOI, phút freeze, cấu hình giám sát và ghi nhận code. Hiển thị múi giờ ngay cạnh trường ngày giờ. |
| Form / PS, TA | **Thêm bài**, **Lên/Xuống**, **Bỏ bài** | Chọn bài đủ điều kiện công bố, gán mã A/B/C theo thứ tự và xem điểm tối đa nếu IOI. Báo bài trùng và bài chưa có subtask theo dữ liệu fixture. Schema BE có `PUBLISHED`, cần đồng bộ type của FE khi nối nguồn thật. |
| Form / PS, TA | **Lưu nháp** / **Lên lịch** | Lưu nháp và mở trang chi tiết. Lên lịch yêu cầu lịch hợp lệ, ít nhất một bài và số phút freeze nằm trong thời lượng. Hiện bản tóm tắt để xác nhận, sau thành công đổi sang `SCHEDULED`. Giữ giá trị đã nhập khi lỗi. |
| Chi tiết / CT | **Đăng ký** / **Vào thi** / **Tiếp tục làm bài** | Đăng ký ở `SCHEDULED`, sau thành công hiện **Đã đăng ký** và đếm ngược. Khi `RUNNING` hoặc `FROZEN`, người đủ điều kiện bấm vào thi, tải phiên thi và mở bài đầu tiên hoặc bài gần nhất. Nếu thiếu quyền hoặc đã hết giờ, hiện lý do và tải lại trạng thái. |
| IDE kỳ thi / CT | **A / B / C…**, **Chạy thử**, **Nộp bài**, **Bảng xếp hạng** | Chuyển bài giữ đồng hồ chung và bản nháp riêng theo tenant, người dùng, kỳ thi, bài và ngôn ngữ. Nộp kèm `contestId`, hiển thị trạng thái chấm theo submission ID. Khi hết giờ khóa nộp; giữ code để đọc lại. Ẩn AI Tutor trong IDE thi. |
| BXH / CT, PR, TA | **Xem bảng nội bộ** | Chỉ hiện với quyền tương ứng. ACM hiển thị số bài giải, penalty và trạng thái từng bài. IOI hiển thị tổng điểm và điểm từng bài. Render thứ hạng do nguồn dữ liệu trả về. Khi freeze, bản công khai đọc snapshot, ô bị che hiện **Chờ công bố** theo dữ liệu được cấp. |
| Chi tiết / TA | **Chốt và công bố** | Chỉ bật sau giờ thi khi điều kiện đối soát cho phép. Modal hiển thị số bài còn chấm, trạng thái batch và lý do chặn nếu có. Khi nguồn dữ liệu xác nhận `FINALIZED`, tải lại BXH công khai và hiện nhãn **Kết quả chính thức**. Nếu dùng Resolver hiện có, chỉ bắt đầu hiệu ứng công khai sau khi công bố thành công. |

**Trạng thái UI.** `DRAFT → SCHEDULED → RUNNING → FROZEN → ENDED → FINALIZED`. Bỏ qua `FROZEN` nếu cấu hình 0 phút, và có thể qua `SYSTEM_REJUDGE` khi đối soát. `FROZEN` vẫn nhận bài đến giờ kết thúc. Đồng hồ dùng giờ máy chủ và `endAt`, đồng bộ lại khi tải trang hoặc quay lại tab. Dùng trạng thái nộp bài và trạng thái công khai BXH riêng để snapshot có thể tiếp tục bị che trong lúc đối soát. Nguồn công khai và nội bộ trả dữ liệu riêng, cache riêng theo quyền.

**Nghiệm thu.** Đăng ký rồi vào được đúng kỳ thi khi đến giờ. Đổi bài và tải lại vẫn dùng cùng hạn nộp. Trong freeze, CT thấy snapshot và PR/TA có quyền thấy bản nội bộ. Hết giờ khóa nộp. Tái chấm đang chạy chặn công bố. Sau khi công bố, CT thấy kết quả chính thức.

## Luồng 6 · Sửa Test Case lỗi và tái chấm hàng loạt

**Đường đi.** PS mở `/setter/[id]` → sửa test/checker → kiểm tra → lưu → chọn tái chấm. Từ `/contests/[id]`, người có quyền tái chấm chọn một bài trong kỳ hoặc toàn kỳ. Đề xuất cho PS thao tác với bài được giao và TA thao tác với kỳ thi của tenant.

| Màn hình | Nút hoặc thao tác | Khi bấm và trạng thái UI |
| --- | --- | --- |
| Tab Test case / Checker | **Sửa test**, **Tải bộ test**, **Kiểm tra thay đổi** | Mở form sửa input/expected output hoặc chọn bộ test; thao tác checker đi qua tab Checker hiện có. Hiển thị lỗi kiểm tra theo từng mục và giữ thay đổi khi cần sửa lại. |
| Tab Test case / Checker | **Lưu thay đổi** | Lưu riêng bước sửa test. Khi thành công, hiển thị phiên bản đã lưu hoặc thời điểm lưu, kèm lời nhắc đánh giá các bài nộp bị ảnh hưởng. Khóa tạo batch khi còn thay đổi chưa lưu. |
| Trang bài / kỳ thi | **Tái chấm hàng loạt** | Mở modal chọn phạm vi **Bài này**, **Một bài trong kỳ thi** hoặc **Toàn kỳ thi** tùy điểm vào. Yêu cầu lý do, hiển thị số lượng dự kiến nếu nguồn dữ liệu có trả và cảnh báo kết quả/thứ hạng có thể đổi. |
| Modal | **Xác nhận tái chấm** / **Hủy** | Khi gửi, khóa xác nhận để tránh thao tác lặp. Nếu server trả `batchId`, mở khung tiến độ. Khi lỗi, giữ lý do và lựa chọn. Retry cùng yêu cầu khi kết quả gửi chưa rõ dùng lại khóa idempotency. |
| Tiến độ | **Xem chi tiết**, **Ẩn**, **Xem BXH** | Hiện đang đợi, đang chạy, hoàn tất, hoàn tất có lỗi hoặc thất bại. Hiển thị số thành công/thất bại và tổng số. Rời màn hình hoặc tải lại vẫn tra được batch theo ID. Sau khi cập nhật điểm xong, liên kết về BXH tương ứng. |

Giữ trạng thái batch riêng với trạng thái kỳ thi. Kỳ thi đang mở vẫn nhận bài theo Luồng 5. Nếu nguồn dữ liệu hỗ trợ retry các mục lỗi, đặt nút **Thử lại bài lỗi** trong chi tiết batch. **Đề xuất demo:** khóa tái chấm sau `FINALIZED` cho tới khi có chính sách sửa kết quả đã công bố.

**Nghiệm thu.** Sửa và lưu test xong mới tạo batch. Chọn đúng bài hoặc toàn kỳ. Bấm xác nhận liên tiếp chỉ tạo một batch. Tải lại vẫn xem đúng tiến độ. Kịch bản có lỗi một phần thể hiện số lỗi và BXH công khai tiếp tục theo quy tắc freeze.

## Luồng 7 · Giám sát phòng thi và quét đạo văn

### Trong giờ thi

| Màn hình | Nút hoặc thao tác | Khi bấm và trạng thái UI |
| --- | --- | --- |
| Vào thi / CT | **Bắt đầu làm bài** / **Bật toàn màn hình** | Hiện nội dung giám sát trước khi bắt đầu theo cấu hình kỳ thi. Nếu kỳ yêu cầu fullscreen, kích hoạt từ thao tác bấm nút và hiện trạng thái khi trình duyệt từ chối. |
| IDE / CT | Tự ghi nhận sự kiện | Khi proctoring bật và phiên thi còn hiệu lực, ghi nhận rời tab, mất focus, thoát fullscreen và dán nhiều ký tự trong editor theo cấu hình. Gom sự kiện gần nhau, gửi theo phiên, hiển thị thông báo ngắn hoặc cảnh báo từ giám thị. Dừng listener khi kết thúc hoặc rời phiên. |
| `/proctor` / PR, TA | **Chọn kỳ thi**, tìm kiếm, lọc loại sự kiện, **Xem chi tiết** | Hiện danh sách, mức cảnh báo từ nguồn dữ liệu và thời điểm cập nhật. Chọn thí sinh để mở timeline và bằng chứng được cấp quyền. Hiện **Đang kết nối lại** khi mất luồng cập nhật rồi tải bù khi kết nối lại. |
| Chi tiết thí sinh / người có quyền | **Gửi cảnh báo**, **Đánh dấu theo dõi**, **Hủy kết quả** | Cảnh báo mở hộp nhập nội dung. Theo dõi cập nhật nhãn trong danh sách. Hủy kết quả yêu cầu lý do và xác nhận kèm đúng tên thí sinh, kỳ thi. Cập nhật UI và audit theo phản hồi thành công. |

Sự kiện là tín hiệu để giám thị xem xét. Đề xuất mock bằng loại sự kiện, thời điểm và số ký tự paste. Nội dung clipboard, IP hoặc fingerprint cần phạm vi thu thập và quyền xem được chốt trước khi nối dữ liệu thật.

### Sau giờ thi

| Màn hình | Nút hoặc thao tác | Khi bấm và trạng thái UI |
| --- | --- | --- |
| `/plagiarism` / PR, TA | **Quét đạo văn** | Chọn kỳ thi đã kết thúc, một bài hoặc toàn kỳ và ngưỡng tương đồng. Giữ ngưỡng demo hiện có 85%. Khi xác nhận, hiển thị tiến độ theo `jobId`, khóa tạo trùng, có trạng thái lỗi và kết quả rỗng. |
| Kết quả quét | **Xem so sánh** hoặc chọn ô ma trận | Mở `CodeDiffPanel` với hai submission ở chế độ chỉ đọc. Hiện bài, ngôn ngữ, điểm tương đồng và các đoạn được đánh dấu. Có thể lọc cặp theo bài, mức tương đồng và trạng thái rà soát. |
| Chi tiết cặp | **Đánh dấu cần xem xét**, **Bỏ cờ** | Lưu quyết định và ghi chú theo cặp. Nếu cần xử lý kết quả thi, điều hướng sang hồ sơ giám sát của thí sinh để dùng hành động có xác nhận. |

**Nghiệm thu.** Sự kiện một phiên xuất hiện trên đúng kỳ thi. Đổi kỳ hoặc tải lại khôi phục đúng danh sách. Giám thị gửi cảnh báo tới đúng người. Sau giờ thi có thể quét, mở đúng cặp code và lưu kết luận rà soát.

## Luồng 8 · AI Tutor và hồ sơ năng lực ứng viên

### AI Tutor trong IDE luyện tập

| Nút hoặc thao tác | Khi bấm và trạng thái UI |
| --- | --- |
| **Hỏi AI** từ kết quả Run/Submit hoặc tab **AI Tutor** | Mở tab hiện có và đưa ngữ cảnh của bài đang mở vào biểu mẫu. Ưu tiên hiện nút từ các verdict `WA`, `TLE`, `MLE`, `RE`, `CE`. Dùng mã hiện tại, ngôn ngữ, verdict và thông báo lỗi được phép hiển thị. |
| **Giải thích lỗi**, **Gợi ý thuật toán**, **Gửi** | Chip chọn loại yêu cầu. Nút Gửi khóa khi đang chờ. Render Markdown và code an toàn, có trạng thái đang trả lời và nút **Thử lại** khi lỗi mạng. |
| UI theo quyền và quota | Ẩn tab và CTA trong IDE thi. Khi backend trả từ chối vì đang thi hoặc hết quota, hiển thị lý do phù hợp và giữ nội dung câu hỏi. Mock dùng phản hồi hoàn chỉnh trước theo `analyticsApi.askAiTutor`; UI có thể nối SSE khi contract thống nhất. |

### Hồ sơ ứng viên và Code Playback

| Màn hình | Nút hoặc thao tác | Khi bấm và trạng thái UI |
| --- | --- | --- |
| IDE kỳ thi / CT | Thông báo ghi nhận code | Hiển thị trước khi vào thi nếu kỳ bật playback. Fixture gồm các lần thay đổi editor có timestamp và mốc Run/Submit; gắn dữ liệu theo phiên, bài và ngôn ngữ. |
| `/candidates` / TA | **Chọn kỳ thi**, tìm ứng viên, **Xem hồ sơ** | Hiện điểm, số lần thử, lịch sử bài nộp và cảnh báo được cấp quyền. Radar gồm hiệu quả thời gian, hiệu quả bộ nhớ, tốc độ hoàn thành, chất lượng mã và xử lý biên. Hiện riêng trạng thái thiếu dữ liệu cho trục hoặc hồ sơ chưa có kết quả. |
| Hồ sơ ứng viên | **So sánh trung bình** | Bật lớp trung bình cùng đợt tuyển khi có dữ liệu. Chú giải rõ hai lớp và thang điểm. Điểm radar lấy từ fixture hoặc báo cáo trả về. |
| Code Playback | **Phát/Tạm dừng**, chọn tốc độ, kéo thanh thời gian, bấm mốc **Run/Submit** | Dùng lại player, tải bản ghi theo ứng viên và bài. Tua cập nhật code chỉ đọc tại timestamp đã chọn. Hiện trạng thái rỗng nếu kỳ không bật hoặc chưa có bản ghi. |
| Hồ sơ / danh sách | **Xuất báo cáo** → **CSV** / **PDF** | Chọn phạm vi ứng viên hoặc kỳ thi. Demo có thể tải CSV từ fixture theo đúng bộ lọc. PDF hiển thị trạng thái khả dụng từ service; khi nối thật, tải báo cáo do API cung cấp và báo lỗi tải. |

**Đợt sau.** Thêm **Tiến độ học tập** cho CT nếu triển khai phần Learner Profile trong đặc tả tổng. Có thể đi từ **Lịch sử nộp bài** để xem số bài đã giải theo độ khó/tag và lịch luyện tập.

**Nghiệm thu.** Hỏi AI trong luyện tập có đủ phản hồi thành công, lỗi và hết quota. Mở cùng bài trong IDE thi thì AI Tutor bị ẩn. TA đổi kỳ thi hoặc ứng viên thì toàn bộ báo cáo và playback đổi đồng bộ. Tua đến mốc Submit nhìn thấy đúng mã ở thời điểm đó. Tải CSV đúng phạm vi đã chọn.

## Thứ tự giao việc FE

1. **Luồng 5 · Xương sống kỳ thi.** Làm tạo/lên lịch, đăng ký/vào thi, đồng hồ, IDE nộp bài, BXH ACM/IOI, freeze và công bố. Dùng lại nút, dialog, badge và toast trong UI hiện có.
2. **Luồng 6 · Biên tập và đối soát.** Làm sửa/lưu test, modal tái chấm dùng chung, tiến độ theo ID và cập nhật lại điều kiện công bố/BXH.
3. **Luồng 7 · Giám sát.** Nối IDE với dashboard mẫu, triển khai timeline và hành động giám thị, sau đó nối job quét với bảng kết quả và code diff.
4. **Luồng 8 · AI và báo cáo.** Hoàn thiện nút AI từ IDE luyện tập, đồng thời làm bộ lọc hồ sơ, radar, playback và xuất CSV mẫu.

### Mock trước, nối API sau

Khởi động bằng `npm run dev` trong thư mục `frontend` và chọn vai trò **Tất cả** để bấm thử cả quản trị lẫn thí sinh trong một phiên. Tại **Kỳ thi**, tạo nháp, lên lịch, đăng ký, rồi dùng các nút **Demo · Đến giờ…** để đi nhanh tới giờ mở đề, đóng băng và kết thúc. Bấm BXH từ chi tiết của kỳ đang thử. Dữ liệu đã nhập và tiến độ mô phỏng lưu theo tenant trong bộ nhớ trình duyệt.

Màn **Soạn đề & Test case** có đường sửa/lưu test và tái chấm. Ở **Quét đạo văn**, chọn kỳ **Olympic Tin học — Tuần 3** và quét toàn kỳ để dùng bộ cặp so sánh mẫu. Ở **Hồ sơ ứng viên**, chọn kỳ **Vòng test tuyển dụng Backend — đợt 12** để xem radar, playback và tải CSV mẫu. Bản ghi thực hiện trong IDE mock xuất hiện ở phần **Bản ghi từ IDE mock** của kỳ bật Code Playback.

- Dùng chung dữ liệu mẫu theo `tenantId`, `contestId`, `problemId` và `userId`. Dựng hai kỳ thi ACM/IOI, một kỳ freeze, một batch lỗi một phần, một cặp code có đánh dấu và một hồ sơ thiếu playback. Dùng một nguồn thời gian giả lập để demo chạy qua các mốc.
- Đặt lớp truy cập mock cùng giao diện với service để thao tác ở màn hình này cập nhật dữ liệu màn hình kia. Tận dụng `contestsApi`, `proctoringApi`, `analyticsApi` và luồng nộp hiện có. Các wrapper FE hiện có chưa xác nhận endpoint tương ứng đã chạy ở BE.
- Chốt cùng BE các contract còn thiếu cho builder/lên lịch, trạng thái batch, kết quả scan, timeline, quyền công bố và dữ liệu báo cáo. Dùng polling khi mock job và giữ cùng mô hình trạng thái khi tích hợp realtime.
- Mỗi màn cần trạng thái đang tải, rỗng, lỗi và thiếu quyền. Khi gửi mutation, khóa nút trong lúc chờ, báo kết quả sau phản hồi và giữ form khi lỗi. Modal hỗ trợ bàn phím và trả focus về nút mở.
