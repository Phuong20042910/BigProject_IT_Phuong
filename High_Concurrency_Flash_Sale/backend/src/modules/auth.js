import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { transaction } from '../db/database.js';
import { HttpError, requiredText } from '../http/errors.js';
import { hashPassword, verifyPassword } from './passwords.js';

const sessionLifetime = 8 * 60 * 60 * 1000;
const attemptWindow = 5 * 60 * 1000;
const digest = (value) => createHash('sha256').update(value).digest('hex');
const normalizePhone = (phone) => phone.replace(/[\s.-]/g, '').replace(/^\+84/, '0');

function writeAuth(db, operation) {
  // PostgreSQL autocommits standalone writes. Queue SQLite writes with its shared connection's transactions.
  return db.transaction ? operation(db) : transaction(db, operation);
}

export function identity(body) {
  const name = requiredText(body.name, 'Họ tên');
  const email = requiredText(body.email, 'Email', 254).toLowerCase();
  const phone = normalizePhone(requiredText(body.phone, 'Số điện thoại', 24));
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^0[35789]\d{8}$/.test(phone)) {
    throw new HttpError(400, 'Email hoặc số điện thoại không hợp lệ.');
  }
  return { name, email, phone };
}

async function insertAccount(db, account, role) {
  const id = randomUUID();
  const result = await db.prepare('INSERT INTO users(id, email, phone, name, role) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING')
    .run(id, account.email, account.phone, account.name, role);
  if (!result.changes) throw new HttpError(409, 'Email hoặc số điện thoại đã được đăng ký.');
  return { ...account, id, role };
}

export async function insertPasswordAccount(db, details, role, passwordHash) {
  const user = await insertAccount(db, details, role);
  await db.prepare('INSERT INTO user_credentials(user_id, password_hash) VALUES (?, ?)').run(user.id, passwordHash);
  return user;
}

export async function provisionOperator(db, body, role, { existing = false } = {}) {
  if (!['ORGANIZER_ADMIN', 'GATEKEEPER'].includes(role)) throw new HttpError(400, 'Vai trò vận hành không hợp lệ.');
  const account = identity(body);
  const passwordHash = await hashPassword(body.password);
  return transaction(db, async (connection) => {
    let user;
    if (existing) {
      user = await connection.prepare('SELECT * FROM users WHERE email = ? AND phone = ? AND role = ?')
        .get(account.email, account.phone, role);
      if (!user) throw new HttpError(404, 'Không tìm thấy tài khoản vận hành khớp email, số điện thoại và vai trò.');
      await connection.prepare('DELETE FROM auth_sessions WHERE user_id = ?').run(user.id);
    } else {
      user = await insertAccount(connection, account, role);
    }
    await connection.prepare(`INSERT INTO user_credentials(user_id, password_hash) VALUES (?, ?)
      ON CONFLICT(user_id) DO UPDATE SET password_hash = excluded.password_hash`).run(user.id, passwordHash);
    if (role === 'ORGANIZER_ADMIN') {
      await connection.prepare('INSERT INTO manager_bootstrap(id, completed_at) VALUES (1, ?) ON CONFLICT DO NOTHING').run(Date.now());
    }
    return user;
  });
}

export async function purgeAuthRecords(db, now = Date.now()) {
  await writeAuth(db, async (connection) => {
    await connection.prepare('DELETE FROM auth_sessions WHERE expires_at <= ?').run(now);
    await connection.prepare('DELETE FROM auth_attempts WHERE resets_at <= ?').run(now);
  });
}

export function createAuth(db, { demo = false, managerSetupToken, localManagerRegistration = false } = {}) {
  const tokenHash = (token) => digest(`${demo ? 'demo' : 'password'}:${token}`);
  const setupHash = !demo && /^[a-f0-9]{64}$/.test(managerSetupToken ?? '')
    ? Buffer.from(digest(managerSetupToken), 'hex')
    : null;

  async function canSetUpManager(connection) {
    if (!setupHash && !localManagerRegistration) return false;
    const blocked = await connection.prepare(`SELECT 1 FROM manager_bootstrap WHERE id = 1
      UNION ALL SELECT 1 FROM users u JOIN user_credentials c ON c.user_id = u.id
      WHERE u.role = 'ORGANIZER_ADMIN' LIMIT 1`).get();
    return !blocked;
  }

  async function registrationOptions() {
    return { managerSetupAvailable: await canSetUpManager(db) };
  }

  async function limitAttempt(action, key, max) {
    const now = Date.now();
    const result = await writeAuth(db, (connection) => connection.prepare(`INSERT INTO auth_attempts(client_key, attempts, resets_at) VALUES (?, 1, ?)
      ON CONFLICT(client_key) DO UPDATE SET
        attempts = CASE WHEN auth_attempts.resets_at <= ? THEN 1 ELSE auth_attempts.attempts + 1 END,
        resets_at = CASE WHEN auth_attempts.resets_at <= ? THEN excluded.resets_at ELSE auth_attempts.resets_at END
      RETURNING attempts`).get(digest(`${action}:${key}`), now + attemptWindow, now, now));
    if (result.attempts > max) throw new HttpError(429, 'Quá nhiều yêu cầu xác thực. Vui lòng thử lại sau.');
  }

  async function issueSession(connection, user) {
    const token = randomBytes(32).toString('hex');
    await connection.prepare('INSERT INTO auth_sessions(token_hash, user_id, expires_at) VALUES (?, ?, ?)')
      .run(tokenHash(token), user.id, Date.now() + sessionLifetime);
    return { token, user };
  }

  async function signIn(body, address) {
    if (demo) {
      const identifier = requiredText(body.identifier, 'Email hoặc số điện thoại', 254).toLowerCase();
      const user = await db.prepare('SELECT * FROM users WHERE email = ? OR phone = ?').get(identifier, normalizePhone(identifier));
      if (!user || body.otp !== '686868') throw new HttpError(401, 'Thông tin đăng nhập demo không đúng.');
      return writeAuth(db, (connection) => issueSession(connection, user));
    }

    const email = requiredText(body.email, 'Email', 254).toLowerCase();
    const invalid = new HttpError(401, 'Email hoặc mật khẩu không đúng.');
    await limitAttempt('login-address', address, 40);
    await limitAttempt('login-account', email, 10);
    const account = await db.prepare(`SELECT u.*, c.password_hash FROM users u
      JOIN user_credentials c ON c.user_id = u.id WHERE u.email = ?`).get(email);
    if (!(await verifyPassword(body.password, account?.password_hash))) throw invalid;
    const { password_hash: passwordHash, ...user } = account;
    return transaction(db, async (connection) => {
      const credential = await connection.prepare('SELECT password_hash FROM user_credentials WHERE user_id = ?').get(user.id);
      if (credential?.password_hash !== passwordHash) throw invalid;
      await connection.prepare('DELETE FROM auth_attempts WHERE client_key = ?').run(digest(`login-account:${email}`));
      return issueSession(connection, user);
    });
  }

  async function register(body, address) {
    const details = identity(body);
    const role = body.role ?? 'CUSTOMER';
    if (!['CUSTOMER', 'ORGANIZER_ADMIN'].includes(role)) throw new HttpError(400, 'Vai trò đăng ký không hợp lệ.');
    const setup = role === 'ORGANIZER_ADMIN';
    let passwordHash;
    let organizationName;
    if (demo) {
      if (setup) throw new HttpError(403, 'Chế độ demo chỉ hỗ trợ đăng ký khách hàng.');
      if (body.otp !== '686868') throw new HttpError(400, 'OTP demo không hợp lệ.');
    } else {
      await limitAttempt('register-address', address, 10);
      if (setup) {
        const token = body.setupToken;
        if (!localManagerRegistration && (!setupHash || typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)
          || !timingSafeEqual(Buffer.from(digest(token), 'hex'), setupHash))) {
          throw new HttpError(403, 'Mã thiết lập Manager không hợp lệ.');
        }
        organizationName = requiredText(body.organizationName, 'Tên tổ chức');
      }
      passwordHash = await hashPassword(body.password);
    }
    return transaction(db, async (connection) => {
      if (setup) {
        if (!(await canSetUpManager(connection))) throw new HttpError(409, 'Manager đầu tiên đã được thiết lập.');
        const claim = await connection.prepare('INSERT INTO manager_bootstrap(id, completed_at) VALUES (1, ?) ON CONFLICT DO NOTHING')
          .run(Date.now());
        if (!claim.changes) throw new HttpError(409, 'Manager đầu tiên đã được thiết lập.');
        const manager = await insertPasswordAccount(connection, details, role, passwordHash);
        const organizationId = randomUUID();
        await connection.prepare('INSERT INTO organizations(id, slug, name) VALUES (?, ?, ?)')
          .run(organizationId, `org-${organizationId}`, organizationName);
        await connection.prepare('INSERT INTO profiles(user_id) VALUES (?) ON CONFLICT DO NOTHING').run(manager.id);
        await connection.prepare('INSERT INTO organization_members(organization_id,user_id,role_code) VALUES (?,?,?)')
          .run(organizationId, manager.id, role);
        return issueSession(connection, manager);
      }
      const user = passwordHash
        ? await insertPasswordAccount(connection, details, 'CUSTOMER', passwordHash)
        : await insertAccount(connection, details, 'CUSTOMER');
      return issueSession(connection, user);
    });
  }

  async function authorize(request, roles = []) {
    const token = request.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/i)?.[1];
    if (!token) throw new HttpError(401, 'Vui lòng đăng nhập.');
    const hash = tokenHash(token);
    const user = await db.prepare(`SELECT u.* FROM auth_sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ? AND s.expires_at > ?`).get(hash, Date.now());
    if (!user) throw new HttpError(401, 'Vui lòng đăng nhập.');
    if (roles.length && !roles.includes(user.role)) throw new HttpError(403, 'Vai trò không có quyền thực hiện thao tác.');
    return { user, hash };
  }

  async function updateProfile(id, body) {
    const name = requiredText(body.name, 'Họ tên');
    return writeAuth(db, (connection) => connection.prepare('UPDATE users SET name = ? WHERE id = ? RETURNING *').get(name, id));
  }

  async function logout(hash) {
    const result = await writeAuth(db, (connection) => connection.prepare('DELETE FROM auth_sessions WHERE token_hash = ?').run(hash));
    return Boolean(result.changes);
  }

  return { signIn, register, registrationOptions, authorize, updateProfile, logout };
}
