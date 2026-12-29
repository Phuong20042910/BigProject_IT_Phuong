import { randomUUID } from 'node:crypto';
import { transaction } from '../db/database.js';
import { HttpError, integer, requiredText } from '../http/errors.js';
import { quoteVoucher } from './vouchers.js';

export async function expireOrders(db, now = Date.now()) {
  return transaction(db, async db => {
    const expired = await db.prepare(`UPDATE orders SET status = 'EXPIRED_CANCELLED'
      WHERE status = 'PENDING_PAYMENT' AND expires_at <= ? RETURNING inventory_id, quantity`).all(now);
    const restore = db.prepare('UPDATE inventory SET available = available + ? WHERE id = ?');
    for (const order of expired) await restore.run(order.quantity, order.inventory_id);
  });
}

export async function orderFor(db, userId, id) {
  const order = await db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').get(id, userId);
  if (!order) throw new HttpError(404, 'Không tìm thấy đơn.');
  return order;
}

function payable(order, now) {
  if (order.status !== 'PENDING_PAYMENT' || order.expires_at <= now) {
    throw new HttpError(409, 'Đơn không còn giữ chỗ.');
  }
}

export async function holdOrder(db, userId, body) {
  const inventoryId = requiredText(body.inventoryId, 'Hạng vé');
  const quantity = integer(body.quantity, 'Số lượng', 1, 100);
  await expireOrders(db);
  return transaction(db, async db => {
    const zone = await db.prepare('SELECT * FROM inventory WHERE id = ?').get(inventoryId);
    if (!zone) throw new HttpError(404, 'Không tìm thấy hạng vé.');
    const quota = (await db.prepare('SELECT max_quota FROM event_details WHERE event_id = ?').get(zone.event_id))?.max_quota ?? 2;
    const now = Date.now();
    const { units } = await db.prepare(`SELECT COALESCE(SUM(o.quantity), 0) AS units FROM orders o
      JOIN inventory i ON i.id = o.inventory_id WHERE o.user_id = ? AND i.event_id = ?
      AND (o.status = 'PAID' OR (o.status = 'PENDING_PAYMENT' AND o.expires_at > ?))`).get(userId, zone.event_id, now);
    if (units + quantity > quota) throw new HttpError(409, `Mỗi tài khoản được giữ hoặc mua tối đa ${quota} vé mỗi sự kiện.`);
    const stock = await db.prepare('UPDATE inventory SET available = available - ? WHERE id = ? AND available >= ?')
      .run(quantity, inventoryId, quantity);
    if (!stock.changes) throw new HttpError(409, 'Hạng vé không đủ chỗ.');
    const id = randomUUID();
    await db.prepare(`INSERT INTO orders(id,user_id,inventory_id,quantity,unit_price,total,expires_at)
      VALUES(?,?,?,?,?,?,?)`).run(id, userId, inventoryId, quantity, zone.price, quantity * zone.price, now + 600000);
    return orderFor(db, userId, id);
  });
}

export async function listOrders(db, userId) {
  return db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY rowid DESC').all(userId);
}

export async function cancelOrder(db, userId, id) {
  await expireOrders(db);
  return transaction(db, async db => {
    const order = await orderFor(db, userId, id);
    if (order.status === 'EXPIRED_CANCELLED') return order;
    payable(order, Date.now());
    await db.prepare("UPDATE orders SET status = 'EXPIRED_CANCELLED' WHERE id = ?").run(id);
    await db.prepare('UPDATE inventory SET available = available + ? WHERE id = ?').run(order.quantity, order.inventory_id);
    return orderFor(db, userId, id);
  });
}

export async function quoteOrder(db, userId, id, code) {
  const order = await orderFor(db, userId, id);
  const now = Date.now();
  payable(order, now);
  return quoteVoucher(db, code, order.total, now);
}

export async function payOrderDemo(db, userId, id, code) {
  await expireOrders(db);
  return transaction(db, async db => {
    const order = await orderFor(db, userId, id);
    if (order.status === 'PAID') return order;
    const now = Date.now();
    payable(order, now);
    const quote = code == null ? { code: null, discount: 0 } : await quoteVoucher(db, code, order.total, now);
    if (quote.code) await db.prepare('UPDATE vouchers SET used = used + 1 WHERE code = ?').run(quote.code);
    await db.prepare("UPDATE orders SET status = 'PAID', voucher_code = ?, discount = ?, paid_at = ? WHERE id = ?")
      .run(quote.code, quote.discount, now, id);
    const insert = db.prepare('INSERT INTO tickets(id, order_id) VALUES (?, ?)');
    for (let index = 0; index < order.quantity; index++) await insert.run(randomUUID(), id);
    return orderFor(db, userId, id);
  });
}

