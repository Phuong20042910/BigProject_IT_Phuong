import { fileURLToPath } from 'node:url';

const [, , profile, entry, ...args] = process.argv;
if (!['development', 'test', 'production'].includes(profile) || !['server', 'provision-operator'].includes(entry)) {
  throw new Error('Cần chỉ định profile và điểm khởi động backend hợp lệ.');
}

process.env.FLASHSTAGE_ENV = profile;
if (profile === 'development') {
  process.env.PORT = process.env.DEV_PORT || '4000';
  process.env.CORS_ORIGINS = process.env.DEV_CORS_ORIGINS ?? 'http://localhost:3005,http://127.0.0.1:3005';
} else if (profile === 'test') {
  process.env.PORT = process.env.TEST_PORT || '4001';
  process.env.CORS_ORIGINS = process.env.TEST_CORS_ORIGINS ?? 'http://localhost:3006,http://127.0.0.1:3006';
} else {
  process.env.FLASHSTAGE_DEMO_MODE = 'false';
}
process.argv = [process.execPath, fileURLToPath(new URL(`./${entry}.js`, import.meta.url)), ...args];
await import(`./${entry}.js`);
