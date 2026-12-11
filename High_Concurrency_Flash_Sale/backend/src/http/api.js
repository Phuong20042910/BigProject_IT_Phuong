import { createAuth } from '../modules/auth.js';
import { createEvent, getEvent, listEvents } from '../modules/catalog.js';
import { cancelOrder, expireOrders, holdOrder, listOrders, orderFor, payOrderDemo, quoteOrder } from '../modules/orders.js';
import { checkIn, listTickets } from '../modules/tickets.js';
import { createVoucher, listPromotions, listVouchers, publishVoucher } from '../modules/vouchers.js';
import { HttpError } from './errors.js';
import { serveSwagger } from './swagger.js';

async function readBody(request) {
  let length = 0;
  const chunks = [];
  for await (const chunk of request) {
    length += chunk.length;
    if (length > 16384) {
      request.resume();
      throw new HttpError(413, 'Nội dung quá lớn.');
    }
    chunks.push(chunk);
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error();
    return value;
  } catch {
    throw new HttpError(400, 'Cần gửi JSON dạng object.');
  }
}

export function createApi(db) {
  const auth = createAuth(db);
  const customer = ['CUSTOMER'];
  const manager = ['ORGANIZER_ADMIN'];
  const routes = [
    ['GET', /^\/health$/, [], () => ({ status: 'ok', mode: 'demo' })],
    ['POST', /^\/api\/auth\/register$/, [], ({ body }) => auth.register(body)],
    ['POST', /^\/api\/auth\/login$/, [], ({ body }) => auth.signIn(body)],
    ['POST', /^\/api\/auth\/logout$/, null, ({ token }) => ({ signedOut: auth.logout(token) })],
    ['GET', /^\/api\/me$/, null, ({ user }) => user],
    ['PATCH', /^\/api\/me$/, null, ({ user, body }) => auth.updateProfile(user.id, body)],
    ['GET', /^\/api\/events$/, [], async () => { await expireOrders(db); return listEvents(db); }],
    ['GET', /^\/api\/events\/([a-z0-9-]+)$/, [], async ({ id }) => { await expireOrders(db); return getEvent(db, id); }],
    ['POST', /^\/api\/admin\/events$/, manager, ({ body }) => createEvent(db, body)],
    ['GET', /^\/api\/promotions$/, [], () => listPromotions(db)],
    ['GET', /^\/api\/admin\/vouchers$/, manager, () => listVouchers(db)],
    ['POST', /^\/api\/admin\/vouchers$/, manager, ({ body }) => createVoucher(db, body)],
    ['PATCH', /^\/api\/admin\/vouchers\/([A-Z0-9-]+)\/publication$/, manager, ({ id, body }) => publishVoucher(db, id, body.published)],
    ['GET', /^\/api\/orders$/, customer, async ({ user }) => { await expireOrders(db); return listOrders(db, user.id); }],
    ['POST', /^\/api\/orders$/, customer, ({ user, body }) => holdOrder(db, user.id, body)],
    ['GET', /^\/api\/orders\/([a-f0-9-]+)$/, customer, async ({ user, id }) => { await expireOrders(db); return orderFor(db, user.id, id); }],
    ['POST', /^\/api\/orders\/([a-f0-9-]+)\/cancel$/, customer, ({ user, id }) => cancelOrder(db, user.id, id)],
    ['POST', /^\/api\/orders\/([a-f0-9-]+)\/voucher\/quote$/, customer, ({ user, id, body }) => quoteOrder(db, user.id, id, body.code)],
    ['POST', /^\/api\/orders\/([a-f0-9-]+)\/pay-demo$/, customer, ({ user, id, body }) => payOrderDemo(db, user.id, id, body.voucherCode)],
    ['GET', /^\/api\/tickets$/, customer, ({ user }) => listTickets(db, user.id)],
    ['POST', /^\/api\/checkin\/scan$/, ['GATEKEEPER', ...manager], ({ body }) => checkIn(db, body)],
  ];

  return async (request, response) => {
    const origin = request.headers.origin;
    if (origin && ['http://localhost:3005', 'http://127.0.0.1:3005'].includes(origin)) {
      response.setHeader('Access-Control-Allow-Origin', origin);
      response.setHeader('Vary', 'Origin');
      response.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
      response.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
    }
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.setHeader('Cache-Control', 'no-store');
    if (request.method === 'OPTIONS') {
      response.writeHead(204).end();
      return;
    }

    try {
      const { pathname } = new URL(request.url, 'http://localhost');
      if (request.method === 'GET' && serveSwagger(response, pathname)) return;
      for (const [method, pattern, roles, handler] of routes) {
        const match = pathname.match(pattern);
        if (!match || request.method !== method) continue;
        const session = roles === null || roles.length ? await auth.authorize(request, roles ?? []) : {};
        const needsBody = method === 'PATCH' || (method === 'POST' && !/\/(cancel|logout)$/.test(pathname));
        const body = needsBody ? await readBody(request) : {};
        const result = await handler({ ...session, id: match[1], body });
        response.end(JSON.stringify(result));
        return;
      }
      throw new HttpError(404, 'API không tồn tại.');
    } catch (error) {
      response.statusCode = error instanceof HttpError ? error.status : 500;
      if (response.statusCode === 500) console.error(error);
      response.end(JSON.stringify({ error: response.statusCode === 500 ? 'Lỗi máy chủ.' : error.message }));
    }
  };
}

