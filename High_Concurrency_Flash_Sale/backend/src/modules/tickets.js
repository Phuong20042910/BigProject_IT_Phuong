import { HttpError, requiredText } from '../http/errors.js';

export async function listTickets(db, userId) {
  return db.prepare(`SELECT t.*, e.title, e.starts_at FROM tickets t JOIN orders o ON o.id = t.order_id
    JOIN inventory i ON i.id = o.inventory_id JOIN events e ON e.id = i.event_id
    WHERE o.user_id = ? ORDER BY t.rowid DESC`).all(userId);
}

export async function checkIn(db, body, operator) {
  const id = requiredText(body.ticketId, 'Mã vé');
  const gate = requiredText(body.gate, 'Cổng', 50);
  const scope = operator ? ` AND EXISTS (
    SELECT 1 FROM orders o JOIN inventory i ON i.id = o.inventory_id JOIN events e ON e.id = i.event_id
    JOIN organization_members m ON m.organization_id = e.organization_id
    WHERE o.id = tickets.order_id AND m.user_id = ? AND m.role_code = ?)` : '';
  const params = operator ? [operator.id, operator.role] : [];
  const ticket = await db.prepare(`UPDATE tickets SET checked_in_at = ?, gate = ?
    WHERE id = ? AND checked_in_at IS NULL${scope} RETURNING *`).get(Date.now(), gate, id, ...params);
  if (ticket) return ticket;
  if (await db.prepare(`SELECT id FROM tickets WHERE id = ?${scope}`).get(id, ...params)) throw new HttpError(409, 'Vé đã check-in.');
  throw new HttpError(404, 'Không tìm thấy vé.');
}

