import { createRequire } from 'node:module';
import { readFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export function openDatabase(path) {
  const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite');
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000; PRAGMA journal_mode = WAL;');
  db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
  if (!db.prepare('PRAGMA table_info(events)').all().some(column => column.name === 'organization_id')) {
    db.exec('ALTER TABLE events ADD COLUMN organization_id TEXT REFERENCES organizations(id)');
  }
  db.exec(readFileSync(new URL('./schema.invitations.sql', import.meta.url), 'utf8'));
  return db;
}

const pendingTransactions = new WeakMap();

export function transaction(db, work) {
  if (db.transaction) return db.transaction(work);
  const result = (pendingTransactions.get(db) ?? Promise.resolve()).then(async () => {
    db.exec('BEGIN IMMEDIATE');
    try {
      const value = await work(db);
      db.exec('COMMIT');
      return value;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  });
  pendingTransactions.set(db, result.catch(() => {}));
  return result;
}

export function seedDemo(db) {
  return db.exec(`
    INSERT INTO users VALUES
      ('demo-customer','minhanh@media.vn','0909123882','Nguyễn Minh Anh','CUSTOMER'),
      ('demo-manager','ops@flashstage.vn','0901888999','Quản trị demo','ORGANIZER_ADMIN'),
      ('demo-gate','gatekeeper@flashstage.vn','0912456789','Soát vé demo','GATEKEEPER') ON CONFLICT DO NOTHING;
    INSERT INTO events(id, title, starts_at) VALUES
      ('anh-trai-say-hi-encore','Anh Trai Say Hi — Super Encore','2026-12-20T19:00:00+07:00'),
      ('ravolution-cyber-2026','Ravolution Festival','2026-12-27T15:00:00+07:00') ON CONFLICT DO NOTHING;
    INSERT INTO inventory VALUES
      ('encore-ga','anh-trai-say-hi-encore','GA',500000,100),
      ('rav-ga','ravolution-cyber-2026','GA',1390000,50) ON CONFLICT DO NOTHING;
    INSERT INTO vouchers(code,headline,discount,minimum,max_uses,published)
      VALUES ('MEDIA50K','Giảm 50.000đ khi đặt vé',50000,300000,50,1) ON CONFLICT DO NOTHING;
  `);
}

