import crypto from 'node:crypto';
import { SCREEN_PASSWORD, SESSION_SECRET } from './config';
import { censorText } from './profanity';

export const COOKIE_NAME = 'party_screen_auth';
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

export function signScreenCookie(): string {
  const payload = String(Date.now());
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

function parseCookies(header: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    try {
      out[k] = decodeURIComponent(v);
    } catch {
      out[k] = v;
    }
  }
  return out;
}

export function isScreenAuthed(req: Request): boolean {
  const val = parseCookies(req.headers.get('cookie'))[COOKIE_NAME];
  if (!val) return false;
  const parts = val.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('hex');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export function verifyScreenPassword(input: unknown): boolean {
  if (typeof input !== 'string') return false;
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(SCREEN_PASSWORD).digest();
  return crypto.timingSafeEqual(a, b);
}

export function checkLoginRateLimit(ip: string): boolean {
  const now = Date.now();
  let rec = loginAttempts.get(ip);
  if (!rec || now > rec.resetAt) {
    rec = { count: 0, resetAt: now + 60_000 };
    loginAttempts.set(ip, rec);
  }
  rec.count += 1;
  return rec.count <= 20;
}

export function isCaptchaValid(raw: unknown): boolean {
  if (typeof raw !== 'string') return false;
  return raw.replace(/[\s.]+/g, '').toLowerCase() === 'em';
}

export function sanitizeName(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const cleaned = raw
    .replace(/[\u0000-\u001f\u007f<>`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 16);
  return censorText(cleaned).slice(0, 16);
}
