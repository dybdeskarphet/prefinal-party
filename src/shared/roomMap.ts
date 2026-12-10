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
  | 'bird_snail'
  // Multi-room expansion furniture
  | 'firepit'
  | 'terrace_bench'
  | 'photo_arch'
  | 'chalkboard'
  | 'bookshelf'
  | 'coffee_machine'
  | 'study_desk'
  | 'study_chair'
  | 'karaoke_stage'
  | 'mic_stand'
  | 'disco_switch'
  | 'confetti_cannon'
  | 'gacha_machine'
  | 'samovar'
  | 'tavla_table'
  | 'floor_cushion'
  | 'dartboard'
  | 'pool_table'
  | 'foosball';

export type PropActionKind =
  | 'grab_item'
  | 'play_arcade'
  | 'play_jukebox'
  | 'take_photo'
  | 'photo_arch'
  | 'dj_drop'
  | 'confetti'
  | 'disco_theme'
  | 'karaoke'
  | 'memory_board'
  | 'gacha'
  | 'play_tavla'
  | 'play_darts'
  | 'play_pool'
  | 'play_foosball'
  | 'warm_firepit'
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
  sortY: number;
  sitDrop: number;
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

// === ARCHITECTURAL ZONES (1920x1088 — 16:9 Panoramic Terrace + 6-Room Grand Prefinal Venue) ===
export const TERRACE_DECK: Rect = { x: 16, y: 122, w: ROOM_WIDTH - 32, h: 90 };

export const TERRACE_WALL_Y = 212;
export const TERRACE_WALL_H = 26;
export const TERRACE_DOORS: readonly { x1: number; x2: number }[] = [
  { x1: 256, x2: 392 },   // Left patio doorway (Study Room / Main corridor)
  { x1: 1216, x2: 1352 }, // Center-right patio doorway (Main Hall)
  { x1: 1580, x2: 1716 }, // Far-right patio doorway (Çay & Sohbet Lounge)
];

// Sleek half-height neon partition walls dividing the 5 indoor rooms (with wide 130–140px open doorways!)
export const INTERIOR_WALLS: readonly Rect[] = [
  // Left Wing vertical divider (x = 468..484)
  { x: 468, y: 238, w: 16, h: 192 }, // Study right wall upper (doorway 430..570)
  { x: 468, y: 570, w: 16, h: 180 }, // Center pillar (doorway 750..890)
  { x: 468, y: 890, w: 16, h: 182 }, // Karaoke/VIP right wall lower
  // Left Wing horizontal divider (y = 636..652) between Study Room & Karaoke/VIP
  { x: 16, y: 636, w: 164, h: 16 },  // Left segment (doorway 180..310)
  { x: 310, y: 636, w: 158, h: 16 }, // Right segment

  // Right Wing vertical divider (x = 1436..1452)
  { x: 1436, y: 238, w: 16, h: 158 }, // Çay Lounge left wall upper (doorway 396..536)
  { x: 1436, y: 536, w: 16, h: 240 }, // Center pillar (doorway 776..916)
  { x: 1436, y: 916, w: 16, h: 156 }, // Game Room left wall lower
  // Right Wing horizontal divider (y = 636..652) between Çay Lounge & Game Room
  { x: 1452, y: 636, w: 154, h: 16 }, // Left segment (doorway 1606..1736)
  { x: 1736, y: 636, w: 168, h: 16 }, // Right segment
];

export const WALK_BOUNDS = {
  minX: TILE + 12,
  maxX: ROOM_WIDTH - TILE - 12,
  minY: 132,
  maxY: ROOM_HEIGHT - TILE - 8,
};

// Named Room Floor Zones
export const STUDY_ZONE: Rect = { x: 24, y: 244, w: 438, h: 386 };
export const VIP_ZONE: Rect = { x: 24, y: 658, w: 438, h: 406 };
export const CHILL_ZONE: Rect = { x: 1458, y: 244, w: 438, h: 386 };
export const ARCADE_ZONE: Rect = { x: 1458, y: 658, w: 438, h: 406 };

// Center Grand Hall Zones (centered at x = 960)
export const DJ_STAGE: Rect = { x: 744, y: 240, w: 432, h: 74 };
export const DANCE_FLOOR: Rect = { x: 640, y: 348, w: 640, h: 368 }; // 40x23 tiles!
export const BAR_ZONE: Rect = { x: 1200, y: 734, w: 222, h: 294 };
export const ENTRY_CARPET: Rect = { x: 884, y: 892, w: 152, h: 180 };
export const ENTRY_MAT: Rect = { x: 896, y: 996, w: 128, h: 38 };

// Single source of truth for architectural & scenic landmarks
export const LANDMARKS = {
  saatKulesiX: 840,
  saatKulesiClockY: 20,
  bridgeStartX: 920,
  bridgeEndX: 1460,
  bridgeTower1X: 1045,
  bridgeTower2X: 1335,
  moonX: 1660,
  moonY: 18,
  railingTopY: 104,
  fairyY: 108,
  neonSignY: 214,
  djCenterX: DJ_STAGE.x + DJ_STAGE.w / 2,
  djCenterY: DJ_STAGE.y + 46,
  djLaserOriginY: DJ_STAGE.y + 30,
  djEqLeftX: 852,
  djEqBaseY: 292,
  confettiX: 1298,
  confettiY: 282,
  discoSwitchX: 715,
  discoSwitchY: 282,
  karaokeMicX: 114,
  karaokeMicY: 732,
  firepitX: 132,
  firepitY: 164,
  snailGlowX: 1861,
  snailGlowY: 180,
} as const;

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

export const FURNITURE: readonly FurnitureItem[] = [
  // =========================================================================
  // 1. OUTDOOR ROOFTOP TERRACE (y = 122..212) — Firepit + Vista Tables + Photo Arch + Bird & Snail
  // =========================================================================
  {
    id: 'terrace-bench-l',
    kind: 'terrace_bench',
    x: 56,
    y: 148,
    w: 36,
    h: 32,
    colY: 158,
    colH: 18,
    seats: [{ x: 74, y: 166, dir: 3, standX: 74, standY: 192, sortY: 180, sitDrop: 3 }],
    action: { kind: 'sit', label: '🪵 Ateş Başına Otur', range: 58 },
  },
  {
    id: 'terrace-firepit',
    kind: 'firepit',
    x: 110,
    y: 146,
    w: 44,
    h: 36,
    colY: 158,
    colH: 20,
    glow: { color: 0xff7a45, size: 155, alpha: 0.34, freq: 5.5, offsetY: -4 },
    action: { kind: 'warm_firepit', label: '🔥 Ateşte Isın', range: 78 },
  },
  {
    id: 'terrace-bench-r',
    kind: 'terrace_bench',
    x: 172,
    y: 148,
    w: 36,
    h: 32,
    colY: 158,
    colH: 18,
    seats: [{ x: 190, y: 166, dir: 2, standX: 190, standY: 192, sortY: 180, sitDrop: 3 }],
    action: { kind: 'sit', label: '🪵 Ateş Başına Otur', range: 58 },
  },

  // Terrace Table 1 + 2 chairs
  {
    id: 'terrace-chair-1a',
    kind: 'terrace_chair',
    x: 416,
    y: 142,
    w: 24,
    h: 26,
    colY: 152,
    colH: 14,
    seats: [{ x: 428, y: 159, dir: 3, standX: 428, standY: 182, sortY: 170, sitDrop: 3 }],
    action: { kind: 'sit', label: '🪑 Terasa Otur', range: 58 },
  },
  {
    id: 'terrace-table-1',
    kind: 'terrace_table',
    x: 448,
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
    x: 494,
    y: 142,
    w: 24,
    h: 26,
    colY: 152,
    colH: 14,
    seats: [{ x: 506, y: 159, dir: 2, standX: 506, standY: 182, sortY: 170, sitDrop: 3 }],
    action: { kind: 'sit', label: '🪑 Terasa Otur', range: 58 },
  },

  // Terrace Table 2 + 2 chairs (Saat Kulesi front row!)
  {
    id: 'terrace-chair-2a',
    kind: 'terrace_chair',
    x: 736,
    y: 138,
    w: 24,
    h: 26,
    colY: 148,
    colH: 14,
    seats: [{ x: 748, y: 155, dir: 3, standX: 748, standY: 178, sortY: 166, sitDrop: 3 }],
    action: { kind: 'sit', label: '🪑 Terasa Otur', range: 58 },
  },
  {
    id: 'terrace-table-2',
    kind: 'terrace_table',
    x: 768,
    y: 132,
    w: 38,
    h: 34,
    colY: 146,
    colH: 18,
    glow: { color: 0xffd166, size: 92, alpha: 0.25, freq: 3.1, offsetY: -5 },
    action: { kind: 'admire_view', label: '🕰️ Saat Kulesini İzle', range: 82 },
  },
  {
    id: 'terrace-chair-2b',
    kind: 'terrace_chair',
    x: 814,
    y: 138,
    w: 24,
    h: 26,
    colY: 148,
    colH: 14,
    seats: [{ x: 826, y: 155, dir: 2, standX: 826, standY: 178, sortY: 166, sitDrop: 3 }],
    action: { kind: 'sit', label: '🪑 Terasa Otur', range: 58 },
  },

  // Terrace Table 3 + 2 chairs (Bridge view!)
  {
    id: 'terrace-chair-3a',
    kind: 'terrace_chair',
    x: 1052,
    y: 138,
    w: 24,
    h: 26,
    colY: 148,
    colH: 14,
    seats: [{ x: 1064, y: 155, dir: 3, standX: 1064, standY: 178, sortY: 166, sitDrop: 3 }],
    action: { kind: 'sit', label: '🪑 Terasa Otur', range: 58 },
  },
  {
    id: 'terrace-table-3',
    kind: 'terrace_table',
    x: 1084,
    y: 132,
    w: 38,
    h: 34,
    colY: 146,
    colH: 18,
    glow: { color: 0xffd166, size: 92, alpha: 0.25, freq: 3.3, offsetY: -5 },
    action: { kind: 'admire_view', label: '🌉 Köprüyü İzle', range: 82 },
  },
  {
    id: 'terrace-chair-3b',
    kind: 'terrace_chair',
    x: 1130,
    y: 138,
    w: 24,
    h: 26,
    colY: 148,
    colH: 14,
    seats: [{ x: 1142, y: 155, dir: 2, standX: 1142, standY: 178, sortY: 166, sitDrop: 3 }],
    action: { kind: 'sit', label: '🪑 Terasa Otur', range: 58 },
  },

  // Terrace Table 4 + 2 chairs
  {
    id: 'terrace-chair-4a',
    kind: 'terrace_chair',
    x: 1410,
    y: 142,
    w: 24,
    h: 26,
    colY: 152,
    colH: 14,
    seats: [{ x: 1422, y: 159, dir: 3, standX: 1422, standY: 182, sortY: 170, sitDrop: 3 }],
    action: { kind: 'sit', label: '🪑 Terasa Otur', range: 58 },
  },
  {
    id: 'terrace-table-4',
    kind: 'terrace_table',
    x: 1442,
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
    x: 1488,
    y: 142,
    w: 24,
    h: 26,
    colY: 152,
    colH: 14,
    seats: [{ x: 1500, y: 159, dir: 2, standX: 1500, standY: 182, sortY: 170, sitDrop: 3 }],
    action: { kind: 'sit', label: '🪑 Terasa Otur', range: 58 },
  },

  // Right Terrace: Neon Photo Arch + Plant + Bird & Disco Snail Easter Egg!
  {
    id: 'terrace-photo-arch',
    kind: 'photo_arch',
    x: 1666,
    y: 126,
    w: 72,
    h: 54,
    colY: 162,
    colH: 14,
    glow: { color: 0xff4d8d, size: 140, alpha: 0.24, freq: 2.8, offsetY: -6 },
    action: { kind: 'photo_arch', label: '📸 Neon Kemerde Foto Çek!', range: 78 },
  },
  { id: 'terrace-plant-r', kind: 'plant', x: 1766, y: 134, w: 34, h: 46, colY: 160, colH: 18 },
  {
    id: 'bird-snail',
    kind: 'bird_snail',
    x: 1824,
    y: 164,
    w: 48,
    h: 30,
    colY: 176,
    colH: 16,
    action: { kind: 'enlighten_snail', label: '🐌 Parazitlerinden Arın', range: 78 },
  },

  // =========================================================================
  // 2. TOP-LEFT ROOM: "SON GECE DERSLİĞİ" (Study Parody Room + Memory Board + Coffee!)
  // =========================================================================
  { id: 'study-shelf-1', kind: 'bookshelf', x: 34, y: 246, w: 52, h: 52, colY: 274, colH: 22 },
  {
    id: 'study-chalkboard',
    kind: 'chalkboard',
    x: 100,
    y: 246,
    w: 132,
    h: 48,
    colY: 272,
    colH: 20,
    glow: { color: 0x2ee6a6, size: 120, alpha: 0.14, freq: 1.5 },
    action: { kind: 'memory_board', label: '📝 Hatıra Panosu', range: 82 },
  },
  { id: 'study-shelf-2', kind: 'bookshelf', x: 246, y: 246, w: 52, h: 52, colY: 274, colH: 22 },
  {
    id: 'study-coffee',
    kind: 'coffee_machine',
    x: 318,
    y: 254,
    w: 48,
    h: 44,
    colY: 274,
    colH: 22,
    glow: { color: 0xffd166, size: 96, alpha: 0.18, freq: 2.4 },
    action: { kind: 'grab_item', label: '☕ Filtre Kahve Al', items: ['coffee'], range: 74 },
  },
  // Study Group Desk + 4 Sittable Study Chairs
  {
    id: 'study-chair-1',
    kind: 'study_chair',
    x: 132,
    y: 382,
    w: 24,
    h: 24,
    colY: 390,
    colH: 14,
    seats: [{ x: 144, y: 397, dir: 0, standX: 144, standY: 368, sortY: 408, sitDrop: 3 }],
    action: { kind: 'sit', label: '📚 Ders Çalış (Otur)', range: 56 },
  },
  {
    id: 'study-chair-2',
    kind: 'study_chair',
    x: 204,
    y: 382,
    w: 24,
    h: 24,
    colY: 390,
    colH: 14,
    seats: [{ x: 216, y: 397, dir: 0, standX: 216, standY: 368, sortY: 408, sitDrop: 3 }],
    action: { kind: 'sit', label: '📚 Ders Çalış (Otur)', range: 56 },
  },
  {
    id: 'study-desk',
    kind: 'study_desk',
    x: 102,
    y: 416,
    w: 156,
    h: 54,
    colY: 430,
    colH: 36,
    glow: { color: 0x2ee6a6, size: 130, alpha: 0.18, freq: 1.4, offsetY: -6 },
  },
  {
    id: 'study-chair-3',
    kind: 'study_chair',
    x: 132,
    y: 480,
    w: 24,
    h: 24,
    colY: 488,
    colH: 14,
    seats: [{ x: 144, y: 495, dir: 1, standX: 144, standY: 520, sortY: 506, sitDrop: 3 }],
    action: { kind: 'sit', label: '📚 Ders Çalış (Otur)', range: 56 },
  },
  {
    id: 'study-chair-4',
    kind: 'study_chair',
    x: 204,
    y: 480,
    w: 24,
    h: 24,
    colY: 488,
    colH: 14,
    seats: [{ x: 216, y: 495, dir: 1, standX: 216, standY: 520, sortY: 506, sitDrop: 3 }],
    action: { kind: 'sit', label: '📚 Ders Çalış (Otur)', range: 56 },
  },
  {
    id: 'photobooth',
    kind: 'photobooth',
    x: 348,
    y: 346,
    w: 96,
    h: 68,
    colY: 382,
    colH: 30,
    glow: { color: 0x38e8ff, size: 150, alpha: 0.19, freq: 1.8 },
    action: { kind: 'take_photo', label: '📸 Foto Çek!', range: 82 },
  },
  { id: 'plant-study', kind: 'plant', x: 38, y: 568, w: 34, h: 46, colY: 592, colH: 18 },

  // =========================================================================
  // 3. BOTTOM-LEFT ROOM: "KARAOKE & VIP LOUNGE"
  // =========================================================================
  {
    id: 'karaoke-stage',
    kind: 'karaoke_stage',
    x: 42,
    y: 676,
    w: 136,
    h: 64,
    colY: 676,
    colH: 20, // Back rim only — players walk onto the karaoke stage!
    glow: { color: 0xff4d8d, size: 180, alpha: 0.22, freq: 3.2 },
  },
  {
    id: 'karaoke-mic',
    kind: 'mic_stand',
    x: 100,
    y: 716,
    w: 20,
    h: 34,
    colY: 734,
    colH: 12,
    action: { kind: 'karaoke', label: '🎤 Karaoke Söyle!', range: 74 },
  },
  {
    id: 'lamp-vip-1',
    kind: 'neon_lamp',
    x: 42,
    y: 992,
    w: 24,
    h: 52,
    colY: 1024,
    colH: 18,
    glow: { color: 0xff4d8d, size: 160, alpha: 0.22, freq: 2.2 },
  },
  {
    id: 'vip-sofa-top',
    kind: 'couch_3_d',
    x: 232,
    y: 684,
    w: 126,
    h: 44,
    colY: 700,
    colH: 24,
    seats: make3SeatsH(232, 718, 0, 744, 730),
    action: { kind: 'sit', label: '🛋️ VIP Koltuğa Otur (3 Kişilik)', range: 70 },
  },
  { id: 'table-vip', kind: 'table', x: 252, y: 808, w: 84, h: 38, colY: 820, colH: 22 },
  {
    id: 'vip-sofa-bot',
    kind: 'couch_3_u',
    x: 232,
    y: 932,
    w: 126,
    h: 44,
    colY: 944,
    colH: 24,
    frontOverlayOffsetY: 22,
    seats: make3SeatsH(232, 960, 1, 916, 960, 2),
    action: { kind: 'sit', label: '🛋️ VIP Koltuğa Otur (3 Kişilik)', range: 70 },
  },
  {
    id: 'vip-arm-1',
    kind: 'armchair_r',
    x: 52,
    y: 816,
    w: 40,
    h: 46,
    colY: 828,
    colH: 30,
    seats: [{ x: 74, y: 848, dir: 3, standX: 106, standY: 848, sortY: 862, sitDrop: 4 }],
    action: { kind: 'sit', label: '🛋️ Koltuğa Otur', range: 60 },
  },
  {
    id: 'vip-arm-2',
    kind: 'armchair_r',
    x: 52,
    y: 888,
    w: 40,
    h: 46,
    colY: 900,
    colH: 30,
    seats: [{ x: 74, y: 920, dir: 3, standX: 106, standY: 920, sortY: 934, sitDrop: 4 }],
    action: { kind: 'sit', label: '🛋️ Koltuğa Otur', range: 60 },
  },

  // =========================================================================
  // 4. CENTER GRAND HALL — DJ Stage, Disco Switch, Confetti, Jukebox, Bar, Pizza, Leblebi, Gacha
  // =========================================================================
  {
    id: 'jukebox',
    kind: 'jukebox',
    x: 536,
    y: 250,
    w: 50,
    h: 68,
    colY: 286,
    colH: 30,
    glow: { color: 0xff4d8d, size: 130, alpha: 0.18, freq: 3.0 },
    action: { kind: 'play_jukebox', label: '🎵 Synth Ritim Değiştir', range: 76 },
  },
  {
    id: 'disco-switch',
    kind: 'disco_switch',
    x: 696,
    y: 266,
    w: 30,
    h: 38,
    colY: 282,
    colH: 18,
    glow: { color: 0xb56cff, size: 105, alpha: 0.22, freq: 3.6 },
    action: { kind: 'disco_theme', label: '🪩 Disko Teması Değiştir', range: 74 },
  },
  { id: 'speaker-l', kind: 'speaker', x: 774, y: 240, w: 46, h: 64, colY: 270, colH: 32 },
  {
    id: 'dj-booth',
    kind: 'dj',
    x: 840,
    y: 246,
    w: 240,
    h: 58,
    colY: 272,
    colH: 32,
    glow: { color: 0x38e8ff, size: 280, alpha: 0.18, freq: 4.2 },
    action: { kind: 'dj_drop', label: '🎧 Beat Drop!', range: 86 },
  },
  { id: 'speaker-r', kind: 'speaker', x: 1100, y: 240, w: 46, h: 64, colY: 270, colH: 32 },
  {
    id: 'glow-bucket',
    kind: 'glow_bucket',
    x: 1188,
    y: 268,
    w: 32,
    h: 36,
    colY: 284,
    colH: 18,
    action: { kind: 'grab_item', label: '✨ Glowstick Al', items: ['glowstick'], range: 72 },
  },
  {
    id: 'confetti-cannon',
    kind: 'confetti_cannon',
    x: 1280,
    y: 262,
    w: 36,
    h: 42,
    colY: 282,
    colH: 18,
    glow: { color: 0xffd166, size: 105, alpha: 0.22, freq: 3.2 },
    action: { kind: 'confetti', label: '🎊 Konfeti Patlat!', range: 76 },
  },

  // Lower-Center Left: Gacha Vending Machine + Pizza + Çorum Leblebi
  {
    id: 'gacha-machine',
    kind: 'gacha_machine',
    x: 522,
    y: 766,
    w: 48,
    h: 66,
    colY: 800,
    colH: 28,
    glow: { color: 0x2ee6a6, size: 130, alpha: 0.2, freq: 2.6 },
    action: { kind: 'gacha', label: '🎰 Sürpriz Otomat!', range: 78 },
  },
  {
    id: 'snack-table',
    kind: 'snack_table',
    x: 610,
    y: 778,
    w: 112,
    h: 52,
    colY: 792,
    colH: 34,
    action: { kind: 'grab_item', label: '🍕 Pizza Al', items: ['pizza'], range: 78 },
  },
  {
    id: 'leblebi-stand',
    kind: 'leblebi_stand',
    x: 738,
    y: 778,
    w: 68,
    h: 50,
    colY: 792,
    colH: 32,
    glow: { color: 0xffd166, size: 98, alpha: 0.16, freq: 2.2 },
    action: { kind: 'grab_item', label: '🥜 Leblebi Al', items: ['leblebi'], range: 78 },
  },

  // Lower-Center Right: Neon Cocktail Bar + 4 Barstools
  {
    id: 'bar-counter',
    kind: 'bar',
    x: 1280,
    y: 744,
    w: 126,
    h: 204,
    colY: 754,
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
    x: 1250,
    y: 762,
    w: 22,
    h: 24,
    colY: 770,
    colH: 14,
    seats: [{ x: 1261, y: 777, dir: 3, standX: 1230, standY: 777, sortY: 788, sitDrop: 2 }],
    action: { kind: 'sit', label: '🪑 Tabureye Otur', range: 54 },
  },
  {
    id: 'stool-2',
    kind: 'barstool',
    x: 1250,
    y: 810,
    w: 22,
    h: 24,
    colY: 818,
    colH: 14,
    seats: [{ x: 1261, y: 825, dir: 3, standX: 1230, standY: 825, sortY: 836, sitDrop: 2 }],
    action: { kind: 'sit', label: '🪑 Tabureye Otur', range: 54 },
  },
  {
    id: 'stool-3',
    kind: 'barstool',
    x: 1250,
    y: 858,
    w: 22,
    h: 24,
    colY: 866,
    colH: 14,
    seats: [{ x: 1261, y: 873, dir: 3, standX: 1230, standY: 873, sortY: 884, sitDrop: 2 }],
    action: { kind: 'sit', label: '🪑 Tabureye Otur', range: 54 },
  },
  {
    id: 'stool-4',
    kind: 'barstool',
    x: 1250,
    y: 906,
    w: 22,
    h: 24,
    colY: 914,
    colH: 14,
    seats: [{ x: 1261, y: 921, dir: 3, standX: 1230, standY: 921, sortY: 932, sitDrop: 2 }],
    action: { kind: 'sit', label: '🪑 Tabureye Otur', range: 54 },
  },

  // Entrance Foyer Accents
  { id: 'stanchion-ent-l', kind: 'stanchion', x: 860, y: 960, w: 18, h: 32, colY: 978, colH: 12 },
  { id: 'stanchion-ent-r', kind: 'stanchion', x: 1042, y: 960, w: 18, h: 32, colY: 978, colH: 12 },
  { id: 'bistro-bot-l', kind: 'bistro', x: 672, y: 952, w: 40, h: 40, colY: 968, colH: 20 },
  { id: 'bistro-bot-r', kind: 'bistro', x: 1126, y: 952, w: 40, h: 40, colY: 968, colH: 20 },

  // =========================================================================
  // 5. TOP-RIGHT ROOM: "ÇAY & SOHBET LOUNGE" (Semaver + Tavla/Okey + Yer Minderleri!)
  // =========================================================================
  { id: 'plant-chill-l', kind: 'plant', x: 1474, y: 256, w: 34, h: 46, colY: 280, colH: 18 },
  {
    id: 'chill-samovar',
    kind: 'samovar',
    x: 1802,
    y: 256,
    w: 48,
    h: 52,
    colY: 282,
    colH: 24,
    glow: { color: 0xff7a45, size: 120, alpha: 0.22, freq: 2.6 },
    action: { kind: 'grab_item', label: '🫖 Çay / Kahve Al', items: ['tea', 'coffee'], range: 78 },
  },
  // Backgammon / Okey Low Table + 4 Sittable Floor Cushions!
  {
    id: 'cushion-top',
    kind: 'floor_cushion',
    x: 1646,
    y: 356,
    w: 28,
    h: 22,
    colY: 364,
    colH: 12,
    seats: [{ x: 1660, y: 368, dir: 0, standX: 1660, standY: 342, sortY: 380, sitDrop: 4 }],
    action: { kind: 'sit', label: '🛋️ Mindere Otur', range: 54 },
  },
  {
    id: 'cushion-left',
    kind: 'floor_cushion',
    x: 1574,
    y: 404,
    w: 28,
    h: 22,
    colY: 412,
    colH: 12,
    seats: [{ x: 1588, y: 416, dir: 3, standX: 1554, standY: 416, sortY: 428, sitDrop: 4 }],
    action: { kind: 'sit', label: '🛋️ Mindere Otur', range: 54 },
  },
  {
    id: 'tavla-table',
    kind: 'tavla_table',
    x: 1618,
    y: 392,
    w: 84,
    h: 48,
    colY: 404,
    colH: 30,
    glow: { color: 0xffd166, size: 110, alpha: 0.16, freq: 2.0 },
    action: { kind: 'play_tavla', label: '🎲 Tavla / Okey Oyna', range: 78 },
  },
  {
    id: 'cushion-right',
    kind: 'floor_cushion',
    x: 1718,
    y: 404,
    w: 28,
    h: 22,
    colY: 412,
    colH: 12,
    seats: [{ x: 1732, y: 416, dir: 2, standX: 1766, standY: 416, sortY: 428, sitDrop: 4 }],
    action: { kind: 'sit', label: '🛋️ Mindere Otur', range: 54 },
  },
  {
    id: 'cushion-bot',
    kind: 'floor_cushion',
    x: 1646,
    y: 454,
    w: 28,
    h: 22,
    colY: 462,
    colH: 12,
    seats: [{ x: 1660, y: 466, dir: 1, standX: 1660, standY: 492, sortY: 478, sitDrop: 4 }],
    action: { kind: 'sit', label: '🛋️ Mindere Otur', range: 54 },
  },
  {
    id: 'chill-sofa-bot',
    kind: 'couch_3_u',
    x: 1598,
    y: 544,
    w: 126,
    h: 44,
    colY: 556,
    colH: 24,
    frontOverlayOffsetY: 22,
    seats: make3SeatsH(1598, 572, 1, 528, 572, 2),
    action: { kind: 'sit', label: '🛋️ Koltuğa Otur (3 Kişilik)', range: 70 },
  },
  {
    id: 'lamp-chill',
    kind: 'neon_lamp',
    x: 1852,
    y: 536,
    w: 24,
    h: 52,
    colY: 568,
    colH: 18,
    glow: { color: 0xffd166, size: 145, alpha: 0.2, freq: 2.1 },
  },

  // =========================================================================
  // 6. BOTTOM-RIGHT ROOM: "OYUN & ARCADE ODASI" (Arcade + Bilardo + Langırt + Dart!)
  // =========================================================================
  {
    id: 'arcade-1',
    kind: 'arcade',
    x: 1492,
    y: 672,
    w: 48,
    h: 64,
    colY: 704,
    colH: 30,
    action: { kind: 'play_arcade', label: '🕹️ Arcade Oyna', range: 74 },
  },
  {
    id: 'arcade-2',
    kind: 'arcade',
    x: 1564,
    y: 672,
    w: 48,
    h: 64,
    colY: 704,
    colH: 30,
    glow: { color: 0x38e8ff, size: 220, alpha: 0.14, freq: 2.8 },
    action: { kind: 'play_arcade', label: '🕹️ Arcade Oyna', range: 74 },
  },
  {
    id: 'arcade-3',
    kind: 'arcade',
    x: 1636,
    y: 672,
    w: 48,
    h: 64,
    colY: 704,
    colH: 30,
    action: { kind: 'play_arcade', label: '🕹️ Arcade Oyna', range: 74 },
  },
  {
    id: 'dartboard',
    kind: 'dartboard',
    x: 1784,
    y: 668,
    w: 42,
    h: 46,
    colY: 690,
    colH: 20,
    action: { kind: 'play_darts', label: '🎯 Dart At!', range: 80 },
  },
  {
    id: 'pool-table',
    kind: 'pool_table',
    x: 1510,
    y: 806,
    w: 112,
    h: 64,
    colY: 822,
    colH: 42,
    glow: { color: 0x2ee6a6, size: 150, alpha: 0.16, freq: 1.9 },
    action: { kind: 'play_pool', label: '🎱 Bilardo Oyna!', range: 80 },
  },
  {
    id: 'foosball-table',
    kind: 'foosball',
    x: 1704,
    y: 810,
    w: 108,
    h: 56,
    colY: 824,
    colH: 36,
    action: { kind: 'play_foosball', label: '⚽ Langırt Oyna!', range: 80 },
  },
  {
    id: 'arcade-sofa',
    kind: 'couch_3_u',
    x: 1598,
    y: 966,
    w: 126,
    h: 44,
    colY: 978,
    colH: 24,
    frontOverlayOffsetY: 22,
    seats: make3SeatsH(1598, 994, 1, 950, 994, 2),
    action: { kind: 'sit', label: '🛋️ Koltuğa Otur (3 Kişilik)', range: 70 },
  },
  {
    id: 'lamp-arc',
    kind: 'neon_lamp',
    x: 1852,
    y: 678,
    w: 24,
    h: 52,
    colY: 710,
    colH: 18,
    glow: { color: 0xff4d8d, size: 160, alpha: 0.22, freq: 2.5 },
  },
  { id: 'plant-br', kind: 'plant', x: 1844, y: 984, w: 34, h: 46, colY: 1008, colH: 20 },
];

function collidesAnalytical(x: number, y: number): boolean {
  if (x < WALK_BOUNDS.minX || x > WALK_BOUNDS.maxX || y < WALK_BOUNDS.minY || y > WALK_BOUNDS.maxY) {
    return true;
  }

  // Terrace glass partition wall collision (with 3 wide open sliding doors!)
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

  // Interior room partition walls
  for (let i = 0; i < INTERIOR_WALLS.length; i++) {
    const w = INTERIOR_WALLS[i];
    if (
      x > w.x - PLAYER_RADIUS &&
      x < w.x + w.w + PLAYER_RADIUS &&
      y > w.y - PLAYER_RADIUS * 0.6 &&
      y < w.y + w.h + PLAYER_RADIUS * 0.6
    ) {
      return true;
    }
  }

  // Furniture collision boxes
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

// Pre-baked O(1) 2px-resolution walkability bitmask grid (960x544 = ~510 KB in L2 cache!)
const GRID_SHIFT = 1;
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
    const x = 840 + Math.random() * 240;
    const y = 890 + Math.random() * 110;
    if (!collidesWithFurniture(x, y)) {
      return { x: Math.round(x), y: Math.round(y) };
    }
  }
  return { x: 960, y: 940 };
}
