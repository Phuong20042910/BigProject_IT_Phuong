import { createAuth } from '../modules/auth.js';
import { HttpError } from './errors.js';
import { serveSwagger } from './swagger.js';
import { createRoutes } from './routes.js';
import { readBody } from './request-body.js';

export function createApi(db, { demo = false, sendInvitation, managerSetupToken, localManagerRegistration = false, allowedOrigins = ['http://localhost:3005', 'http://127.0.0.1:3005'] } = {}) {
  const auth = createAuth(db, { demo, managerSetupToken });
  const localAuth = localManagerRegistration && !demo ? createAuth(db, { localManagerRegistration: true }) : null;
  const routes = createRoutes(db, auth, { demo, sendInvitation });
  const localRoutes = localAuth ? createRoutes(db, localAuth, { demo, sendInvitation }) : routes;

  return async (request, response) => {
    const origin = request.headers.origin;
    if (origin && allowedOrigins.includes(origin)) {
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
      const { pathname, searchParams } = new URL(request.url, 'http://localhost');
      if (request.method === 'GET' && serveSwagger(response, pathname, { demo })) return;
      const isLocal = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(request.socket?.remoteAddress)
        && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(request.headers.host ?? '')
        && ['http://localhost:3005', 'http://127.0.0.1:3005'].includes(origin);
      for (const [method, pattern, roles, handler] of isLocal ? localRoutes : routes) {
        const match = pathname.match(pattern);
        if (!match || request.method !== method) continue;
        const session = roles === null || roles.length ? await auth.authorize(request, roles ?? []) : {};
        const needsBody = method === 'PATCH' || (method === 'POST' && !/\/(cancel|logout)$/.test(pathname));
        const body = needsBody ? await readBody(request) : {};
        const result = await handler({ ...session, id: match[1], body, searchParams, address: request.socket?.remoteAddress ?? 'unknown' });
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
