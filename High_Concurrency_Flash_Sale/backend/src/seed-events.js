import { fileURLToPath } from 'node:url';
import { openDatabase } from './db/database.js';
import { seedSampleEvents } from './data/seed-events.js';
import { resolveEnvironment } from './environment.js';
import { readFileSync } from 'node:fs';
import { transaction } from './db/database.js';

const target = process.argv[2] ?? 'development';
const mode = process.argv[3];
if (!['development', 'test', 'production'].includes(target) || (mode !== undefined && mode !== '--official') || process.argv.length > 4) {
  console.error('Cách dùng: npm run seed:events -- development|test|production');
  process.exit(1);
}

let db;
try {
  const config = resolveEnvironment({ ...process.env, FLASHSTAGE_ENV: target, FLASHSTAGE_DEMO_MODE: 'false' });
  if (config.databaseUrl) {
    const { openPostgres } = await import('./db/postgres.js');
    db = await openPostgres(config.databaseUrl);
  } else {
    db = openDatabase(fileURLToPath(new URL(`../data/${config.sqliteFile}`, import.meta.url)));
  }
  if (mode === '--official') {
    const events = JSON.parse(readFileSync(new URL('./data/official-events.json', import.meta.url), 'utf8'));
    await transaction(db, async connection => {
      for (const event of events) {
        const existing = await connection.prepare(`SELECT e.id, o.event_id AS official_id FROM events e
          LEFT JOIN official_event_details o ON o.event_id = e.id WHERE e.id = ?`).get(event.id);
        if (existing && !existing.official_id) throw new Error(`Mã sự kiện đã được sử dụng: ${event.id}`);
        await connection.prepare(`INSERT INTO events(id,title,starts_at) VALUES (?,?,?)
          ON CONFLICT(id) DO UPDATE SET title=excluded.title, starts_at=excluded.starts_at`).run(event.id, event.title, event.startsAt);
        await connection.prepare(`INSERT INTO event_details(event_id,artist,city,venue,max_quota) VALUES (?,?,?,?,?)
          ON CONFLICT(event_id) DO UPDATE SET city=excluded.city, venue=excluded.venue`).run(event.id, '', event.city, event.venue, 1);
        await connection.prepare(`INSERT INTO official_event_details(event_id,schedule,description,source_url,registration_url,admission)
          VALUES (?,?,?,?,?,?) ON CONFLICT(event_id) DO UPDATE SET schedule=excluded.schedule, description=excluded.description,
          source_url=excluded.source_url, registration_url=excluded.registration_url, admission=excluded.admission`)
          .run(event.id, event.schedule, event.description, event.sourceUrl, event.registrationUrl, event.admission);
      }
    });
    console.log(`Đã cập nhật ${events.length} sự kiện công bố trong ${target}.`);
  } else {
    const result = await seedSampleEvents(db);
    console.log(`Sự kiện mẫu trong ${target}: thêm ${result.inserted}, bỏ qua ${result.skipped} đã tồn tại.`);
  }
} catch (error) {
  console.error('Không thể nhập sự kiện mẫu:', error.code ?? error.name);
  process.exitCode = 1;
} finally {
  await db?.close();
}
