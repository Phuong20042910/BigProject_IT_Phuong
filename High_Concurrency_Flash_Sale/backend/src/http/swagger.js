const coreSpecs = [
  ['get', '/health', 'Kiểm tra API'],
  ['get', '/api/auth/registration-options', 'Kiểm tra khả năng thiết lập Manager đầu tiên'],
  ['post', '/api/auth/logout', 'Đăng xuất', true],
  ['get', '/api/me', 'Xem tài khoản', true],
  ['patch', '/api/me', 'Đổi tên hiển thị', true, { name: 'Nguyễn Minh Anh' }],
  ['get', '/api/events', 'Danh sách sự kiện và hạng vé'],
  ['get', '/api/events/{id}', 'Chi tiết sự kiện theo ID'],
  ['get', '/api/admin/organizations', 'Xem các tổ chức tôi quản lý', true],
  ['get', '/api/admin/events', 'Danh sách sự kiện trong tổ chức', true],
  ['post', '/api/admin/events', 'Tạo sự kiện (quản trị)', true, { title: 'FlashStage Live', artist: 'Nghệ sĩ demo', city: 'Hà Nội', venue: 'Sân vận động', eventDate: '25/01/2027 · 19:30 - 23:00', gaPrice: 500000, gaStock: 1200, vipPrice: 1500000, vipStock: 250, maxQuota: 2 }],
  ['patch', '/api/admin/events/{id}', 'Sửa thông tin sự kiện trong tổ chức', true, { title: 'FlashStage Live 2027', eventDate: '25/01/2027 · 20:00 - 23:00' }],
  ['get', '/api/promotions', 'Voucher đang hiển thị'],
  ['get', '/api/admin/vouchers', 'Danh sách voucher (quản trị)', true],
  ['post', '/api/admin/vouchers', 'Tạo voucher (quản trị)', true, { code: 'EVENT50K', headline: 'Giảm 50.000đ', discount: 50000, minimum: 300000, limit: 10 }],
  ['patch', '/api/admin/vouchers/{code}/publication', 'Đổi trạng thái quảng bá (quản trị)', true, { published: true }],
  ['get', '/api/orders', 'Danh sách đơn của tôi', true],
  ['post', '/api/orders', 'Giữ vé', true, { inventoryId: 'encore-ga', quantity: 1 }],
  ['get', '/api/orders/{id}', 'Chi tiết đơn', true],
  ['post', '/api/orders/{id}/cancel', 'Hủy giữ chỗ', true],
  ['post', '/api/orders/{id}/voucher/quote', 'Kiểm tra voucher', true, { code: 'MEDIA50K' }],
  ['get', '/api/tickets', 'Vé của tôi', true],
  ['post', '/api/checkin/scan', 'Soát vé (nhân viên hoặc quản trị)', true, { ticketId: 'ID vé từ API', gate: 'A1' }],
];

const groups = [
  ['Tài khoản và xác thực', /^\/api\/(auth\/(register|registration-options|login|logout)|me)$/],
  ['Tổ chức và lời mời', /^\/api\/(admin\/(organizations|invitations)|auth\/invitations\/activate)$/],
  ['Sự kiện và hạng vé', /^\/api\/(admin\/)?events(?:\/|$)/],
  ['Voucher và ưu đãi', /^\/api\/(promotions$|admin\/vouchers(?:\/|$))/],
  ['Giữ chỗ và đơn hàng', /^\/api\/orders(?:\/|$)(?!.*\/pay-demo$)/],
  ['Vé điện tử và soát vé', /^\/api\/(tickets|checkin\/scan)$/],
  ['Thanh toán mô phỏng', /\/pay-demo$/],
  ['Trạng thái hệ thống', /^\/health$/],
];

function queryParameters(method, path) {
  if (method !== 'get' || !['/api/events', '/api/admin/events'].includes(path)) return [];
  const year = { name: 'year', in: 'query', description: 'Năm tổ chức theo lịch Việt Nam', schema: { type: 'string', pattern: '^20[0-9]{2}$' }, example: '2027' };
  if (path === '/api/events') return [year];
  return [{ name: 'organizationId', in: 'query', required: true, schema: { type: 'string', format: 'uuid' } }, year];
}

function buildDocument(demo) {
  const specs = [...coreSpecs];
  if (demo) {
    specs.push(
      ['post', '/api/auth/register', 'Đăng ký khách hàng demo', false, { name: 'Khách demo', email: 'guest@example.com', phone: '0981234567', otp: '686868' }],
      ['post', '/api/auth/login', 'Đăng nhập demo', false, { identifier: 'minhanh@media.vn', otp: '686868' }],
      ['post', '/api/orders/{id}/pay-demo', 'Thanh toán demo', true, { voucherCode: 'MEDIA50K' }],
    );
  } else {
    specs.push(
      ['post', '/api/auth/register', 'Đăng ký bằng email và mật khẩu', false, { name: 'Khách hàng', email: 'guest@example.com', phone: '0981234567', password: 'example-passphrase' }],
      ['post', '/api/auth/login', 'Đăng nhập bằng email và mật khẩu', false, { email: 'guest@example.com', password: 'example-passphrase' }],
      ['post', '/api/admin/invitations', 'Gửi lời mời trong tổ chức', true, { organizationId: '00000000-0000-4000-8000-000000000001', email: 'guest@example.com', role: 'CUSTOMER' }],
      ['post', '/api/auth/invitations/activate', 'Kích hoạt tài khoản từ mã trong email', false, { token: 'mã trong email', name: 'Người nhận', phone: '0981234567', password: 'example-passphrase' }],
    );
  }
  const paths = {};
  const usedTags = new Set();
  for (const [method, path, summary, protectedRoute, example] of specs) {
    const responses = { 200: { description: 'Thành công' }, default: { description: 'Lỗi API, nội dung gồm trường error' } };
    const tag = groups.find(([, pattern]) => pattern.test(path))[0];
    usedTags.add(tag);
    const operation = { tags: [tag], summary, responses };
    if (protectedRoute) operation.security = [{ bearerAuth: [] }];
    const parameter = path.match(/\{(\w+)\}/)?.[1];
    const parameters = queryParameters(method, path);
    if (parameter) parameters.push({ name: parameter, in: 'path', required: true, schema: { type: 'string' } });
    if (parameters.length) operation.parameters = parameters;
    if (example) operation.requestBody = {
      required: true,
      content: { 'application/json': { schema: { type: 'object' }, example } },
    };
    (paths[path] ??= {})[method] = operation;
  }
  return {
    openapi: '3.0.3',
    info: { title: 'FlashStage API', version: '1.0.0', description: demo ? 'Chế độ demo cục bộ.' : 'Xác thực bằng email và mật khẩu. Chưa tích hợp cổng thanh toán.' },
    servers: [{ url: '/' }],
    tags: groups.filter(([name]) => usedTags.has(name)).map(([name]) => ({ name })),
    components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer' } } },
    paths,
  };
}

const documents = { live: buildDocument(false), demo: buildDocument(true) };

const page = `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>FlashStage API</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.17.14/swagger-ui.css">
</head><body>
<div id="swagger-ui"><p>Đang tải Swagger UI. <a href="/openapi.json">Mở OpenAPI JSON</a></p></div>
<script src="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.17.14/swagger-ui-bundle.js"></script>
<script>
if (window.SwaggerUIBundle) SwaggerUIBundle({ url: '/openapi.json', dom_id: '#swagger-ui', validatorUrl: null, docExpansion: 'list' });
</script>
</body></html>`;

export const swaggerPath = '/flashstage';
const swaggerPagePaths = new Set(['/', '/docs', '/docs/', swaggerPath, `${swaggerPath}/`]);

export function serveSwagger(response, pathname, { demo = false } = {}) {
  if (pathname === '/openapi.json') {
    response.end(JSON.stringify(demo ? documents.demo : documents.live));
    return true;
  }
  if (!swaggerPagePaths.has(pathname)) return false;
  response.setHeader('Content-Type', 'text/html; charset=utf-8');
  response.end(page);
  return true;
}

