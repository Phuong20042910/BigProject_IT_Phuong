import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { openDatabase, seedDemo } from '../src/db/database.js';
import { createApi } from '../src/http/api.js';
import { expireOrders } from '../src/modules/orders.js';
import { provisionOperator } from '../src/modules/auth.js';
import { seedSampleEvents } from '../src/data/seed-events.js';

async function callApi(api, method, url, body, token) {
  const request = Readable.from(body === undefined ? [] : [Buffer.from(JSON.stringify(body))]);
  Object.assign(request, { method, url, headers: token ? { authorization: 'Bearer ' + token } : {} });
  const response = { statusCode: 200, setHeader() {}, end(value) { this.body = JSON.parse(value); } };
  await api(request, response);
  return { status: response.statusCode, body: response.body };
}

test('Lời mời chỉ cấp vai trò cho phép và soát vé trong đúng tổ chức', async () => {
  const db = openDatabase(':memory:');
  try {
    seedDemo(db);
    const org = '00000000-0000-4000-8000-000000000001';
    const otherOrg = '00000000-0000-4000-8000-000000000002';
    const insertOrg = db.prepare('INSERT INTO organizations(id, slug, name) VALUES (?, ?, ?)');
    insertOrg.run(org, 'one', 'One');
    insertOrg.run(otherOrg, 'two', 'Two');
    db.prepare('UPDATE events SET organization_id = ? WHERE id = ?').run(org, 'anh-trai-say-hi-encore');
    db.prepare('UPDATE events SET organization_id = ? WHERE id = ?').run(otherOrg, 'ravolution-cyber-2026');

    const managerDetails = { name: 'Manager', email: 'manager@example.invalid', phone: '0901112233', password: 'manager password' };
    const manager = await provisionOperator(db, managerDetails, 'ORGANIZER_ADMIN');
    db.prepare('INSERT INTO profiles(user_id) VALUES (?)').run(manager.id);
    db.prepare('INSERT INTO organization_members VALUES (?, ?, ?)').run(org, manager.id, manager.role);
    const delivered = [];
    const call = callApi.bind(null, createApi(db, { sendInvitation: async message => { delivered.push(message); } }));
    const managerToken = (await call('POST', '/api/auth/login', managerDetails)).body.token;
    assert.deepEqual((await call('GET', '/api/admin/organizations', undefined, managerToken)).body.map(item => item.id), [org]);
    assert.equal((await call('GET', `/api/admin/events?organizationId=${otherOrg}`, undefined, managerToken)).status, 403);
    const scopedEvents = await call('GET', `/api/admin/events?organizationId=${org}&year=2026`, undefined, managerToken);
    assert.deepEqual(scopedEvents.body.map(event => event.id), ['anh-trai-say-hi-encore']);
    assert.equal((await call('PATCH', '/api/admin/events/ravolution-cyber-2026', { title: 'Không được sửa' }, managerToken)).status, 403);
    assert.equal((await call('PATCH', '/api/admin/events/anh-trai-say-hi-encore', { gaStock: 1000 }, managerToken)).status, 400);
    const edited = await call('PATCH', '/api/admin/events/anh-trai-say-hi-encore', { title: 'Encore Live', eventDate: '25/01/2027 · 19:30 - 22:00' }, managerToken);
    assert.equal(edited.body.title, 'Encore Live');
    assert.equal(edited.body.starts_at, '2027-01-25T19:30:00+07:00');
    assert.equal(edited.body.zones[0].available, 100);
    const request = { organizationId: org, role: 'GATEKEEPER', email: 'gate@example.invalid' };
    const invite = (body, token = managerToken) => call('POST', '/api/admin/invitations', body, token);
    assert.equal((await invite({ ...request, organizationId: otherOrg })).status, 403);
    assert.equal((await invite({ ...request, role: 'ORGANIZER_ADMIN' })).status, 403);
    assert.equal(delivered.length, 0);
    const gateInvite = await invite(request);
    assert.equal(gateInvite.status, 200);
    assert.equal(gateInvite.body.token, undefined);
    assert.equal((await invite(request)).status, 409);
    assert.equal((await invite({ ...request, email: 'customer@example.invalid', role: 'CUSTOMER' })).status, 200);

    const activate = (message, phone) => call('POST', '/api/auth/invitations/activate', {
      token: message.token, name: 'Recipient', phone, password: 'recipient password',
      role: 'ORGANIZER_ADMIN', email: 'ignored@example.invalid',
    });
    const gate = await activate(delivered[0], '0911112233');
    assert.equal(gate.body.user.role, 'GATEKEEPER');
    assert.equal(gate.body.user.email, request.email);
    assert.equal((await activate(delivered[0], '0911112233')).status, 400);
    const customer = await activate(delivered[1], '0981112233');
    assert.equal(customer.body.user.role, 'CUSTOMER');
    assert.equal(db.prepare('SELECT user_id FROM organization_members WHERE user_id = ?').get(customer.body.user.id), undefined);

    const gateToken = (await call('POST', '/api/auth/login', { email: request.email, password: 'recipient password' })).body.token;
    assert.equal((await invite(request, gateToken)).status, 403);
    const order = db.prepare("INSERT INTO orders(id,user_id,inventory_id,quantity,unit_price,total,expires_at,status) VALUES (?, 'demo-customer', ?,1,1,1,0,'PAID')");
    const ticket = db.prepare('INSERT INTO tickets(id, order_id) VALUES (?, ?)');
    order.run('order-one', 'encore-ga');
    order.run('order-two', 'rav-ga');
    ticket.run('ticket-one', 'order-one');
    ticket.run('ticket-two', 'order-two');
    const scan = ticketId => call('POST', '/api/checkin/scan', { ticketId, gate: 'A1' }, gateToken);
    assert.equal((await scan('ticket-two')).status, 404);
    assert.equal((await scan('ticket-one')).status, 200);
    assert.equal((await scan('ticket-one')).status, 409);
  } finally {
    db.close();
  }
});

test('Lịch mẫu nhập lại được và OpenAPI phân nhóm theo nghiệp vụ', async () => {
  const db = openDatabase(':memory:');
  try {
    assert.deepEqual(await seedSampleEvents(db), { inserted: 9, skipped: 0 });
    db.prepare("UPDATE inventory SET available = 8 WHERE id = 'sample-2027-spring-sessions-ga'").run();
    assert.deepEqual(await seedSampleEvents(db), { inserted: 0, skipped: 9 });
    const call = callApi.bind(null, createApi(db));
    assert.equal((await call('GET', '/api/events?year=2026')).body.length, 2);
    assert.equal((await call('GET', '/api/events?year=2027')).body.length, 7);
    assert.equal((await call('GET', '/api/events?year=invalid')).status, 400);
    const event = await call('GET', '/api/events/sample-2027-spring-sessions');
    assert.equal(event.body.zones.find(zone => zone.label === 'GA').available, 8);
    const live = (await call('GET', '/openapi.json')).body;
    const demo = (await callApi(createApi(db, { demo: true }), 'GET', '/openapi.json')).body;
    assert.deepEqual(live.paths['/api/admin/events/{id}'].patch.tags, ['Sự kiện và hạng vé']);
    assert.deepEqual(live.paths['/api/events'].get.parameters.map(parameter => parameter.name), ['year']);
    assert.equal(live.paths['/api/orders/{id}/pay-demo'], undefined);
    assert.deepEqual(demo.paths['/api/orders/{id}/pay-demo'].post.tags, ['Thanh toán mô phỏng']);
    for (const spec of [live, demo]) {
      const tags = new Set(spec.tags.map(tag => tag.name));
      for (const operations of Object.values(spec.paths)) {
        for (const operation of Object.values(operations)) assert.ok(tags.has(operation.tags[0]));
      }
    }
  } finally {
    db.close();
  }
});

test('API demo: phân quyền, giữ vé, voucher, thanh toán và check-in', async () => {
  const db = openDatabase(':memory:');
  try {
    seedDemo(db);
    const call = callApi.bind(null, createApi(db, { demo: true }));

    async function login(identifier) {
      const result = await call('POST', '/api/auth/login', { identifier, otp: '686868' });
      assert.equal(result.status, 200);
      return result.body.token;
    }

    const customer = await login('minhanh@media.vn');
    const manager = await login('0901888999');
    const gate = await login('gatekeeper@flashstage.vn');
    const profile = await call('PATCH', '/api/me', { name: 'Tên mới', role: 'ORGANIZER_ADMIN' }, customer);
    assert.equal(profile.body.role, 'CUSTOMER');
    assert.equal((await call('GET', '/api/me', undefined, customer)).body.name, 'Tên mới');

    const event = {
      title: 'FlashStage Live', artist: 'Nghệ sĩ demo', city: 'Hà Nội', venue: 'Sân vận động',
      eventDate: '25/01/2027 · 19:30 - 23:00', gaPrice: 500000, gaStock: 10, vipPrice: 900000, vipStock: 5, maxQuota: 3,
    };
    assert.equal((await call('POST', '/api/admin/events', event, customer)).status, 403);
    assert.equal((await call('POST', '/api/admin/events', { ...event, eventDate: '31/02/2027 · 19:30 - 23:00' }, manager)).status, 400);
    const created = await call('POST', '/api/admin/events', event, manager);
    assert.equal(created.status, 200);
    const detail = await call('GET', `/api/events/${created.body.id}`);
    assert.equal(detail.body.starts_at, '2027-01-25T19:30:00+07:00');
    assert.equal(detail.body.venue, event.venue);
    const ga = detail.body.zones.find(zone => zone.label === 'GA');
    assert.equal((await call('POST', '/api/orders', { inventoryId: ga.id, quantity: 3 }, customer)).status, 200);
    assert.equal((await call('POST', '/api/orders', { inventoryId: ga.id, quantity: 1 }, customer)).status, 409);
    const registrationBody = { name: 'Demo', email: 'other@example.invalid', phone: '0987654321', otp: '686868' };
    assert.equal((await call('POST', '/api/auth/register', { ...registrationBody, role: 'ORGANIZER_ADMIN' })).status, 403);
    const newCustomer = await call('POST', '/api/auth/register', registrationBody);
    assert.equal(newCustomer.body.user.role, 'CUSTOMER');
    const voucher = { code: 'TEST50K', headline: 'Demo', discount: 50000, minimum: 300000, limit: 1 };
    assert.equal((await call('POST', '/api/admin/vouchers', voucher, customer)).status, 403);
    assert.equal((await call('POST', '/api/admin/vouchers', voucher, manager)).status, 200);
    assert.equal((await call('GET', '/api/admin/vouchers', undefined, customer)).status, 403);
    const allVouchers = await call('GET', '/api/admin/vouchers', undefined, manager);
    assert.ok(allVouchers.body.some(item => item.code === voucher.code && item.published === 0));
    const promotions = () => call('GET', '/api/promotions');
    assert.ok(!(await promotions()).body.some(item => item.code === voucher.code));
    assert.equal((await call('PATCH', '/api/admin/vouchers/TEST50K/publication', { published: true }, manager)).status, 200);
    assert.ok((await promotions()).body.some(item => item.code === voucher.code));

    const purchase = { inventoryId: 'encore-ga', quantity: 1 };
    const hold = await call('POST', '/api/orders', purchase, customer);
    const order = '/api/orders/' + hold.body.id;
    assert.equal(hold.body.status, 'PENDING_PAYMENT');
    assert.equal((await call('GET', order, undefined, newCustomer.body.token)).status, 404);
    assert.equal((await call('POST', order + '/voucher/quote', { code: voucher.code }, customer)).body.discount, 50000);
    const pay = () => call('POST', order + '/pay-demo', { voucherCode: voucher.code }, customer);
    assert.equal((await pay()).body.status, 'PAID');
    assert.equal((await pay()).body.status, 'PAID');
    assert.ok(!(await promotions()).body.some(item => item.code === voucher.code));

    const tickets = (await call('GET', '/api/tickets', undefined, customer)).body;
    assert.equal(tickets.length, 1);
    const scan = { ticketId: tickets[0].id, gate: 'A1' };
    assert.equal((await call('POST', '/api/checkin/scan', scan, customer)).status, 403);
    assert.equal((await call('POST', '/api/checkin/scan', scan, gate)).status, 200);
    assert.equal((await call('POST', '/api/checkin/scan', scan, gate)).status, 409);

    async function pendingId() {
      return (await call('POST', '/api/orders', purchase, customer)).body.id;
    }
    const cancelled = '/api/orders/' + await pendingId() + '/cancel';
    assert.equal((await call('POST', cancelled, undefined, customer)).body.status, 'EXPIRED_CANCELLED');
    await call('POST', cancelled, undefined, customer);
    const expiring = await pendingId();
    await expireOrders(db, Date.now() + 601000);
    assert.equal((await call('GET', '/api/orders/' + expiring, undefined, customer)).body.status, 'EXPIRED_CANCELLED');
    assert.equal(db.prepare("SELECT available FROM inventory WHERE id = 'encore-ga'").get().available, 99);
    await call('POST', '/api/auth/logout', undefined, customer);
    assert.equal((await call('GET', '/api/me', undefined, customer)).status, 401);
  } finally {
    db.close();
  }
});

test('Thiết lập Manager đầu tiên dùng mã riêng và chỉ có một yêu cầu thành công', async () => {
  const db = openDatabase(':memory:');
  try {
    seedDemo(db);
    const setupToken = 'a'.repeat(64);
    const call = callApi.bind(null, createApi(db, { managerSetupToken: setupToken }));
    const account = {
      name: 'Manager thử', email: 'first@example.invalid', phone: '0902223344',
      password: 'setup password', role: 'ORGANIZER_ADMIN', organizationName: 'Tổ chức thử',
    };
    assert.deepEqual((await call('GET', '/api/auth/registration-options')).body, { managerSetupAvailable: true });
    assert.equal((await call('POST', '/api/auth/register', account)).status, 403);
    assert.equal((await call('POST', '/api/auth/register', { ...account, role: 'GATEKEEPER', setupToken })).status, 400);
    const attempts = await Promise.all([
      call('POST', '/api/auth/register', { ...account, setupToken }),
      call('POST', '/api/auth/register', { ...account, email: 'second@example.invalid', phone: '0902223345', setupToken }),
    ]);
    assert.deepEqual(attempts.map(result => result.status).sort(), [200, 409]);
    const winner = attempts.find(result => result.status === 200);
    assert.equal(winner.body.user.role, 'ORGANIZER_ADMIN');
    const organizations = await call('GET', '/api/admin/organizations', undefined, winner.body.token);
    assert.equal(organizations.body[0].name, account.organizationName);
    assert.deepEqual((await call('GET', '/api/auth/registration-options')).body, { managerSetupAvailable: false });
    const regular = await call('POST', '/api/auth/register', { ...account, role: 'CUSTOMER', email: 'guest@example.invalid', phone: '0902223346' });
    assert.equal(regular.body.user.role, 'CUSTOMER');
    db.prepare("DELETE FROM organization_members WHERE user_id = ?").run(winner.body.user.id);
    db.prepare("DELETE FROM profiles WHERE user_id = ?").run(winner.body.user.id);
    db.prepare("DELETE FROM users WHERE id = ?").run(winner.body.user.id);
    assert.deepEqual((await call('GET', '/api/auth/registration-options')).body, { managerSetupAvailable: false });
  } finally {
    db.close();
  }
});

test('API mật khẩu: lưu phiên, xác thực vai trò và vô hiệu hóa thanh toán demo', async () => {
  const db = openDatabase(':memory:');
  try {
    seedDemo(db);
    const call = callApi.bind(null, createApi(db));
    const customer = { name: 'Khách hàng', email: 'customer@example.invalid', phone: '0987654321', password: '8charPwd' };
    const tooShort = await call('POST', '/api/auth/register', { ...customer, password: '7chars!' });
    assert.equal(tooShort.status, 400);
    assert.match(tooShort.body.error, /ít nhất 8 ký tự/);
    assert.equal((await call('POST', '/api/auth/register', { ...customer, role: 'ORGANIZER_ADMIN' })).status, 403);
    const registration = await call('POST', '/api/auth/register', customer);
    assert.equal(registration.status, 200);
    assert.equal(registration.body.user.role, 'CUSTOMER');
    assert.equal(registration.body.user.password_hash, undefined);
    const stored = db.prepare('SELECT password_hash FROM user_credentials WHERE user_id = ?').get(registration.body.user.id);
    assert.match(stored.password_hash, /^scrypt-v1:/);
    const { token } = registration.body;
    assert.notEqual(db.prepare('SELECT token_hash FROM auth_sessions').get().token_hash, token);

    const newHandler = callApi.bind(null, createApi(db));
    assert.equal((await newHandler('GET', '/api/me', undefined, token)).body.email, customer.email);
    assert.equal((await call('POST', '/api/auth/login', { email: customer.email, password: 'incorrect password' })).status, 401);
    assert.equal((await call('POST', '/api/auth/login', { email: 'minhanh@media.vn', otp: '686868' })).status, 401);
    assert.equal((await call('POST', '/api/auth/login', { email: customer.email.toUpperCase(), password: customer.password })).status, 200);
    assert.equal((await call('GET', '/api/admin/vouchers', undefined, token)).status, 403);

    const hold = await call('POST', '/api/orders', { inventoryId: 'encore-ga', quantity: 1 }, token);
    assert.equal(hold.body.status, 'PENDING_PAYMENT');
    assert.equal((await call('POST', `/api/orders/${hold.body.id}/pay-demo`, {}, token)).status, 404);
    assert.equal((await call('GET', '/api/tickets', undefined, token)).body.length, 0);
    assert.equal((await call('GET', '/openapi.json')).body.paths['/api/orders/{id}/pay-demo'], undefined);

    const operator = { name: 'Soát vé', email: 'gate@example.invalid', phone: '0932222333', password: 'an operator passphrase' };
    await provisionOperator(db, operator, 'GATEKEEPER');
    const login = await call('POST', '/api/auth/login', { email: operator.email, password: operator.password });
    assert.equal(login.body.user.role, 'GATEKEEPER');
    await provisionOperator(db, { ...operator, password: 'a replacement operator secret' }, 'GATEKEEPER', { existing: true });
    assert.equal((await call('GET', '/api/me', undefined, login.body.token)).status, 401);

    assert.equal((await call('POST', '/api/auth/logout', undefined, token)).body.signedOut, true);
    assert.equal((await newHandler('GET', '/api/me', undefined, token)).status, 401);
    for (let index = 0; index < 10; index++) {
      assert.equal((await call('POST', '/api/auth/login', { email: 'invalid@example.invalid' })).status, 401);
    }
    assert.equal((await call('POST', '/api/auth/login', { email: 'invalid@example.invalid' })).status, 429);
  } finally {
    db.close();
  }
});

