import { HttpError, integer, requiredText } from '../http/errors.js';

export async function listVouchers(db) {
  return db.prepare('SELECT * FROM vouchers ORDER BY code').all();
}

export async function listPromotions(db, now = Date.now()) {
  return db.prepare(`SELECT code, headline, discount, minimum, expires_at FROM vouchers
    WHERE published = 1 AND used < max_uses AND (expires_at IS NULL OR expires_at > ?) ORDER BY code`).all(now);
}

export async function createVoucher(db, body) {
  const code = requiredText(body.code, 'Mã voucher', 20).toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9-]{2,19}$/.test(code)) throw new HttpError(400, 'Mã voucher không hợp lệ.');
  const headline = requiredText(body.headline, 'Tiêu đề');
  const discount = integer(body.discount, 'Mức giảm', 1, 1000000000);
  const minimum = integer(body.minimum, 'Đơn tối thiểu', 0, 1000000000);
  const limit = integer(body.limit, 'Số lượt', 1, 1000000);
  const expires = body.expiresAt == null ? null : integer(body.expiresAt, 'Hạn dùng', Date.now() + 1, Number.MAX_SAFE_INTEGER);
  const result = await db.prepare(`INSERT INTO vouchers(code, headline, discount, minimum, max_uses, expires_at)
    VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING`).run(code, headline, discount, minimum, limit, expires);
  if (!result.changes) throw new HttpError(409, 'Mã voucher đã tồn tại.');
  return db.prepare('SELECT * FROM vouchers WHERE code = ?').get(code);
}

export async function publishVoucher(db, code, published) {
  if (typeof published !== 'boolean') throw new HttpError(400, 'published phải là boolean.');
  const result = await db.prepare('UPDATE vouchers SET published = ? WHERE code = ? RETURNING *').get(Number(published), code);
  if (!result) throw new HttpError(404, 'Không tìm thấy voucher.');
  return result;
}

export async function quoteVoucher(db, code, total, now) {
  const voucher = await db.prepare('SELECT * FROM vouchers WHERE code = ?').get(requiredText(code, 'Mã voucher', 20).toUpperCase());
  if (!voucher || !voucher.published || voucher.used >= voucher.max_uses || (voucher.expires_at !== null && voucher.expires_at <= now) || total < voucher.minimum) {
    throw new HttpError(409, 'Voucher không còn lượt, hết hạn hoặc đơn chưa đủ điều kiện.');
  }
  return { code: voucher.code, discount: Math.min(total, voucher.discount) };
}

