import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { openDatabase, seedDemo } from '../src/db/database.js';
import { createApi } from '../src/http/api.js';
import { expireOrders } from '../src/modules/orders.js';

test('API demo: phân quyền, giữ vé, voucher, thanh toán và check-in', async () => {
  const db = openDatabase(':memory:');
  try {
    seedDemo(db);
    const api = createApi(db);
    async function call(method, url, body, token) {
      const request = Readable.from(body === undefined ? [] : [Buffer.from(JSON.stringify(body))]);
      Object.assign(request, { method, url, headers: token ? { authorization: 'Bearer ' + token } : {} });
      const response = { statusCode: 200, setHeader() {}, end(value) { this.body = JSON.parse(value); } };
      await api(request, response);
      return { status: response.statusCode, body: response.body };
    }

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
    const newCustomer = await call('POST', '/api/auth/register', { name: 'Demo', email: 'other@example.invalid', phone: '0987654321', otp: '686868', role: 'ORGANIZER_ADMIN' });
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

