import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { transaction } from '../db/database.js';
import { HttpError, requiredText } from '../http/errors.js';
import { identity, insertPasswordAccount } from './auth.js';
import { hashPassword } from './passwords.js';

const lifetime = 24 * 60 * 60 * 1000;
const hash = (token) => createHash('sha256').update(token).digest('hex');
const invalidInvitation = () => new HttpError(400, 'Lời mời không hợp lệ hoặc đã hết hạn.');

export function organizationIdFrom(value) {
  const id = requiredText(value, 'Mã tổ chức', 36).toLowerCase();
  if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id)) throw new HttpError(400, 'Mã tổ chức không hợp lệ.');
  return id;
}

export async function requireManagerMembership(db, organizationId, userId) {
  const organization = await db.prepare(`SELECT o.name FROM organizations o
    JOIN organization_members m ON m.organization_id = o.id
    JOIN users u ON u.id = m.user_id
    WHERE o.id = ? AND m.user_id = ? AND m.role_code = 'ORGANIZER_ADMIN' AND u.role = 'ORGANIZER_ADMIN'`)
    .get(organizationId, userId);
  if (!organization) throw new HttpError(403, 'Bạn không quản lý tổ chức này.');
  return organization;
}

export async function inviteAccount(db, managerId, body, sendEmail) {
  const organizationId = organizationIdFrom(body.organizationId);
  const email = requiredText(body.email, 'Email', 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Email không hợp lệ.');
  const role = body.role;
  if (role !== 'GATEKEEPER' && role !== 'CUSTOMER') throw new HttpError(403, 'Vai trò này không thể được cấp qua lời mời.');
  const token = randomBytes(32).toString('hex');
  const id = randomUUID();
  const now = Date.now();
  const expiresAt = now + lifetime;
  const organization = await transaction(db, async connection => {
    const organization = await requireManagerMembership(connection, organizationId, managerId);
    if (!sendEmail) throw new HttpError(503, 'Dịch vụ gửi lời mời chưa được cấu hình.');
    const count = await connection.prepare('SELECT COUNT(*) AS total FROM account_invitations WHERE invited_by = ? AND created_at > ?').get(managerId, now - 3600000);
    if (Number(count.total) >= 20) throw new HttpError(429, 'Đã đạt giới hạn gửi lời mời trong giờ này.');
    if (await connection.prepare('SELECT id FROM users WHERE email = ?').get(email)) {
      throw new HttpError(409, 'Email đã có tài khoản.');
    }
    const pending = await connection.prepare(`SELECT id FROM account_invitations WHERE organization_id = ?
      AND email = ? AND role_code = ? AND expires_at > ? AND accepted_at IS NULL AND revoked_at IS NULL`)
      .get(organizationId, email, role, now);
    if (pending) throw new HttpError(409, 'Đã có lời mời còn hiệu lực cho email này.');
    await connection.prepare(`INSERT INTO account_invitations
      (id, organization_id, invited_by, email, role_code, token_hash, created_at, expires_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(id, organizationId, managerId, email, role, hash(token), now, expiresAt);
    return organization;
  });
  try {
    await sendEmail({ id, email, token, role, organization: organization.name });
  } catch {
    await transaction(db, connection => connection.prepare('UPDATE account_invitations SET revoked_at = ? WHERE id = ? AND accepted_at IS NULL').run(Date.now(), id));
    throw new HttpError(502, 'Không gửi được email lời mời.');
  }
  return { id, organizationId, email, role, expiresAt };
}

export async function activateInvitation(db, body) {
  const token = body.token;
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) throw invalidInvitation();
  const tokenHash = hash(token);
  const invitation = await db.prepare(`SELECT * FROM account_invitations
    WHERE token_hash = ? AND expires_at > ? AND accepted_at IS NULL AND revoked_at IS NULL`).get(tokenHash, Date.now());
  if (!invitation) throw invalidInvitation();
  const details = identity({ ...body, email: invitation.email });
  const passwordHash = await hashPassword(body.password);
  return transaction(db, async connection => {
    await requireManagerMembership(connection, invitation.organization_id, invitation.invited_by);
    const now = Date.now();
    const claimed = await connection.prepare(`UPDATE account_invitations SET accepted_at = ?
      WHERE id = ? AND expires_at > ? AND accepted_at IS NULL AND revoked_at IS NULL RETURNING id`)
      .get(now, invitation.id, now);
    if (!claimed) throw invalidInvitation();
    const user = await insertPasswordAccount(connection, details, invitation.role_code, passwordHash);
    if (user.role === 'GATEKEEPER') {
      await connection.prepare('INSERT INTO profiles(user_id) VALUES (?) ON CONFLICT DO NOTHING').run(user.id);
      await connection.prepare('INSERT INTO organization_members(organization_id, user_id, role_code) VALUES (?, ?, ?)')
        .run(invitation.organization_id, user.id, user.role);
    }
    await connection.prepare('UPDATE account_invitations SET accepted_by = ? WHERE id = ?').run(user.id, invitation.id);
    return { user };
  });
}
