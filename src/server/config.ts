import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const ROOT_DIR = path.resolve(import.meta.dir, '../..');
export const DIST_DIR = path.join(ROOT_DIR, 'dist');
export const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

export const HOST = (process.env.HOST || '127.0.0.1').trim();
export const PORT = Number(process.env.PORT) || 3000;
export const PUBLIC_URL = (process.env.PUBLIC_URL || 'http://localhost:3000').trim();
export const SCREEN_PASSWORD = process.env.SCREEN_PASSWORD || 'change-me-before-party';
export const SESSION_SECRET = crypto.randomBytes(32);

export const IS_DEFAULT_SCREEN_PASSWORD =
  !process.env.SCREEN_PASSWORD || process.env.SCREEN_PASSWORD === 'change-me-before-party';

function computeBuildId(): string {
  try {
    const hash = crypto.createHash('sha256');
    for (const file of ['index.html', 'screen.html']) {
      const p = path.join(DIST_DIR, file);
      if (fs.existsSync(p)) hash.update(fs.readFileSync(p));
    }
    return hash.digest('hex').slice(0, 10);
  } catch {
    return 'dev';
  }
}

export const BUILD_ID = computeBuildId();

export const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};
