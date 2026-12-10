import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { createGameLogger } from '../src/server/logger';
import { RoomState, type WsData } from '../src/server/roomState';
import { getItemIndex } from '../src/shared/items';
import { decodeBinaryTick, type ServerJsonMessage } from '../src/shared/protocol';
import { LANDMARKS } from '../src/shared/roomMap';
import { HALAY_CENTER, HALAY_EXIT } from '../src/shared/halay';

const TEST_PORT = 39481;
const TEST_PASS = 'test-party-secret-42';
const BASE_HTTP = `http://127.0.0.1:${TEST_PORT}`;
const BASE_WS = `ws://127.0.0.1:${TEST_PORT}/ws`;

let serverProc: ReturnType<typeof Bun.spawn> | null = null;

interface WsHarness {
  ws: WebSocket;
  nextJson: (predicate?: (m: ServerJsonMessage) => boolean, timeoutMs?: number) => Promise<ServerJsonMessage>;
  nextBinary: (timeoutMs?: number) => Promise<ReturnType<typeof decodeBinaryTick>>;
  close: () => void;
}

function openWs(headers?: Record<string, string>): Promise<WsHarness> {
  return new Promise((resolve, reject) => {
    const ws = headers ? new WebSocket(BASE_WS, { headers } as never) : new WebSocket(BASE_WS);
    ws.binaryType = 'arraybuffer';

    const jsonQueue: ServerJsonMessage[] = [];
    const binQueue: ReturnType<typeof decodeBinaryTick>[] = [];
    const jsonWaiters: Array<{
      pred: (m: ServerJsonMessage) => boolean;
      resolve: (m: ServerJsonMessage) => void;
      reject: (e: Error) => void;
      timer: ReturnType<typeof setTimeout>;
    }> = [];
    const binWaiters: Array<{
      resolve: (b: ReturnType<typeof decodeBinaryTick>) => void;
      reject: (e: Error) => void;
      timer: ReturnType<typeof setTimeout>;
    }> = [];

    ws.onmessage = (ev) => {
      if (typeof ev.data === 'string') {
        const msg = JSON.parse(ev.data) as ServerJsonMessage;
        const idx = jsonWaiters.findIndex((w) => w.pred(msg));
        if (idx !== -1) {
          const [w] = jsonWaiters.splice(idx, 1);
          clearTimeout(w.timer);
          w.resolve(msg);
        } else {
          jsonQueue.push(msg);
        }
      } else if (ev.data instanceof ArrayBuffer) {
        const tick = decodeBinaryTick(ev.data);
        if (binWaiters.length > 0) {
          const w = binWaiters.shift()!;
          clearTimeout(w.timer);
          w.resolve(tick);
        } else {
          binQueue.push(tick);
        }
      }
    };

    ws.onopen = () => {
      resolve({
        ws,
        nextJson(pred = () => true, timeoutMs = 4000) {
          const existingIdx = jsonQueue.findIndex(pred);
          if (existingIdx !== -1) {
            return Promise.resolve(jsonQueue.splice(existingIdx, 1)[0]);
          }
          return new Promise((res, rej) => {
            const timer = setTimeout(() => rej(new Error('Timed out waiting for JSON message')), timeoutMs);
            jsonWaiters.push({ pred, resolve: res, reject: rej, timer });
          });
        },
        nextBinary(timeoutMs = 4000) {
          if (binQueue.length > 0) return Promise.resolve(binQueue.shift()!);
          return new Promise((res, rej) => {
            const timer = setTimeout(() => rej(new Error('Timed out waiting for binary tick')), timeoutMs);
            binWaiters.push({ resolve: res, reject: rej, timer });
          });
        },
        close() {
          try {
            ws.close();
          } catch {
            // ignore
          }
        },
      });
    };

    ws.onerror = () => reject(new Error('WebSocket failed to connect'));
  });
}

async function waitForServerReady(): Promise<void> {
  const deadline = Date.now() + 8000;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${BASE_HTTP}/api/screen-status`);
      if (res.ok) return;
    } catch {
      // retry
    }
    await Bun.sleep(100);
  }
  throw new Error('Server did not become ready in time');
}

describe('server end-to-end integration', () => {
  beforeAll(async () => {
    serverProc = Bun.spawn(['bun', 'run', 'src/server/index.ts'], {
      cwd: process.cwd(),
      env: {
        ...process.env,
        PORT: String(TEST_PORT),
        SCREEN_PASSWORD: TEST_PASS,
        PUBLIC_URL: BASE_HTTP,
        DISABLE_FILE_LOGS: '1',
      },
      stdout: 'pipe',
      stderr: 'pipe',
    });
    await waitForServerReady();
  });

  afterAll(() => {
    if (serverProc) {
      serverProc.kill();
      serverProc = null;
    }
  });

  test('screen login authenticates cookie and receives snapshot over WS', async () => {
    const badRes = await fetch(`${BASE_HTTP}/api/screen-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'wrong' }),
    });
    expect(badRes.status).toBe(401);

    const okRes = await fetch(`${BASE_HTTP}/api/screen-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: TEST_PASS }),
    });
    expect(okRes.status).toBe(200);
    const setCookie = okRes.headers.get('set-cookie');
    expect(setCookie).toBeTruthy();
    const cookieHeader = setCookie!.split(';')[0];

    const screen = await openWs({ Cookie: cookieHeader });
    try {
      screen.ws.send(JSON.stringify({ t: 'screen_hello' }));
      const snap = await screen.nextJson((m) => m.t === 'snapshot');
      expect(snap.t).toBe('snapshot');
    } finally {
      screen.close();
    }
  });

  test(
    'player join, ping/pong, held items (0..9), censored chat, beat drop CD, disco theme, and token resume',
    async () => {
      const player = await openWs();
      let savedToken = '';
      try {
        // Messy captcha (" .e  m. ") must be accepted
        player.ws.send(JSON.stringify({ t: 'join', name: 'TestGuest', captcha: ' .e  m. ' }));
        const welcome = await player.nextJson((m) => m.t === 'welcome');
        if (welcome.t !== 'welcome') throw new Error('Expected welcome');
        savedToken = welcome.token;
        expect(savedToken.length).toBeGreaterThan(8);
        // New Year Wish Tree starts completely empty!
        expect(welcome.boardNotes).toEqual([]);

        // Heartbeat ping -> pong
        player.ws.send(JSON.stringify({ t: 'ping' }));
        const pong = await player.nextJson((m) => m.t === 'pong');
        expect(pong.t).toBe('pong');

        // Hold rare Golden Cup (index 9, tests 5-bit heldItem packing!) -> appears in binary tick
        const cupIdx = getItemIndex('golden_cup');
        expect(cupIdx).toBe(9);
        player.ws.send(JSON.stringify({ t: 'hold', item: cupIdx }));
        const tick = await player.nextBinary();
        expect(tick).not.toBeNull();
        const me = tick!.moved.find((m) => m.id === welcome.id);
        expect(me?.heldItem).toBe(cupIdx);

        // Chat profanity censorship (TR inflections/phrases + EN + safe words)
        player.ws.send(JSON.stringify({ t: 'chat', text: 'sıkıntı yok ebenin amı fuck!' }));
        const chat = await player.nextJson((m) => m.t === 'chat');
        if (chat.t !== 'chat') throw new Error('Expected chat');
        expect(chat.text).toBe('sıkıntı yok ****** *** ****!');

        // Walk north into DJ Booth proximity, then verify Beat Drop + 10s cooldown
        const meInit = welcome.players.find((p) => p.id === welcome.id);
        let xNow = meInit?.x ?? LANDMARKS.djCenterX;
        let yNow = meInit?.y ?? 940;
        const reachDeadline = Date.now() + 7500;
        while (Math.hypot(xNow - LANDMARKS.djCenterX, yNow - LANDMARKS.djCenterY) > 160 && Date.now() < reachDeadline) {
          const dx = Math.abs(xNow - LANDMARKS.djCenterX) > 20 ? (xNow < LANDMARKS.djCenterX ? 1 : -1) : 0;
          const dy = yNow > 360 ? -1 : 0;
          player.ws.send(JSON.stringify({ t: 'in', dx, dy }));
          const t = await player.nextBinary();
          const selfTick = t?.moved.find((m) => m.id === welcome.id);
          if (selfTick) {
            xNow = selfTick.x;
            yNow = selfTick.y;
          }
        }
        player.ws.send(JSON.stringify({ t: 'in', dx: 0, dy: 0 }));
        expect(Math.hypot(xNow - LANDMARKS.djCenterX, yNow - LANDMARKS.djCenterY)).toBeLessThanOrEqual(160);

        player.ws.send(JSON.stringify({ t: 'beat' }));
        const beat = await player.nextJson((m) => m.t === 'beat');
        expect(beat.t).toBe('beat');

        player.ws.send(JSON.stringify({ t: 'beat' }));
        const beatCd = await player.nextJson((m) => m.t === 'beat_cd');
        if (beatCd.t !== 'beat_cd') throw new Error('Expected beat_cd');
        expect(beatCd.remainMs).toBeGreaterThan(0);

        // Walk north-west toward Disco Switch (715, 282) and trigger global disco theme switch
        const discoDeadline = Date.now() + 4000;
        while (Math.hypot(xNow - LANDMARKS.discoSwitchX, yNow - LANDMARKS.discoSwitchY) > 150 && Date.now() < discoDeadline) {
          const dx = Math.abs(xNow - LANDMARKS.discoSwitchX) > 20 ? (xNow > LANDMARKS.discoSwitchX ? -1 : 1) : 0;
          const dy = yNow > 340 ? -1 : 0;
          player.ws.send(JSON.stringify({ t: 'in', dx, dy }));
          const t = await player.nextBinary();
          const selfTick = t?.moved.find((m) => m.id === welcome.id);
          if (selfTick) {
            xNow = selfTick.x;
            yNow = selfTick.y;
          }
        }
        player.ws.send(JSON.stringify({ t: 'in', dx: 0, dy: 0 }));
        expect(Math.hypot(xNow - LANDMARKS.discoSwitchX, yNow - LANDMARKS.discoSwitchY)).toBeLessThanOrEqual(150);
        player.ws.send(JSON.stringify({ t: 'disco' }));
        const discoMsg = await player.nextJson((m) => m.t === 'disco');
        if (discoMsg.t !== 'disco') throw new Error('Expected disco');
        expect(discoMsg.theme).toBe(1);
      } finally {
        player.close();
      }

      // Reconnect and resume WITHOUT captcha using the verified session token
      await Bun.sleep(150);
      const resumed = await openWs();
      try {
        resumed.ws.send(JSON.stringify({ t: 'join', name: 'TestGuest', token: savedToken }));
        const welcome2 = await resumed.nextJson((m) => m.t === 'welcome');
        expect(welcome2.t).toBe('welcome');
      } finally {
        resumed.close();
      }
    },
    12_000
  );

  test('game logger creates daily log file and writes formatted event lines', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'party-logs-'));
    try {
      const logger = createGameLogger({ logsDir: tmpDir, writeToFile: true, writeToConsole: false });
      logger.log('JOIN', '#1 Arda joined at (720, 724) [online=1]');
      logger.log('CHAT', '#1 Arda: ****** *** [filtered]');
      await Bun.sleep(80);
      const logFile = logger.getCurrentLogFile();
      expect(fs.existsSync(logFile)).toBe(true);
      const content = fs.readFileSync(logFile, 'utf8');
      expect(content).toContain('[JOIN]');
      expect(content).toContain('#1 Arda joined at (720, 724)');
      expect(content).toContain('[CHAT]');
      expect(content).toContain('[filtered]');
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  test('Wish Tree starts empty, filters wishes, allows /screen deletion, and enforces prop_fx cooldown', () => {
    const state = new RoomState();
    const published: string[] = [];
    const sent: string[] = [];
    const fakeServer = {
      publish: (_topic: string, data: string | Uint8Array) => {
        if (typeof data === 'string') published.push(data);
      },
    } as unknown as import('bun').Server<WsData>;
    const fakeWs = {
      data: { role: null, playerId: null, screenAuthed: false } as WsData,
      readyState: 1,
      subscribe: () => {},
      unsubscribe: () => {},
      send: (s: string) => sent.push(s),
      close: () => {},
    } as unknown as import('bun').ServerWebSocket<WsData>;

    state.handlePlayerJoin(fakeWs, { name: 'Dilekci', captcha: 'EM' });
    const welcome = JSON.parse(sent[0]) as { t: string; id: number; boardNotes: unknown[] };
    expect(welcome.boardNotes).toEqual([]);

    // Place player right beside wish-tree (186, 392) and hang a censored wish
    const p = (state as unknown as { players: Map<number, { x: number; y: number }> }).players.get(welcome.id)!;
    p.x = 186;
    p.y = 392;
    state.handleBoardPost(welcome.id, '2026 harika geçsin amk!', fakeServer);
    const boardAdd = JSON.parse(published.at(-1)!) as { t: string; notes: { id: number; by: string; text: string }[] };
    expect(boardAdd.t).toBe('board');
    expect(boardAdd.notes.length).toBe(1);
    expect(boardAdd.notes[0].text).toBe('2026 harika geçsin ***!');

    // Screen admin deletes that wish
    state.handleBoardDelete(boardAdd.notes[0].id, fakeServer);
    const boardAfterDel = JSON.parse(published.at(-1)!) as { t: string; notes: unknown[] };
    expect(boardAfterDel.notes).toEqual([]);

    // Place player beside jukebox (560, 310), trigger synced prop_fx, then verify cooldown on immediate retry
    p.x = 560;
    p.y = 310;
    state.handlePropFx(welcome.id, 'jukebox', fakeServer);
    const fxMsg = JSON.parse(published.at(-1)!) as { t: string; propId: string; kind: string };
    expect(fxMsg.t).toBe('prop_fx');
    expect(fxMsg.propId).toBe('jukebox');
    expect(fxMsg.kind).toBe('play_jukebox');

    sent.length = 0;
    state.handlePropFx(welcome.id, 'jukebox', fakeServer);
    const cdMsg = JSON.parse(sent[0]) as { t: string; remainMs: number };
    expect(cdMsg.t).toBe('prop_fx_cd');
    expect(cdMsg.remainMs).toBeGreaterThan(0);

    // Direct click on Manifest Girls works from anywhere once player cooldown resets
    (state as unknown as { players: Map<number, { lastPropFxAt: number }> }).players.get(welcome.id)!.lastPropFxAt = 0;
    state.handlePropFx(welcome.id, 'manifest-girls', fakeServer);
    const snapMsg = JSON.parse(published.at(-1)!) as { t: string; kind: string; note: string };
    expect(snapMsg.t).toBe('prop_fx');
    expect(snapMsg.kind).toBe('manifest_snap');
    expect(snapMsg.note).toBe('SANA ALKIŞ YOK ANCA FINGER SNAP!');
  });

  test('single global halay enforces zone, locks movement, promotes leader, and teleports leavers to fixed exit', () => {
    const state = new RoomState();
    const published: string[] = [];
    const fakeServer = {
      publish: (_topic: string, data: string | Uint8Array) => {
        if (typeof data === 'string') published.push(data);
      },
    } as unknown as import('bun').Server<WsData>;
    const makeWs = () => {
      const sent: string[] = [];
      const ws = {
        data: { role: null, playerId: null, screenAuthed: false } as WsData,
        readyState: 1,
        subscribe: () => {},
        unsubscribe: () => {},
        send: (s: string) => sent.push(s),
        close: () => {},
      } as unknown as import('bun').ServerWebSocket<WsData>;
      return { ws, sent };
    };

    const a = makeWs();
    const b = makeWs();
    state.handlePlayerJoin(a.ws, { name: 'HalayBasi', captcha: 'EM' });
    state.handlePlayerJoin(b.ws, { name: 'Halayci', captcha: 'EM' });
    const idA = (JSON.parse(a.sent[0]) as { id: number }).id;
    const idB = (JSON.parse(b.sent[0]) as { id: number }).id;

    const players = (state as unknown as { players: Map<number, { x: number; y: number; dx: number; dy: number }> })
      .players;
    const pA = players.get(idA)!;
    const pB = players.get(idB)!;

    // Outside the halay zone -> cannot start
    pA.x = 200;
    pA.y = 400;
    state.handleHalayJoin(idA, fakeServer);
    expect(state.getHalayState().members).toEqual([]);

    // Player A steps onto the dance floor and starts the single global halay
    pA.x = HALAY_CENTER.x;
    pA.y = HALAY_CENTER.y;
    state.handleHalayJoin(idA, fakeServer);
    const startMsg = JSON.parse(published.at(-1)!) as { t: string; members: number[]; action: string };
    expect(startMsg.t).toBe('halay');
    expect(startMsg.action).toBe('start');
    expect(startMsg.members).toEqual([idA]);

    // Player B steps onto the dance floor and joins the existing halay ring
    pB.x = HALAY_CENTER.x + 40;
    pB.y = HALAY_CENTER.y;
    state.handleHalayJoin(idB, fakeServer);
    const joinMsg = JSON.parse(published.at(-1)!) as { t: string; members: number[]; action: string };
    expect(joinMsg.action).toBe('join');
    expect(joinMsg.members).toEqual([idA, idB]);

    // Movement input is locked while in halay
    state.handleInput(idA, 1, 0);
    state.stepSimulation();
    expect(pA.dx).toBe(0);
    expect(pA.x).toBe(HALAY_CENTER.x);

    // Leader leaves -> teleports to fixed HALAY_EXIT and Player B becomes leader
    state.handleHalayLeave(idA, fakeServer);
    expect(pA.x).toBe(HALAY_EXIT.x);
    expect(pA.y).toBe(HALAY_EXIT.y);
    expect(state.getHalayState().members).toEqual([idB]);

    // Last dancer leaves -> teleports to fixed HALAY_EXIT and halay ends cleanly
    state.handleHalayLeave(idB, fakeServer);
    expect(pB.x).toBe(HALAY_EXIT.x);
    expect(pB.y).toBe(HALAY_EXIT.y);
    expect(state.getHalayState().members).toEqual([]);
  });
});
