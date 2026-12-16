import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { openDatabase, seedDemo } from './db/database.js';
import { createApi } from './http/api.js';
import { swaggerPath } from './http/swagger.js';
import { expireOrders } from './modules/orders.js';
import { purgeAuthRecords } from './modules/auth.js';
import { invitationEmailSender } from './integrations/invitation-email.js';
import { resolveEnvironment } from './environment.js';

const { production, demo, databaseUrl, sqliteFile, resendKey, invitationSender, managerSetupToken } = resolveEnvironment();
const port = Number(process.env.PORT ?? 4000);
const host = demo ? '127.0.0.1' : (process.env.HOST ?? '127.0.0.1');
const allowedOrigins = process.env.CORS_ORIGINS?.split(',').map((origin) => origin.trim()).filter(Boolean)
  ?? (production ? [] : undefined);
let db;
try {
  if (databaseUrl) {
    const { openPostgres } = await import('./db/postgres.js');
    db = await openPostgres(databaseUrl);
    console.log('Database: đã kết nối PostgreSQL.');
  } else {
    db = openDatabase(fileURLToPath(new URL(`../data/${sqliteFile}`, import.meta.url)));
    if (demo) seedDemo(db);
    console.log(demo ? 'Database: SQLite demo riêng.' : 'Database: SQLite local.');
  }
  await expireOrders(db);
  await purgeAuthRecords(db);
} catch (error) {
  await db?.close();
  const reason = error.code ?? error.name;
  console.error(`Không thể khởi động database (${reason}). Kiểm tra cấu hình và kết nối mạng.`);
  process.exit(1);
}
const sendInvitation = invitationEmailSender(resendKey, invitationSender);
const localManagerRegistration = host === '127.0.0.1' && process.env.FLASHSTAGE_LOCAL_MANAGER_REGISTRATION === 'true';
const server = createServer(createApi(db, { demo, allowedOrigins, sendInvitation, managerSetupToken, localManagerRegistration }));
let expiryRunning = false;
let nextAuthCleanup = Date.now() + 60000;
const timer = setInterval(async () => {
  if (expiryRunning) return;
  expiryRunning = true;
  try {
    await expireOrders(db);
    if (Date.now() >= nextAuthCleanup) {
      await purgeAuthRecords(db);
      nextAuthCleanup = Date.now() + 60000;
    }
  }
  catch (error) { console.error('Không thể xử lý đơn hết hạn:', error); }
  finally { expiryRunning = false; }
}, 10000);
timer.unref();
server.on('close', () => { clearInterval(timer); db.close(); });
server.listen(port, host, () => {
  const baseUrl = `http://${host}:${server.address().port}`;
  console.log(`FlashStage API: ${baseUrl}`);
  console.log(`Swagger UI: ${baseUrl}${swaggerPath}`);
});
