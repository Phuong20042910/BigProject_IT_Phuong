import { randomUUID } from 'node:crypto';
import { transaction } from '../db/database.js';
import { HttpError, integer, requiredText } from '../http/errors.js';
import { organizationIdFrom, requireManagerMembership } from './invitations.js';

const eventQuery = `SELECT e.*, c.artist, c.city, c.venue, COALESCE(c.max_quota, 2) AS max_quota,
  official.schedule, official.description, official.source_url, official.registration_url, official.admission
  FROM events e LEFT JOIN event_details c ON c.event_id = e.id
  LEFT JOIN official_event_details official ON official.event_id = e.id`;
const zoneQuery = 'SELECT id, label, price, available FROM inventory WHERE event_id = ? ORDER BY id';

export async function listEvents(db, { year, organizationId } = {}) {
  const filters = [];
  const params = [];
  if (year !== undefined) {
    if (!/^20\d{2}$/.test(year)) throw new HttpError(400, 'Năm sự kiện phải có dạng YYYY từ 2000 đến 2099.');
    filters.push('substr(e.starts_at, 1, 4) = ?');
    params.push(year);
  }
  if (organizationId) {
    filters.push('e.organization_id = ?');
    params.push(organizationId);
  }
  const where = filters.length ? ` WHERE ${filters.join(' AND ')}` : '';
  const zones = db.prepare(zoneQuery);
  const events = await db.prepare(`${eventQuery}${where} ORDER BY datetime(e.starts_at), e.id`).all(...params);
  return Promise.all(events.map(async event => ({ ...event, zones: await zones.all(event.id) })));
}

export async function getEvent(db, id) {
  const event = await db.prepare(`${eventQuery} WHERE e.id = ?`).get(id);
  if (!event) throw new HttpError(404, 'Không tìm thấy sự kiện.');
  return { ...event, zones: await db.prepare(zoneQuery).all(id) };
}

function parseEventDate(value) {
  const eventDate = requiredText(value, 'Ngày tổ chức');
  const parts = eventDate.match(/^(\d{2})\/(\d{2})\/(\d{4})\s*·\s*([01]\d|2[0-3]):([0-5]\d)\s*-\s*(?:[01]\d|2[0-3]):[0-5]\d$/);
  if (!parts) throw new HttpError(400, 'Ngày tổ chức phải theo mẫu 25/01/2027 · 19:30 - 23:00.');
  const [, day, month, year, hour, minute] = parts;
  const calendarDate = `${year}-${month}-${day}`;
  const utcDay = new Date(`${calendarDate}T00:00:00Z`);
  if (!Number.isFinite(utcDay.getTime()) || !utcDay.toISOString().startsWith(calendarDate)) {
    throw new HttpError(400, 'Ngày tổ chức không hợp lệ.');
  }
  return `${calendarDate}T${hour}:${minute}:00+07:00`;
}

export async function insertEvent(db, body, { id, organizationId = null, skipExisting = false }) {
  const title = requiredText(body.title, 'Tên sự kiện');
  const artist = requiredText(body.artist, 'Nghệ sĩ');
  const city = requiredText(body.city, 'Thành phố');
  const venue = requiredText(body.venue, 'Địa điểm');
  const startsAt = parseEventDate(body.eventDate);
  const quota = integer(body.maxQuota, 'Giới hạn mỗi khách', 1, 100);
  const zones = [
    ['GA', integer(body.gaPrice, 'Giá GA', 0, 1000000000), integer(body.gaStock, 'Tồn GA', 0, 1000000)],
    ['VIP', integer(body.vipPrice, 'Giá VIP', 0, 1000000000), integer(body.vipStock, 'Tồn VIP', 0, 1000000)],
  ];
  const conflict = skipExisting ? ' ON CONFLICT(id) DO NOTHING' : '';
  const inserted = await db.prepare(`INSERT INTO events(id, title, starts_at, organization_id) VALUES (?, ?, ?, ?)${conflict}`)
    .run(id, title, startsAt, organizationId);
  if (!inserted.changes) return false;
  await db.prepare('INSERT INTO event_details(event_id, artist, city, venue, max_quota) VALUES (?, ?, ?, ?, ?)')
    .run(id, artist, city, venue, quota);
  const insertZone = db.prepare('INSERT INTO inventory(id, event_id, label, price, available) VALUES (?, ?, ?, ?, ?)');
  for (const [label, price, stock] of zones) await insertZone.run(`${id}-${label.toLowerCase()}`, id, label, price, stock);
  return true;
}

export async function createEvent(db, body, managerId) {
  const id = randomUUID();
  const organizationId = body.organizationId === undefined ? null : organizationIdFrom(body.organizationId);
  return transaction(db, async db => {
    if (organizationId) await requireManagerMembership(db, organizationId, managerId);
    await insertEvent(db, body, { id, organizationId });
    return getEvent(db, id);
  });
}

export async function listManagerOrganizations(db, managerId) {
  return db.prepare(`SELECT o.id, o.slug, o.name FROM organizations o
    JOIN organization_members m ON m.organization_id = o.id
    WHERE m.user_id = ? AND m.role_code = 'ORGANIZER_ADMIN' ORDER BY o.name, o.id`).all(managerId);
}

export async function listManagerEvents(db, managerId, organization, year) {
  const organizationId = organizationIdFrom(organization);
  await requireManagerMembership(db, organizationId, managerId);
  return listEvents(db, { year, organizationId });
}

export async function updateManagerEvent(db, managerId, id, body) {
  const fields = ['title', 'eventDate', 'artist', 'city', 'venue'];
  if (!Object.keys(body).length || Object.keys(body).some(key => !fields.includes(key))) {
    throw new HttpError(400, 'Chỉ hỗ trợ sửa tên, lịch, nghệ sĩ, thành phố và địa điểm.');
  }
  const title = body.title === undefined ? null : requiredText(body.title, 'Tên sự kiện');
  const startsAt = body.eventDate === undefined ? null : parseEventDate(body.eventDate);
  const artist = body.artist === undefined ? null : requiredText(body.artist, 'Nghệ sĩ');
  const city = body.city === undefined ? null : requiredText(body.city, 'Thành phố');
  const venue = body.venue === undefined ? null : requiredText(body.venue, 'Địa điểm');
  return transaction(db, async connection => {
    const event = await getEvent(connection, id);
    if (!event.organization_id) throw new HttpError(403, 'Sự kiện chưa thuộc tổ chức nào.');
    await requireManagerMembership(connection, event.organization_id, managerId);
    if ([artist, city, venue].some(value => value !== null)) {
      const details = [artist ?? event.artist, city ?? event.city, venue ?? event.venue];
      if (details.some(value => !value)) throw new HttpError(400, 'Cần điền nghệ sĩ, thành phố và địa điểm cho sự kiện cũ.');
      await connection.prepare(`INSERT INTO event_details(event_id, artist, city, venue, max_quota)
        VALUES (?, ?, ?, ?, ?) ON CONFLICT(event_id) DO UPDATE SET
        artist = excluded.artist, city = excluded.city, venue = excluded.venue`).run(id, ...details, event.max_quota);
    }
    await connection.prepare('UPDATE events SET title = COALESCE(?, title), starts_at = COALESCE(?, starts_at) WHERE id = ?')
      .run(title, startsAt, id);
    return getEvent(connection, id);
  });
}

