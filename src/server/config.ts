import path from 'node:path';
import crypto from 'node:crypto';

export const ROOT_DIR = path.resolve(import.meta.dir, '../..');
export const DIST_DIR = path.join(ROOT_DIR, 'dist');
export const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

export const PORT = Number(process.env.PORT) || 3000;
export const PUBLIC_URL = (process.env.PUBLIC_URL || 'http://localhost:3000').trim();
export const SCREEN_PASSWORD = process.env.SCREEN_PASSWORD || 'change-me-before-party';
export const SESSION_SECRET = crypto.randomBytes(32);

if (!process.env.SCREEN_PASSWORD || process.env.SCREEN_PASSWORD === 'change-me-before-party') {
  console.warn('[warn] Using default SCREEN_PASSWORD. Set SCREEN_PASSWORD in .env before the party!');
}

export const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};
