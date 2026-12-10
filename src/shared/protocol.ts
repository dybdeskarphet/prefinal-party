import {
  EMOTE_IDS,
  HELD_ITEMS,
  INTERACT_KINDS,
  type CharacterStyle,
  type EmoteId,
  type InteractKind,
  type PlayerPublic,
} from './constants';

import type { HalayState } from './halay';
import type { PropActionKind } from './roomMap';

export interface BoardNote {
  id: number;
  by: string;
  text: string;
}

// --- Client -> Server JSON Messages ---
export type ClientMessage =
  | { t: 'screen_hello' }
  | { t: 'kick'; id: number }
  | { t: 'board_delete'; id: number }
  | {
      t: 'join';
      name: string;
      captcha?: string;
      token?: string | null;
      style?: Partial<CharacterStyle>;
    }
  | { t: 'in'; dx: number; dy: number }
  | { t: 'em'; e: EmoteId }
  | { t: 'ix'; targetId?: number }
  | { t: 'hold'; item: number } // 0..31 index into HELD_ITEMS
  | { t: 'sit'; propId: string }
  | { t: 'beat' }
  | { t: 'confetti' }
  | { t: 'disco' }
  | { t: 'karaoke' }
  | { t: 'halay_join' }
  | { t: 'halay_leave' }
  | { t: 'prop_fx'; propId: string }
  | { t: 'board_post'; text: string }
  | { t: 'chat'; text: string }
  | { t: 'ping' }
  | { t: 'style'; style: Partial<CharacterStyle> };

// --- Server -> Client JSON Control Messages ---
export type ServerJsonMessage =
  | { t: 'auth_error'; error: string }
  | {
      t: 'snapshot';
      players: PlayerPublic[];
      discoTheme?: number;
      boardNotes?: BoardNote[];
      halay?: HalayState;
      buildId?: string;
    }
  | {
      t: 'welcome';
      id: number;
      token: string;
      players: PlayerPublic[];
      discoTheme?: number;
      boardNotes?: BoardNote[];
      halay?: HalayState;
      buildId?: string;
    }
  | { t: 'join_error'; field: 'captcha' | 'name' | 'general'; error: string }
  | { t: 'kicked'; reason: string }
  | { t: 'beat'; by: string }
  | { t: 'beat_cd'; remainMs: number }
  | { t: 'confetti'; x: number; y: number; by: string }
  | { t: 'confetti_cd'; remainMs: number }
  | { t: 'disco'; theme: number; by: string }
  | { t: 'karaoke'; id: number; by: string }
  | { t: 'halay'; members: number[]; elapsedMs: number; by?: string; action?: 'start' | 'join' | 'leave' }
  | { t: 'prop_fx'; id: number; by: string; propId: string; kind: PropActionKind; note?: string; extra?: number }
  | { t: 'prop_fx_cd'; remainMs: number }
  | { t: 'board'; notes: BoardNote[] }
  | { t: 'chat'; id: number; name: string; text: string }
  | { t: 'pong' }
  | { t: 'ev'; j?: PlayerPublic[]; l?: number[]; m?: PlayerPublic[] };

// --- Ultra-compact Binary Tick Packet (15 Hz hot path) ---
// Layout:
//   [0]      uint8  magic = 0x54 ('T')
//   [1..2]   uint16 movedCount
//   ...      7 bytes per player update:
//              uint16 id
//              uint16 x * 10
//              uint16 y * 10
//              uint8  flags: bits 0..1 = dir, bit 2 = moving, bits 3..7 = heldItem (0..31)
//   [...]    uint8  emoteCount (3 bytes each)
//   [...]    uint8  interactCount (5 bytes each)

export const BINARY_TICK_MAGIC = 0x54;

// Pre-computed O(1) lookup tables + reusable encoder buffer (zero per-tick allocations!)
const EMOTE_INDEX: Record<string, number> = Object.fromEntries(EMOTE_IDS.map((id, i) => [id, i]));
const INTERACT_INDEX: Record<string, number> = Object.fromEntries(INTERACT_KINDS.map((id, i) => [id, i]));
let scratchBuf = new ArrayBuffer(2048);
let scratchView = new DataView(scratchBuf);
let scratchBytes = new Uint8Array(scratchBuf);

export interface MovedEntry {
  id: number;
  x: number;
  y: number;
  dir: number;
  moving: boolean;
  heldItem: number;
}

export interface EmoteEvent {
  playerId: number;
  emote: EmoteId;
}

export interface InteractEvent {
  fromId: number;
  toId: number;
  kind: InteractKind;
}

export interface DecodedBinaryTick {
  moved: MovedEntry[];
  emotes: EmoteEvent[];
  interacts: InteractEvent[];
}

export function encodeBinaryTick(
  moved: readonly MovedEntry[],
  emotes: readonly EmoteEvent[],
  interacts: readonly InteractEvent[]
): Uint8Array {
  const mCount = Math.min(moved.length, 65535);
  const eCount = Math.min(emotes.length, 255);
  const iCount = Math.min(interacts.length, 255);

  const byteLen = 1 + 2 + mCount * 7 + 1 + eCount * 3 + 1 + iCount * 5;
  if (byteLen > scratchBuf.byteLength) {
    scratchBuf = new ArrayBuffer(Math.max(byteLen, scratchBuf.byteLength * 2));
    scratchView = new DataView(scratchBuf);
    scratchBytes = new Uint8Array(scratchBuf);
  }
  const view = scratchView;
  let off = 0;

  view.setUint8(off, BINARY_TICK_MAGIC);
  off += 1;

  view.setUint16(off, mCount, true);
  off += 2;
  for (let i = 0; i < mCount; i++) {
    const p = moved[i];
    const held = Math.max(0, Math.min(HELD_ITEMS.length - 1, p.heldItem | 0));
    view.setUint16(off, p.id & 0xffff, true);
    view.setUint16(off + 2, Math.max(0, Math.min(65535, Math.round(p.x * 10))), true);
    view.setUint16(off + 4, Math.max(0, Math.min(65535, Math.round(p.y * 10))), true);
    view.setUint8(off + 6, (p.dir & 0x03) | (p.moving ? 0x04 : 0) | ((held & 0x1f) << 3));
    off += 7;
  }

  view.setUint8(off, eCount);
  off += 1;
  for (let i = 0; i < eCount; i++) {
    const e = emotes[i];
    const idx = EMOTE_INDEX[e.emote] ?? 0;
    view.setUint16(off, e.playerId & 0xffff, true);
    view.setUint8(off + 2, idx);
    off += 3;
  }

  view.setUint8(off, iCount);
  off += 1;
  for (let i = 0; i < iCount; i++) {
    const ix = interacts[i];
    const idx = INTERACT_INDEX[ix.kind] ?? 0;
    view.setUint16(off, ix.fromId & 0xffff, true);
    view.setUint16(off + 2, ix.toId & 0xffff, true);
    view.setUint8(off + 4, idx);
    off += 5;
  }

  return scratchBytes.subarray(0, byteLen);
}

export function decodeBinaryTick(data: ArrayBuffer): DecodedBinaryTick | null {
  if (data.byteLength < 5) return null;
  const view = new DataView(data);
  if (view.getUint8(0) !== BINARY_TICK_MAGIC) return null;
  let off = 1;

  const mCount = view.getUint16(off, true);
  off += 2;
  if (off + mCount * 7 + 2 > data.byteLength) return null;

  const moved: MovedEntry[] = new Array(mCount);
  for (let i = 0; i < mCount; i++) {
    const id = view.getUint16(off, true);
    const x = view.getUint16(off + 2, true) / 10;
    const y = view.getUint16(off + 4, true) / 10;
    const flags = view.getUint8(off + 6);
    moved[i] = {
      id,
      x,
      y,
      dir: flags & 0x03,
      moving: (flags & 0x04) !== 0,
      heldItem: (flags >> 3) & 0x1f,
    };
    off += 7;
  }

  const eCount = view.getUint8(off);
  off += 1;
  if (off + eCount * 3 + 1 > data.byteLength) return null;

  const emotes: EmoteEvent[] = new Array(eCount);
  for (let i = 0; i < eCount; i++) {
    const playerId = view.getUint16(off, true);
    const idx = view.getUint8(off + 2);
    emotes[i] = {
      playerId,
      emote: EMOTE_IDS[idx] ?? 'party',
    };
    off += 3;
  }

  const iCount = view.getUint8(off);
  off += 1;
  if (off + iCount * 5 > data.byteLength) return null;

  const interacts: InteractEvent[] = new Array(iCount);
  for (let i = 0; i < iCount; i++) {
    const fromId = view.getUint16(off, true);
    const toId = view.getUint16(off + 2, true);
    const idx = view.getUint8(off + 4);
    interacts[i] = {
      fromId,
      toId,
      kind: INTERACT_KINDS[idx] ?? 'highfive',
    };
    off += 5;
  }

  return { moved, emotes, interacts };
}
