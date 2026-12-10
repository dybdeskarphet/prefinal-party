import { PixelCanvas, drawPixelText } from '../pixelCanvas';

export interface FurnitureFrame {
  x: number;
  y: number;
  w: number;
  h: number;
}

// 960x640 furniture sprite atlas with automatic overlap detection.
export function generateFurnitureSheet(): {
  furnitureCanvas: PixelCanvas;
  furnitureFrames: Record<string, FurnitureFrame>;
} {
  const fc = new PixelCanvas(960, 640);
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

  // =========================================================================
  // MULTI-ROOM EXPANSION FURNITURE SPRITES (Row y = 344..640 & right col x = 620..960)
  // =========================================================================

  // Outdoor Firepit (44x36)
  slot('firepit', 620, 0, 44, 36, (x, y) => {
    fc.rect(x + 4, y + 29, 36, 7, '#080510', 145);
    fc.roundRect(x + 2, y + 10, 40, 22, '#140c18');
    fc.roundRect(x + 4, y + 12, 36, 18, '#544a5e');
    fc.roundRect(x + 6, y + 14, 32, 14, '#736880');
    fc.roundRect(x + 9, y + 16, 26, 10, '#241418');
    // Glowing logs & roaring pixel flames
    fc.rect(x + 12, y + 19, 20, 4, '#6b3a22');
    fc.rect(x + 14, y + 14, 16, 8, '#ff5722');
    fc.rect(x + 16, y + 9, 12, 11, '#ff9800');
    fc.rect(x + 19, y + 5, 6, 12, '#ffd166');
    fc.rect(x + 20, y + 11, 4, 5, '#fff9db');
    fc.px(x + 14, y + 7, '#ffd166');
    fc.px(x + 29, y + 8, '#ff9800');
  });

  // Outdoor Wooden Bench (36x32)
  slot('terrace_bench', 670, 0, 36, 32, (x, y) => {
    fc.rect(x + 4, y + 27, 28, 5, '#080510', 135);
    fc.rect(x + 5, y + 20, 4, 9, '#2b1d2e');
    fc.rect(x + 27, y + 20, 4, 9, '#2b1d2e');
    fc.rect(x + 2, y + 6, 32, 18, '#1a0e0c');
    fc.rect(x + 4, y + 8, 28, 5, '#8c5335');
    fc.rect(x + 4, y + 14, 28, 8, '#a66542');
    fc.rect(x + 5, y + 15, 26, 2, '#c48358');
  });

  // Neon Photo Arch (72x54)
  slot('photo_arch', 712, 0, 72, 54, (x, y) => {
    fc.rect(x + 4, y + 48, 12, 6, '#080510', 135);
    fc.rect(x + 56, y + 48, 12, 6, '#080510', 135);
    // Arch pillars & curved neon top
    fc.rect(x + 5, y + 14, 9, 36, '#140c24');
    fc.rect(x + 58, y + 14, 9, 36, '#140c24');
    fc.rect(x + 10, y + 4, 52, 12, '#140c24');
    fc.rect(x + 7, y + 14, 5, 34, '#ff4d8d');
    fc.rect(x + 60, y + 14, 5, 34, '#38e8ff');
    fc.rect(x + 12, y + 6, 48, 6, '#ff4d8d');
    fc.rect(x + 14, y + 8, 44, 3, '#ffd166');
    fc.rect(x + 12, y + 12, 48, 2, '#38e8ff');
    drawPixelText(fc, '2026', x + 36, y + 9, '#fff9db', '#521034', 1);
  });

  // Grand Illuminated New Year's Wish Tree (92x112)
  slot('wish_tree', 790, 0, 92, 112, (x, y) => {
    // Cozy round floor shadow & wooden tree stand
    fc.roundRect(x + 16, y + 100, 60, 11, '#080510', 145);
    fc.rect(x + 38, y + 92, 16, 14, '#1a0e0c');
    fc.rect(x + 40, y + 93, 12, 12, '#6b3a22');
    fc.rect(x + 34, y + 101, 24, 5, '#b81d38');
    fc.rect(x + 36, y + 102, 20, 2, '#ffd166');

    // Layered lush pixel-art pine tiers (bottom to top!)
    const tiers: [number, number, number][] = [
      [8, 76, 20],
      [14, 62, 18],
      [20, 48, 17],
      [26, 35, 16],
      [32, 23, 14],
      [38, 14, 11],
    ];
    for (const [inset, ty, th] of tiers) {
      const tw = 92 - inset * 2;
      fc.roundRect(x + inset, y + ty, tw, th, '#0b241b');
      fc.roundRect(x + inset + 2, y + ty + 1, tw - 4, th - 3, '#134d36');
      fc.roundRect(x + inset + 4, y + ty + 2, tw - 10, th - 7, '#1d6e4c');
      fc.rect(x + inset + 6, y + ty + 2, Math.max(4, Math.floor(tw * 0.4)), 3, '#2aa36d');
    }

    // Golden garland zig-zags & glowing holiday ornaments
    const ornaments: [number, number, string][] = [
      [44, 24, '#ffd166'], [36, 36, '#ff4d8d'], [54, 38, '#38e8ff'],
      [28, 52, '#ffd166'], [46, 50, '#ff4d8d'], [62, 54, '#ffd166'],
      [22, 68, '#38e8ff'], [38, 66, '#ffd166'], [54, 68, '#ff4d8d'], [68, 68, '#2ee6a6'],
      [16, 84, '#ff4d8d'], [32, 82, '#38e8ff'], [48, 84, '#ffd166'], [64, 82, '#ff4d8d'], [74, 85, '#38e8ff'],
    ];
    for (const [ox, oy, col] of ornaments) {
      fc.rect(x + ox - 1, y + oy - 1, 5, 5, '#0a0614');
      fc.rect(x + ox, y + oy, 3, 3, col);
      fc.px(x + ox, y + oy, '#ffffff');
    }

    // Radiant Golden Star perched on top!
    fc.rect(x + 44, y + 1, 4, 14, '#ffd166');
    fc.rect(x + 39, y + 6, 14, 4, '#ffd166');
    fc.rect(x + 41, y + 4, 10, 8, '#ffe382');
    fc.rect(x + 44, y + 6, 4, 4, '#ffffff');
  });

  // Wrapped Holiday Gift Pile (44x34)
  slot('gift_pile', 892, 0, 44, 34, (x, y) => {
    fc.rect(x + 3, y + 28, 38, 6, '#080510', 140);
    // Left crimson gift box
    fc.rect(x + 2, y + 12, 20, 18, '#0a0614');
    fc.rect(x + 4, y + 14, 16, 14, '#d62849');
    fc.rect(x + 10, y + 14, 4, 14, '#ffd166');
    fc.rect(x + 4, y + 19, 16, 3, '#ffd166');
    fc.rect(x + 8, y + 10, 8, 3, '#ffd166');
    // Right cyan gift box
    fc.rect(x + 22, y + 14, 20, 16, '#0a0614');
    fc.rect(x + 24, y + 16, 16, 12, '#1d6fa5');
    fc.rect(x + 30, y + 16, 4, 12, '#ff4d8d');
    fc.rect(x + 24, y + 20, 16, 3, '#ff4d8d');
    fc.rect(x + 28, y + 12, 8, 3, '#ff4d8d');
    // Top gold mini box
    fc.rect(x + 13, y + 3, 16, 12, '#0a0614');
    fc.rect(x + 15, y + 5, 12, 8, '#2ee6a6');
    fc.rect(x + 19, y + 5, 4, 8, '#ffffff');
    fc.rect(x + 17, y + 2, 8, 3, '#ff4d8d');
  });

  // Hot Coffee / Cocoa Counter (48x44)
  slot('coffee_machine', 620, 58, 48, 44, (x, y) => {
    fc.rect(x + 4, y + 38, 40, 6, '#080510', 135);
    fc.rect(x + 2, y + 20, 44, 20, '#0a0614');
    fc.rect(x + 4, y + 22, 40, 16, '#5c3422');
    fc.rect(x + 4, y + 22, 40, 3, '#ffd166');
    fc.rect(x + 8, y + 2, 32, 22, '#0a0614');
    fc.rect(x + 10, y + 4, 28, 18, '#383d54');
    fc.rect(x + 12, y + 6, 24, 5, '#cbd5e8');
    fc.rect(x + 14, y + 7, 4, 3, '#2ee6a6');
    fc.rect(x + 20, y + 7, 4, 3, '#ff4d8d');
    fc.rect(x + 15, y + 13, 18, 8, '#161124');
    fc.rect(x + 19, y + 15, 10, 6, '#7a4424');
    fc.rect(x + 20, y + 16, 4, 3, '#c48358');
    drawPixelText(fc, 'KAHVE', x + 24, y + 31, '#ffe3b3', '#24120c', 1);
  });

  // Mini Karaoke Neon Stage (136x64)
  slot('karaoke_stage', 650, 118, 136, 64, (x, y) => {
    fc.rect(x + 2, y + 58, 132, 6, '#080510', 135);
    fc.rect(x, y, 136, 60, '#0a0614');
    fc.rect(x + 2, y + 2, 132, 56, '#2b1342');
    fc.boxOutline(x + 2, y + 2, 132, 56, '#ff4d8d', 220);
    fc.boxOutline(x + 5, y + 5, 126, 50, '#38e8ff', 175);
    // Back curtain & KARAOKE neon header
    fc.rect(x + 4, y + 4, 128, 15, '#190b29');
    drawPixelText(fc, 'KARAOKE', x + 68, y + 11, '#ffd166', '#ff4d8d', 2);
    // Stage spotlight rings on floor
    fc.roundRect(x + 46, y + 28, 44, 20, '#38e8ff', 45);
    fc.roundRect(x + 54, y + 32, 28, 12, '#ff4d8d', 60);
    // Front edge footlights
    for (let lx = x + 12; lx < x + 126; lx += 16) {
      fc.rect(lx, y + 56, 6, 3, lx % 32 === 0 ? '#ffd166' : '#38e8ff');
    }
  });

  // Karaoke Mic Stand (20x34)
  slot('mic_stand', 792, 118, 20, 34, (x, y) => {
    fc.rect(x + 4, y + 29, 12, 5, '#080510', 140);
    fc.roundRect(x + 4, y + 26, 12, 6, '#231b38');
    fc.rect(x + 6, y + 27, 8, 3, '#cbd5e8');
    fc.rect(x + 9, y + 10, 2, 18, '#94a3b8');
    fc.rect(x + 7, y + 3, 6, 8, '#0a0614');
    fc.rect(x + 8, y + 4, 4, 6, '#e2e8f5');
    fc.rect(x + 8, y + 6, 4, 2, '#ff4d8d');
  });

  // Disco Ball Theme Switch Pedestal (30x38)
  slot('disco_switch', 818, 118, 30, 38, (x, y) => {
    fc.rect(x + 4, y + 33, 22, 5, '#080510', 135);
    fc.rect(x + 5, y + 14, 20, 21, '#0a0614');
    fc.rect(x + 7, y + 16, 16, 17, '#2a1e4d');
    fc.boxOutline(x + 7, y + 16, 16, 17, '#b56cff');
    // Mini disco ball perched on top
    fc.roundRect(x + 8, y + 2, 14, 13, '#0a0614');
    fc.roundRect(x + 9, y + 3, 12, 11, '#cbd5e8');
    fc.rect(x + 10, y + 5, 3, 3, '#ff4d8d');
    fc.rect(x + 14, y + 5, 3, 3, '#38e8ff');
    fc.rect(x + 17, y + 5, 2, 3, '#ffffff');
    fc.rect(x + 11, y + 9, 3, 3, '#ffd166');
    fc.rect(x + 15, y + 9, 3, 3, '#2ee6a6');
    // Glowing button
    fc.rect(x + 11, y + 22, 8, 5, '#ff4d8d');
    fc.rect(x + 12, y + 23, 6, 3, '#ffd166');
  });

  // Confetti Cannon (36x42)
  slot('confetti_cannon', 854, 118, 36, 42, (x, y) => {
    fc.rect(x + 4, y + 36, 28, 6, '#080510', 135);
    fc.rect(x + 6, y + 24, 24, 14, '#0a0614');
    fc.rect(x + 8, y + 26, 20, 10, '#2a1e4d');
    fc.rect(x + 8, y + 26, 20, 2, '#ffd166');
    // Angled neon cannon barrel
    fc.rect(x + 11, y + 6, 14, 22, '#0a0614');
    fc.rect(x + 13, y + 8, 10, 18, '#ff4d8d');
    fc.rect(x + 13, y + 12, 10, 3, '#ffd166');
    fc.rect(x + 13, y + 18, 10, 3, '#38e8ff');
    fc.rect(x + 10, y + 4, 16, 4, '#cbd5e8');
    // Colorful confetti peeking out of nozzle
    fc.rect(x + 11, y + 1, 3, 3, '#2ee6a6');
    fc.rect(x + 17, y, 3, 3, '#ffd166');
    fc.rect(x + 22, y + 2, 3, 3, '#38e8ff');
  });

  // Gacha / Surprise Vending Machine (48x66)
  slot('gacha_machine', 620, 188, 48, 66, (x, y) => {
    fc.rect(x + 3, y + 60, 42, 6, '#080510', 135);
    fc.rect(x, y, 48, 62, '#0a0614');
    fc.rect(x + 2, y + 2, 44, 58, '#1e3a5f');
    fc.boxOutline(x + 2, y + 2, 44, 58, '#2ee6a6', 210);
    // Header sign
    fc.rect(x + 5, y + 4, 38, 10, '#130b24');
    drawPixelText(fc, 'GACHA', x + 24, y + 9, '#ffd166', '#4d1438', 1);
    // Glass capsule dome filled with colorful prize balls
    fc.rect(x + 6, y + 16, 36, 24, '#0d1a33');
    fc.boxOutline(x + 6, y + 16, 36, 24, '#38e8ff');
    const ballCols = ['#ff4d8d', '#ffd166', '#2ee6a6', '#b56cff', '#38e8ff', '#ff7a45'];
    for (let i = 0; i < 10; i++) {
      const bx = x + 9 + (i % 5) * 6;
      const by = y + 20 + Math.floor(i / 5) * 8 + (i % 2);
      fc.roundRect(bx, by, 6, 6, ballCols[i % ballCols.length]);
      fc.px(bx + 1, by + 1, '#ffffff');
    }
    // Dial + prize chute
    fc.roundRect(x + 19, y + 43, 10, 8, '#ffd166');
    fc.rect(x + 12, y + 53, 24, 6, '#090612');
  });

  // Turkish Tea Samovar (48x52)
  slot('samovar', 674, 188, 48, 52, (x, y) => {
    fc.rect(x + 4, y + 46, 40, 6, '#080510', 135);
    // Wooden counter stand
    fc.rect(x + 2, y + 26, 44, 22, '#1a0e0c');
    fc.rect(x + 4, y + 28, 40, 18, '#6e3722');
    fc.rect(x + 4, y + 28, 40, 2, '#ffd166');
    drawPixelText(fc, 'ÇAY', x + 24, y + 38, '#ffd166', '#26100b', 1);
    // Gleaming copper samovar urn + top teapot (demlik)
    fc.rect(x + 15, y + 11, 18, 17, '#1a0e0c');
    fc.rect(x + 16, y + 12, 16, 15, '#c7692e');
    fc.rect(x + 18, y + 12, 6, 15, '#f29f4b');
    fc.rect(x + 19, y + 13, 2, 13, '#ffe3b3');
    // Spigot
    fc.rect(x + 11, y + 21, 5, 2, '#ffd166');
    // Top porcelain teapot (demlik)
    fc.roundRect(x + 17, y + 2, 14, 10, '#1a0e0c');
    fc.roundRect(x + 18, y + 3, 12, 8, '#f5efe6');
    fc.rect(x + 20, y + 5, 8, 2, '#38e8ff');
    // Tiny tea glasses beside samovar
    fc.rect(x + 7, y + 23, 4, 5, '#c43e1c');
    fc.rect(x + 36, y + 23, 4, 5, '#c43e1c');
  });

  // Backgammon / Okey Low Table (84x48)
  slot('tavla_table', 728, 188, 84, 48, (x, y) => {
    fc.rect(x + 4, y + 42, 76, 6, '#080510', 140);
    fc.rect(x + 6, y + 34, 6, 10, '#4d2b1b');
    fc.rect(x + 72, y + 34, 6, 10, '#4d2b1b');
    fc.rect(x, y + 2, 84, 34, '#1a0e0c');
    fc.rect(x + 2, y + 4, 80, 30, '#7d4628');
    fc.boxOutline(x + 2, y + 4, 80, 30, '#ffd166', 140);
    // Open wooden backgammon (tavla) board!
    fc.rect(x + 14, y + 7, 56, 24, '#3d1e12');
    fc.rect(x + 16, y + 9, 25, 20, '#f2d399');
    fc.rect(x + 43, y + 9, 25, 20, '#f2d399');
    // Triangles & checkers
    for (let i = 0; i < 5; i++) {
      const col = i % 2 === 0 ? '#a63329' : '#2b1914';
      fc.rect(x + 18 + i * 4, y + 9, 3, 7, col);
      fc.rect(x + 18 + i * 4, y + 22, 3, 7, col);
      fc.rect(x + 45 + i * 4, y + 9, 3, 7, col);
      fc.rect(x + 45 + i * 4, y + 22, 3, 7, col);
    }
    // Pair of dice + tea glasses
    fc.rect(x + 39, y + 17, 3, 3, '#ffffff');
    fc.rect(x + 44, y + 18, 3, 3, '#ffffff');
    fc.rect(x + 6, y + 10, 4, 6, '#c43e1c');
    fc.rect(x + 74, y + 22, 4, 6, '#c43e1c');
  });

  // Plush Turkish Floor Cushion / Yer Minderi (28x22)
  slot('floor_cushion', 818, 188, 28, 22, (x, y) => {
    fc.rect(x + 3, y + 18, 22, 4, '#080510', 130);
    fc.roundRect(x + 1, y + 2, 26, 17, '#1a0b14');
    fc.roundRect(x + 3, y + 4, 22, 13, '#a62639');
    fc.roundRect(x + 5, y + 5, 18, 9, '#c9384e');
    fc.rect(x + 11, y + 8, 6, 4, '#ffd166');
    fc.px(x + 2, y + 3, '#ffd166');
    fc.px(x + 25, y + 3, '#ffd166');
    fc.px(x + 2, y + 17, '#ffd166');
    fc.px(x + 25, y + 17, '#ffd166');
  });

  // Dartboard Stand (42x46)
  slot('dartboard', 852, 188, 42, 46, (x, y) => {
    fc.rect(x + 6, y + 40, 30, 6, '#080510', 135);
    fc.rect(x + 4, y + 2, 34, 38, '#0a0614');
    fc.rect(x + 6, y + 4, 30, 34, '#241a3d');
    fc.boxOutline(x + 6, y + 4, 30, 34, '#ff4d8d');
    // Concentric dartboard target
    fc.roundRect(x + 10, y + 8, 22, 22, '#0a0614');
    fc.roundRect(x + 12, y + 10, 18, 18, '#2ee6a6');
    fc.roundRect(x + 14, y + 12, 14, 14, '#f5efe6');
    fc.roundRect(x + 16, y + 14, 10, 10, '#ff4d8d');
    fc.rect(x + 19, y + 17, 4, 4, '#ffd166');
    // Tiny scoreboard underneath
    fc.rect(x + 10, y + 32, 22, 4, '#120d22');
    fc.rect(x + 12, y + 33, 6, 2, '#38e8ff');
    fc.rect(x + 24, y + 33, 6, 2, '#ffd166');
  });

  // Neon Pool / Billiards Table (112x64)
  slot('pool_table', 620, 260, 112, 64, (x, y) => {
    fc.rect(x + 4, y + 57, 104, 7, '#080510', 145);
    fc.rect(x + 8, y + 46, 10, 14, '#3d2116');
    fc.rect(x + 94, y + 46, 10, 14, '#3d2116');
    fc.rect(x, y + 2, 112, 48, '#0a0614');
    fc.rect(x + 2, y + 4, 108, 44, '#6e3a24');
    fc.boxOutline(x + 2, y + 4, 108, 44, '#ffd166', 150);
    // Emerald baize felt
    fc.rect(x + 8, y + 10, 96, 32, '#106e4d');
    fc.rect(x + 10, y + 12, 92, 28, '#178c62');
    // 6 corner/side pockets
    for (const [px, py] of [[7, 9], [53, 9], [99, 9], [7, 37], [53, 37], [99, 37]]) {
      fc.rect(x + px, y + py, 6, 6, '#080510');
    }
    // Cue ball & racked triangle of colorful billiard balls
    fc.rect(x + 26, y + 24, 4, 4, '#ffffff');
    fc.rect(x + 68, y + 24, 4, 4, '#ffd166');
    fc.rect(x + 73, y + 21, 4, 4, '#ff4d8d');
    fc.rect(x + 73, y + 27, 4, 4, '#38e8ff');
    fc.rect(x + 78, y + 19, 4, 4, '#ff7a45');
    fc.rect(x + 78, y + 24, 4, 4, '#0a0614'); // 8-ball!
    fc.rect(x + 78, y + 29, 4, 4, '#b56cff');
    // Pool cue resting on edge
    fc.rect(x + 16, y + 44, 52, 2, '#f2d399');
    fc.rect(x + 16, y + 44, 8, 2, '#38e8ff');
  });

  // Foosball / Langırt Table (108x56)
  slot('foosball', 740, 260, 108, 56, (x, y) => {
    fc.rect(x + 4, y + 50, 100, 6, '#080510', 140);
    fc.rect(x + 8, y + 40, 8, 12, '#2d233d');
    fc.rect(x + 92, y + 40, 8, 12, '#2d233d');
    fc.rect(x, y + 4, 108, 40, '#0a0614');
    fc.rect(x + 2, y + 6, 104, 36, '#231b42');
    fc.boxOutline(x + 2, y + 6, 104, 36, '#38e8ff', 180);
    // Pitch
    fc.rect(x + 8, y + 11, 92, 26, '#1a7a42');
    fc.rect(x + 53, y + 11, 2, 26, '#ffffff', 160);
    fc.boxOutline(x + 46, y + 18, 16, 12, '#ffffff', 140);
    // Goals
    fc.rect(x + 4, y + 18, 5, 12, '#0a0614');
    fc.rect(x + 99, y + 18, 5, 12, '#0a0614');
    // Steel rods & red/blue player figures!
    for (let r = 0; r < 6; r++) {
      const rx = x + 18 + r * 14;
      fc.rect(rx, y + 2, 2, 44, '#cbd5e8');
      const teamCol = r % 2 === 0 ? '#ff4d8d' : '#38e8ff';
      fc.rect(rx - 1, y + 15, 4, 4, teamCol);
      fc.rect(rx - 1, y + 27, 4, 4, teamCol);
      // Rubber handles sticking out top/bottom
      fc.rect(rx - 1, y + 1, 4, 3, '#140c24');
      fc.rect(rx - 1, y + 44, 4, 3, '#140c24');
    }
    fc.rect(x + 52, y + 22, 4, 4, '#ffffff');
  });

  // Manifest Kızları Pop-Star VIP Stage (176x88 — full player-scale pixel-art likenesses of all 6 members!)
  // Left -> Right: Mina (Red, copper bangs), Lidya (Pink, long dark waves), Esin (Yellow, blonde ponytail),
  // Hilal (Purple, tallest sleek black hair), Zeynep/Zoktay (Blue, brunette braids/streetwear), Sueda (Green, dark wavy bun)
  slot('manifest_girls', 620, 340, 176, 88, (x, y) => {
    // Ground shadow & tiered glam pop-star podium
    fc.rect(x + 4, y + 81, 168, 7, '#080510', 150);
    fc.rect(x, y + 54, 176, 30, '#0a0614');
    fc.rect(x + 2, y + 56, 172, 26, '#2b1040');
    fc.rect(x + 4, y + 58, 168, 16, '#3b1759');
    fc.boxOutline(x + 2, y + 56, 172, 26, '#ff4d8d', 225);
    fc.rect(x + 4, y + 57, 168, 2, '#ffd166', 210);
    // Glowing neon arch/marquee sign "MANIFEST" (scale 2 -> crisp & legible on projector!)
    fc.rect(x + 20, y, 136, 22, '#0a0614');
    fc.rect(x + 22, y + 2, 132, 18, '#1a0a2e');
    fc.boxOutline(x + 22, y + 2, 132, 18, '#ff4d8d');
    fc.boxOutline(x + 25, y + 4, 126, 14, '#38e8ff', 150);
    drawPixelText(fc, 'MANIFEST', x + 88, y + 11, '#fff6cc', '#ff4d8d', 2);

    type MemberSpec = {
      gx: number;
      gy: number; // height variation (Hilal tallest, Lidya & Zeynep tall, Mina/Sueda/Esin)
      hair: string;
      hairHi: string;
      hairStyle: 'bangs_copper' | 'long_waves' | 'blonde_pony' | 'sleek_mid' | 'braids_long' | 'vol_bun';
      outfit: string;
      outfitHi: string;
      accent: string;
      skin: string;
      curvy?: boolean;
    };

    const members: MemberSpec[] = [
      // 1. Mina Solak (Red — iconic copper-red bangs, ~1.69m)
      {
        gx: 10,
        gy: 31,
        hair: '#b83c1d',
        hairHi: '#e36939',
        hairStyle: 'bangs_copper',
        outfit: '#e62e4d',
        outfitHi: '#ff637d',
        accent: '#ffd166',
        skin: '#ffe0c4',
      },
      // 2. Lidya Pınar (Pink — tall ~1.70m, long dark chestnut waves)
      {
        gx: 37,
        gy: 29,
        hair: '#3b221a',
        hairHi: '#5e3a2d',
        hairStyle: 'long_waves',
        outfit: '#ff4d94',
        outfitHi: '#ff8ec0',
        accent: '#ffffff',
        skin: '#ffe5cc',
      },
      // 3. Esin Bahat (Yellow — ~1.67m, dynamic golden-blonde ponytail)
      {
        gx: 64,
        gy: 31,
        hair: '#d9aa42',
        hairHi: '#ffe994',
        hairStyle: 'blonde_pony',
        outfit: '#f2b824',
        outfitHi: '#ffe382',
        accent: '#1a1124',
        skin: '#f5c89b',
      },
      // 4. Hilal Yelekçi (Purple — tallest ~1.71m, sharp raven-black cut)
      {
        gx: 91,
        gy: 27,
        hair: '#1a1324',
        hairHi: '#3d3052',
        hairStyle: 'sleek_mid',
        outfit: '#9d4edd',
        outfitHi: '#c77dff',
        accent: '#e2e8f5',
        skin: '#f2c296',
      },
      // 5. Zeynep Sude Oktay / Zoktay (Blue — tall ~1.70m, dark brunette streetwear + braid strands)
      {
        gx: 118,
        gy: 29,
        hair: '#4a3022',
        hairHi: '#704c38',
        hairStyle: 'braids_long',
        outfit: '#2699f2',
        outfitHi: '#6cc8ff',
        accent: '#ffffff',
        skin: '#f5c89b',
      },
      // 6. Sueda Uluca (Green — ~1.68m, voluminous dark hair + top bun, curvier stage silhouette)
      {
        gx: 145,
        gy: 30,
        hair: '#26171c',
        hairHi: '#4a313a',
        hairStyle: 'vol_bun',
        outfit: '#1ec98a',
        outfitHi: '#6ef2be',
        accent: '#ffd166',
        skin: '#e3b084',
        curvy: true,
      },
    ];

    const stageColors = ['#e62e4d', '#ff4d94', '#ffd166', '#b56cff', '#38b6ff', '#2ee6a6'];

    members.forEach((m, idx) => {
      const mx = x + m.gx;
      const my = y + m.gy;
      const bodyW = m.curvy ? 12 : 10;
      const bodyOff = m.curvy ? 4 : 5;

      // Color-coded under-foot spotlight ring for each member's official Manifest color!
      fc.roundRect(mx + 2, my + 39, 16, 5, stageColors[idx], 85);
      fc.rect(mx + 4, my + 40, 12, 3, '#0a0614', 150);

      // Back hair silhouette
      if (m.hairStyle === 'long_waves' || m.hairStyle === 'braids_long') {
        fc.roundRect(mx + 3, my + 3, 14, 21, '#120a1c');
        fc.roundRect(mx + 4, my + 4, 12, 19, m.hair);
        fc.rect(mx + 5, my + 6, 2, 14, m.hairHi);
        fc.rect(mx + 13, my + 6, 2, 14, m.hairHi);
      } else if (m.hairStyle === 'blonde_pony') {
        // High energetic ponytail flowing off right side!
        fc.roundRect(mx + 13, my + 4, 6, 15, '#120a1c');
        fc.roundRect(mx + 14, my + 5, 4, 13, m.hair);
        fc.rect(mx + 15, my + 6, 2, 9, m.hairHi);
        fc.roundRect(mx + 4, my + 3, 12, 12, '#120a1c');
        fc.roundRect(mx + 5, my + 4, 10, 10, m.hair);
      } else if (m.hairStyle === 'vol_bun') {
        // Stylish top bun + voluminous dark wavy sides!
        fc.roundRect(mx + 7, my - 2, 6, 5, '#120a1c');
        fc.rect(mx + 8, my - 1, 4, 3, m.hair);
        fc.rect(mx + 8, my + 2, 4, 1, m.accent);
        fc.roundRect(mx + 3, my + 3, 14, 18, '#120a1c');
        fc.roundRect(mx + 4, my + 4, 12, 16, m.hair);
      } else {
        // Mina's copper shoulder-length bangs / Hilal's sleek mid-length cut
        fc.roundRect(mx + 3, my + 3, 14, 16, '#120a1c');
        fc.roundRect(mx + 4, my + 4, 12, 14, m.hair);
        fc.rect(mx + 5, my + 5, 3, 10, m.hairHi);
      }

      // Sculpted Head & Expressive Face (10x10)
      fc.roundRect(mx + 5, my + 4, 10, 11, '#120a1c');
      fc.roundRect(mx + 6, my + 5, 8, 9, m.skin);
      // Crown / bangs
      fc.rect(mx + 5, my + 3, 10, 3, m.hair);
      fc.rect(mx + 6, my + 4, 4, 1, m.hairHi);
      if (m.hairStyle === 'bangs_copper') {
        fc.rect(mx + 6, my + 5, 8, 2, m.hair); // Mina's signature bangs!
      } else {
        fc.rect(mx + 6, my + 5, 2, 3, m.hair);
        fc.rect(mx + 12, my + 5, 2, 3, m.hair);
      }
      // Eyes, sparkle, blush & smile
      fc.rect(mx + 7, my + 8, 2, 2, '#140c21');
      fc.px(mx + 7, my + 8, '#ffffff');
      fc.rect(mx + 11, my + 8, 2, 2, '#140c21');
      fc.px(mx + 11, my + 8, '#ffffff');
      fc.px(mx + 6, my + 10, '#ff7aa8', 175);
      fc.px(mx + 13, my + 10, '#ff7aa8', 175);
      fc.rect(mx + 9, my + 11, 2, 1, '#e86f93');

      // Neck & Pop-Star Stage Outfit (Official group color!)
      fc.rect(mx + 9, my + 14, 2, 2, m.skin);
      fc.rect(mx + bodyOff - 1, my + 16, bodyW + 2, 16, '#120a1c');
      fc.rect(mx + bodyOff, my + 17, bodyW, 7, m.outfit);
      fc.rect(mx + bodyOff + 1, my + 17, Math.max(2, bodyW - 4), 2, m.outfitHi);
      // Belt / waist sparkle accent
      fc.rect(mx + bodyOff, my + 24, bodyW, 2, m.accent);
      // Flared mini skirt / stage bottom
      fc.rect(mx + bodyOff - 1, my + 26, bodyW + 2, 6, m.outfit);
      fc.rect(mx + bodyOff, my + 26, bodyW, 2, m.outfitHi);

      // Left arm on hip + Right arm RAISED IN ICONIC FINGER SNAP POSE!
      fc.rect(mx + bodyOff - 3, my + 18, 2, 7, m.skin);
      fc.rect(mx + bodyOff + bodyW + 1, my + 13, 2, 7, m.skin);
      fc.px(mx + bodyOff + bodyW + 2, my + 11, '#ffd166'); // snap sparkle!
      fc.px(mx + bodyOff + bodyW + 3, my + 12, '#ffffff');

      // Long legs + stylish stage boots
      fc.rect(mx + 6, my + 32, 3, 9, '#120a1c');
      fc.rect(mx + 11, my + 32, 3, 9, '#120a1c');
      fc.rect(mx + 7, my + 32, 2, 4, m.skin);
      fc.rect(mx + 11, my + 32, 2, 4, m.skin);
      fc.rect(mx + 7, my + 36, 2, 5, '#1d152e');
      fc.rect(mx + 11, my + 36, 2, 5, '#1d152e');
      fc.rect(mx + 7, my + 36, 2, 1, m.accent);
      fc.rect(mx + 11, my + 36, 2, 1, m.accent);
    });

    // 6 Official Color Footlights along the front edge of the stage!
    for (let i = 0; i < 6; i++) {
      fc.rect(x + 15 + i * 27, y + 77, 10, 4, stageColors[i]);
      fc.rect(x + 17 + i * 27, y + 78, 6, 2, '#ffffff', 160);
    }
  });

  return { furnitureCanvas: fc, furnitureFrames: frames };
}
