# BigProject IT Phuong

Repository tổng hợp tài liệu đề tài và các dự án phần mềm đang được phát triển. Mỗi dự án có thư mục, công nghệ và hướng dẫn chạy riêng; repository hiện chưa có một lệnh chạy chung ở thư mục gốc.

## Cấu trúc repository

| Thư mục / tệp | Nội dung |
|---|---|
| [`Online_Judge_Code_Sandbox/`](Online_Judge_Code_Sandbox/) | Nền tảng Online Judge đa tổ chức: frontend Next.js, backend NestJS, PostgreSQL/Prisma và các luồng xác thực, quản lý bài tập, chạy thử code. |
| [`High_Concurrency_Flash_Sale/`](High_Concurrency_Flash_Sale/) | FlashStage, bản demo frontend cho hệ thống flash sale và bán vé; hiện tập trung vào các luồng giao diện mô phỏng. |
| [`de_tai_chi_tiet/`](de_tai_chi_tiet/) | Đặc tả và phân tích kỹ thuật cho các đề tài Big Project. |
| [`DANH_SACH_BIG_PROJECT_CA_NHAN.md`](DANH_SACH_BIG_PROJECT_CA_NHAN.md) | Danh sách đề tài và liên kết đến tài liệu phân tích chi tiết. |
| [`GOI_Y_LINH_VUC_BIG_PROJECT_MO_RONG.md`](GOI_Y_LINH_VUC_BIG_PROJECT_MO_RONG.md) | Backlog ý tưởng đề tài mở rộng. |
| [`LO_TRINH_PHAT_TRIEN_SAN_PHAM_THUONG_MAI.md`](LO_TRINH_PHAT_TRIEN_SAN_PHAM_THUONG_MAI.md) | Lộ trình phát triển sản phẩm thương mại. |
| [`TONG_HOP_BIG_PROJECT_THUAN_PHAN_MEM_KHONG_IOT.md`](TONG_HOP_BIG_PROJECT_THUAN_PHAN_MEM_KHONG_IOT.md) | Tổng hợp đề tài phần mềm không yêu cầu IoT. |
| [`TOP_5_BIG_PROJECT_THUC_TIEN_DOI_SONG.md`](TOP_5_BIG_PROJECT_THUC_TIEN_DOI_SONG.md) | Tuyển chọn các đề tài gắn với bài toán thực tế. |

## Các dự án

### Online Judge Code Sandbox

Ứng dụng luyện tập lập trình và tổ chức kỳ thi. Stack chính:

- Frontend: Next.js, React, TypeScript.
- Backend: NestJS, TypeScript.
- Cơ sở dữ liệu: PostgreSQL, Prisma ORM; Redis được khai báo trong Docker Compose.
- Chạy thử mã: Docker sandbox runner.

Hướng dẫn chi tiết và các luồng API nằm trong [`Online_Judge_Code_Sandbox/backend/README.md`](Online_Judge_Code_Sandbox/backend/README.md). Tài liệu thiết kế và luồng hệ thống nằm trong [`Online_Judge_Code_Sandbox/CAC_FLOW_HE_THONG.md`](Online_Judge_Code_Sandbox/CAC_FLOW_HE_THONG.md) và [`Online_Judge_Code_Sandbox/dac_ta_fe_chi_tiet_button_api_db.md`](Online_Judge_Code_Sandbox/dac_ta_fe_chi_tiet_button_api_db.md).

Để chạy local, cần cài Node.js/npm và Docker Desktop. Mở hai terminal tại thư mục dự án:

```powershell
# Terminal 1: database và backend
cd Online_Judge_Code_Sandbox
docker compose up -d
cd backend
npm install
# Tạo backend/.env theo backend/.env.example trước khi chạy các lệnh Prisma
npx prisma generate
npx prisma migrate dev
npm run db:seed
npm run dev
```

```powershell
# Terminal 2: frontend
cd Online_Judge_Code_Sandbox/frontend
npm install
npm run dev
```

Frontend mặc định chạy tại [http://localhost:3000](http://localhost:3000); backend mặc định dùng cổng `3001`. Cấu hình `backend/.env` theo [`backend/.env.example`](Online_Judge_Code_Sandbox/backend/.env.example) và chỉnh API base URL của frontend nếu backend không chạy ở địa chỉ mặc định. Không đưa `.env`, mật khẩu hoặc khóa API lên Git.

### High Concurrency Flash Sale

FlashStage là frontend demo xây dựng bằng Next.js, React, TypeScript và Tailwind CSS. Hướng dẫn chạy, các trang và phạm vi demo nằm trong [`High_Concurrency_Flash_Sale/frontend/README.md`](High_Concurrency_Flash_Sale/frontend/README.md). Từ thư mục `High_Concurrency_Flash_Sale/frontend`, chạy `npm ci` rồi `npm run dev`.

## Tài liệu đề tài

Các tệp trong `de_tai_chi_tiet/` mô tả bài toán, nghiệp vụ, kiến trúc và công nghệ dự kiến cho từng đề tài. Bắt đầu từ [danh sách đề tài](DANH_SACH_BIG_PROJECT_CA_NHAN.md) để tìm tài liệu tương ứng.

## Ghi chú

- Cài dependency và chạy lệnh trong đúng thư mục con của dự án cần làm việc.
- Các chức năng demo hoặc dữ liệu mô phỏng được mô tả trong README riêng của từng dự án; không mặc định chúng đã có backend production.
- Không commit thông tin đăng nhập, connection string, token hay khóa bí mật.
