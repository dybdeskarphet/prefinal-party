import crypto from 'node:crypto';
import type { Server, ServerWebSocket } from 'bun';
import {
  BEAT_DROP_COOLDOWN_MS,
  BOARD_POST_COOLDOWN_MS,
  CHAT_COOLDOWN_MS,
  CONFETTI_COOLDOWN_MS,
  DISCO_THEME_COOLDOWN_MS,
  DISCO_THEME_NAMES,
  DISCONNECT_GRACE_MS,
  EMOTE_COOLDOWN_MS,
  EMOTE_IDS,
  HELD_ITEMS,
  HOLD_COOLDOWN_MS,
  INTERACT_COOLDOWN_MS,
  INTERACT_KINDS,
  INTERACT_RANGE,
  KARAOKE_COOLDOWN_MS,
  MAX_BOARD_NOTE_LENGTH,
  MAX_BOARD_NOTES,
  MAX_CHAT_LENGTH,
  MAX_EMOTES_PER_TICK,
  MAX_INTERACTS_PER_TICK,
  MAX_PLAYERS,
  PROP_FX_COOLDOWN_MS,
  PROP_GLOBAL_COOLDOWN_MS,
  SIM_HZ,
  STYLE_COOLDOWN_MS,
  sanitizeStyle,
  type CharacterStyle,
  type EmoteId,
  type PlayerPublic,
} from '../shared/constants';
import { ITEM_REGISTRY, getItemByIndex, type HoldableItemId } from '../shared/items';
import { HALAY_CENTER, HALAY_EXIT, HALAY_MAX_MEMBERS, isInHalayZone, type HalayState } from '../shared/halay';
import { LANDMARKS, findFurnitureById, pickBestSeat, pickSpawnPoint, stepPlayerMovement } from '../shared/roomMap';
import {
  encodeBinaryTick,
  type BoardNote,
  type EmoteEvent,
  type InteractEvent,
  type MovedEntry,
} from '../shared/protocol';
import { isCaptchaValid, sanitizeName } from './auth';
import { BUILD_ID } from './config';
import { gameLog } from './logger';
import { censorText } from './profanity';

export const ROOM_TOPIC = 'room';

export interface WsData {
  role: 'screen' | 'player' | null;
  playerId: number | null;
  screenAuthed: boolean;
}

interface PlayerInternal {
  id: number;
  token: string;
  ws: ServerWebSocket<WsData> | null;
  name: string;
  x: number;
  y: number;
  dir: number;
  dx: number;
  dy: number;
  moving: boolean;
  heldItem: number;
  seatedPropId: string | null;
  seatedSlot: number;
  dirty: boolean;
  style: CharacterStyle;
  lastEmoteAt: number;
  lastInteractAt: number;
  lastStyleAt: number;
  lastHoldAt: number;
  lastChatAt: number;
  lastBoardPostAt: number;
  lastPropFxAt: number;
  graceTimer: ReturnType<typeof setTimeout> | null;
}

const validEmotes = new Set<string>(EMOTE_IDS);

const TAVLA_ACTIONS = ['*zar atar*', '*tavla oynar*', '*okey atar*'] as const;
const DART_ACTIONS = ['*dart atar*', '*hedefe dart atar*'] as const;
const POOL_ACTIONS = ['*bilardo oynar*', '*ıstakayla vurur*'] as const;
const FOOSBALL_ACTIONS = ['*langırt oynar*', '*gol atar*'] as const;

const GACHA_COMMON_POOL: readonly HoldableItemId[] = [
  'cocktail',
  'soda',
  'pizza',
  'glowstick',
  'leblebi',
  'seytan_gulduren',
  'coffee',
  'tea',
];

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export class RoomState {
  private nextId = 1;
  private nextBoardNoteId = 1;
  private lastBeatDropAt = 0;
  private lastConfettiAt = 0;
  private lastDiscoAt = 0;
  private lastKaraokeAt = 0;
  private jukeboxTrackIdx = 0;
  private discoTheme = 0;
  private propLastUsedAt = new Map<string, number>();
  // Wish Tree starts completely empty so guests hang their own New Year's wishes!
  private boardNotes: BoardNote[] = [];
  // Single global deterministic halay ring (zero per-tick position traffic!)
  private halayMembers: number[] = [];
  private halaySet = new Set<number>();
  private halayStartedAt = 0;
  private pendingHalaySync = false;
  private players = new Map<number, PlayerInternal>();
  private tokens = new Map<string, number>(); // active token -> playerId
  // Remembers captcha-verified tokens even after idle/background disconnect so players resume seamlessly
  private verifiedSessions = new Map<
    string,
    { x: number; y: number; dir: number; heldItem: number; style: CharacterStyle }
  >();

  // Batched ("bounced") event buffers flushed every broadcast tick
  private pendingEmotes = new Map<number, EmoteId>();
  private pendingInteractions = new Map<string, InteractEvent>();
  private pendingJoins: PlayerPublic[] = [];
  private pendingLeaves: number[] = [];
  private pendingMeta: PlayerPublic[] = [];

  private toPublic(p: PlayerInternal): PlayerPublic {
    return {
      id: p.id,
      name: p.name,
      x: Math.round(p.x * 10) / 10,
      y: Math.round(p.y * 10) / 10,
      dir: p.dir,
      moving: p.moving,
      heldItem: p.heldItem,
      style: p.style,
    };
  }

  getSnapshot(): PlayerPublic[] {
    const out: PlayerPublic[] = [];
    for (const p of this.players.values()) {
      out.push(this.toPublic(p));
    }
    return out;
  }

  getHalayState(): HalayState {
    return {
      members: [...this.halayMembers],
      elapsedMs: this.halayMembers.length > 0 ? Math.max(0, Date.now() - this.halayStartedAt) : 0,
    };
  }

  private removeFromHalayInternal(playerId: number, teleportExit: boolean): boolean {
    if (!this.halaySet.has(playerId)) return false;
    this.halaySet.delete(playerId);
    const idx = this.halayMembers.indexOf(playerId);
    if (idx !== -1) this.halayMembers.splice(idx, 1);
    if (this.halayMembers.length === 0) {
      this.halayStartedAt = 0;
    }
    if (teleportExit) {
      const p = this.players.get(playerId);
      if (p) {
        p.x = HALAY_EXIT.x;
        p.y = HALAY_EXIT.y;
        p.dir = 0;
        p.dx = 0;
        p.dy = 0;
        p.moving = false;
        p.dirty = true;
      }
    }
    return true;
  }

  private removePlayer(id: number, forgetSession = false) {
    const p = this.players.get(id);
    if (!p) return;
    if (this.removeFromHalayInternal(id, false)) {
      this.pendingHalaySync = true;
    }
    if (p.graceTimer) clearTimeout(p.graceTimer);
    if (forgetSession) {
      this.verifiedSessions.delete(p.token);
    } else {
      if (this.verifiedSessions.size > 1000) {
        const oldest = this.verifiedSessions.keys().next().value;
        if (oldest) this.verifiedSessions.delete(oldest);
      }
      this.verifiedSessions.set(p.token, {
        x: p.x,
        y: p.y,
        dir: p.dir,
        heldItem: p.heldItem,
        style: p.style,
      });
    }
    this.players.delete(id);
    this.tokens.delete(p.token);
    this.pendingLeaves.push(id);
    if (!forgetSession) {
      gameLog.log('LEAVE', `#${p.id} ${p.name} left the room [online=${this.players.size}]`);
    }
  }

  handleScreenJoin(ws: ServerWebSocket<WsData>) {
    if (!ws.data.screenAuthed) {
      gameLog.log('WARN', 'Rejected unauthorized projector WS connection');
      ws.send(JSON.stringify({ t: 'auth_error', error: 'Unauthorized' }));
      ws.close(4001, 'Unauthorized');
      return;
    }
    ws.data.role = 'screen';
    ws.subscribe(ROOM_TOPIC);
    ws.send(
      JSON.stringify({
        t: 'snapshot',
        players: this.getSnapshot(),
        discoTheme: this.discoTheme,
        boardNotes: this.boardNotes,
        halay: this.getHalayState(),
        buildId: BUILD_ID,
      })
    );
    gameLog.log('SCREEN', `Projector connected [online=${this.players.size}]`);
  }

  handleKick(id: number) {
    const target = this.players.get(id);
    if (!target) return;
    const targetName = target.name;
    const targetWs = target.ws;
    this.removePlayer(id, true);
    gameLog.log('KICK', `#${id} ${targetName} was kicked by projector admin [online=${this.players.size}]`);
    if (targetWs && targetWs.readyState === 1) {
      targetWs.unsubscribe(ROOM_TOPIC);
      targetWs.send(JSON.stringify({ t: 'kicked', reason: 'Ekran yöneticisi tarafından çıkarıldın.' }));
      targetWs.close(4002, 'Kicked');
    }
  }

  handlePlayerJoin(
    ws: ServerWebSocket<WsData>,
    msg: { name?: unknown; captcha?: unknown; token?: unknown; style?: Partial<CharacterStyle> }
  ) {
    const rawToken = typeof msg.token === 'string' && msg.token.length >= 16 ? msg.token : null;
    const existingId = rawToken ? this.tokens.get(rawToken) : undefined;
    const hasActiveToken = existingId !== undefined && this.players.has(existingId);
    const savedSession = rawToken ? this.verifiedSessions.get(rawToken) : undefined;
    const isVerified = hasActiveToken || Boolean(savedSession);

    if (!isVerified && !isCaptchaValid(msg.captcha)) {
      gameLog.log('WARN', `Join rejected (bad captcha) for "${sanitizeName(msg.name) || 'anonymous'}"`);
      ws.send(
        JSON.stringify({
          t: 'join_error',
          field: 'captcha',
          error: 'Olmadı! Hocanın notlarını hatırla: "İyi bir ..."',
        })
      );
      return;
    }

    const name = sanitizeName(msg.name);
    if (!name) {
      ws.send(JSON.stringify({ t: 'join_error', field: 'name', error: 'Önce adını yazmalısın!' }));
      return;
    }

    // Seamless reconnect with existing active player
    if (hasActiveToken && existingId !== undefined) {
      const p = this.players.get(existingId)!;
      if (p.graceTimer) {
        clearTimeout(p.graceTimer);
        p.graceTimer = null;
      }
      if (p.ws && p.ws !== ws && p.ws.readyState === 1) {
        p.ws.unsubscribe(ROOM_TOPIC);
        p.ws.close(4003, 'Replaced');
      }
      p.ws = ws;
      p.name = name;
      p.style = sanitizeStyle(msg.style, p.id);
      p.dx = 0;
      p.dy = 0;
      p.moving = false;
      p.dirty = true;

      ws.data.role = 'player';
      ws.data.playerId = p.id;
      ws.subscribe(ROOM_TOPIC);
      this.pendingMeta.push(this.toPublic(p));

      ws.send(
        JSON.stringify({
          t: 'welcome',
          id: p.id,
          token: p.token,
          players: this.getSnapshot(),
          discoTheme: this.discoTheme,
          boardNotes: this.boardNotes,
          halay: this.getHalayState(),
          buildId: BUILD_ID,
        })
      );
      gameLog.log('JOIN', `#${p.id} ${p.name} resumed active session [online=${this.players.size}]`);
      return;
    }

    if (this.players.size >= MAX_PLAYERS) {
      gameLog.log('WARN', `Join rejected (room full: ${this.players.size}/${MAX_PLAYERS}) for "${name}"`);
      ws.send(
        JSON.stringify({
          t: 'join_error',
          field: 'general',
          error: 'Oda şu an çok dolu, birazdan tekrar dene!',
        })
      );
      return;
    }

    const id = this.nextId++;
    const spawn = savedSession ? { x: savedSession.x, y: savedSession.y } : pickSpawnPoint();
    const token = rawToken && savedSession ? rawToken : crypto.randomBytes(18).toString('base64url');
    const style = sanitizeStyle(msg.style ?? savedSession?.style, id);
    const player: PlayerInternal = {
      id,
      token,
      ws,
      name,
      x: spawn.x,
      y: spawn.y,
      dir: savedSession?.dir ?? 0,
      dx: 0,
      dy: 0,
      moving: false,
      heldItem: savedSession?.heldItem ?? 0,
      seatedPropId: null,
      seatedSlot: -1,
      dirty: true,
      style,
      lastEmoteAt: 0,
      lastInteractAt: 0,
      lastStyleAt: 0,
      lastHoldAt: 0,
      lastChatAt: 0,
      lastBoardPostAt: 0,
      lastPropFxAt: 0,
      graceTimer: null,
    };

    this.players.set(id, player);
    this.tokens.set(token, id);
    this.verifiedSessions.set(token, {
      x: player.x,
      y: player.y,
      dir: player.dir,
      heldItem: player.heldItem,
      style: player.style,
    });
    ws.data.role = 'player';
    ws.data.playerId = id;
    ws.subscribe(ROOM_TOPIC);

    this.pendingJoins.push(this.toPublic(player));

    ws.send(
      JSON.stringify({
        t: 'welcome',
        id,
        token,
        players: this.getSnapshot(),
        discoTheme: this.discoTheme,
        boardNotes: this.boardNotes,
        halay: this.getHalayState(),
        buildId: BUILD_ID,
      })
    );
    const joinKind = savedSession ? 'reconnected' : 'joined';
    gameLog.log(
      'JOIN',
      `#${id} ${name} ${joinKind} at (${Math.round(player.x)}, ${Math.round(player.y)}) [online=${this.players.size}]`
    );
  }

  handleInput(playerId: number, dxRaw: unknown, dyRaw: unknown) {
    const p = this.players.get(playerId);
    if (!p || this.halaySet.has(p.id)) return;
    const dx = Math.max(-1, Math.min(1, Math.round(Number(dxRaw) || 0)));
    const dy = Math.max(-1, Math.min(1, Math.round(Number(dyRaw) || 0)));
    if ((dx !== 0 || dy !== 0) && p.seatedPropId) {
      const prevProp = p.seatedPropId;
      const seatProp = findFurnitureById(p.seatedPropId);
      const seat = seatProp?.seats?.[p.seatedSlot] ?? seatProp?.seats?.[0];
      p.seatedPropId = null;
      p.seatedSlot = -1;
      if (seat) {
        p.x = seat.standX;
        p.y = seat.standY;
        p.dirty = true;
      }
      gameLog.log('SIT', `#${p.id} ${p.name} stood up from ${prevProp}`);
    }
    p.dx = dx;
    p.dy = dy;
    if (dx !== 0 || dy !== 0) {
      if (Math.abs(dx) >= Math.abs(dy)) {
        p.dir = dx < 0 ? 2 : 3;
      } else {
        p.dir = dy < 0 ? 1 : 0;
      }
    }
  }

  handleSit(playerId: number, propIdRaw: unknown) {
    const p = this.players.get(playerId);
    if (!p || this.halaySet.has(p.id) || typeof propIdRaw !== 'string') return;
    const prop = findFurnitureById(propIdRaw);
    if (!prop?.seats || prop.seats.length === 0) return;
    const cx = Math.max(prop.x, Math.min(p.x, prop.x + prop.w));
    const cy = Math.max(prop.colY, Math.min(p.y, prop.colY + prop.colH));
    if (Math.hypot(p.x - cx, p.y - cy) > 105) return;

    const others: { x: number; y: number }[] = [];
    for (const other of this.players.values()) {
      if (other.id !== p.id) others.push({ x: other.x, y: other.y });
    }
    const chosen = pickBestSeat(prop, p.x, p.y, others);
    if (!chosen) return;

    p.x = chosen.seat.x;
    p.y = chosen.seat.y;
    p.dir = chosen.seat.dir;
    p.dx = 0;
    p.dy = 0;
    p.moving = false;
    p.seatedPropId = prop.id;
    p.seatedSlot = chosen.seatIndex;
    p.dirty = true;
    gameLog.log('SIT', `#${p.id} ${p.name} sat on ${prop.id} (slot ${chosen.seatIndex + 1})`);
  }

  handleEmote(playerId: number, emoteRaw: unknown) {
    const p = this.players.get(playerId);
    if (!p || typeof emoteRaw !== 'string' || !validEmotes.has(emoteRaw)) return;
    const now = Date.now();
    if (now - p.lastEmoteAt < EMOTE_COOLDOWN_MS) return;
    p.lastEmoteAt = now;
    if (this.pendingEmotes.size < MAX_EMOTES_PER_TICK || this.pendingEmotes.has(p.id)) {
      this.pendingEmotes.set(p.id, emoteRaw as EmoteId);
      gameLog.log('EMOTE', `#${p.id} ${p.name} -> ${emoteRaw}`);
    }
  }

  handleInteract(playerId: number, targetIdRaw: unknown) {
    const p = this.players.get(playerId);
    if (!p) return;
    const now = Date.now();
    if (now - p.lastInteractAt < INTERACT_COOLDOWN_MS) return;

    const maxDistSq = (INTERACT_RANGE + 14) ** 2;
    let target: PlayerInternal | null = null;

    if (typeof targetIdRaw === 'number' && targetIdRaw !== p.id) {
      const cand = this.players.get(targetIdRaw);
      if (cand && (cand.x - p.x) ** 2 + (cand.y - p.y) ** 2 <= maxDistSq) {
        target = cand;
      }
    }

    if (!target) {
      let bestSq = maxDistSq;
      for (const other of this.players.values()) {
        if (other.id === p.id) continue;
        const dSq = (other.x - p.x) ** 2 + (other.y - p.y) ** 2;
        if (dSq <= bestSq) {
          bestSq = dSq;
          target = other;
        }
      }
    }

    if (!target) return;

    p.lastInteractAt = now;
    const pairKey = p.id < target.id ? `${p.id}:${target.id}` : `${target.id}:${p.id}`;
    if (this.pendingInteractions.size < MAX_INTERACTS_PER_TICK && !this.pendingInteractions.has(pairKey)) {
      const kind = INTERACT_KINDS[(p.id + target.id + Math.floor(now / 1000)) % INTERACT_KINDS.length];
      this.pendingInteractions.set(pairKey, { fromId: p.id, toId: target.id, kind });
      gameLog.log('INTERACT', `#${p.id} ${p.name} <-> #${target.id} ${target.name} (${kind})`);
    }
  }

  handleStyleUpdate(playerId: number, styleRaw: Partial<CharacterStyle> | undefined) {
    const p = this.players.get(playerId);
    if (!p) return;
    const now = Date.now();
    if (now - p.lastStyleAt < STYLE_COOLDOWN_MS) return;
    p.lastStyleAt = now;
    p.style = sanitizeStyle(styleRaw, p.id);
    this.pendingMeta.push(this.toPublic(p));
    gameLog.log(
      'STYLE',
      `#${p.id} ${p.name} updated style (body=${p.style.bodyType}, outfit=${p.style.outfitStyle}, hair=${p.style.hairStyle})`
    );
  }

  handleHoldItem(playerId: number, itemRaw: unknown) {
    const p = this.players.get(playerId);
    if (!p) return;
    const now = Date.now();
    if (now - p.lastHoldAt < HOLD_COOLDOWN_MS) return;
    const idx = Math.max(0, Math.min(HELD_ITEMS.length - 1, Math.round(Number(itemRaw) || 0)));
    if (p.heldItem === idx) return;
    const prevItem = getItemByIndex(p.heldItem);
    const nextItem = getItemByIndex(idx);
    p.lastHoldAt = now;
    p.heldItem = idx;
    p.dirty = true;
    if (nextItem) {
      gameLog.log('HOLD', `#${p.id} ${p.name} picked up ${nextItem.name}`);
    } else if (prevItem) {
      gameLog.log('HOLD', `#${p.id} ${p.name} consumed ${prevItem.name}`);
    }
  }

  handleBeatDrop(playerId: number, server: Server<WsData>) {
    const p = this.players.get(playerId);
    if (!p) return;
    const dist = Math.hypot(p.x - LANDMARKS.djCenterX, p.y - LANDMARKS.djCenterY);
    if (dist > 200) return;

    const now = Date.now();
    const elapsed = now - this.lastBeatDropAt;
    if (elapsed < BEAT_DROP_COOLDOWN_MS) {
      if (p.ws && p.ws.readyState === 1) {
        p.ws.send(JSON.stringify({ t: 'beat_cd', remainMs: BEAT_DROP_COOLDOWN_MS - elapsed }));
      }
      return;
    }

    this.lastBeatDropAt = now;
    server.publish(ROOM_TOPIC, JSON.stringify({ t: 'beat', by: p.name }));
    gameLog.log('BEAT', `#${p.id} ${p.name} triggered Beat Drop!`);
  }

  handleConfetti(playerId: number, server: Server<WsData>) {
    const p = this.players.get(playerId);
    if (!p) return;
    if (Math.hypot(p.x - LANDMARKS.confettiX, p.y - LANDMARKS.confettiY) > 190) return;

    const now = Date.now();
    const elapsed = now - this.lastConfettiAt;
    if (elapsed < CONFETTI_COOLDOWN_MS) {
      if (p.ws && p.ws.readyState === 1) {
        p.ws.send(JSON.stringify({ t: 'confetti_cd', remainMs: CONFETTI_COOLDOWN_MS - elapsed }));
      }
      return;
    }

    this.lastConfettiAt = now;
    server.publish(
      ROOM_TOPIC,
      JSON.stringify({ t: 'confetti', x: LANDMARKS.confettiX, y: LANDMARKS.confettiY, by: p.name })
    );
    gameLog.log('EVENT', `#${p.id} ${p.name} fired Confetti Cannon!`);
  }

  handleDiscoTheme(playerId: number, server: Server<WsData>) {
    const p = this.players.get(playerId);
    if (!p) return;
    if (Math.hypot(p.x - LANDMARKS.discoSwitchX, p.y - LANDMARKS.discoSwitchY) > 190) return;

    const now = Date.now();
    if (now - this.lastDiscoAt < DISCO_THEME_COOLDOWN_MS) return;

    this.lastDiscoAt = now;
    this.discoTheme = (this.discoTheme + 1) % DISCO_THEME_NAMES.length;
    server.publish(ROOM_TOPIC, JSON.stringify({ t: 'disco', theme: this.discoTheme, by: p.name }));
    gameLog.log('EVENT', `#${p.id} ${p.name} switched dance floor theme -> ${DISCO_THEME_NAMES[this.discoTheme]}`);
  }

  handleKaraoke(playerId: number, server: Server<WsData>) {
    const p = this.players.get(playerId);
    if (!p) return;
    if (Math.hypot(p.x - LANDMARKS.karaokeMicX, p.y - LANDMARKS.karaokeMicY) > 190) return;

    const now = Date.now();
    if (now - this.lastKaraokeAt < KARAOKE_COOLDOWN_MS) return;

    this.lastKaraokeAt = now;
    server.publish(ROOM_TOPIC, JSON.stringify({ t: 'karaoke', id: p.id, by: p.name }));
    gameLog.log('EVENT', `#${p.id} ${p.name} took the Karaoke mic!`);
  }

  handleHalayJoin(playerId: number, server: Server<WsData>) {
    const p = this.players.get(playerId);
    if (!p || this.halaySet.has(p.id)) return;
    if (!isInHalayZone(p.x, p.y)) return;
    if (this.halayMembers.length >= HALAY_MAX_MEMBERS) return;

    p.seatedPropId = null;
    p.seatedSlot = -1;
    p.dx = 0;
    p.dy = 0;
    p.moving = false;

    const started = this.halayMembers.length === 0;
    if (started) {
      this.halayStartedAt = Date.now();
    }
    this.halayMembers.push(p.id);
    this.halaySet.add(p.id);
    p.x = HALAY_CENTER.x;
    p.y = HALAY_CENTER.y;
    this.pendingHalaySync = false;

    server.publish(
      ROOM_TOPIC,
      JSON.stringify({
        t: 'halay',
        ...this.getHalayState(),
        by: p.name,
        action: started ? 'start' : 'join',
      })
    );
    gameLog.log(
      'EVENT',
      `#${p.id} ${p.name} ${started ? 'started halay' : 'joined halay'} [count=${this.halayMembers.length}]`
    );
  }

  handleHalayLeave(playerId: number, server: Server<WsData>) {
    const p = this.players.get(playerId);
    if (!p) return;
    if (!this.removeFromHalayInternal(p.id, true)) return;
    this.pendingHalaySync = false;

    server.publish(
      ROOM_TOPIC,
      JSON.stringify({
        t: 'halay',
        ...this.getHalayState(),
        by: p.name,
        action: 'leave',
      })
    );
    gameLog.log('EVENT', `#${p.id} ${p.name} left halay -> (${HALAY_EXIT.x}, ${HALAY_EXIT.y}) [count=${this.halayMembers.length}]`);
  }

  handleBoardPost(playerId: number, textRaw: unknown, server: Server<WsData>) {
    const p = this.players.get(playerId);
    if (!p || typeof textRaw !== 'string') return;
    const treeProp = findFurnitureById('wish-tree');
    if (treeProp) {
      const cx = treeProp.x + treeProp.w / 2;
      const cy = treeProp.y + treeProp.h / 2;
      if (Math.hypot(p.x - cx, p.y - cy) > 230) return;
    }

    const now = Date.now();
    if (now - p.lastBoardPostAt < BOARD_POST_COOLDOWN_MS) return;

    const clean = textRaw
      .replace(/[\u0000-\u001f\u007f]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, MAX_BOARD_NOTE_LENGTH);
    if (!clean) return;

    p.lastBoardPostAt = now;
    const censored = censorText(clean);
    const noteId = this.nextBoardNoteId++;
    this.boardNotes = [{ id: noteId, by: p.name, text: censored }, ...this.boardNotes].slice(0, MAX_BOARD_NOTES);
    server.publish(ROOM_TOPIC, JSON.stringify({ t: 'board', notes: this.boardNotes }));
    const filteredTag = censored !== clean ? ' [filtered]' : '';
    gameLog.log('BOARD', `#${p.id} ${p.name} hung wish #${noteId}: ${censored}${filteredTag}`);
  }

  handleBoardDelete(noteIdRaw: unknown, server: Server<WsData>) {
    const noteId = Number(noteIdRaw);
    if (!Number.isFinite(noteId)) return;
    const idx = this.boardNotes.findIndex((n) => n.id === noteId);
    if (idx === -1) return;
    const [removed] = this.boardNotes.splice(idx, 1);
    server.publish(ROOM_TOPIC, JSON.stringify({ t: 'board', notes: this.boardNotes }));
    gameLog.log('BOARD', `Projector admin removed wish #${removed.id} (by ${removed.by})`);
  }

  handlePropFx(playerId: number, propIdRaw: unknown, server: Server<WsData>) {
    const p = this.players.get(playerId);
    if (!p || typeof propIdRaw !== 'string') return;
    const prop = findFurnitureById(propIdRaw);
    if (!prop?.action) return;

    const kind = prop.action.kind;
    if (kind !== 'manifest_snap') {
      const cx = Math.max(prop.x, Math.min(p.x, prop.x + prop.w));
      const cy = Math.max(prop.colY, Math.min(p.y, prop.colY + prop.colH));
      if (Math.hypot(p.x - cx, p.y - cy) > 170) return;
    }

    const now = Date.now();
    const playerElapsed = now - p.lastPropFxAt;
    if (playerElapsed < PROP_FX_COOLDOWN_MS) {
      if (p.ws && p.ws.readyState === 1) {
        p.ws.send(JSON.stringify({ t: 'prop_fx_cd', remainMs: PROP_FX_COOLDOWN_MS - playerElapsed }));
      }
      return;
    }

    const propElapsed = now - (this.propLastUsedAt.get(prop.id) ?? 0);
    if (propElapsed < PROP_GLOBAL_COOLDOWN_MS) {
      if (p.ws && p.ws.readyState === 1) {
        p.ws.send(JSON.stringify({ t: 'prop_fx_cd', remainMs: PROP_GLOBAL_COOLDOWN_MS - propElapsed }));
      }
      return;
    }

    let note: string | undefined;
    let extra: number | undefined;

    if (kind === 'gacha') {
      const isRare = Math.random() < 0.14;
      const itemId: HoldableItemId = isRare ? 'golden_cup' : pickRandom(GACHA_COMMON_POOL);
      const item = ITEM_REGISTRY[itemId];
      p.heldItem = item.index;
      p.dirty = true;
      extra = isRare ? 1 : 0;
      note = item.pickupToast;
    } else if (kind === 'play_jukebox') {
      extra = this.jukeboxTrackIdx % 4;
      note = '*şarkı değiştirir*';
      this.jukeboxTrackIdx += 1;
    } else if (kind === 'play_arcade') {
      note = '*arcade oynar*';
    } else if (kind === 'take_photo' || kind === 'photo_arch') {
      note = '*fotoğraf çeker*';
    } else if (kind === 'warm_firepit') {
      note = '*ateşte ısınır*';
    } else if (kind === 'play_tavla') {
      note = pickRandom(TAVLA_ACTIONS);
    } else if (kind === 'play_darts') {
      note = pickRandom(DART_ACTIONS);
    } else if (kind === 'play_pool') {
      note = pickRandom(POOL_ACTIONS);
    } else if (kind === 'play_foosball') {
      note = pickRandom(FOOSBALL_ACTIONS);
    } else if (kind === 'gift_box') {
      note = '*hediyeye bakar*';
    } else if (kind === 'admire_view') {
      note = '*manzarayı izler*';
    } else if (kind === 'enlighten_snail') {
      note = '*parazitlerinden arınır*';
    } else if (kind === 'manifest_snap') {
      note = 'SANA ALKIŞ YOK ANCA FINGER SNAP!';
    } else {
      return;
    }

    p.lastPropFxAt = now;
    this.propLastUsedAt.set(prop.id, now);
    server.publish(
      ROOM_TOPIC,
      JSON.stringify({ t: 'prop_fx', id: p.id, by: p.name, propId: prop.id, kind, note, extra })
    );
    gameLog.log('EVENT', `#${p.id} ${p.name} used ${prop.id} (${kind})${note ? ` -> ${note}` : ''}`);
  }

  handleChat(playerId: number, textRaw: unknown, server: Server<WsData>) {
    const p = this.players.get(playerId);
    if (!p || typeof textRaw !== 'string') return;
    const now = Date.now();
    if (now - p.lastChatAt < CHAT_COOLDOWN_MS) return;

    const clean = textRaw
      .replace(/[\u0000-\u001f\u007f]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, MAX_CHAT_LENGTH);
    if (!clean) return;

    p.lastChatAt = now;
    const censored = censorText(clean);
    const filteredTag = censored !== clean ? ' [filtered]' : '';
    gameLog.log('CHAT', `#${p.id} ${p.name}: ${censored}${filteredTag}`);
    server.publish(
      ROOM_TOPIC,
      JSON.stringify({ t: 'chat', id: p.id, name: p.name, text: censored })
    );
  }

  handleClose(ws: ServerWebSocket<WsData>) {
    ws.unsubscribe(ROOM_TOPIC);
    if (ws.data.role === 'screen') {
      gameLog.log('SCREEN', 'Projector disconnected');
      return;
    }
    if (ws.data.role !== 'player' || ws.data.playerId == null) return;
    const p = this.players.get(ws.data.playerId);
    if (!p || p.ws !== ws) return;

    if (this.removeFromHalayInternal(p.id, true)) {
      this.pendingHalaySync = true;
    }
    p.dx = 0;
    p.dy = 0;
    p.moving = false;
    p.dirty = true;
    p.ws = null;
    gameLog.log('LEAVE', `#${p.id} ${p.name} disconnected (grace ${Math.round(DISCONNECT_GRACE_MS / 1000)}s)`);
    p.graceTimer = setTimeout(() => {
      const cur = this.players.get(p.id);
      if (cur && !cur.ws) {
        this.removePlayer(p.id);
      }
    }, DISCONNECT_GRACE_MS);
  }

  // 20 Hz simulation tick
  stepSimulation() {
    const dt = 1 / SIM_HZ;
    for (const p of this.players.values()) {
      if (this.halaySet.has(p.id)) continue;
      if (p.dx === 0 && p.dy === 0) {
        if (p.moving) {
          p.moving = false;
          p.dirty = true;
        }
        continue;
      }
      const res = stepPlayerMovement(p.x, p.y, p.dx, p.dy, dt);
      p.x = res.x;
      p.y = res.y;
      if (res.moved || p.moving !== res.moved) {
        p.moving = res.moved;
        p.dirty = true;
      }
    }
  }

  // 15 Hz native Bun Pub/Sub broadcast (rare JSON structural events + ultra-compact Binary ticks)
  flushBroadcast(server: Server<WsData>) {
    if (this.pendingHalaySync) {
      this.pendingHalaySync = false;
      server.publish(ROOM_TOPIC, JSON.stringify({ t: 'halay', ...this.getHalayState() }));
    }

    if (this.pendingJoins.length > 0 || this.pendingLeaves.length > 0 || this.pendingMeta.length > 0) {
      const evPacket: { t: 'ev'; j?: PlayerPublic[]; l?: number[]; m?: PlayerPublic[] } = { t: 'ev' };
      if (this.pendingJoins.length > 0) {
        evPacket.j = this.pendingJoins;
        this.pendingJoins = [];
      }
      if (this.pendingLeaves.length > 0) {
        evPacket.l = this.pendingLeaves;
        this.pendingLeaves = [];
      }
      if (this.pendingMeta.length > 0) {
        evPacket.m = this.pendingMeta;
        this.pendingMeta = [];
      }
      server.publish(ROOM_TOPIC, JSON.stringify(evPacket));
    }

    const moved: MovedEntry[] = [];
    for (const p of this.players.values()) {
      if (p.dirty) {
        moved.push({
          id: p.id,
          x: p.x,
          y: p.y,
          dir: p.dir,
          moving: p.moving,
          heldItem: p.heldItem,
        });
        p.dirty = false;
      }
    }

    const emotes: EmoteEvent[] = [];
    if (this.pendingEmotes.size > 0) {
      for (const [playerId, emote] of this.pendingEmotes.entries()) {
        emotes.push({ playerId, emote });
      }
      this.pendingEmotes.clear();
    }

    const interacts: InteractEvent[] = [];
    if (this.pendingInteractions.size > 0) {
      for (const ix of this.pendingInteractions.values()) {
        interacts.push(ix);
      }
      this.pendingInteractions.clear();
    }

    if (moved.length > 0 || emotes.length > 0 || interacts.length > 0) {
      const binaryBuf = encodeBinaryTick(moved, emotes, interacts);
      server.publish(ROOM_TOPIC, binaryBuf);
    }
  }
}
