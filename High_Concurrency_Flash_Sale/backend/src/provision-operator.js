import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { openDatabase } from './db/database.js';
import { provisionOperator } from './modules/auth.js';
import { resolveEnvironment } from './environment.js';

const [role, email, phone, name, flag, ...extra] = process.argv.slice(2);
if (!['ORGANIZER_ADMIN', 'GATEKEEPER'].includes(role) || !email || !phone || !name
    || (flag && flag !== '--existing') || extra.length) {
  console.error('Cách dùng: npm run provision-operator -- <ORGANIZER_ADMIN|GATEKEEPER> <email> <điện thoại> "<họ tên>" [--existing]');
  process.exit(1);
}

let db;
try {
  const { demo, databaseUrl, sqliteFile } = resolveEnvironment();
  if (demo) throw new Error('Hãy tắt FLASHSTAGE_DEMO_MODE trước khi cấp tài khoản vận hành.');
  if (databaseUrl) {
    const { openPostgres } = await import('./db/postgres.js');
    db = await openPostgres(databaseUrl);
  } else {
    db = openDatabase(fileURLToPath(new URL(`../data/${sqliteFile}`, import.meta.url)));
  }
  const password = randomBytes(24).toString('base64url');
  const user = await provisionOperator(db, { email, phone, name, password }, role, { existing: flag === '--existing' });
  console.log(`Tài khoản: ${user.email} (${user.role})`);
  console.log(`Mật khẩu sinh một lần: ${password}`);
} catch (error) {
  console.error(error.status ? error.message : `Không thể cấp tài khoản (${error.code ?? error.name}).`);
  process.exitCode = 1;
} finally {
  await db?.close();
}
