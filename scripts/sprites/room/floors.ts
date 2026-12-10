import { ROOM_HEIGHT, ROOM_WIDTH, TILE } from '../../../src/shared/constants';
import {
  ARCADE_ZONE,
  BAR_ZONE,
  DANCE_FLOOR,
  DJ_STAGE,
  ENTRY_CARPET,
  ENTRY_MAT,
  TERRACE_DECK,
  TERRACE_DOORS,
  TERRACE_WALL_H,
  TERRACE_WALL_Y,
  VIP_ZONE,
} from '../../../src/shared/roomMap';
import { PixelCanvas, drawPixelText } from '../pixelCanvas';

// Rooftop teak terrace deck, glass partition + sliding TERAS doors,
// PREFİNAL PARTİSİ neon sign, indoor club floor, VIP/Bar/Arcade/Entry/DJ/DanceFloor zones, and perimeter walls.
export function drawVenueFloors(pc: PixelCanvas): void {
  const INDOOR_TOP = TERRACE_WALL_Y + TERRACE_WALL_H; // y = 238

  // --- OUTDOOR WARM TEAK WOOD TERRACE DECK ---
  {
    const td = TERRACE_DECK;
    pc.rect(16, td.y, ROOM_WIDTH - 32, td.h, '#4a2e25');
    const teak = ['#523328', '#5c3a2d', '#472c23', '#613e30'];
    for (let y = td.y; y < td.y + td.h; y += 8) {
      const rIdx = Math.floor((y - td.y) / 8);
      const off = (rIdx % 3) * 18;
      for (let x = 16; x < ROOM_WIDTH - 16 + 48; x += 48) {
        const sx = Math.max(16, x - off);
        const ex = Math.min(ROOM_WIDTH - 16, sx + 48);
        if (ex - sx <= 0) continue;
        pc.rect(sx, y, ex - sx, 8, teak[(rIdx + Math.floor(x / 48)) & 3]);
        pc.rect(sx, y, ex - sx, 1, '#754c3b', 90);
        pc.rect(sx, y + 7, ex - sx, 1, '#2b1914');
        pc.rect(ex - 1, y, 1, 8, '#301c16');
      }
    }
    pc.rect(16, td.y, ROOM_WIDTH - 32, 4, '#1a0e0c', 95);
    for (const d of TERRACE_DOORS) {
      pc.rect(d.x1 + 10, TERRACE_WALL_Y - 3, d.x2 - d.x1 - 20, 2, '#ffd166', 90);
    }
  }

  // --- GLASS PARTITION WALL & SLIDING PATIO DOORS ---
  {
    const wy = TERRACE_WALL_Y;
    const wh = TERRACE_WALL_H;
    pc.rect(16, wy, ROOM_WIDTH - 32, wh, '#120c21');
    pc.rect(16, wy + 2, ROOM_WIDTH - 32, 12, '#1d2d4a');
    pc.rect(16, wy + 4, ROOM_WIDTH - 32, 2, '#38e8ff', 95);
    pc.rect(16, wy + 14, ROOM_WIDTH - 32, wh - 14, '#1d1433');
    pc.rect(16, wy + wh - 2, ROOM_WIDTH - 32, 2, '#ff4d8d', 180);

    for (const d of TERRACE_DOORS) {
      const dw = d.x2 - d.x1;
      pc.rect(d.x1, wy, dw, 12, '#4a2e25');
      pc.rect(d.x1, wy + 4, dw, 1, '#613e30', 120);
      pc.rect(d.x1, wy + 12, dw, wh - 12, '#1e1733');
      pc.rect(d.x1, wy + 11, dw, 2, '#64748b');
      pc.rect(d.x1, wy + 11, dw, 1, '#94a3b8', 170);
      pc.rect(d.x1 - 4, wy, 4, wh, '#2b2242');
      pc.rect(d.x1 - 2, wy + 2, 2, wh - 4, '#38e8ff', 170);
      pc.rect(d.x2, wy, 4, wh, '#2b2242');
      pc.rect(d.x2, wy + 2, 2, wh - 4, '#38e8ff', 170);
      drawPixelText(pc, 'TERAS', d.x1 + dw / 2, wy + 19, '#a8f0ff', '#120c21', 1);
    }

    const bw = 344, bh = 38;
    const bx = Math.round(ROOM_WIDTH / 2 - bw / 2);
    const by = wy - 16;
    pc.rect(bx - 5, by - 4, bw + 10, bh + 8, '#ff4d8d', 40);
    pc.rect(bx - 2, by - 2, bw + 4, bh + 4, '#090612');
    pc.rect(bx, by, bw, bh, '#160b29');
    pc.boxOutline(bx, by, bw, bh, '#ff4d8d');
    pc.boxOutline(bx + 3, by + 3, bw - 6, bh - 6, '#38e8ff', 225);
    drawPixelText(pc, 'PREFİNAL PARTİSİ', bx + bw / 2, by + bh / 2 + 1, '#fff6cc', '#ff4d8d', 3);
  }

  // --- INDOOR GRAND NEON CLUB FLOOR ---
  pc.rect(TILE, INDOOR_TOP, ROOM_WIDTH - TILE * 2, ROOM_HEIGHT - INDOOR_TOP - TILE, '#1a142b');
  const floorCols = ['#1c1630', '#201936', '#181229', '#231b3b'];
  for (let py = INDOOR_TOP; py < ROOM_HEIGHT - TILE; py += 16) {
    const rowIdx = Math.floor(py / 16);
    const offset = (rowIdx % 2) * 16;
    for (let px = TILE; px < ROOM_WIDTH - TILE + 32; px += 32) {
      const sx = Math.max(TILE, px - offset);
      const ex = Math.min(ROOM_WIDTH - TILE, sx + 32);
      const w = ex - sx;
      if (w <= 0) continue;
      const hash = (rowIdx * 11 + Math.floor(px / 32) * 23) & 3;
      pc.rect(sx, py, w, 16, floorCols[hash]);
      pc.rect(sx, py, w, 1, '#2f244d', 85);
      pc.rect(sx, py + 15, w, 1, '#100b1c');
      pc.rect(ex - 1, py, 1, 16, '#120d21');
    }
  }

  // --- ZONE 1: VIP VELVET TERRACE ---
  {
    const r = VIP_ZONE;
    pc.rect(r.x - 2, r.y - 2, r.w + 4, r.h + 4, '#0a0614');
    pc.rect(r.x, r.y, r.w, r.h, '#2e153d');
    pc.boxOutline(r.x + 3, r.y + 3, r.w - 6, r.h - 6, '#ffd166', 190);
    pc.rect(r.x + 7, r.y + 7, r.w - 14, r.h - 14, '#3d1c52');
    pc.boxOutline(r.x + 11, r.y + 11, r.w - 22, r.h - 22, '#ff4d8d', 165);
    for (let dy = r.y + 28; dy < r.y + r.h - 24; dy += 32) {
      for (let dx = r.x + 28; dx < r.x + r.w - 24; dx += 32) {
        pc.px(dx, dy - 4, '#ffd166', 170);
        pc.rect(dx - 2, dy - 2, 5, 5, '#ff4d8d', 110);
        pc.rect(dx - 1, dy - 1, 3, 3, '#3d1c52');
        pc.px(dx, dy + 4, '#ffd166', 170);
      }
    }
    drawPixelText(pc, 'VIP', r.x + r.w - 28, r.y + r.h / 2, '#ffd166', '#210c2e', 2);
  }

  // --- ZONE 2: CHECKERED NEON BAR FLOOR ---
  {
    const r = BAR_ZONE;
    pc.rect(r.x - 2, r.y - 2, r.w + 4, r.h + 4, '#0a0614');
    for (let y = r.y; y < r.y + r.h; y += 16) {
      for (let x = r.x; x < r.x + r.w; x += 16) {
        const alt = (((x - r.x) >> 4) + ((y - r.y) >> 4)) % 2 === 0;
        const tw = Math.min(16, r.x + r.w - x);
        const th = Math.min(16, r.y + r.h - y);
        pc.rect(x, y, tw, th, alt ? '#231938' : '#181129');
      }
    }
    pc.boxOutline(r.x, r.y, r.w, r.h, '#ff4d8d', 165);
    pc.boxOutline(r.x + 2, r.y + 2, r.w - 4, r.h - 4, '#38e8ff', 95);
  }

  // --- ZONE 3: RETRO SYNTHWAVE ARCADE GRID ---
  {
    const r = ARCADE_ZONE;
    pc.rect(r.x - 2, r.y - 2, r.w + 4, r.h + 4, '#0a0614');
    pc.rect(r.x, r.y, r.w, r.h, '#120e29');
    for (let x = r.x; x < r.x + r.w; x += 16) pc.rect(x, r.y, 1, r.h, '#38e8ff', 55);
    for (let y = r.y; y < r.y + r.h; y += 16) pc.rect(r.x, y, r.w, 1, '#b56cff', 65);
    pc.boxOutline(r.x, r.y, r.w, r.h, '#38e8ff', 200);
    drawPixelText(pc, 'ARCADE', r.x + r.w / 2, r.y + r.h - 14, '#38e8ff', '#1a0c33', 2);
  }

  // --- ZONE 4: GRAND VELVET ENTRANCE RUNNER ---
  {
    const r = ENTRY_CARPET;
    pc.rect(r.x - 2, r.y, r.w + 4, r.h, '#0a0614');
    pc.rect(r.x, r.y, r.w, r.h, '#52183a');
    pc.rect(r.x + 4, r.y, 2, r.h, '#ffd166', 200);
    pc.rect(r.x + r.w - 6, r.y, 2, r.h, '#ffd166', 200);
    pc.rect(r.x + 10, r.y, r.w - 20, r.h, '#6b204b');

    pc.rect(ENTRY_MAT.x - 2, ENTRY_MAT.y - 2, ENTRY_MAT.w + 4, ENTRY_MAT.h + 4, '#0c0817');
    pc.rect(ENTRY_MAT.x, ENTRY_MAT.y, ENTRY_MAT.w, ENTRY_MAT.h, '#281436');
    pc.boxOutline(ENTRY_MAT.x + 2, ENTRY_MAT.y + 2, ENTRY_MAT.w - 4, ENTRY_MAT.h - 4, '#ffd166', 220);
    drawPixelText(pc, 'HOŞ GELDİN', ENTRY_MAT.x + ENTRY_MAT.w / 2, ENTRY_MAT.y + ENTRY_MAT.h / 2, '#fff0a8', '#3b1536', 2);
  }

  // --- ZONE 5: ELEVATED TOP-CENTER DJ STAGE PLATFORM ---
  {
    const s = DJ_STAGE;
    pc.rect(s.x - 4, s.y + s.h, s.w + 8, 8, '#080510', 165);
    pc.rect(s.x - 2, s.y, s.w + 4, s.h, '#0a0614');
    pc.rect(s.x, s.y, s.w, s.h - 10, '#271e42');
    for (let sx = s.x + 16; sx < s.x + s.w; sx += 24) pc.rect(sx, s.y, 1, s.h - 10, '#19122e');
    pc.rect(s.x, s.y + s.h - 10, s.w, 10, '#160f2b');
    pc.rect(s.x, s.y + s.h - 11, s.w, 2, '#38e8ff', 235);
    pc.rect(s.x, s.y + s.h - 2, s.w, 2, '#ff4d8d', 200);
    for (const stX of [s.x + 18, s.x + s.w - 62]) {
      pc.rect(stX, s.y + s.h - 8, 44, 14, '#1b1433');
      pc.rect(stX, s.y + s.h - 8, 44, 2, '#ffd166');
      pc.rect(stX, s.y + s.h - 2, 44, 2, '#ffd166');
      pc.rect(stX, s.y + s.h + 4, 44, 2, '#ffd166');
    }
  }

  // --- ZONE 6: HUGE CENTERPIECE DANCE FLOOR FRAME (544x304) ---
  {
    const df = DANCE_FLOOR;
    pc.rect(df.x - 10, df.y - 10, df.w + 20, df.h + 20, '#0a0614');
    pc.rect(df.x - 8, df.y - 8, df.w + 16, df.h + 16, '#261d40');
    pc.boxOutline(df.x - 6, df.y - 6, df.w + 12, df.h + 12, '#ff4d8d', 150);
    pc.rect(df.x - 3, df.y - 3, df.w + 6, df.h + 6, '#0d081c');
    pc.boxOutline(df.x - 2, df.y - 2, df.w + 4, df.h + 4, '#38e8ff', 235);
    pc.rect(df.x, df.y, df.w, df.h, '#130c24');
    for (const [cx, cy] of [
      [df.x - 8, df.y - 8],
      [df.x + df.w - 10, df.y - 8],
      [df.x - 8, df.y + df.h + 4],
      [df.x + df.w - 10, df.y + df.h + 4],
    ]) {
      pc.rect(cx, cy, 18, 4, '#ff4d8d');
      pc.rect(cx + 2, cy + 1, 14, 2, '#fff0a8');
    }
  }

  // Outer perimeter side & bottom walls (leaving panoramic sky & railing open at top)
  pc.rect(0, 104, TILE, ROOM_HEIGHT - 104, '#0d081a');
  pc.rect(ROOM_WIDTH - TILE, 104, TILE, ROOM_HEIGHT - 104, '#0d081a');
  pc.rect(0, ROOM_HEIGHT - TILE, ROOM_WIDTH, TILE, '#0d081a');
  pc.rect(TILE - 2, INDOOR_TOP, 2, ROOM_HEIGHT - INDOOR_TOP - TILE, '#b56cff', 175);
  pc.rect(ROOM_WIDTH - TILE, INDOOR_TOP, 2, ROOM_HEIGHT - INDOOR_TOP - TILE, '#38e8ff', 175);
  pc.rect(TILE, ROOM_HEIGHT - TILE, ROOM_WIDTH - TILE * 2, 2, '#ff4d8d', 165);
  pc.rect(ENTRY_CARPET.x + 12, ROOM_HEIGHT - TILE, ENTRY_CARPET.w - 24, TILE, '#6b204b');
  pc.rect(ENTRY_CARPET.x + 10, ROOM_HEIGHT - TILE, 2, TILE, '#ffd166');
  pc.rect(ENTRY_CARPET.x + ENTRY_CARPET.w - 12, ROOM_HEIGHT - TILE, 2, TILE, '#ffd166');
}
