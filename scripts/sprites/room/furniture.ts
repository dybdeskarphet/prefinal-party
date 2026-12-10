import { PixelCanvas, drawPixelText } from '../pixelCanvas';

export interface FurnitureFrame {
  x: number;
  y: number;
  w: number;
  h: number;
}

// 640x448 furniture sprite atlas with automatic overlap detection.
export function generateFurnitureSheet(): {
  furnitureCanvas: PixelCanvas;
  furnitureFrames: Record<string, FurnitureFrame>;
} {
  const fc = new PixelCanvas(640, 448);
  const frames: Record<string, FurnitureFrame> = {};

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

  // Outdoor Terrace Candle Café Table (38x34)
  slot('terrace_table', 154, 126, 38, 34, (x, y) => {
    fc.rect(x + 7, y + 29, 24, 5, '#080510', 135);
    fc.rect(x + 17, y + 16, 4, 14, '#2d233d');
    fc.rect(x + 10, y + 28, 18, 3, '#473a61');
    fc.roundRect(x + 2, y + 1, 34, 18, '#1a0e0c');
    fc.roundRect(x + 4, y + 3, 30, 14, '#8f5838');
    fc.roundRect(x + 5, y + 4, 28, 10, '#ad6d47');
    fc.rect(x + 16, y + 4, 6, 7, '#241418');
    fc.rect(x + 17, y + 5, 4, 5, '#ffd166');
    fc.rect(x + 18, y + 5, 2, 3, '#fffbe6');
    fc.rect(x + 8, y + 7, 4, 5, '#ff4d8d');
    fc.rect(x + 26, y + 7, 4, 5, '#38e8ff');
  });

  // Outdoor Terrace Chair (24x26)
  slot('terrace_chair', 198, 126, 24, 26, (x, y) => {
    fc.rect(x + 4, y + 22, 16, 4, '#080510', 130);
    fc.rect(x + 5, y + 16, 3, 7, '#2d233d');
    fc.rect(x + 16, y + 16, 3, 7, '#2d233d');
    fc.rect(x + 3, y + 2, 18, 16, '#1a0e0c');
    fc.rect(x + 4, y + 3, 16, 7, '#75442b');
    fc.rect(x + 4, y + 10, 16, 7, '#3b2454');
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
    drawPixelText(fc, 'PİZZA', x + 56, y + 32, '#ffd166', '#210e0a', 1);
  });

  // 3-Seater Plush Neon Velvet Sofas
  // Facing Down (126x44)
  slot('couch_3_d', 0, 210, 126, 44, (x, y) => {
    fc.rect(x + 3, y + 38, 120, 6, '#080510', 135);
    fc.rect(x, y + 2, 126, 38, '#0a0614');
    fc.rect(x + 6, y + 4, 114, 14, '#471b54');
    fc.rect(x + 8, y + 5, 110, 11, '#632875');
    fc.rect(x + 8, y + 4, 110, 2, '#ff4d8d', 180);
    for (const bx of [26, 63, 100]) fc.rect(x + bx, y + 9, 2, 2, '#240b2e');
    for (const cx of [8, 46, 84]) {
      fc.rect(x + cx, y + 18, 34, 17, '#793391');
      fc.rect(x + cx + 1, y + 19, 32, 4, '#9b4bb8');
      fc.rect(x + cx, y + 33, 34, 2, '#3d154a');
    }
    fc.rect(x + 1, y + 8, 8, 29, '#471b54');
    fc.rect(x + 2, y + 9, 6, 25, '#6b2c80');
    fc.rect(x + 117, y + 8, 8, 29, '#471b54');
    fc.rect(x + 118, y + 9, 6, 25, '#6b2c80');
    fc.rect(x + 11, y + 11, 10, 9, '#38e8ff');
    fc.rect(x + 12, y + 12, 8, 2, '#a8f4ff');
    fc.rect(x + 105, y + 11, 10, 9, '#ffd166');
    fc.rect(x + 106, y + 12, 8, 2, '#fff2b2');
    fc.rect(x + 6, y + 38, 6, 4, '#cbd5e8');
    fc.rect(x + 114, y + 38, 6, 4, '#cbd5e8');
  });

  // Facing Up (126x44)
  slot('couch_3_u', 132, 210, 126, 44, (x, y) => {
    fc.rect(x + 3, y + 38, 120, 6, '#080510', 135);
    fc.rect(x, y + 2, 126, 38, '#0a0614');
    for (const cx of [8, 46, 84]) {
      fc.rect(x + cx, y + 4, 34, 19, '#793391');
      fc.rect(x + cx + 1, y + 5, 32, 4, '#9b4bb8');
    }
    fc.rect(x + 1, y + 4, 8, 32, '#471b54');
    fc.rect(x + 2, y + 5, 6, 28, '#6b2c80');
    fc.rect(x + 117, y + 4, 8, 32, '#471b54');
    fc.rect(x + 118, y + 5, 6, 28, '#6b2c80');
    fc.rect(x + 4, y + 22, 118, 15, '#471b54');
    fc.rect(x + 6, y + 23, 114, 12, '#632875');
    fc.rect(x + 6, y + 22, 114, 2, '#ff4d8d', 180);
    fc.rect(x + 12, y + 12, 9, 8, '#ffd166');
    fc.rect(x + 105, y + 12, 9, 8, '#38e8ff');
    fc.rect(x + 6, y + 38, 6, 4, '#cbd5e8');
    fc.rect(x + 114, y + 38, 6, 4, '#cbd5e8');
  });

  // Facing Right (44x126)
  slot('couch_3_r', 266, 210, 44, 126, (x, y) => {
    fc.rect(x + 3, y + 120, 38, 6, '#080510', 135);
    fc.rect(x, y + 2, 44, 120, '#0a0614');
    fc.rect(x + 2, y + 4, 14, 116, '#471b54');
    fc.rect(x + 3, y + 6, 11, 112, '#632875');
    fc.rect(x + 2, y + 6, 2, 112, '#ff4d8d', 180);
    for (const cy of [10, 48, 86]) {
      fc.rect(x + 16, y + cy, 24, 34, '#793391');
      fc.rect(x + 17, y + cy + 1, 22, 4, '#9b4bb8');
      fc.rect(x + 16, y + cy + 32, 24, 2, '#3d154a');
    }
    fc.rect(x + 12, y + 3, 29, 7, '#471b54');
    fc.rect(x + 13, y + 4, 27, 5, '#6b2c80');
    fc.rect(x + 12, y + 114, 29, 7, '#471b54');
    fc.rect(x + 13, y + 115, 27, 5, '#6b2c80');
    fc.rect(x + 13, y + 15, 8, 9, '#ff4d8d');
    fc.rect(x + 13, y + 102, 8, 9, '#38e8ff');
    fc.rect(x + 6, y + 120, 6, 4, '#cbd5e8');
    fc.rect(x + 32, y + 120, 6, 4, '#cbd5e8');
  });

  // Cozy Single VIP Armchair Facing Right (40x46)
  slot('armchair_r', 220, 66, 40, 46, (x, y) => {
    fc.rect(x + 3, y + 40, 34, 6, '#080510', 135);
    fc.rect(x, y + 2, 40, 40, '#0a0614');
    fc.rect(x + 2, y + 4, 13, 36, '#471b54');
    fc.rect(x + 3, y + 6, 10, 32, '#632875');
    fc.rect(x + 2, y + 6, 2, 32, '#ff4d8d', 180);
    fc.rect(x + 15, y + 9, 22, 26, '#793391');
    fc.rect(x + 16, y + 10, 20, 4, '#9b4bb8');
    fc.rect(x + 15, y + 33, 22, 2, '#3d154a');
    fc.rect(x + 12, y + 3, 26, 7, '#471b54');
    fc.rect(x + 13, y + 4, 24, 5, '#6b2c80');
    fc.rect(x + 12, y + 34, 26, 7, '#471b54');
    fc.rect(x + 13, y + 35, 24, 5, '#6b2c80');
    fc.rect(x + 12, y + 14, 8, 9, '#ff4d8d');
    fc.rect(x + 13, y + 15, 6, 2, '#ffa6c9');
    fc.rect(x + 5, y + 40, 5, 4, '#cbd5e8');
    fc.rect(x + 30, y + 40, 5, 4, '#cbd5e8');
  });

  // Çorum Leblebi Stand (68x50)
  slot('leblebi_stand', 266, 126, 68, 50, (x, y) => {
    fc.rect(x + 3, y + 44, 62, 6, '#080510', 135);
    fc.rect(x, y + 2, 68, 43, '#0a0614');
    fc.rect(x + 2, y + 22, 64, 21, '#4a2419');
    fc.rect(x + 2, y + 41, 64, 2, '#ffd166');
    fc.rect(x + 2, y + 3, 64, 20, '#281a42');
    fc.boxOutline(x + 2, y + 3, 64, 20, '#ffd166', 185);
    fc.roundRect(x + 7, y + 5, 32, 16, '#8a411f');
    fc.roundRect(x + 9, y + 6, 28, 13, '#c7692e');
    fc.roundRect(x + 11, y + 7, 24, 11, '#f4c44e');
    const dots = [
      [13, 9], [18, 8], [23, 9], [28, 8], [31, 11],
      [15, 12], [20, 11], [25, 13], [30, 14], [14, 15], [22, 15], [27, 15],
    ];
    for (const [dx, dy] of dots) {
      fc.rect(x + dx, y + dy, 2, 2, '#ffd973');
      fc.px(x + dx + 1, y + dy + 1, '#7a4518');
    }
    for (const kx of [44, 54]) {
      fc.rect(x + kx, y + 7, 7, 11, '#f5e2c4');
      fc.rect(x + kx + 1, y + 6, 5, 3, '#ffd166');
      fc.px(x + kx + 2, y + 6, '#7a4518');
      fc.px(x + kx + 4, y + 7, '#7a4518');
      fc.rect(x + kx + 2, y + 16, 3, 2, '#d4b48c');
    }
    drawPixelText(fc, 'LEBLEBİ', x + 34, y + 32, '#ffd166', '#210e0a', 1);
  });

  // Terrace Corner Easter Egg: Perched Bird & Glowing Disco-Ball Snail (48x30)
  slot('bird_snail', 340, 126, 48, 30, (x, y) => {
    fc.roundRect(x + 2, y + 18, 44, 11, '#1c1424', 145);
    fc.roundRect(x + 5, y + 20, 38, 7, '#2d4739', 155);

    fc.rect(x + 11, y + 21, 1, 4, '#e89c38');
    fc.rect(x + 14, y + 21, 1, 4, '#e89c38');
    fc.roundRect(x + 6, y + 13, 12, 9, '#120c21');
    fc.roundRect(x + 7, y + 14, 10, 7, '#4f96d6');
    fc.rect(x + 9, y + 17, 6, 3, '#cbd5e8');
    fc.rect(x + 4, y + 13, 4, 3, '#2d5c8f');
    fc.roundRect(x + 12, y + 8, 8, 7, '#120c21');
    fc.roundRect(x + 13, y + 9, 6, 5, '#5ca8eb');
    fc.px(x + 17, y + 11, '#090612');
    fc.px(x + 16, y + 10, '#ffffff');
    fc.rect(x + 19, y + 11, 3, 2, '#ffd166');

    fc.rect(x + 27, y + 20, 14, 4, '#120c21');
    fc.rect(x + 28, y + 21, 12, 2, '#d8c29d');
    fc.rect(x + 28, y + 15, 2, 6, '#ff4d8d');
    fc.rect(x + 28, y + 15, 2, 2, '#ffd166');
    fc.rect(x + 31, y + 16, 2, 5, '#38e8ff');
    fc.rect(x + 31, y + 16, 2, 2, '#2ee6a6');
    fc.roundRect(x + 32, y + 13, 11, 10, '#120c21');
    fc.roundRect(x + 33, y + 14, 9, 8, '#a6b8d4');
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

  return { furnitureCanvas: fc, furnitureFrames: frames };
}
