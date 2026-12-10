import { ROOM_WIDTH } from '../../../src/shared/constants';
import { PixelCanvas } from '../pixelCanvas';

// Night metropolitan panorama (y = 0..122):
// Twilight sky, stars, golden crescent moon, rolling hills, 2-layer skyline,
// Çorum Saat Kulesi plaza, illuminated suspension bridge, sparkling bay, and glass railing.
export function drawNightPanorama(pc: PixelCanvas): void {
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

  // LAYER 1 (BACKGROUND SKYLINE): Mid-distance tall towers & city blocks
  const drawBgSkyline = (startX: number, endX: number, seed: number) => {
    for (let bx = startX, idx = 0; bx < endX; bx += 22, idx++) {
      const bw = 16 + ((idx + seed) % 3) * 4;
      const bh = 22 + ((idx * 23 + seed * 17) % 34);
      const by = 82 - bh;
      pc.rect(bx, by, bw, bh, '#181438');
      pc.rect(bx, by, bw, 1, '#312961', 150);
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

  // LAYER 2 (FOREGROUND METROPOLITAN SKYLINE)
  const drawFgCity = (startX: number, endX: number, seed: number, maxH = 44) => {
    for (let bx = startX, idx = 0; bx < endX; bx += 18, idx++) {
      const bw = 13 + ((idx + seed) % 4) * 3;
      const bh = 18 + ((idx * 19 + seed * 13) % maxH);
      const by = 82 - bh;
      pc.rect(bx, by, bw, bh, '#0b091c');
      pc.rect(bx + 1, by + 1, Math.max(2, Math.floor(bw * 0.25)), bh - 1, '#141130');
      pc.rect(bx, by, bw, 1, '#352c63', 180);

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
    pc.rect(startX, 79, endX - startX, 3, '#171230');
    pc.rect(startX, 81, endX - startX, 1, '#ffd166', 110);
    for (let lx = startX + 12; lx < endX - 8; lx += 28) {
      pc.rect(lx, 75, 1, 5, '#2d244d');
      pc.rect(lx - 1, 74, 3, 2, '#ffe382', 220);
    }
  };
  drawFgCity(10, 566, 3, 44);
  drawFgCity(1116, 1430, 7, 42);

  // WATERFRONT PLAZA + ICONIC ÇORUM SAAT KULESİ (x = 566..712, Tower at cx = 636)
  {
    const cx = 636;
    for (let ry = 4; ry <= 84; ry++) {
      for (let rx = cx - 48; rx <= cx + 48; rx++) {
        const d = Math.hypot((rx - cx) * 0.95, (ry - 46) * 0.72);
        if (d < 42) {
          const alpha = Math.round((1 - d / 42) * 46);
          if (alpha > 2) pc.px(rx, ry, '#ffd166', alpha);
        }
      }
    }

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

  // ICONIC ILLUMINATED SUSPENSION BRIDGE SPANNING THE BAY (x = 712..1116)
  {
    const xStart = 712;
    const xEnd = 1116;
    const t1 = 808;
    const t2 = 1020;
    const deckY = 72;

    for (const tx of [t1, t2]) {
      pc.rect(tx - 3, 28, 2, 54, '#241d42');
      pc.rect(tx + 2, 28, 2, 54, '#241d42');
      pc.rect(tx - 2, 32, 5, 2, '#ffd166');
      pc.rect(tx - 2, 46, 5, 2, '#38e8ff');
      pc.rect(tx - 2, 60, 5, 2, '#ff4d8d');
      pc.px(tx, 27, '#ff4d8d');
    }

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

    pc.rect(xStart - 4, deckY, xEnd - xStart + 8, 3, '#171230');
    pc.rect(xStart - 4, deckY, xEnd - xStart + 8, 1, '#38e8ff', 185);
    for (let lx = xStart + 6; lx < xEnd - 4; lx += 16) {
      pc.rect(lx, deckY + 1, 3, 1, '#ffd166');
    }
  }

  // SPARKLING MIDNIGHT BAY WATER & REFLECTIONS (y = 82..106)
  pc.rect(0, 82, ROOM_WIDTH, 24, '#0a122e');
  pc.rect(0, 82, ROOM_WIDTH, 4, '#131d47');
  for (let wy = 84; wy < 104; wy += 3) {
    const rw = 18 - Math.floor((wy - 84) * 0.45);
    pc.rect(636 - Math.floor(rw / 2), wy, rw, 1, '#ffd166', 135);
  }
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

  // GLASS TERRACE BALCONY RAILING (y = 104..122)
  pc.rect(16, 106, ROOM_WIDTH - 32, 14, '#1b3554', 120);
  pc.rect(16, 108, ROOM_WIDTH - 32, 2, '#a8f0ff', 55);
  pc.rect(14, 104, ROOM_WIDTH - 28, 3, '#cbd5e8');
  pc.rect(14, 106, ROOM_WIDTH - 28, 1, '#475569');
  pc.rect(14, 119, ROOM_WIDTH - 28, 4, '#241b38');
  pc.rect(14, 120, ROOM_WIDTH - 28, 1, '#ffd166', 160);
  for (let px = 20; px <= ROOM_WIDTH - 20; px += 48) {
    pc.rect(px, 105, 3, 16, '#94a3b8');
    pc.rect(px, 105, 1, 16, '#e2e8f0');
  }
}
