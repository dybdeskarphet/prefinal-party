import path from 'node:path';
import { BROADCAST_HZ, SIM_HZ } from '../shared/constants';
import type { ClientMessage } from '../shared/protocol';
import {
  COOKIE_NAME,
  checkLoginRateLimit,
  isScreenAuthed,
  signScreenCookie,
  verifyScreenPassword,
} from './auth';
import { DIST_DIR, IS_DEFAULT_SCREEN_PASSWORD, MIME_TYPES, PORT, PUBLIC_DIR, PUBLIC_URL } from './config';
import { gameLog } from './logger';
import { getQrSvg } from './qr';
import { RoomState, type WsData } from './roomState';

const room = new RoomState();
const decoder = new TextDecoder();

async function serveStatic(pathname: string): Promise<Response> {
  let rel = pathname;
  if (rel === '/' || rel === '') rel = '/index.html';
  else if (rel === '/screen' || rel === '/screen/') rel = '/screen.html';

  // Prefer Vite production bundle in dist/, fall back to public/ (for assets in dev)
  for (const baseDir of [DIST_DIR, PUBLIC_DIR]) {
    const safePath = path.normalize(path.join(baseDir, rel));
    if (!safePath.startsWith(baseDir)) continue;
    const file = Bun.file(safePath);
    if (await file.exists()) {
      const ext = path.extname(safePath);
      const isHashedBundle = rel.startsWith('/assets/') && /-[A-Za-z0-9_-]{6,}\.[a-z0-9]+$/i.test(rel);
      const headers: Record<string, string> = {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      };
      if (isHashedBundle) {
        headers['Cache-Control'] = 'public, max-age=31536000, immutable';
      } else {
        // Prevent browser, Caddy, and Cloudflare Edge from caching entry HTML across deploys
        headers['Cache-Control'] = 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0';
        headers['Pragma'] = 'no-cache';
        headers['Expires'] = '0';
        headers['CDN-Cache-Control'] = 'no-store';
        headers['Cloudflare-CDN-Cache-Control'] = 'no-store';
        headers['Surrogate-Control'] = 'no-store';
      }
      return new Response(file, { headers });
    }
  }

  return new Response('Not found — run `bun run build` first if in production.', { status: 404 });
}

const server = Bun.serve<WsData>({
  hostname: '127.0.0.1',
  port: PORT,

  async fetch(req, srv) {
    const { pathname } = new URL(req.url);

    if (pathname === '/ws') {
      const upgraded = srv.upgrade(req, {
        data: {
          role: null,
          playerId: null,
          screenAuthed: isScreenAuthed(req),
        },
      });
      if (upgraded) return undefined;
      return new Response('WebSocket upgrade failed', { status: 400 });
    }

    if (pathname === '/api/screen-status' && req.method === 'GET') {
      return Response.json(
        { authed: isScreenAuthed(req), publicUrl: PUBLIC_URL },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    if (pathname === '/api/screen-login' && req.method === 'POST') {
      const ip = req.headers.get('cf-connecting-ip') || srv.requestIP(req)?.address || 'unknown';
      if (!checkLoginRateLimit(ip)) {
        gameLog.log('WARN', `Screen login rate-limited (ip=${ip})`);
        return Response.json(
          { ok: false, error: 'Çok fazla deneme. Bir dakika bekle.' },
          { status: 429 }
        );
      }
      let body: { password?: unknown } = {};
      try {
        body = (await req.json()) as { password?: unknown };
      } catch {
        return Response.json({ ok: false, error: 'Geçersiz istek.' }, { status: 400 });
      }
      if (verifyScreenPassword(body.password)) {
        const cookieVal = signScreenCookie();
        gameLog.log('SCREEN', `Projector login OK (ip=${ip})`);
        return Response.json(
          { ok: true },
          {
            headers: {
              'Set-Cookie': `${COOKIE_NAME}=${encodeURIComponent(cookieVal)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=43200`,
            },
          }
        );
      }
      gameLog.log('WARN', `Projector login failed — wrong password (ip=${ip})`);
      return Response.json({ ok: false, error: 'Şifre yanlış!' }, { status: 401 });
    }

    if (pathname === '/api/screen-logout' && req.method === 'POST') {
      gameLog.log('SCREEN', 'Projector logged out');
      return Response.json(
        { ok: true },
        {
          headers: {
            'Set-Cookie': `${COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`,
          },
        }
      );
    }

    if (pathname === '/api/qr' && req.method === 'GET') {
      try {
        const svg = await getQrSvg();
        return new Response(svg, {
          headers: {
            'Content-Type': 'image/svg+xml',
            'Cache-Control': 'public, max-age=3600',
          },
        });
      } catch {
        return new Response('QR error', { status: 500 });
      }
    }

    return serveStatic(pathname);
  },

  websocket: {
    maxPayloadLength: 2048,
    idleTimeout: 120,
    sendPings: true,

    message(ws, raw) {
      let msg: ClientMessage;
      try {
        const text = typeof raw === 'string' ? raw : decoder.decode(raw);
        msg = JSON.parse(text) as ClientMessage;
      } catch {
        return;
      }
      if (!msg || typeof msg.t !== 'string') return;

      if (msg.t === 'ping') {
        ws.send('{"t":"pong"}');
        return;
      }

      if (msg.t === 'screen_hello') {
        room.handleScreenJoin(ws);
        return;
      }

      if (ws.data.role === 'screen') {
        if (msg.t === 'kick' && typeof msg.id === 'number') {
          room.handleKick(msg.id);
        } else if (msg.t === 'board_delete' && typeof msg.id === 'number') {
          room.handleBoardDelete(msg.id, server);
        }
        return;
      }

      if (msg.t === 'join' && !ws.data.role) {
        room.handlePlayerJoin(ws, msg);
        return;
      }

      if (ws.data.role !== 'player' || ws.data.playerId == null) return;
      const pid = ws.data.playerId;

      if (msg.t === 'in') {
        room.handleInput(pid, msg.dx, msg.dy);
      } else if (msg.t === 'em') {
        room.handleEmote(pid, msg.e);
      } else if (msg.t === 'ix') {
        room.handleInteract(pid, msg.targetId);
      } else if (msg.t === 'hold') {
        room.handleHoldItem(pid, msg.item);
      } else if (msg.t === 'sit') {
        room.handleSit(pid, msg.propId);
      } else if (msg.t === 'beat') {
        room.handleBeatDrop(pid, server);
      } else if (msg.t === 'confetti') {
        room.handleConfetti(pid, server);
      } else if (msg.t === 'disco') {
        room.handleDiscoTheme(pid, server);
      } else if (msg.t === 'karaoke') {
        room.handleKaraoke(pid, server);
      } else if (msg.t === 'halay_join') {
        room.handleHalayJoin(pid, server);
      } else if (msg.t === 'halay_leave') {
        room.handleHalayLeave(pid, server);
      } else if (msg.t === 'prop_fx') {
        room.handlePropFx(pid, msg.propId, server);
      } else if (msg.t === 'board_post') {
        room.handleBoardPost(pid, msg.text, server);
      } else if (msg.t === 'chat') {
        room.handleChat(pid, msg.text, server);
      } else if (msg.t === 'style') {
        room.handleStyleUpdate(pid, msg.style);
      }
    },

    close(ws) {
      room.handleClose(ws);
    },
  },
});

setInterval(() => room.stepSimulation(), Math.round(1000 / SIM_HZ));
setInterval(() => room.flushBroadcast(server), Math.round(1000 / BROADCAST_HZ));

if (IS_DEFAULT_SCREEN_PASSWORD) {
  gameLog.log('WARN', 'Using default SCREEN_PASSWORD. Set SCREEN_PASSWORD in .env before the party!');
}
gameLog.log(
  'SERVER',
  `Prefinal Partisi listening on http://${server.hostname}:${server.port} (players: ${PUBLIC_URL} | screen: ${PUBLIC_URL}/screen)`
);
gameLog.log('SERVER', `Writing game logs to ${gameLog.getCurrentLogFile()}`);

const shutdown = (sig: string) => {
  gameLog.log('SERVER', `Received ${sig}, shutting down cleanly...`);
  process.exit(0);
};
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
