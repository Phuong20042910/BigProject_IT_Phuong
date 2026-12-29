import { execFileSync } from 'node:child_process';

const token = process.env.MANAGER_SETUP_TOKEN;
if (!/^[a-f0-9]{64}$/.test(token ?? '')) {
  console.error('Cần cấu hình MANAGER_SETUP_TOKEN trong file .env chung.');
  process.exit(1);
}

const address = `http://localhost:3005/register#manager-setup=${token}`;
const opener = process.platform === 'win32' ? 'rundll32.exe' : process.platform === 'darwin' ? 'open' : 'xdg-open';
const args = process.platform === 'win32' ? ['url.dll,FileProtocolHandler', address] : [address];
try {
  execFileSync(opener, args, { stdio: 'ignore', windowsHide: true });
} catch {
  console.error('Không mở được trình duyệt mặc định.');
  process.exitCode = 1;
}
