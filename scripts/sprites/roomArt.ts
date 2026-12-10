import fs from 'node:fs';
import path from 'node:path';
import { ROOM_HEIGHT, ROOM_WIDTH, TILE } from '../../src/shared/constants';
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
} from '../../src/shared/roomMap';
import { PixelCanvas, drawPixelText } from './pixelCanvas';

export function generateRoomArt(outDir: string): {
  roomCanvas: PixelCanvas;
  furnitureCanvas: PixelCanvas;
  furnitureFrames: Record<string, { x: number; y: number; w: number; h: number }>;
} {
  // =========================================================================
  // 1. 1440x832 METROPOLITAN NIGHT PANORAMA + ROOFTOP TERRACE + GRAND NEON CLUB
  // =========================================================================
  const pc = new PixelCanvas(ROOM_WIDTH, ROOM_HEIGHT);
  const INDOOR_TOP = TERRACE_WALL_Y + TERRACE_WALL_H; // y = 238

  // --- PART A: RICH NIGHT CITYSCAPE + ÇORUM SAAT KULESİ + ILLUMINATED BRIDGE + BAY (y = 0..106) ---
  // Smooth velvet twilight-to-midnight sky gradient
  pc.rect(0, 0, ROOM_WIDTH, 18, '#06091c');
  pc.rect(0, 18, ROOM_WIDTH, 18, '#0c1130');
  pc.rect(0, 36, ROOM_WIDTH, 18, '#171745');
  pc.rect(0, 54, ROOM_WIDTH, 16, '#261b52');
  pc.rect(0, 70, ROOM_WIDTH, 14, '#34205c');

  // Crisp twinkling starfield across upper sky
  for (let i = 0; i < 88; i++) {
    const sx = (i * 73 + 19) % (ROOM_WIDTH - 24) + 12;
    const sy = (i * 31 + 5) % 48 + 3;
    const bright = i % 4 === 0 ? '#fff6cc' : i % 3 === 0 ? '#a8f0ff' : '#d7def5';
    pc.px(sx, sy, bright, i % 2 === 0 ? 255 : 165);
    if (i % 11 === 0) {
      pc.px(sx - 1, sy, bright, 95);
      pc.px(sx + 1, sy, bright, 95);
      pc.px(sx, sy - 1, bright, 95);
      pc.px(sx, sy + 1, bright, 95);
    }
  }

  // Glowing golden crescent moon (top-right sky) + soft circular lunar halo
  const moonCx = 1244;
  const moonCy = 18;
  for (let my = moonCy - 13; my <= moonCy + 13; my++) {
    for (let mx = moonCx - 13; mx <= moonCx + 13; mx++) {
      const dist = Math.hypot(mx - moonCx, my - moonCy);
      const cutDist = Math.hypot(mx - (moonCx + 4.2), my - (moonCy - 1.5));
      if (dist <= 6.5 && cutDist > 5.4) {
        pc.px(mx, my, dist < 5.0 ? '#fff8d4' : '#ffe382', 255);
      } else if (dist <= 12.5) {
        const alpha = Math.round(Math.max(0, (1 - dist / 12.5) * 44));
        if (alpha > 3) pc.px(mx, my, '#ffe382', alpha);
      }
    }
  }

  // Distant rolling Anatolian hills & mountain ridges framing the whole city
  for (let hx = 0; hx < ROOM_WIDTH; hx += 4) {
    const h =
      15 +
      Math.round(Math.sin(hx * 0.0065) * 10) +
      Math.round(Math.sin(hx * 0.015 + 1.1) * 7) +
      Math.round(Math.cos(hx * 0.0038) * 5);
    pc.rect(hx, 82 - h, 4, h + 4, '#14102e');
  }

  // LAYER 1 (BACKGROUND SKYLINE): Mid-distance tall towers & city blocks for genuine urban depth!
  const drawBgSkyline = (startX: number, endX: number, seed: number) => {
    for (let bx = startX, idx = 0; bx < endX; bx += 22, idx++) {
      const bw = 16 + ((idx + seed) % 3) * 4;
      const bh = 22 + ((idx * 23 + seed * 17) % 34);
      const by = 82 - bh;
      pc.rect(bx, by, bw, bh, '#181438');
      pc.rect(bx, by, bw, 1, '#312961', 150);
      // Faint background city windows
      for (let ly = by + 4; ly < 78; ly += 5) {
        for (let lx = bx + 3; lx < bx + bw - 3; lx += 5) {
          if ((lx + ly + idx) % 4 === 0) {
            pc.rect(lx, ly, 2, 2, (lx + idx) % 3 === 0 ? '#8ac4ff' : '#d9ad66', 110);
          }
        }
      }
    }
  };
  drawBgSkyline(6, 565, 5);
  drawBgSkyline(1110, 1434, 11);

  // LAYER 2 (FOREGROUND METROPOLITAN SKYLINE): Crisp detailed towers, stepped roofs, neon crowns & glowing windows!
  const drawFgCity = (startX: number, endX: number, seed: number, maxH = 44) => {
    for (let bx = startX, idx = 0; bx < endX; bx += 18, idx++) {
      const bw = 13 + ((idx + seed) % 4) * 3;
      const bh = 18 + ((idx * 19 + seed * 13) % maxH);
      const by = 82 - bh;
      // Building silhouette with subtle side highlight
      pc.rect(bx, by, bw, bh, '#0b091c');
      pc.rect(bx + 1, by + 1, Math.max(2, Math.floor(bw * 0.25)), bh - 1, '#141130');
      pc.rect(bx, by, bw, 1, '#352c63', 180);

      // Varied rooftop architecture (stepped crown, neon skyline trim, or spire beacon)
      const roofType = (idx + seed) % 4;
      if (roofType === 0 && bh > 30) {
        pc.rect(bx + 3, by - 4, bw - 6, 4, '#0f0c24');
        pc.rect(bx + 3, by - 4, bw - 6, 1, idx % 2 === 0 ? '#38e8ff' : '#ff4d8d', 195);
      } else if (roofType === 1 && bh > 34) {
        const mid = bx + Math.floor(bw / 2);
        pc.rect(mid, by - 6, 1, 6, '#393061');
        pc.px(mid, by - 6, idx % 2 === 0 ? '#ff4d8d' : '#38e8ff');
      } else if (roofType === 2) {
        pc.rect(bx + 2, by - 2, bw - 4, 2, '#1a1438');
      }

      // Rich lit windows (warm apartment gold, cool office cyan, neon pink accent)
      for (let ly = by + 3; ly < 78; ly += 4) {
        for (let lx = bx + 2; lx < bx + bw - 2; lx += 4) {
          if ((lx + ly + idx) % 3 !== 0) {
            const winCol =
              (lx + ly) % 9 === 0
                ? '#38e8ff'
                : (lx + idx) % 13 === 0
                  ? '#ff4d8d'
                  : (ly + idx) % 5 === 0
                    ? '#ffe382'
                    : '#ffd166';
            pc.rect(lx, ly, 2, 2, winCol, 225);
          }
        }
      }
    }
    // Glowing waterfront promenade strip + warm streetlamps along the shore!
    pc.rect(startX, 79, endX - startX, 3, '#171230');
    pc.rect(startX, 81, endX - startX, 1, '#ffd166', 110);
    for (let lx = startX + 12; lx < endX - 8; lx += 28) {
      pc.rect(lx, 75, 1, 5, '#2d244d');
      pc.rect(lx - 1, 74, 3, 2, '#ffe382', 220);
    }
  };
  drawFgCity(10, 566, 3, 44);
  drawFgCity(1116, 1430, 7, 42);

  // =========================================================================
  // WATERFRONT PLAZA + ICONIC ÇORUM SAAT KULESİ (x = 566..712, Tower at cx = 636!)
  // =========================================================================
  {
    const cx = 636;
    // Soft warm golden architectural floodlight glow behind Saat Kulesi
    for (let ry = 4; ry <= 84; ry++) {
      for (let rx = cx - 48; rx <= cx + 48; rx++) {
        const d = Math.hypot((rx - cx) * 0.95, (ry - 46) * 0.72);
        if (d < 42) {
          const alpha = Math.round((1 - d / 42) * 46);
          if (alpha > 2) pc.px(rx, ry, '#ffd166', alpha);
        }
      }
    }

    // Low warm-lit historic city buildings flanking Saat Kulesi Square so it integrates naturally!
    for (const [bx, bw, bh] of [
      [568, 22, 20],
      [592, 18, 16],
      [664, 18, 16],
      [684, 24, 22],
    ] as const) {
      const by = 80 - bh;
      pc.rect(bx, by, bw, bh, '#140f29');
      pc.rect(bx + 1, by - 2, bw - 2, 2, '#2a1d42');
      for (let ly = by + 4; ly < 76; ly += 5) {
        for (let lx = bx + 3; lx < bx + bw - 3; lx += 5) {
          pc.rect(lx, ly, 2, 3, '#ffd166', 210);
        }
      }
    }

    // Illuminated stone waterfront square seawall + warm plaza lanterns
    pc.rect(564, 78, 148, 5, '#1d1636');
    pc.rect(566, 78, 144, 1, '#ffd166', 175);
    for (const lampX of [580, 608, 664, 694]) {
      pc.rect(lampX, 72, 2, 7, '#2d2445');
      pc.rect(lampX - 1, 70, 4, 3, '#ffe382', 235);
      pc.px(lampX, 71, '#ffffff');
    }

    // 1. Wide Octagonal Cut-Stone Pedestal Base (y = 66..82)
    pc.rect(cx - 14, 67, 28, 15, '#1b1426');
    pc.rect(cx - 13, 68, 26, 14, '#8f6c3a');
    pc.rect(cx - 11, 68, 16, 14, '#b88f52');
    pc.rect(cx - 9, 68, 8, 14, '#d6b06e');
    pc.rect(cx - 14, 66, 28, 2, '#ebd098');
    // Arched stone doorway with warm inner light
    pc.rect(cx - 3, 74, 6, 8, '#2b1b1e');
    pc.rect(cx - 2, 73, 4, 2, '#2b1b1e');
    pc.rect(cx - 2, 75, 4, 7, '#ffae42', 145);

    // 2. Classic Tall Tapered Cut-Stone Shaft (sarı kesme taş, y = 30..66)
    pc.rect(cx - 10, 30, 20, 36, '#1b1426');
    pc.rect(cx - 9, 30, 18, 36, '#9c7842');
    pc.rect(cx - 8, 30, 12, 36, '#c79f5e');
    pc.rect(cx - 6, 30, 6, 36, '#e3c07d');
    for (let sy = 34; sy < 65; sy += 5) {
      pc.rect(cx - 9, sy, 18, 1, '#6e5028', 110);
    }
    pc.rect(cx - 1, 40, 2, 5, '#ffe382');
    pc.rect(cx - 1, 52, 2, 5, '#ffe382');

    // 3. Ornate Upper Balcony / Cornice Ledge (y = 26..30)
    pc.rect(cx - 12, 26, 24, 4, '#1b1426');
    pc.rect(cx - 11, 27, 22, 2, '#ebd098');
    pc.rect(cx - 10, 29, 20, 1, '#7a592d');

    // 4. Illuminated Clock Chamber & Glowing Round Clock Face (y = 14..26)
    pc.rect(cx - 9, 14, 18, 12, '#1b1426');
    pc.rect(cx - 8, 15, 16, 11, '#b89052');
    pc.rect(cx - 7, 15, 11, 11, '#d9b573');
    pc.rect(cx - 3, 17, 7, 7, '#2e223d');
    pc.rect(cx - 2, 16, 5, 9, '#2e223d');
    pc.rect(cx - 2, 17, 5, 7, '#fff9db');
    pc.rect(cx - 3, 18, 7, 5, '#fff9db');
    // Clock hands (~22:10)
    pc.px(cx, 20, '#140c21');
    pc.px(cx - 1, 19, '#140c21');
    pc.px(cx + 1, 19, '#140c21');
    pc.px(cx + 2, 18, '#140c21');

    // 5. Iconic Dark-Lead Conical Spire (külah) + Golden Finial (alem)
    const spireWidths = [2, 2, 4, 6, 8, 10, 14, 18];
    for (let i = 0; i < spireWidths.length; i++) {
      const sw = spireWidths[i];
      const sy = 6 + i;
      pc.rect(cx - Math.floor(sw / 2), sy, sw, 1, '#313d57');
      if (sw >= 4) {
        pc.rect(cx - Math.floor(sw / 2) + 1, sy, Math.max(1, Math.floor(sw / 3)), 1, '#586a8f');
      }
    }
    pc.rect(cx - 10, 13, 20, 2, '#ebd098');
    pc.rect(cx, 2, 1, 4, '#ffd166');
    pc.px(cx, 3, '#fff9db');
    pc.px(cx, 2, '#ff4d8d');
  }

  // =========================================================================
  // ICONIC ILLUMINATED SUSPENSION BRIDGE SPANNING THE BAY (x = 712..1116!)
  // =========================================================================
  {
    const xStart = 712;
    const xEnd = 1116;
    const t1 = 808;
    const t2 = 1020;
    const deckY = 72;

    // Bridge twin neon-lit towers
    for (const tx of [t1, t2]) {
      pc.rect(tx - 3, 28, 2, 54, '#241d42');
      pc.rect(tx + 2, 28, 2, 54, '#241d42');
      pc.rect(tx - 2, 32, 5, 2, '#ffd166');
      pc.rect(tx - 2, 46, 5, 2, '#38e8ff');
      pc.rect(tx - 2, 60, 5, 2, '#ff4d8d');
      pc.px(tx, 27, '#ff4d8d');
    }

    // Glowing catenary cables + delicate vertical suspenders
    for (let x = xStart; x <= xEnd; x += 2) {
      let cy = deckY;
      if (x < t1) {
        const u = (t1 - x) / (t1 - xStart);
        cy = Math.round(30 + u * u * (deckY - 30));
      } else if (x > t2) {
        const u = (x - t2) / (xEnd - t2);
        cy = Math.round(30 + u * u * (deckY - 30));
      } else {
        const u = (x - (t1 + t2) / 2) / ((t2 - t1) / 2);
        cy = Math.round(58 - u * u * 28);
      }
      pc.px(x, cy, x % 8 === 0 ? '#fff2b2' : '#ff4d8d', 235);
      if (x % 10 === 0 && cy < deckY) {
        pc.rect(x, cy + 1, 1, deckY - cy - 1, '#a8f0ff', 80);
      }
    }

    // Illuminated bridge roadway + warm headlight streaks
    pc.rect(xStart - 4, deckY, xEnd - xStart + 8, 3, '#171230');
    pc.rect(xStart - 4, deckY, xEnd - xStart + 8, 1, '#38e8ff', 185);
    for (let lx = xStart + 6; lx < xEnd - 4; lx += 16) {
      pc.rect(lx, deckY + 1, 3, 1, '#ffd166');
    }
  }

  // =========================================================================
  // SPARKLING MIDNIGHT BAY WATER & CITY / BRIDGE / SAAT KULESİ REFLECTIONS (y = 82..106)
  // =========================================================================
  pc.rect(0, 82, ROOM_WIDTH, 24, '#0a122e');
  pc.rect(0, 82, ROOM_WIDTH, 4, '#131d47');
  // Golden shimmer pillar reflected directly under Çorum Saat Kulesi!
  for (let wy = 84; wy < 104; wy += 3) {
    const rw = 18 - Math.floor((wy - 84) * 0.45);
    pc.rect(636 - Math.floor(rw / 2), wy, rw, 1, '#ffd166', 135);
  }
  // Shimmering city, bridge & moon reflections across the bay
  for (let rx = 18; rx < ROOM_WIDTH - 18; rx += 14) {
    const len = 6 + ((rx * 7) % 10);
    const col =
      rx > 1215 && rx < 1275
        ? '#ffe382'
        : rx > 712 && rx < 1116
          ? '#ff4d8d'
          : rx > 605 && rx < 668
            ? '#ffd166'
            : rx % 28 === 0
              ? '#38e8ff'
              : '#ffd166';
    pc.rect(rx, 86 + (rx % 3) * 5, len, 1, col, 95);
    pc.rect(rx + 3, 92 + (rx % 2) * 6, Math.max(3, len - 3), 1, '#38e8ff', 65);
  }

  // --- PART B: GLASS TERRACE BALCONY RAILING (y = 104..122) ---
  pc.rect(16, 106, ROOM_WIDTH - 32, 14, '#1b3554', 120);
  pc.rect(16, 108, ROOM_WIDTH - 32, 2, '#a8f0ff', 55); // glass sheen
  pc.rect(14, 104, ROOM_WIDTH - 28, 3, '#cbd5e8');
  pc.rect(14, 106, ROOM_WIDTH - 28, 1, '#475569');
  pc.rect(14, 119, ROOM_WIDTH - 28, 4, '#241b38');
  pc.rect(14, 120, ROOM_WIDTH - 28, 1, '#ffd166', 160);
  for (let px = 20; px <= ROOM_WIDTH - 20; px += 48) {
    pc.rect(px, 105, 3, 16, '#94a3b8');
    pc.rect(px, 105, 1, 16, '#e2e8f0');
  }

  // --- PART C: OUTDOOR WARM TEAK WOOD TERRACE DECK (y = 102..188) ---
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
    // Subtle warm terrace floor shadow along railing
    pc.rect(16, td.y, ROOM_WIDTH - 32, 4, '#1a0e0c', 95);
    // Subtle warm terrace walkway glow at the two patio doors
    for (const d of TERRACE_DOORS) {
      pc.rect(d.x1 + 10, TERRACE_WALL_Y - 3, d.x2 - d.x1 - 20, 2, '#ffd166', 90);
    }
  }

  // --- PART D: GLASS PARTITION WALL & SLIDING PATIO DOORS (y = 188..214) ---
  {
    const wy = TERRACE_WALL_Y;
    const wh = TERRACE_WALL_H;
    // Draw full partition wall first
    pc.rect(16, wy, ROOM_WIDTH - 32, wh, '#120c21');
    pc.rect(16, wy + 2, ROOM_WIDTH - 32, 12, '#1d2d4a'); // interior glass transom
    pc.rect(16, wy + 4, ROOM_WIDTH - 32, 2, '#38e8ff', 95);
    pc.rect(16, wy + 14, ROOM_WIDTH - 32, wh - 14, '#1d1433');
    pc.rect(16, wy + wh - 2, ROOM_WIDTH - 32, 2, '#ff4d8d', 180);

    // Cut out the TWO WIDE OPEN SLIDING PATIO DOORS (visually open walkways!)
    for (const d of TERRACE_DOORS) {
      const dw = d.x2 - d.x1;
      // Seamless outdoor teak -> indoor club floor transition
      pc.rect(d.x1, wy, dw, 12, '#4a2e25');
      pc.rect(d.x1, wy + 4, dw, 1, '#613e30', 120);
      pc.rect(d.x1, wy + 12, dw, wh - 12, '#1e1733');
      // Thin recessed brushed-aluminum sliding floor track in the center
      pc.rect(d.x1, wy + 11, dw, 2, '#64748b');
      pc.rect(d.x1, wy + 11, dw, 1, '#94a3b8', 170);
      // Recessed side jamb posts (leaving middle 100% open & inviting)
      pc.rect(d.x1 - 4, wy, 4, wh, '#2b2242');
      pc.rect(d.x1 - 2, wy + 2, 2, wh - 4, '#38e8ff', 170);
      pc.rect(d.x2, wy, 4, wh, '#2b2242');
      pc.rect(d.x2, wy + 2, 2, wh - 4, '#38e8ff', 170);
      // Subtle floor label "TERAS" inside the open doorway
      drawPixelText(pc, 'TERAS', d.x1 + dw / 2, wy + 19, '#a8f0ff', '#120c21', 1);
    }

    // Centerpiece Glowing "PREFİNAL PARTİSİ" Neon Sign mounted over DJ Stage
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

  // --- PART E: INDOOR GRAND NEON CLUB FLOOR (y = 214..752) ---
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

  // --- ZONE 1: VIP VELVET TERRACE (Left Wing) ---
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

  // --- ZONE 2: CHECKERED NEON BAR FLOOR (Right Wing) ---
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

  // --- ZONE 3: RETRO SYNTHWAVE ARCADE GRID (Bottom-Right) ---
  {
    const r = ARCADE_ZONE;
    pc.rect(r.x - 2, r.y - 2, r.w + 4, r.h + 4, '#0a0614');
    pc.rect(r.x, r.y, r.w, r.h, '#120e29');
    for (let x = r.x; x < r.x + r.w; x += 16) pc.rect(x, r.y, 1, r.h, '#38e8ff', 55);
    for (let y = r.y; y < r.y + r.h; y += 16) pc.rect(r.x, y, r.w, 1, '#b56cff', 65);
    pc.boxOutline(r.x, r.y, r.w, r.h, '#38e8ff', 200);
    drawPixelText(pc, 'ARCADE', r.x + r.w / 2, r.y + r.h - 14, '#38e8ff', '#1a0c33', 2);
  }

  // --- ZONE 4: GRAND VELVET ENTRANCE RUNNER (Bottom-Center) ---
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

  // Outer perimeter side & bottom walls (leaving panoramic sky & railing open at top!)
  pc.rect(0, 104, TILE, ROOM_HEIGHT - 104, '#0d081a');
  pc.rect(ROOM_WIDTH - TILE, 104, TILE, ROOM_HEIGHT - 104, '#0d081a');
  pc.rect(0, ROOM_HEIGHT - TILE, ROOM_WIDTH, TILE, '#0d081a');
  pc.rect(TILE - 2, INDOOR_TOP, 2, ROOM_HEIGHT - INDOOR_TOP - TILE, '#b56cff', 175);
  pc.rect(ROOM_WIDTH - TILE, INDOOR_TOP, 2, ROOM_HEIGHT - INDOOR_TOP - TILE, '#38e8ff', 175);
  pc.rect(TILE, ROOM_HEIGHT - TILE, ROOM_WIDTH - TILE * 2, 2, '#ff4d8d', 165);
  pc.rect(ENTRY_CARPET.x + 12, ROOM_HEIGHT - TILE, ENTRY_CARPET.w - 24, TILE, '#6b204b');
  pc.rect(ENTRY_CARPET.x + 10, ROOM_HEIGHT - TILE, 2, TILE, '#ffd166');
  pc.rect(ENTRY_CARPET.x + ENTRY_CARPET.w - 12, ROOM_HEIGHT - TILE, 2, TILE, '#ffd166');

  pc.savePng(path.join(outDir, 'room-base.png'));

  // =========================================================================
  // 2. FURNITURE SPRITE SHEET (including new outdoor Terrace Table & Chair!)
  // =========================================================================
  const fc = new PixelCanvas(640, 448);
  const frames: Record<string, { x: number; y: number; w: number; h: number }> = {};
  const slot = (name: string, x: number, y: number, w: number, h: number, fn: (ox: number, oy: number) => void) => {
    for (const [otherName, r] of Object.entries(frames)) {
      if (x < r.x + r.w && x + w > r.x && y < r.y + r.h && y + h > r.y) {
        throw new Error(`Furniture atlas overlap: "${name}" overlaps "${otherName}"`);
      }
    }
    frames[name] = { x, y, w, h };
    fn(x, y);
  };

  slot('dj', 0, 0, 240, 58, (x, y) => {
    fc.rect(x + 3, y + 52, 234, 6, '#080510', 135);
    fc.rect(x, y + 8, 240, 46, '#0c0817');
    fc.rect(x + 2, y + 10, 236, 42, '#22173d');
    fc.rect(x + 8, y + 22, 224, 26, '#0e081c');
    fc.boxOutline(x + 8, y + 22, 224, 26, '#38e8ff', 190);
    fc.rect(x, y, 240, 20, '#0a0614');
    fc.rect(x + 2, y + 2, 236, 16, '#2e224d');
    fc.rect(x + 3, y + 2, 234, 2, '#503d80');
    for (const dx of [14, 184]) {
      fc.rect(x + dx, y + 3, 42, 13, '#130e24');
      fc.rect(x + dx + 8, y + 4, 26, 11, '#080510');
      fc.rect(x + dx + 17, y + 7, 8, 5, '#ff4d8d');
      fc.rect(x + dx + 20, y + 8, 2, 3, '#ffe382');
      fc.rect(x + dx + 36, y + 4, 2, 9, '#cbd5e8');
    }
    fc.rect(x + 68, y + 3, 104, 13, '#120d22');
    for (let i = 0; i < 8; i++) {
      const col = ['#38e8ff', '#ffd166', '#2ee6a6', '#ff4d8d'][i % 4];
      fc.rect(x + 74 + i * 12, y + 5, 7, 3, col);
      fc.rect(x + 76 + i * 12, y + 10, 3, 4, '#cbd5e8');
    }
    fc.rect(x + 2, y + 18, 236, 2, '#ff4d8d');
  });

  slot('speaker', 244, 0, 46, 64, (x, y) => {
    fc.rect(x + 3, y + 58, 40, 6, '#080510', 135);
    fc.rect(x, y, 46, 60, '#0a0614');
    fc.rect(x + 2, y + 2, 42, 56, '#221938');
    fc.rect(x + 4, y + 4, 38, 52, '#140e24');
    fc.rect(x + 11, y + 7, 24, 14, '#090612');
    fc.boxOutline(x + 11, y + 7, 24, 14, '#38e8ff', 220);
    fc.rect(x + 18, y + 11, 10, 6, '#ff4d8d');
    fc.rect(x + 7, y + 26, 32, 26, '#090612');
    fc.boxOutline(x + 7, y + 26, 32, 26, '#ff4d8d', 225);
    fc.rect(x + 12, y + 31, 22, 16, '#23193d');
    fc.rect(x + 18, y + 35, 10, 8, '#38e8ff');
  });

  slot('glow_bucket', 294, 0, 32, 36, (x, y) => {
    fc.rect(x + 4, y + 31, 24, 5, '#080510', 135);
    fc.rect(x + 7, y + 2, 2, 14, '#38e8ff');
    fc.rect(x + 11, y + 1, 2, 15, '#ff4d8d');
    fc.rect(x + 15, y + 3, 2, 13, '#2ee6a6');
    fc.rect(x + 19, y + 1, 2, 15, '#ffd166');
    fc.rect(x + 23, y + 4, 2, 12, '#b56cff');
    fc.rect(x + 4, y + 13, 24, 19, '#0a0614');
    fc.rect(x + 5, y + 14, 22, 17, '#342954');
    fc.rect(x + 6, y + 15, 6, 15, '#52447d');
    fc.rect(x + 4, y + 13, 24, 3, '#38e8ff');
    fc.rect(x + 5, y + 28, 22, 2, '#ff4d8d');
  });

  slot('jukebox', 330, 0, 50, 68, (x, y) => {
    fc.rect(x + 3, y + 62, 44, 6, '#080510', 135);
    fc.rect(x + 7, y, 36, 7, '#0a0614');
    fc.rect(x + 2, y + 5, 46, 59, '#0a0614');
    fc.rect(x + 4, y + 7, 42, 55, '#341a47');
    fc.rect(x + 8, y + 2, 34, 3, '#ff4d8d');
    fc.rect(x + 4, y + 5, 3, 30, '#ff4d8d');
    fc.rect(x + 43, y + 5, 3, 30, '#ff4d8d');
    fc.rect(x + 10, y + 5, 30, 2, '#38e8ff');
    fc.rect(x + 7, y + 7, 2, 26, '#38e8ff');
    fc.rect(x + 41, y + 7, 2, 26, '#38e8ff');
    fc.rect(x + 12, y + 11, 26, 20, '#100a21');
    fc.rect(x + 15, y + 14, 20, 3, '#ffd166');
    fc.rect(x + 15, y + 20, 16, 2, '#38e8ff');
    fc.rect(x + 15, y + 25, 18, 2, '#ff85c0');
    fc.rect(x + 9, y + 36, 32, 22, '#170f2b');
    for (let gy = 38; gy < 56; gy += 3) fc.rect(x + 11, y + gy, 28, 1, '#ffd166', 215);
    fc.rect(x + 11, y + 34, 28, 2, '#cbd5e8');
  });

  slot('photobooth', 384, 0, 96, 68, (x, y) => {
    fc.rect(x + 3, y + 62, 90, 6, '#080510', 135);
    fc.rect(x, y, 96, 64, '#0a0614');
    fc.rect(x + 2, y + 2, 92, 60, '#45153f');
    for (let cx = 5; cx < 90; cx += 7) fc.rect(x + cx, y + 15, 3, 45, '#612059');
    fc.rect(x + 5, y + 4, 86, 13, '#170b2b');
    fc.boxOutline(x + 5, y + 4, 86, 13, '#38e8ff');
    drawPixelText(fc, 'PHOTO', x + 48, y + 10, '#ff85c0', '#3d102b', 1);
    for (const [sx, sy, c] of [[18, 28, '#ffd166'], [72, 26, '#38e8ff'], [30, 44, '#ff85c0'], [62, 46, '#ffd166']] as const) {
      fc.rect(x + sx, y + sy, 3, 3, c);
    }
    fc.rect(x + 78, y + 36, 2, 24, '#cbd5e8');
    fc.rect(x + 73, y + 57, 12, 3, '#cbd5e8');
    fc.boxOutline(x + 72, y + 22, 14, 14, '#ffffff');
    fc.boxOutline(x + 73, y + 23, 12, 12, '#38e8ff');
  });

  slot('bar', 486, 0, 126, 204, (x, y) => {
    fc.rect(x + 3, y + 197, 120, 7, '#080510', 135);
    fc.rect(x, y, 126, 199, '#0a0614');
    fc.rect(x + 2, y + 2, 38, 195, '#251c40');
    fc.rect(x + 4, y + 4, 34, 191, '#362a5c');
    fc.rect(x + 2, y + 2, 3, 195, '#ff4d8d');
    fc.rect(x + 42, y + 3, 82, 193, '#130c24');
    for (const sy of [38, 82, 126]) {
      fc.rect(x + 46, y + sy, 74, 4, '#2d224d');
      fc.rect(x + 46, y + sy + 4, 74, 2, '#38e8ff', 180);
    }
    const bCols = ['#ff4d8d', '#38e8ff', '#ffd166', '#2ee6a6', '#b56cff', '#ff7a45'];
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 5; i++) {
        const bx = x + 50 + i * 13;
        const by = y + 15 + row * 44;
        const col = bCols[(row * 5 + i) % bCols.length];
        fc.rect(bx + 2, by, 3, 6, '#e2e8f5');
        fc.rect(bx, by + 6, 8, 17, col);
        fc.rect(bx + 1, by + 8, 2, 11, '#ffffff', 135);
      }
    }
    fc.rect(x + 50, y + 150, 66, 28, '#0a0614');
    fc.boxOutline(x + 50, y + 150, 66, 28, '#ff4d8d');
    drawPixelText(fc, 'DRINKS', x + 83, y + 164, '#38e8ff', '#2b123b', 2);
    for (let i = 0; i < 7; i++) {
      const dx = x + (i % 2 === 0 ? 11 : 22);
      const dy = y + 16 + i * 25;
      const col = bCols[i % bCols.length];
      fc.rect(dx - 1, dy + 8, 10, 3, col, 95);
      fc.rect(dx, dy, 8, 10, '#0a0614');
      fc.rect(dx + 1, dy + 1, 6, 8, col);
      fc.rect(dx + 2, dy + 2, 2, 5, '#ffffff', 135);
      fc.rect(dx + 5, dy - 4, 1, 5, '#ffffff');
    }
  });

  slot('barstool', 294, 40, 22, 24, (x, y) => {
    fc.rect(x + 4, y + 20, 14, 4, '#080510', 130);
    fc.rect(x + 9, y + 10, 4, 11, '#94a3b8');
    fc.rect(x + 5, y + 19, 12, 3, '#cbd5e8');
    fc.roundRect(x + 2, y + 1, 18, 12, '#0a0614');
    fc.roundRect(x + 3, y + 2, 16, 10, '#6e286b');
    fc.boxOutline(x + 4, y + 2, 14, 9, '#ff4d8d', 190);
    fc.rect(x + 6, y + 4, 10, 3, '#9c4097');
  });

  slot('stanchion', 130, 126, 18, 32, (x, y) => {
    fc.rect(x + 3, y + 28, 12, 4, '#080510', 130);
    fc.rect(x + 3, y + 25, 12, 4, '#0a0614');
    fc.rect(x + 4, y + 26, 10, 2, '#ffd166');
    fc.rect(x + 7, y + 8, 4, 18, '#0a0614');
    fc.rect(x + 8, y + 9, 2, 16, '#ffd166');
    fc.roundRect(x + 5, y + 2, 8, 8, '#0a0614');
    fc.rect(x + 6, y + 3, 6, 6, '#ffd166');
    fc.rect(x + 7, y + 4, 2, 2, '#fff8db');
  });

  // NEW! Outdoor Terrace Candle Café Table (38x34)
  slot('terrace_table', 154, 126, 38, 34, (x, y) => {
    fc.rect(x + 7, y + 29, 24, 5, '#080510', 135);
    fc.rect(x + 17, y + 16, 4, 14, '#2d233d');
    fc.rect(x + 10, y + 28, 18, 3, '#473a61');
    fc.roundRect(x + 2, y + 1, 34, 18, '#1a0e0c');
    fc.roundRect(x + 4, y + 3, 30, 14, '#8f5838');
    fc.roundRect(x + 5, y + 4, 28, 10, '#ad6d47');
    // Glowing glass lantern candle in center + drinks
    fc.rect(x + 16, y + 4, 6, 7, '#241418');
    fc.rect(x + 17, y + 5, 4, 5, '#ffd166');
    fc.rect(x + 18, y + 5, 2, 3, '#fffbe6');
    fc.rect(x + 8, y + 7, 4, 5, '#ff4d8d');
    fc.rect(x + 26, y + 7, 4, 5, '#38e8ff');
  });

  // NEW! Outdoor Terrace Chair (24x26)
  slot('terrace_chair', 198, 126, 24, 26, (x, y) => {
    fc.rect(x + 4, y + 22, 16, 4, '#080510', 130);
    fc.rect(x + 5, y + 16, 3, 7, '#2d233d');
    fc.rect(x + 16, y + 16, 3, 7, '#2d233d');
    fc.rect(x + 3, y + 2, 18, 16, '#1a0e0c');
    fc.rect(x + 4, y + 3, 16, 7, '#75442b'); // wooden backrest
    fc.rect(x + 4, y + 10, 16, 7, '#3b2454'); // plush cushion
    fc.rect(x + 5, y + 11, 14, 3, '#57367a');
  });

  slot('snack_table', 0, 66, 112, 52, (x, y) => {
    fc.rect(x + 3, y + 46, 106, 6, '#080510', 135);
    fc.rect(x, y + 2, 112, 45, '#0a0614');
    fc.rect(x + 2, y + 22, 108, 23, '#42184d');
    fc.rect(x + 2, y + 43, 108, 2, '#ffd166');
    fc.rect(x + 2, y + 3, 108, 21, '#281a42');
    fc.boxOutline(x + 2, y + 3, 108, 21, '#ff4d8d', 175);
    for (const px of [8, 36, 64]) {
      fc.rect(x + px, y + 5, 24, 17, '#8c6244');
      fc.rect(x + px + 1, y + 6, 22, 15, '#f5e2c4');
      fc.rect(x + px + 4, y + 7, 16, 13, '#ffd166');
      fc.rect(x + px + 7, y + 9, 2, 2, '#e84118');
      fc.rect(x + px + 14, y + 11, 2, 2, '#e84118');
      fc.rect(x + px + 9, y + 15, 2, 2, '#e84118');
      fc.rect(x + px + 12, y + 9, 2, 2, '#2ee6a6');
    }
    fc.rect(x + 92, y + 6, 14, 13, '#38e8ff');
    fc.rect(x + 94, y + 8, 10, 9, '#ffd166');
    fc.rect(x + 97, y + 10, 4, 4, '#2ee6a6');
    // Glowing front label "PİZZA" matching the adjacent "LEBLEBİ" stand
    drawPixelText(fc, 'PİZZA', x + 56, y + 32, '#ffd166', '#210e0a', 1);
  });

  // NEW! 3-Seater Plush Neon Velvet Sofas (3 distinct cushions, 3 guests can sit side-by-side!)
  // Facing Down (126x44)
  slot('couch_3_d', 0, 210, 126, 44, (x, y) => {
    fc.rect(x + 3, y + 38, 120, 6, '#080510', 135);
    fc.rect(x, y + 2, 126, 38, '#0a0614');
    // Tufted backrest (top)
    fc.rect(x + 6, y + 4, 114, 14, '#471b54');
    fc.rect(x + 8, y + 5, 110, 11, '#632875');
    fc.rect(x + 8, y + 4, 110, 2, '#ff4d8d', 180);
    for (const bx of [26, 63, 100]) fc.rect(x + bx, y + 9, 2, 2, '#240b2e');
    // 3 distinct seat cushions (x = 8, 46, 84)
    for (const cx of [8, 46, 84]) {
      fc.rect(x + cx, y + 18, 34, 17, '#793391');
      fc.rect(x + cx + 1, y + 19, 32, 4, '#9b4bb8');
      fc.rect(x + cx, y + 33, 34, 2, '#3d154a');
    }
    // Rounded armrests
    fc.rect(x + 1, y + 8, 8, 29, '#471b54');
    fc.rect(x + 2, y + 9, 6, 25, '#6b2c80');
    fc.rect(x + 117, y + 8, 8, 29, '#471b54');
    fc.rect(x + 118, y + 9, 6, 25, '#6b2c80');
    // Accent throw pillows
    fc.rect(x + 11, y + 11, 10, 9, '#38e8ff');
    fc.rect(x + 12, y + 12, 8, 2, '#a8f4ff');
    fc.rect(x + 105, y + 11, 10, 9, '#ffd166');
    fc.rect(x + 106, y + 12, 8, 2, '#fff2b2');
    fc.rect(x + 6, y + 38, 6, 4, '#cbd5e8');
    fc.rect(x + 114, y + 38, 6, 4, '#cbd5e8');
  });

  // Facing Up (126x44) — low front backrest so all 3 seated players are clearly visible!
  slot('couch_3_u', 132, 210, 126, 44, (x, y) => {
    fc.rect(x + 3, y + 38, 120, 6, '#080510', 135);
    fc.rect(x, y + 2, 126, 38, '#0a0614');
    // 3 distinct plush cushions (top half)
    for (const cx of [8, 46, 84]) {
      fc.rect(x + cx, y + 4, 34, 19, '#793391');
      fc.rect(x + cx + 1, y + 5, 32, 4, '#9b4bb8');
    }
    // Armrests
    fc.rect(x + 1, y + 4, 8, 32, '#471b54');
    fc.rect(x + 2, y + 5, 6, 28, '#6b2c80');
    fc.rect(x + 117, y + 4, 8, 32, '#471b54');
    fc.rect(x + 118, y + 5, 6, 28, '#6b2c80');
    // Backrest (bottom edge facing viewer)
    fc.rect(x + 4, y + 22, 118, 15, '#471b54');
    fc.rect(x + 6, y + 23, 114, 12, '#632875');
    fc.rect(x + 6, y + 22, 114, 2, '#ff4d8d', 180);
    // Throw pillow tips
    fc.rect(x + 12, y + 12, 9, 8, '#ffd166');
    fc.rect(x + 105, y + 12, 9, 8, '#38e8ff');
    fc.rect(x + 6, y + 38, 6, 4, '#cbd5e8');
    fc.rect(x + 114, y + 38, 6, 4, '#cbd5e8');
  });

  // Facing Right (44x126) — 3 distinct seats vertically!
  slot('couch_3_r', 266, 210, 44, 126, (x, y) => {
    fc.rect(x + 3, y + 120, 38, 6, '#080510', 135);
    fc.rect(x, y + 2, 44, 120, '#0a0614');
    // Left tufted backrest
    fc.rect(x + 2, y + 4, 14, 116, '#471b54');
    fc.rect(x + 3, y + 6, 11, 112, '#632875');
    fc.rect(x + 2, y + 6, 2, 112, '#ff4d8d', 180);
    // 3 distinct cushions vertically (y = 10, 48, 86)
    for (const cy of [10, 48, 86]) {
      fc.rect(x + 16, y + cy, 24, 34, '#793391');
      fc.rect(x + 17, y + cy + 1, 22, 4, '#9b4bb8');
      fc.rect(x + 16, y + cy + 32, 24, 2, '#3d154a');
    }
    // Top & bottom armrests
    fc.rect(x + 12, y + 3, 29, 7, '#471b54');
    fc.rect(x + 13, y + 4, 27, 5, '#6b2c80');
    fc.rect(x + 12, y + 114, 29, 7, '#471b54');
    fc.rect(x + 13, y + 115, 27, 5, '#6b2c80');
    // Throw pillows
    fc.rect(x + 13, y + 15, 8, 9, '#ff4d8d');
    fc.rect(x + 13, y + 102, 8, 9, '#38e8ff');
    fc.rect(x + 6, y + 120, 6, 4, '#cbd5e8');
    fc.rect(x + 32, y + 120, 6, 4, '#cbd5e8');
  });

  // Cozy Single VIP Armchair Facing Right (40x46)
  slot('armchair_r', 220, 66, 40, 46, (x, y) => {
    fc.rect(x + 3, y + 40, 34, 6, '#080510', 135);
    fc.rect(x, y + 2, 40, 40, '#0a0614');
    // Backrest (left side)
    fc.rect(x + 2, y + 4, 13, 36, '#471b54');
    fc.rect(x + 3, y + 6, 10, 32, '#632875');
    fc.rect(x + 2, y + 6, 2, 32, '#ff4d8d', 180);
    // Cushion (right)
    fc.rect(x + 15, y + 9, 22, 26, '#793391');
    fc.rect(x + 16, y + 10, 20, 4, '#9b4bb8');
    fc.rect(x + 15, y + 33, 22, 2, '#3d154a');
    // Top & bottom armrests
    fc.rect(x + 12, y + 3, 26, 7, '#471b54');
    fc.rect(x + 13, y + 4, 24, 5, '#6b2c80');
    fc.rect(x + 12, y + 34, 26, 7, '#471b54');
    fc.rect(x + 13, y + 35, 24, 5, '#6b2c80');
    // Throw pillow
    fc.rect(x + 12, y + 14, 8, 9, '#ff4d8d');
    fc.rect(x + 13, y + 15, 6, 2, '#ffa6c9');
    // Chrome feet
    fc.rect(x + 5, y + 40, 5, 4, '#cbd5e8');
    fc.rect(x + 30, y + 40, 5, 4, '#cbd5e8');
  });

  // NEW! Çorum Leblebi Stand (68x50) — hammered copper bowl brimming with roasted leblebi + paper cones!
  slot('leblebi_stand', 266, 126, 68, 50, (x, y) => {
    fc.rect(x + 3, y + 44, 62, 6, '#080510', 135);
    fc.rect(x, y + 2, 68, 43, '#0a0614');
    // Warm neon counter body
    fc.rect(x + 2, y + 22, 64, 21, '#4a2419');
    fc.rect(x + 2, y + 41, 64, 2, '#ffd166');
    fc.rect(x + 2, y + 3, 64, 20, '#281a42');
    fc.boxOutline(x + 2, y + 3, 64, 20, '#ffd166', 185);
    // Hammered copper bowl full of golden roasted Çorum leblebi!
    fc.roundRect(x + 7, y + 5, 32, 16, '#8a411f');
    fc.roundRect(x + 9, y + 6, 28, 13, '#c7692e');
    fc.roundRect(x + 11, y + 7, 24, 11, '#f4c44e');
    // Roasted leblebi texture dots (classic dark roasted speckles!)
    const dots = [
      [13, 9], [18, 8], [23, 9], [28, 8], [31, 11],
      [15, 12], [20, 11], [25, 13], [30, 14], [14, 15], [22, 15], [27, 15],
    ];
    for (const [dx, dy] of dots) {
      fc.rect(x + dx, y + dy, 2, 2, '#ffd973');
      fc.px(x + dx + 1, y + dy + 1, '#7a4518');
    }
    // Two cute paper cones (külah) waiting beside the bowl
    for (const kx of [44, 54]) {
      fc.rect(x + kx, y + 7, 7, 11, '#f5e2c4');
      fc.rect(x + kx + 1, y + 6, 5, 3, '#ffd166');
      fc.px(x + kx + 2, y + 6, '#7a4518');
      fc.px(x + kx + 4, y + 7, '#7a4518');
      fc.rect(x + kx + 2, y + 16, 3, 2, '#d4b48c');
    }
    // Tiny glowing front sign "LEBLEBİ"
    drawPixelText(fc, 'LEBLEBİ', x + 34, y + 32, '#ffd166', '#210e0a', 1);
  });

  // NEW! Terrace Corner Easter Egg: Perched Bird & Glowing Disco-Ball Snail (48x30)!
  slot('bird_snail', 340, 126, 48, 30, (x, y) => {
    // Cozy terrace corner moss/stone coaster pad
    fc.roundRect(x + 2, y + 18, 44, 11, '#1c1424', 145);
    fc.roundRect(x + 5, y + 20, 38, 7, '#2d4739', 155);

    // Cute perched little songbird on the LEFT looking right at the snail!
    fc.rect(x + 11, y + 21, 1, 4, '#e89c38'); // legs
    fc.rect(x + 14, y + 21, 1, 4, '#e89c38');
    fc.roundRect(x + 6, y + 13, 12, 9, '#120c21'); // outline
    fc.roundRect(x + 7, y + 14, 10, 7, '#4f96d6'); // sky-blue/sparrow plumage
    fc.rect(x + 9, y + 17, 6, 3, '#cbd5e8'); // soft belly
    fc.rect(x + 4, y + 13, 4, 3, '#2d5c8f'); // tail feather
    // Bird head & curious eye + golden beak
    fc.roundRect(x + 12, y + 8, 8, 7, '#120c21');
    fc.roundRect(x + 13, y + 9, 6, 5, '#5ca8eb');
    fc.px(x + 17, y + 11, '#090612'); // eye
    fc.px(x + 16, y + 10, '#ffffff'); // eye shine
    fc.rect(x + 19, y + 11, 3, 2, '#ffd166'); // beak pointing toward snail

    // Glowing DISCO-BALL SNAIL on the RIGHT!
    // Soft snail body
    fc.rect(x + 27, y + 20, 14, 4, '#120c21');
    fc.rect(x + 28, y + 21, 12, 2, '#d8c29d');
    // Glowing pulsating disco eye-stalks (Leucochloridium!)
    fc.rect(x + 28, y + 15, 2, 6, '#ff4d8d');
    fc.rect(x + 28, y + 15, 2, 2, '#ffd166');
    fc.rect(x + 31, y + 16, 2, 5, '#38e8ff');
    fc.rect(x + 31, y + 16, 2, 2, '#2ee6a6');
    // Disco-ball faceted shell!
    fc.roundRect(x + 32, y + 13, 11, 10, '#120c21');
    fc.roundRect(x + 33, y + 14, 9, 8, '#a6b8d4');
    // Faceted rainbow disco tiles on the snail shell!
    fc.rect(x + 34, y + 15, 2, 2, '#ff4d8d');
    fc.rect(x + 37, y + 15, 2, 2, '#38e8ff');
    fc.rect(x + 40, y + 15, 1, 2, '#ffffff');
    fc.rect(x + 34, y + 18, 2, 2, '#ffd166');
    fc.rect(x + 37, y + 18, 2, 2, '#2ee6a6');
    fc.rect(x + 39, y + 18, 2, 2, '#b56cff');
    fc.px(x + 36, y + 14, '#ffffff');
  });

  slot('table', 298, 76, 84, 38, (x, y) => {
    fc.rect(x + 3, y + 32, 78, 6, '#080510', 135);
    fc.rect(x + 5, y + 24, 5, 10, '#cbd5e8');
    fc.rect(x + 74, y + 24, 5, 10, '#cbd5e8');
    fc.rect(x, y, 84, 26, '#0a0614');
    fc.rect(x + 2, y + 2, 80, 22, '#1c2542');
    fc.boxOutline(x + 2, y + 2, 80, 22, '#38e8ff', 190);
    fc.rect(x + 12, y + 5, 18, 2, '#ffffff', 45);
    fc.rect(x + 18, y + 9, 14, 2, '#ffffff', 35);
    fc.rect(x + 12, y + 8, 7, 9, '#ff4d8d');
    fc.rect(x + 65, y + 8, 7, 9, '#38e8ff');
    fc.rect(x + 34, y + 7, 16, 11, '#ffd166');
  });

  slot('bistro', 386, 76, 40, 40, (x, y) => {
    fc.rect(x + 9, y + 34, 22, 6, '#080510', 135);
    fc.rect(x + 18, y + 18, 4, 17, '#94a3b8');
    fc.rect(x + 11, y + 33, 18, 4, '#cbd5e8');
    fc.roundRect(x + 2, y + 1, 36, 20, '#0a0614');
    fc.roundRect(x + 4, y + 3, 32, 16, '#261d45');
    fc.boxOutline(x + 5, y + 3, 30, 16, '#b56cff', 210);
    fc.rect(x + 10, y + 6, 6, 8, '#38e8ff');
    fc.rect(x + 24, y + 7, 6, 8, '#ff4d8d');
  });

  slot('arcade', 0, 126, 48, 64, (x, y) => {
    fc.rect(x + 3, y + 58, 42, 6, '#080510', 135);
    fc.rect(x, y, 48, 60, '#0a0614');
    fc.rect(x + 2, y + 2, 44, 56, '#2a1e4d');
    fc.boxOutline(x + 2, y + 2, 44, 56, '#b56cff', 165);
    fc.rect(x + 4, y + 4, 40, 10, '#ff4d8d');
    fc.rect(x + 7, y + 6, 34, 6, '#ffe382');
    fc.rect(x + 5, y + 16, 38, 22, '#0a1024');
    fc.rect(x + 7, y + 18, 34, 18, '#132045');
    fc.rect(x + 12, y + 23, 6, 6, '#2ee6a6');
    fc.rect(x + 26, y + 21, 5, 4, '#ffd166');
    fc.rect(x + 30, y + 28, 5, 4, '#ff4d8d');
    fc.rect(x + 3, y + 40, 42, 10, '#150e2b');
    fc.rect(x + 10, y + 42, 5, 6, '#ff4d8d');
    fc.rect(x + 23, y + 44, 4, 4, '#38e8ff');
    fc.rect(x + 30, y + 43, 4, 4, '#ffd166');
    fc.rect(x + 37, y + 44, 4, 4, '#2ee6a6');
    fc.rect(x + 17, y + 52, 14, 5, '#0a0614');
    fc.rect(x + 21, y + 53, 4, 3, '#ff4d8d');
  });

  slot('plant', 54, 126, 34, 46, (x, y) => {
    fc.rect(x + 5, y + 40, 24, 6, '#080510', 135);
    fc.rect(x + 7, y + 26, 20, 16, '#0a0614');
    fc.rect(x + 8, y + 27, 18, 14, '#2b214d');
    fc.rect(x + 4, y + 22, 26, 6, '#0a0614');
    fc.rect(x + 5, y + 23, 24, 4, '#38e8ff', 210);
    fc.rect(x + 7, y + 9, 20, 14, '#125c3e');
    fc.rect(x + 2, y + 11, 13, 9, '#1e8759');
    fc.rect(x + 19, y + 10, 13, 9, '#1e8759');
    fc.rect(x + 8, y + 3, 18, 11, '#2ee6a6');
    fc.rect(x + 11, y + 4, 11, 5, '#9effdb');
  });

  slot('neon_lamp', 94, 126, 24, 52, (x, y) => {
    fc.rect(x + 4, y + 46, 16, 6, '#080510', 135);
    fc.rect(x + 5, y + 43, 14, 4, '#0a0614');
    fc.rect(x + 6, y + 44, 12, 2, '#cbd5e8');
    fc.rect(x + 9, y + 4, 6, 40, '#0a0614');
    fc.rect(x + 10, y + 5, 4, 38, '#ff4d8d');
    fc.rect(x + 11, y + 6, 2, 36, '#ffd6e7');
  });

  fc.savePng(path.join(outDir, 'furniture.png'));
  fs.writeFileSync(path.join(outDir, 'furniture.json'), JSON.stringify({ frames }, null, 2));

  return { roomCanvas: pc, furnitureCanvas: fc, furnitureFrames: frames };
}
