import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { HttpError } from '../http/errors.js';

const derive = promisify(scrypt);
const scryptOptions = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const dummySalt = randomBytes(16);
const dummyKey = randomBytes(64);
let activeDerivations = 0;

async function deriveKey(password, salt) {
  if (activeDerivations >= 4) throw new HttpError(503, 'Xác thực đang bận. Vui lòng thử lại.');
  activeDerivations++;
  try {
    return await derive(password, salt, 64, scryptOptions);
  } finally {
    activeDerivations--;
  }
}

export async function hashPassword(password) {
  if (typeof password !== 'string' || [...password].length < 8 || Buffer.byteLength(password) > 512) {
    throw new HttpError(400, 'Mật khẩu cần có ít nhất 8 ký tự và tối đa 512 byte.');
  }
  const salt = randomBytes(16);
  const key = await deriveKey(password, salt);
  return `scrypt-v1:${salt.toString('hex')}:${key.toString('hex')}`;
}

export async function verifyPassword(password, stored) {
  if (typeof password !== 'string' || !password || Buffer.byteLength(password) > 512) return false;
  const match = /^scrypt-v1:([a-f0-9]{32}):([a-f0-9]{128})$/.exec(stored ?? '');
  const salt = match ? Buffer.from(match[1], 'hex') : dummySalt;
  const key = match ? Buffer.from(match[2], 'hex') : dummyKey;
  const actual = await deriveKey(password, salt);
  return timingSafeEqual(actual, key) && Boolean(match);
}
