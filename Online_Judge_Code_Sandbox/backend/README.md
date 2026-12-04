# Backend Online Judge

NestJS + TypeScript + PostgreSQL + Prisma. Phạm vi hiện tại: quản lý đề và test case. Test case lưu PostgreSQL; MinIO và judge worker sẽ tích hợp sau.

## Chạy local

1. Tạo PostgreSQL và database `online_judge`.
2. Sao chép `.env.example` thành `.env`, sửa `DATABASE_URL` và đặt `ADMIN_API_KEY` ngẫu nhiên, đủ dài. Prisma CLI đọc `.env`; khi chạy server cần nạp biến môi trường, ví dụ PowerShell: `$env:DATABASE_URL="..."; $env:ADMIN_API_KEY="..."`.
3. Chạy `npm install`, `npx prisma generate`, `npx prisma migrate dev --name init`, rồi `npm run dev`.

Base URL: `http://localhost:3001/api/v1`. Gửi `x-admin-api-key` cho các API quản trị. Khóa chung này chỉ dành cho phát triển nội bộ; chưa có tài khoản, RBAC hay cách ly tenant, không triển khai công khai.

| Phương thức | Đường dẫn | Quyền |
| --- | --- | --- |
| POST | /problems | Quản trị: tạo bản nháp |
| GET | /problems | Công khai: danh sách đã công bố |
| GET | /problems/:id | Công khai: đề đã công bố và sample |
| GET | /problems/:id/draft | Quản trị: chi tiết đề |
| PATCH | /problems/:id | Quản trị: sửa bản nháp |
| POST | /problems/:id/test-cases | Quản trị: thêm test |
| GET | /problems/:id/test-cases | Quản trị: danh sách test, bao gồm hidden |
| POST | /problems/:id/publish | Quản trị: công bố |

Ví dụ tạo đề:

```json
{"title":"Tổng hai số","statement":"Tính tổng a và b.","inputDescription":"Hai số nguyên","outputDescription":"Tổng hai số","constraints":"|a|, |b| <= 1000","timeLimitMs":1000,"memoryLimitMb":256,"allowedLanguages":["cpp","python"],"samples":[{"input":"2 3","output":"5"}]}
```

Thêm test bằng `{"input":"1 2","output":"3","visibility":"HIDDEN"}`. Công bố yêu cầu ít nhất một hidden test. Bài đã công bố không thể sửa hoặc thêm test trong phiên bản này. Nội dung test hiện là văn bản nhỏ; chưa hỗ trợ upload, xóa hoặc sửa test.
