import { HttpError, requiredText } from '../http/errors.js';

export async function listTickets(db, userId) {
  return db.prepare(`SELECT t.*, e.title, e.starts_at FROM tickets t JOIN orders o ON o.id = t.order_id
    JOIN inventory i ON i.id = o.inventory_id JOIN events e ON e.id = i.event_id
    WHERE o.user_id = ? ORDER BY t.rowid DESC`).all(userId);
}

export async function checkIn(db, body) {
  const id = requiredText(body.ticketId, 'Mã vé');
  const gate = requiredText(body.gate, 'Cổng', 50);
  const ticket = await db.prepare(`UPDATE tickets SET checked_in_at = ?, gate = ?
    WHERE id = ? AND checked_in_at IS NULL RETURNING *`).get(Date.now(), gate, id);
  if (ticket) return ticket;
  if (await db.prepare('SELECT id FROM tickets WHERE id = ?').get(id)) throw new HttpError(409, 'Vé đã check-in.');
  throw new HttpError(404, 'Không tìm thấy vé.');
}

