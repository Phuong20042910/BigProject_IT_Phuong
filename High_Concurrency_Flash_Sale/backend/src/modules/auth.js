import { randomUUID, randomBytes } from 'node:crypto';
import { HttpError, requiredText } from '../http/errors.js';

export function createAuth(db) {
  const sessions = new Map();
  const lifetime = 8 * 60 * 60 * 1000;

  async function signIn(body) {
    const identifier = requiredText(body.identifier, 'Email hoặc số điện thoại', 254).toLowerCase();
    const phone = identifier.replace(/[\s.-]/g, '').replace(/^\+84/, '0');
    const account = await db.prepare('SELECT * FROM users WHERE email = ? OR phone = ?').get(identifier, phone);
    if (!account || body.otp !== '686868') throw new HttpError(401, 'Thông tin đăng nhập demo không đúng.');
    const now = Date.now();
    for (const [token, session] of sessions) {
      if (session.expiresAt <= now) sessions.delete(token);
    }
    const token = randomBytes(32).toString('hex');
    sessions.set(token, { id: account.id, expiresAt: now + lifetime });
    return { token, user: account };
  }

  async function register(body) {
    const name = requiredText(body.name, 'Họ tên');
    const email = requiredText(body.email, 'Email', 254).toLowerCase();
    const phone = requiredText(body.phone, 'Số điện thoại', 24).replace(/[\s.-]/g, '').replace(/^\+84/, '0');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^0[35789]\d{8}$/.test(phone) || body.otp !== '686868') {
      throw new HttpError(400, 'Email, số điện thoại hoặc OTP demo không hợp lệ.');
    }
    const saved = await db.prepare("INSERT INTO users VALUES (?, ?, ?, ?, 'CUSTOMER') ON CONFLICT DO NOTHING")
      .run(randomUUID(), email, phone, name);
    if (!saved.changes) throw new HttpError(409, 'Email hoặc số điện thoại đã được đăng ký.');
    return signIn({ identifier: email, otp: body.otp });
  }

  async function authorize(request, roles = []) {
    const token = request.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/i)?.[1];
    const session = sessions.get(token);
    if (!session || session.expiresAt <= Date.now()) throw new HttpError(401, 'Vui lòng đăng nhập.');
    const user = await db.prepare('SELECT * FROM users WHERE id = ?').get(session.id);
    if (!user) throw new HttpError(401, 'Phiên không hợp lệ.');
    if (roles.length && !roles.includes(user.role)) throw new HttpError(403, 'Vai trò không có quyền thực hiện thao tác.');
    return { user, token };
  }

  async function updateProfile(id, body) {
    const name = requiredText(body.name, 'Họ tên');
    return db.prepare('UPDATE users SET name = ? WHERE id = ? RETURNING *').get(name, id);
  }

  return { signIn, register, authorize, updateProfile, logout: token => sessions.delete(token) };
}

