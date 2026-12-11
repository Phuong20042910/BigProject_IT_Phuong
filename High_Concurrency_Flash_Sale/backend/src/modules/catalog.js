import { randomUUID } from 'node:crypto';
import { transaction } from '../db/database.js';
import { HttpError, integer, requiredText } from '../http/errors.js';

const eventQuery = `SELECT e.*, c.artist, c.city, c.venue, COALESCE(c.max_quota, 2) AS max_quota FROM events e
  LEFT JOIN event_details c ON c.event_id = e.id`;
const zoneQuery = 'SELECT id, label, price, available FROM inventory WHERE event_id = ? ORDER BY id';

export async function listEvents(db) {
  const zones = db.prepare(zoneQuery);
  const events = await db.prepare(`${eventQuery} ORDER BY datetime(e.starts_at)`).all();
  return Promise.all(events.map(async event => ({ ...event, zones: await zones.all(event.id) })));
}

export async function getEvent(db, id) {
  const event = await db.prepare(`${eventQuery} WHERE e.id = ?`).get(id);
  if (!event) throw new HttpError(404, 'Không tìm thấy sự kiện.');
  return { ...event, zones: await db.prepare(zoneQuery).all(id) };
}

export async function createEvent(db, body) {
  const title = requiredText(body.title, 'Tên sự kiện');
  const artist = requiredText(body.artist, 'Nghệ sĩ');
  const city = requiredText(body.city, 'Thành phố');
  const venue = requiredText(body.venue, 'Địa điểm');
  const eventDate = requiredText(body.eventDate, 'Ngày tổ chức');
  const parts = eventDate.match(/^(\d{2})\/(\d{2})\/(\d{4})\s*·\s*([01]\d|2[0-3]):([0-5]\d)\s*-\s*(?:[01]\d|2[0-3]):[0-5]\d$/);
  if (!parts) throw new HttpError(400, 'Ngày tổ chức phải theo mẫu 25/01/2027 · 19:30 - 23:00.');
  const [, day, month, year, hour, minute] = parts;
  const calendarDate = `${year}-${month}-${day}`;
  const utcDay = new Date(`${calendarDate}T00:00:00Z`);
  if (!Number.isFinite(utcDay.getTime()) || !utcDay.toISOString().startsWith(calendarDate)) {
    throw new HttpError(400, 'Ngày tổ chức không hợp lệ.');
  }
  const startsAt = `${calendarDate}T${hour}:${minute}:00+07:00`;
  const quota = integer(body.maxQuota, 'Giới hạn mỗi khách', 1, 100);
  const zones = [
    ['GA', integer(body.gaPrice, 'Giá GA', 0, 1000000000), integer(body.gaStock, 'Tồn GA', 0, 1000000)],
    ['VIP', integer(body.vipPrice, 'Giá VIP', 0, 1000000000), integer(body.vipStock, 'Tồn VIP', 0, 1000000)],
  ];
  const id = randomUUID();
  return transaction(db, async db => {
    await db.prepare('INSERT INTO events(id, title, starts_at) VALUES (?, ?, ?)').run(id, title, startsAt);
    await db.prepare('INSERT INTO event_details(event_id, artist, city, venue, max_quota) VALUES (?, ?, ?, ?, ?)')
      .run(id, artist, city, venue, quota);
    const insertZone = db.prepare('INSERT INTO inventory(id, event_id, label, price, available) VALUES (?, ?, ?, ?, ?)');
    for (const [label, price, stock] of zones) await insertZone.run(`${id}-${label.toLowerCase()}`, id, label, price, stock);
    return getEvent(db, id);
  });
}

