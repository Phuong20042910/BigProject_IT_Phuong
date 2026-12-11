import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { openDatabase, seedDemo } from './db/database.js';
import { createApi } from './http/api.js';
import { swaggerPath } from './http/swagger.js';
import { expireOrders } from './modules/orders.js';

if (process.env.NODE_ENV === 'production') throw new Error('Backend demo chỉ chạy cục bộ.');
const port = Number(process.env.PORT ?? 4000);
const connectionString = process.env.DATABASE_URL;
let db;
try {
  if (connectionString) {
    const { openPostgres } = await import('./db/postgres.js');
    db = await openPostgres(connectionString);
    await expireOrders(db);
    console.log('Database: đã kết nối PostgreSQL (Supabase).');
  } else {
    db = openDatabase(fileURLToPath(new URL('../data/flashstage.sqlite', import.meta.url)));
    seedDemo(db);
    await expireOrders(db);
    console.log('Database: SQLite local.');
  }
} catch (error) {
  await db?.close();
  const reason = error.code ?? error.name;
  console.error(`Không thể khởi động database (${reason}). Kiểm tra cấu hình và kết nối mạng.`);
  process.exit(1);
}
const server = createServer(createApi(db));
let expiryRunning = false;
const timer = setInterval(async () => {
  if (expiryRunning) return;
  expiryRunning = true;
  try { await expireOrders(db); }
  catch (error) { console.error('Không thể xử lý đơn hết hạn:', error); }
  finally { expiryRunning = false; }
}, 10000);
timer.unref();
server.on('close', () => { clearInterval(timer); db.close(); });
const host = '127.0.0.1';
server.listen(port, host, () => {
  const baseUrl = `http://${host}:${server.address().port}`;
  console.log(`FlashStage demo API: ${baseUrl}`);
  console.log(`Swagger UI: ${baseUrl}${swaggerPath}`);
});

