import { PLAYER_RADIUS, PLAYER_SPEED, ROOM_HEIGHT, ROOM_WIDTH, TILE } from './constants';
import type { HoldableItemId } from './items';

export type FurnitureKind =
  | 'dj'
  | 'speaker'
  | 'bar'
  | 'barstool'
  | 'snack_table'
  | 'leblebi_stand'
  | 'jukebox'
  | 'photobooth'
  | 'couch_3_d'
  | 'couch_3_u'
  | 'couch_3_r'
  | 'armchair_r'
  | 'table'
  | 'bistro'
  | 'arcade'
  | 'plant'
  | 'neon_lamp'
  | 'glow_bucket'
  | 'stanchion'
  | 'terrace_chair'
  | 'terrace_table'
  | 'bird_snail';

export type PropActionKind =
  | 'grab_item'
  | 'play_arcade'
  | 'play_jukebox'
  | 'take_photo'
  | 'dj_drop'
  | 'sit'
  | 'admire_view'
  | 'enlighten_snail';

export interface PropAction {
  kind: PropActionKind;
  label: string;
  range?: number;
  items?: readonly HoldableItemId[];
}

export interface GlowSpec {
  color: number;
  size: number;
  alpha: number;
  freq: number;
  offsetY?: number;
}

export interface SeatSpec {
  x: number;
  y: number;
  dir: number; // 0:down, 1:up, 2:left, 3:right
  standX: number;
  standY: number;
  sortY: number; // z-sort Y so seated character renders cleanly in front of cushion
  sitDrop: number; // slight downward visual tuck onto cushion
}

export interface FurnitureItem {
  id: string;
  kind: FurnitureKind;
  x: number;
  y: number;
  w: number;
  h: number;
  colY: number;
  colH: number;
  /** Optional local Y offset where a foreground backrest/lip begins (renders in front of seated players) */
  frontOverlayOffsetY?: number;
  seats?: readonly SeatSpec[];
  glow?: GlowSpec;
  action?: PropAction;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

// === ARCHITECTURAL ZONES (1440x832 — Panoramic City + Rooftop Terrace + Grand Neon Club) ===
// Top 0..108 = Rich Metropolitan Night Skyline + Çorum Saat Kulesi + Suspension Bridge + Bay!
// Glass Terrace Balcony Railing: y = 104..122
export const TERRACE_DECK: Rect = { x: 24, y: 122, w: 1392, h: 90 };

// Partition wall separating Outdoor Terrace from Indoor Club (y = 212..238)
// Two wide open glass sliding patio doors let guests walk freely onto the balcony!
export const TERRACE_WALL_Y = 212;
export const TERRACE_WALL_H = 26;
export const TERRACE_DOORS: readonly { x1: number; x2: number }[] = [
  { x1: 156, x2: 300 },   // Left patio doorway
  { x1: 1140, x2: 1284 }, // Right patio doorway
];

export const WALK_BOUNDS = {
  minX: TILE + 12,
  maxX: ROOM_WIDTH - TILE - 12,
  minY: 132, // Right up to the glass balcony railing!
  maxY: ROOM_HEIGHT - TILE - 8,
};

// Indoor Zones (below y = 238, centered at x = 720)
export const DJ_STAGE: Rect = { x: 504, y: 238, w: 432, h: 74 };

// HUGE CENTERPIECE DANCE FLOOR (576x320 = 36x20 tiles, fits 80+ dancers!)
export const DANCE_FLOOR: Rect = { x: 432, y: 336, w: 576, h: 320 };

export const VIP_ZONE: Rect = { x: 32, y: 352, w: 332, h: 428 };
export const BAR_ZONE: Rect = { x: 1076, y: 248, w: 332, h: 296 };
export const ARCADE_ZONE: Rect = { x: 1076, y: 566, w: 332, h: 214 };
export const ENTRY_CARPET: Rect = { x: 644, y: 678, w: 152, h: 138 };
export const ENTRY_MAT: Rect = { x: 656, y: 762, w: 128, h: 38 };

// Single source of truth for architectural & scenic landmarks (shared by art, lighting & server!)
export const LANDMARKS = {
  saatKulesiX: 636,
  saatKulesiClockY: 20,
  bridgeStartX: 712,
  bridgeEndX: 1116,
  bridgeTower1X: 808,
  bridgeTower2X: 1020,
  moonX: 1244,
  moonY: 18,
  railingTopY: 104,
  fairyY: 108,
  neonSignY: 214,
  djCenterX: DJ_STAGE.x + DJ_STAGE.w / 2,
  djCenterY: DJ_STAGE.y + 46,
  djLaserOriginY: DJ_STAGE.y + 30,
  djEqLeftX: 612,
  djEqBaseY: 290,
  snailGlowX: 1395,
  snailGlowY: 180,
} as const;

// Helper for creating 3-seater horizontal sofas (facing down or up)
function make3SeatsH(
  x: number,
  seatY: number,
  dir: 0 | 1,
  standY: number,
  sortY: number,
  sitDrop = 4
): readonly SeatSpec[] {
  return [23, 63, 103].map((ox) => ({
    x: x + ox,
    y: seatY,
    dir,
    standX: x + ox,
    standY,
    sortY,
    sitDrop,
  }));
}

// Helper for creating 3-seater vertical sofas (facing right)
function make3SeatsV(
  seatX: number,
  y: number,
  standX: number,
  sofaBottomColY: number
): readonly SeatSpec[] {
  // Guarantee every cushion on the vertical sofa sorts strictly ABOVE the sofa sprite (sofaBottomColY),
  // while preserving front-to-back order among the 3 seated guests!
  return [26, 66, 106].map((oy, idx) => ({
    x: seatX,
    y: y + oy,
    dir: 3,
    standX,
    standY: y + oy,
    sortY: sofaBottomColY + 4 + idx * 0.5,
    sitDrop: 4,
  }));
}

export const FURNITURE: readonly FurnitureItem[] = [
  // === OUTDOOR ROOFTOP TERRACE BALCONY (y = 122..212, 8 sittable chairs + 4 vista tables + bird & snail!) ===
  { id: 'terrace-plant-l', kind: 'plant', x: 34, y: 136, w: 34, h: 46, colY: 162, colH: 18 },

  // Terrace Table 1 + 2 chairs
  {
    id: 'terrace-chair-1a',
    kind: 'terrace_chair',
    x: 246,
    y: 142,
    w: 24,
    h: 26,
    colY: 152,
    colH: 14,
    seats: [{ x: 258, y: 159, dir: 3, standX: 258, standY: 182, sortY: 170, sitDrop: 3 }],
    action: { kind: 'sit', label: '🪑 Terasa Otur', range: 58 },
  },
  {
    id: 'terrace-table-1',
    kind: 'terrace_table',
    x: 278,
    y: 136,
    w: 38,
    h: 34,
    colY: 150,
    colH: 18,
    glow: { color: 0xffd166, size: 86, alpha: 0.24, freq: 3.4, offsetY: -5 },
    action: { kind: 'admire_view', label: '🌃 Manzaraya Bak', range: 76 },
  },
  {
    id: 'terrace-chair-1b',
    kind: 'terrace_chair',
    x: 324,
    y: 142,
    w: 24,
    h: 26,
    colY: 152,
    colH: 14,
    seats: [{ x: 336, y: 159, dir: 2, standX: 336, standY: 182, sortY: 170, sitDrop: 3 }],
    action: { kind: 'sit', label: '🪑 Terasa Otur', range: 58 },
  },

  // Terrace Table 2 + 2 chairs (front row Saat Kulesi view!)
  {
    id: 'terrace-chair-2a',
    kind: 'terrace_chair',
    x: 526,
    y: 138,
    w: 24,
    h: 26,
    colY: 148,
    colH: 14,
    seats: [{ x: 538, y: 155, dir: 3, standX: 538, standY: 178, sortY: 166, sitDrop: 3 }],
    action: { kind: 'sit', label: '🪑 Terasa Otur', range: 58 },
  },
  {
    id: 'terrace-table-2',
    kind: 'terrace_table',
    x: 558,
    y: 132,
    w: 38,
    h: 34,
    colY: 146,
    colH: 18,
    glow: { color: 0xffd166, size: 92, alpha: 0.25, freq: 3.1, offsetY: -5 },
    action: { kind: 'admire_view', label: '🕰️ Manzaraya Bak', range: 82 },
  },
  {
    id: 'terrace-chair-2b',
    kind: 'terrace_chair',
    x: 604,
    y: 138,
    w: 24,
    h: 26,
    colY: 148,
    colH: 14,
    seats: [{ x: 616, y: 155, dir: 2, standX: 616, standY: 178, sortY: 166, sitDrop: 3 }],
    action: { kind: 'sit', label: '🪑 Terasa Otur', range: 58 },
  },

  // Terrace Table 3 + 2 chairs (front row Bridge view!)
  {
    id: 'terrace-chair-3a',
    kind: 'terrace_chair',
    x: 812,
    y: 138,
    w: 24,
    h: 26,
    colY: 148,
    colH: 14,
    seats: [{ x: 824, y: 155, dir: 3, standX: 824, standY: 178, sortY: 166, sitDrop: 3 }],
    action: { kind: 'sit', label: '🪑 Terasa Otur', range: 58 },
  },
  {
    id: 'terrace-table-3',
    kind: 'terrace_table',
    x: 844,
    y: 132,
    w: 38,
    h: 34,
    colY: 146,
    colH: 18,
    glow: { color: 0xffd166, size: 92, alpha: 0.25, freq: 3.3, offsetY: -5 },
    action: { kind: 'admire_view', label: '🌉 Manzaraya Bak', range: 82 },
  },
  {
    id: 'terrace-chair-3b',
    kind: 'terrace_chair',
    x: 890,
    y: 138,
    w: 24,
    h: 26,
    colY: 148,
    colH: 14,
    seats: [{ x: 902, y: 155, dir: 2, standX: 902, standY: 178, sortY: 166, sitDrop: 3 }],
    action: { kind: 'sit', label: '🪑 Terasa Otur', range: 58 },
  },

  // Terrace Table 4 + 2 chairs
  {
    id: 'terrace-chair-4a',
    kind: 'terrace_chair',
    x: 1054,
    y: 142,
    w: 24,
    h: 26,
    colY: 152,
    colH: 14,
    seats: [{ x: 1066, y: 159, dir: 3, standX: 1066, standY: 182, sortY: 170, sitDrop: 3 }],
    action: { kind: 'sit', label: '🪑 Terasa Otur', range: 58 },
  },
  {
    id: 'terrace-table-4',
    kind: 'terrace_table',
    x: 1086,
    y: 136,
    w: 38,
    h: 34,
    colY: 150,
    colH: 18,
    glow: { color: 0xffd166, size: 86, alpha: 0.24, freq: 3.6, offsetY: -5 },
    action: { kind: 'admire_view', label: '🌃 Manzaraya Bak', range: 76 },
  },
  {
    id: 'terrace-chair-4b',
    kind: 'terrace_chair',
    x: 1132,
    y: 142,
    w: 24,
    h: 26,
    colY: 152,
    colH: 14,
    seats: [{ x: 1144, y: 159, dir: 2, standX: 1144, standY: 182, sortY: 170, sitDrop: 3 }],
    action: { kind: 'sit', label: '🪑 Terasa Otur', range: 58 },
  },

  { id: 'terrace-plant-r', kind: 'plant', x: 1304, y: 134, w: 34, h: 46, colY: 160, colH: 18 },
  // Far-right terrace corner easter egg: Bird & Disco Snail -> Enlightenment!
  {
    id: 'bird-snail',
    kind: 'bird_snail',
    x: 1358,
    y: 164,
    w: 48,
    h: 30,
    colY: 176,
    colH: 16,
    action: { kind: 'enlighten_snail', label: '🐌 Parazitlerinden Arın', range: 78 },
  },

  // === INDOOR TOP-CENTER ELEVATED DJ STAGE (centered at x = 720) ===
  { id: 'speaker-l', kind: 'speaker', x: 534, y: 238, w: 46, h: 64, colY: 268, colH: 32 },
  {
    id: 'dj-booth',
    kind: 'dj',
    x: 600,
    y: 244,
    w: 240,
    h: 58,
    colY: 270,
    colH: 32,
    glow: { color: 0x38e8ff, size: 260, alpha: 0.17, freq: 4.2 },
    action: { kind: 'dj_drop', label: '🎧 Beat Drop!', range: 86 },
  },
  { id: 'speaker-r', kind: 'speaker', x: 860, y: 238, w: 46, h: 64, colY: 268, colH: 32 },
  {
    id: 'glow-bucket',
    kind: 'glow_bucket',
    x: 946,
    y: 268,
    w: 32,
    h: 36,
    colY: 284,
    colH: 18,
    action: { kind: 'grab_item', label: '✨ Glowstick Al', items: ['glowstick'], range: 72 },
  },

  // === INDOOR UPPER-LEFT: PHOTO BOOTH + JUKEBOX ===
  {
    id: 'photobooth',
    kind: 'photobooth',
    x: 42,
    y: 250,
    w: 96,
    h: 68,
    colY: 286,
    colH: 30,
    glow: { color: 0x38e8ff, size: 150, alpha: 0.19, freq: 1.8 },
    action: { kind: 'take_photo', label: '📸 Foto Çek!', range: 82 },
  },
  {
    id: 'jukebox',
    kind: 'jukebox',
    x: 364,
    y: 250,
    w: 50,
    h: 68,
    colY: 286,
    colH: 30,
    glow: { color: 0xff4d8d, size: 130, alpha: 0.18, freq: 3.0 },
    action: { kind: 'play_jukebox', label: '🎵 Şarkı Değiştir', range: 76 },
  },

  // === LEFT WING: GRAND VIP VELVET LOUNGE (4 x 3-seater sofas + 2 armchairs = 14 seats!) ===
  { id: 'stanchion-vip-1', kind: 'stanchion', x: 354, y: 362, w: 18, h: 32, colY: 380, colH: 12 },
  { id: 'stanchion-vip-2', kind: 'stanchion', x: 354, y: 718, w: 18, h: 32, colY: 736, colH: 12 },
  {
    id: 'lamp-vip-1',
    kind: 'neon_lamp',
    x: 46,
    y: 372,
    w: 24,
    h: 52,
    colY: 404,
    colH: 18,
    glow: { color: 0xff4d8d, size: 160, alpha: 0.22, freq: 2.2 },
  },

  // Top 3-seater sofa (facing down)
  {
    id: 'vip-sofa-top',
    kind: 'couch_3_d',
    x: 136,
    y: 374,
    w: 126,
    h: 44,
    colY: 390,
    colH: 24,
    seats: make3SeatsH(136, 408, 0, 434, 420),
    action: { kind: 'sit', label: '🛋️ Koltuğa Otur (3 Kişilik)', range: 70 },
  },
  // Left vertical 3-seater sofa (facing right)
  {
    id: 'vip-sofa-left',
    kind: 'couch_3_r',
    x: 48,
    y: 454,
    w: 44,
    h: 126,
    colY: 466,
    colH: 106,
    seats: make3SeatsV(72, 454, 108, 466 + 106),
    action: { kind: 'sit', label: '🛋️ Koltuğa Otur (3 Kişilik)', range: 68 },
  },
  { id: 'table-vip', kind: 'table', x: 156, y: 506, w: 84, h: 38, colY: 518, colH: 22 },
  // Middle 3-seater sofa (facing up toward VIP table — backrest foreground occludes seated legs!)
  {
    id: 'vip-sofa-mid',
    kind: 'couch_3_u',
    x: 136,
    y: 596,
    w: 126,
    h: 44,
    colY: 608,
    colH: 24,
    frontOverlayOffsetY: 22,
    seats: make3SeatsH(136, 624, 1, 580, 624, 2),
    action: { kind: 'sit', label: '🛋️ Koltuğa Otur (3 Kişilik)', range: 70 },
  },
  // Lower 3-seater sofa (facing up — backrest foreground occludes seated legs!)
  {
    id: 'vip-sofa-bot',
    kind: 'couch_3_u',
    x: 136,
    y: 696,
    w: 126,
    h: 44,
    colY: 708,
    colH: 24,
    frontOverlayOffsetY: 22,
    seats: make3SeatsH(136, 724, 1, 680, 724, 2),
    action: { kind: 'sit', label: '🛋️ Koltuğa Otur (3 Kişilik)', range: 70 },
  },
  // Extra 2 cozy VIP corner armchairs
  {
    id: 'vip-arm-1',
    kind: 'armchair_r',
    x: 48,
    y: 612,
    w: 40,
    h: 46,
    colY: 624,
    colH: 30,
    seats: [{ x: 70, y: 644, dir: 3, standX: 102, standY: 644, sortY: 658, sitDrop: 4 }],
    action: { kind: 'sit', label: '🛋️ Koltuğa Otur', range: 60 },
  },
  {
    id: 'vip-arm-2',
    kind: 'armchair_r',
    x: 48,
    y: 678,
    w: 40,
    h: 46,
    colY: 690,
    colH: 30,
    seats: [{ x: 70, y: 710, dir: 3, standX: 102, standY: 710, sortY: 724, sitDrop: 4 }],
    action: { kind: 'sit', label: '🛋️ Koltuğa Otur', range: 60 },
  },
  { id: 'plant-bl', kind: 'plant', x: 46, y: 730, w: 34, h: 46, colY: 754, colH: 18 },

  // === RIGHT WING: NEON COCKTAIL BAR, PIZZA & ÇORUM LEBLEBİ (4 sittable barstools!) ===
  {
    id: 'bar-counter',
    kind: 'bar',
    x: 1266,
    y: 258,
    w: 126,
    h: 204,
    colY: 268,
    colH: 190,
    glow: { color: 0xff4d8d, size: 240, alpha: 0.17, freq: 1.6 },
    action: {
      kind: 'grab_item',
      label: '🍹 İçecek Al',
      items: ['cocktail', 'soda', 'seytan_gulduren'],
      range: 90,
    },
  },
  {
    id: 'stool-1',
    kind: 'barstool',
    x: 1236,
    y: 276,
    w: 22,
    h: 24,
    colY: 284,
    colH: 14,
    seats: [{ x: 1247, y: 291, dir: 3, standX: 1218, standY: 291, sortY: 302, sitDrop: 2 }],
    action: { kind: 'sit', label: '🪑 Tabureye Otur', range: 54 },
  },
  {
    id: 'stool-2',
    kind: 'barstool',
    x: 1236,
    y: 324,
    w: 22,
    h: 24,
    colY: 332,
    colH: 14,
    seats: [{ x: 1247, y: 339, dir: 3, standX: 1218, standY: 339, sortY: 350, sitDrop: 2 }],
    action: { kind: 'sit', label: '🪑 Tabureye Otur', range: 54 },
  },
  {
    id: 'stool-3',
    kind: 'barstool',
    x: 1236,
    y: 372,
    w: 22,
    h: 24,
    colY: 380,
    colH: 14,
    seats: [{ x: 1247, y: 387, dir: 3, standX: 1218, standY: 387, sortY: 398, sitDrop: 2 }],
    action: { kind: 'sit', label: '🪑 Tabureye Otur', range: 54 },
  },
  {
    id: 'stool-4',
    kind: 'barstool',
    x: 1236,
    y: 420,
    w: 22,
    h: 24,
    colY: 428,
    colH: 14,
    seats: [{ x: 1247, y: 435, dir: 3, standX: 1218, standY: 435, sortY: 446, sitDrop: 2 }],
    action: { kind: 'sit', label: '🪑 Tabureye Otur', range: 54 },
  },
  {
    id: 'snack-table',
    kind: 'snack_table',
    x: 1140,
    y: 478,
    w: 112,
    h: 52,
    colY: 492,
    colH: 34,
    action: { kind: 'grab_item', label: '🍕 Pizza Al', items: ['pizza'], range: 78 },
  },
  {
    id: 'leblebi-stand',
    kind: 'leblebi_stand',
    x: 1264,
    y: 478,
    w: 68,
    h: 50,
    colY: 492,
    colH: 32,
    glow: { color: 0xffd166, size: 98, alpha: 0.16, freq: 2.2 },
    action: { kind: 'grab_item', label: '🥜 Leblebi Al', items: ['leblebi'], range: 78 },
  },
  { id: 'bistro-r1', kind: 'bistro', x: 1094, y: 338, w: 40, h: 40, colY: 354, colH: 20 },

  // === BOTTOM-RIGHT: RETRO NEON ARCADE + 3-SEATER CHILL SOFA ===
  {
    id: 'arcade-1',
    kind: 'arcade',
    x: 1124,
    y: 586,
    w: 48,
    h: 64,
    colY: 618,
    colH: 30,
    action: { kind: 'play_arcade', label: '🕹️ Arcade Oyna', range: 74 },
  },
  {
    id: 'arcade-2',
    kind: 'arcade',
    x: 1196,
    y: 586,
    w: 48,
    h: 64,
    colY: 618,
    colH: 30,
    glow: { color: 0x38e8ff, size: 220, alpha: 0.14, freq: 2.8 },
    action: { kind: 'play_arcade', label: '🕹️ Arcade Oyna', range: 74 },
  },
  {
    id: 'arcade-3',
    kind: 'arcade',
    x: 1268,
    y: 586,
    w: 48,
    h: 64,
    colY: 618,
    colH: 30,
    action: { kind: 'play_arcade', label: '🕹️ Arcade Oyna', range: 74 },
  },
  // Extra 3-seater chill sofa in Arcade Lounge (facing up — backrest foreground occludes seated legs!)
  {
    id: 'arcade-sofa',
    kind: 'couch_3_u',
    x: 1142,
    y: 714,
    w: 126,
    h: 44,
    colY: 726,
    colH: 24,
    frontOverlayOffsetY: 22,
    seats: make3SeatsH(1142, 742, 1, 698, 742, 2),
    action: { kind: 'sit', label: '🛋️ Koltuğa Otur (3 Kişilik)', range: 70 },
  },
  {
    id: 'lamp-arc',
    kind: 'neon_lamp',
    x: 1364,
    y: 594,
    w: 24,
    h: 52,
    colY: 626,
    colH: 18,
    glow: { color: 0xff4d8d, size: 160, alpha: 0.22, freq: 2.5 },
  },
  { id: 'plant-br', kind: 'plant', x: 1356, y: 718, w: 34, h: 46, colY: 742, colH: 20 },

  // === GRAND ENTRANCE FOYER ACCENTS (centered at x = 720) ===
  { id: 'stanchion-ent-l', kind: 'stanchion', x: 622, y: 724, w: 18, h: 32, colY: 742, colH: 12 },
  { id: 'stanchion-ent-r', kind: 'stanchion', x: 800, y: 724, w: 18, h: 32, colY: 742, colH: 12 },
  { id: 'bistro-bot-l', kind: 'bistro', x: 472, y: 706, w: 40, h: 40, colY: 722, colH: 20 },
  { id: 'bistro-bot-r', kind: 'bistro', x: 928, y: 706, w: 40, h: 40, colY: 722, colH: 20 },
];

function collidesAnalytical(x: number, y: number): boolean {
  if (x < WALK_BOUNDS.minX || x > WALK_BOUNDS.maxX || y < WALK_BOUNDS.minY || y > WALK_BOUNDS.maxY) {
    return true;
  }

  // Terrace glass partition wall collision (with two wide open sliding doors!)
  const wallTop = TERRACE_WALL_Y - PLAYER_RADIUS * 0.4;
  const wallBot = TERRACE_WALL_Y + TERRACE_WALL_H + PLAYER_RADIUS * 0.4;
  if (y > wallTop && y < wallBot) {
    let inDoor = false;
    for (let i = 0; i < TERRACE_DOORS.length; i++) {
      const d = TERRACE_DOORS[i];
      if (x >= d.x1 + PLAYER_RADIUS && x <= d.x2 - PLAYER_RADIUS) {
        inDoor = true;
        break;
      }
    }
    if (!inDoor) return true;
  }

  for (let i = 0; i < FURNITURE.length; i++) {
    const f = FURNITURE[i];
    const fx1 = f.x - PLAYER_RADIUS;
    const fx2 = f.x + f.w + PLAYER_RADIUS;
    const fy1 = f.colY - PLAYER_RADIUS * 0.6;
    const fy2 = f.colY + f.colH + PLAYER_RADIUS * 0.6;
    if (x > fx1 && x < fx2 && y > fy1 && y < fy2) {
      return true;
    }
  }
  return false;
}

// Pre-baked O(1) 2px-resolution walkability bitmask grid (720x416 = ~292 KB in L2 cache!)
// Replaces 43 AABB + wall checks per movement step with a single array lookup.
const GRID_SHIFT = 1; // 2px per cell
const GRID_W = ROOM_WIDTH >> GRID_SHIFT;
const GRID_H = ROOM_HEIGHT >> GRID_SHIFT;
const COLLISION_GRID = new Uint8Array(GRID_W * GRID_H);
for (let gy = 0; gy < GRID_H; gy++) {
  const wy = (gy << GRID_SHIFT) + 1;
  const rowOff = gy * GRID_W;
  for (let gx = 0; gx < GRID_W; gx++) {
    COLLISION_GRID[rowOff + gx] = collidesAnalytical((gx << GRID_SHIFT) + 1, wy) ? 1 : 0;
  }
}

export function collidesWithFurniture(x: number, y: number): boolean {
  const gx = (x * 0.5) | 0;
  const gy = (y * 0.5) | 0;
  if (gx < 0 || gx >= GRID_W || gy < 0 || gy >= GRID_H) return true;
  return COLLISION_GRID[gy * GRID_W + gx] === 1;
}

export function stepPlayerMovement(
  x: number,
  y: number,
  dx: number,
  dy: number,
  dt: number
): { x: number; y: number; moved: boolean } {
  if (dx === 0 && dy === 0) {
    return { x, y, moved: false };
  }
  let vx = dx;
  let vy = dy;
  if (vx !== 0 && vy !== 0) {
    const inv = 0.70710678;
    vx *= inv;
    vy *= inv;
  }
  const stepX = vx * PLAYER_SPEED * dt;
  const stepY = vy * PLAYER_SPEED * dt;

  let nx = x;
  let ny = y;
  let moved = false;

  if (!collidesWithFurniture(nx + stepX, ny)) {
    nx += stepX;
    moved = true;
  }
  if (!collidesWithFurniture(nx, ny + stepY)) {
    ny += stepY;
    moved = true;
  }
  return { x: nx, y: ny, moved };
}

export function isOnDanceFloor(x: number, y: number): boolean {
  return (
    x >= DANCE_FLOOR.x &&
    x <= DANCE_FLOOR.x + DANCE_FLOOR.w &&
    y >= DANCE_FLOOR.y &&
    y <= DANCE_FLOOR.y + DANCE_FLOOR.h
  );
}

// Pre-indexed subsets so hot-path checks avoid scanning static decorative furniture
const SEAT_FURNITURE: readonly FurnitureItem[] = FURNITURE.filter((f) => Boolean(f.seats && f.seats.length > 0));
const INTERACTIVE_FURNITURE: readonly FurnitureItem[] = FURNITURE.filter((f) => Boolean(f.action));
const FURNITURE_BY_ID = new Map<string, FurnitureItem>(FURNITURE.map((f) => [f.id, f]));

export function findSeatAtPosition(
  x: number,
  y: number
): { prop: FurnitureItem; seat: SeatSpec; seatIndex: number } | null {
  for (let i = 0; i < SEAT_FURNITURE.length; i++) {
    const f = SEAT_FURNITURE[i];
    const seats = f.seats!;
    for (let s = 0; s < seats.length; s++) {
      const seat = seats[s];
      const dx = x - seat.x;
      const dy = y - seat.y;
      if (dx * dx + dy * dy <= 36) {
        return { prop: f, seat, seatIndex: s };
      }
    }
  }
  return null;
}

export function pickBestSeat(
  prop: FurnitureItem,
  px: number,
  py: number,
  otherPositions: readonly { x: number; y: number }[]
): { seat: SeatSpec; seatIndex: number } | null {
  if (!prop.seats || prop.seats.length === 0) return null;
  let bestIdx = -1;
  let bestDistSq = Infinity;

  for (let i = 0; i < prop.seats.length; i++) {
    const s = prop.seats[i];
    let taken = false;
    for (let j = 0; j < otherPositions.length; j++) {
      const o = otherPositions[j];
      const odx = o.x - s.x;
      const ody = o.y - s.y;
      if (odx * odx + ody * ody <= 121) {
        taken = true;
        break;
      }
    }
    if (taken) continue;
    const dx = px - s.x;
    const dy = py - s.y;
    const dSq = dx * dx + dy * dy;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestIdx = i;
    }
  }

  if (bestIdx === -1) return null;
  return { seat: prop.seats[bestIdx], seatIndex: bestIdx };
}

export function findFurnitureById(id: string): FurnitureItem | null {
  return FURNITURE_BY_ID.get(id) ?? null;
}

export function findNearbyInteractiveProp(x: number, y: number): FurnitureItem | null {
  const currentSeat = findSeatAtPosition(x, y);
  let best: FurnitureItem | null = null;
  let bestDistSq = Infinity;

  for (let i = 0; i < INTERACTIVE_FURNITURE.length; i++) {
    const f = INTERACTIVE_FURNITURE[i];
    if (currentSeat && currentSeat.prop.id === f.id) continue;
    const range = f.action!.range ?? 72;
    const cx = Math.max(f.x, Math.min(x, f.x + f.w));
    const cy = Math.max(f.colY, Math.min(y, f.colY + f.colH));
    const dx = x - cx;
    const dy = y - cy;
    const dSq = dx * dx + dy * dy;
    if (dSq <= range * range && dSq < bestDistSq) {
      bestDistSq = dSq;
      best = f;
    }
  }

  return best;
}

export function pickSpawnPoint(): { x: number; y: number } {
  for (let attempt = 0; attempt < 60; attempt++) {
    const x = 550 + Math.random() * 340;
    const y = 682 + Math.random() * 98;
    if (!collidesWithFurniture(x, y)) {
      return { x: Math.round(x), y: Math.round(y) };
    }
  }
  return { x: 720, y: 724 };
}
