const specs = [
  ['get', '/health', 'Kiểm tra API'],
  ['post', '/api/auth/register', 'Đăng ký khách hàng', false, { name: 'Khách demo', email: 'guest@example.com', phone: '0981234567', otp: '686868' }],
  ['post', '/api/auth/login', 'Đăng nhập demo', false, { identifier: 'minhanh@media.vn', otp: '686868' }],
  ['post', '/api/auth/logout', 'Đăng xuất', true],
  ['get', '/api/me', 'Xem tài khoản', true],
  ['patch', '/api/me', 'Đổi tên hiển thị', true, { name: 'Nguyễn Minh Anh' }],
  ['get', '/api/events', 'Danh sách sự kiện và hạng vé'],
  ['get', '/api/events/{id}', 'Chi tiết sự kiện theo ID'],
  ['post', '/api/admin/events', 'Tạo sự kiện (quản trị)', true, { title: 'FlashStage Live', artist: 'Nghệ sĩ demo', city: 'Hà Nội', venue: 'Sân vận động', eventDate: '25/01/2027 · 19:30 - 23:00', gaPrice: 500000, gaStock: 1200, vipPrice: 1500000, vipStock: 250, maxQuota: 2 }],
  ['get', '/api/promotions', 'Voucher đang hiển thị'],
  ['get', '/api/admin/vouchers', 'Danh sách voucher (quản trị)', true],
  ['post', '/api/admin/vouchers', 'Tạo voucher (quản trị)', true, { code: 'EVENT50K', headline: 'Giảm 50.000đ', discount: 50000, minimum: 300000, limit: 10 }],
  ['patch', '/api/admin/vouchers/{code}/publication', 'Đổi trạng thái quảng bá (quản trị)', true, { published: true }],
  ['get', '/api/orders', 'Danh sách đơn của tôi', true],
  ['post', '/api/orders', 'Giữ vé', true, { inventoryId: 'encore-ga', quantity: 1 }],
  ['get', '/api/orders/{id}', 'Chi tiết đơn', true],
  ['post', '/api/orders/{id}/cancel', 'Hủy giữ chỗ', true],
  ['post', '/api/orders/{id}/voucher/quote', 'Kiểm tra voucher', true, { code: 'MEDIA50K' }],
  ['post', '/api/orders/{id}/pay-demo', 'Thanh toán demo', true, { voucherCode: 'MEDIA50K' }],
  ['get', '/api/tickets', 'Vé của tôi', true],
  ['post', '/api/checkin/scan', 'Soát vé (nhân viên hoặc quản trị)', true, { ticketId: 'ID vé từ API', gate: 'A1' }],
];

const paths = {};
for (const [method, path, summary, protectedRoute, example] of specs) {
  const responses = { 200: { description: 'Thành công' }, default: { description: 'Lỗi API, nội dung gồm trường error' } };
  const operation = { summary, responses };
  if (protectedRoute) operation.security = [{ bearerAuth: [] }];
  const parameter = path.match(/\{(\w+)\}/)?.[1];
  if (parameter) operation.parameters = [{ name: parameter, in: 'path', required: true, schema: { type: 'string' } }];
  if (example) operation.requestBody = {
    required: true,
    content: { 'application/json': { schema: { type: 'object' }, example } },
  };
  (paths[path] ??= {})[method] = operation;
}

const document = {
  openapi: '3.0.3',
  info: { title: 'FlashStage API', version: '1.0.0', description: 'Backend demo cục bộ. Đăng nhập để lấy token rồi dán vào Authorize.' },
  servers: [{ url: '/' }],
  components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer' } } },
  paths,
};

const page = `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>FlashStage API</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.17.14/swagger-ui.css">
</head><body>
<div id="swagger-ui"><p>Đang tải Swagger UI. <a href="/openapi.json">Mở OpenAPI JSON</a></p></div>
<script src="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.17.14/swagger-ui-bundle.js"></script>
<script>
if (window.SwaggerUIBundle) SwaggerUIBundle({ url: '/openapi.json', dom_id: '#swagger-ui', validatorUrl: null });
</script>
</body></html>`;

export const swaggerPath = '/flashstage';
const swaggerPagePaths = new Set(['/', '/docs', '/docs/', swaggerPath, `${swaggerPath}/`]);

export function serveSwagger(response, pathname) {
  if (pathname === '/openapi.json') {
    response.end(JSON.stringify(document));
    return true;
  }
  if (!swaggerPagePaths.has(pathname)) return false;
  response.setHeader('Content-Type', 'text/html; charset=utf-8');
  response.end(page);
  return true;
}

