import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';

export class PixelCanvas {
  width: number;
  height: number;
  data: Uint8Array;

  constructor(w: number, h: number) {
    this.width = w;
    this.height = h;
    this.data = new Uint8Array(w * h * 4);
  }

  private parseHex(hex: string, alpha = 255): [number, number, number, number] {
    const clean = hex.startsWith('#') ? hex.slice(1) : hex;
    const n = parseInt(clean, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, alpha];
  }

  px(x: number, y: number, hex: string, alpha = 255) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    if (ix < 0 || iy < 0 || ix >= this.width || iy >= this.height) return;
    const [r, g, b, a] = this.parseHex(hex, alpha);
    const i = (iy * this.width + ix) * 4;
    if (a === 255 || this.data[i + 3] === 0) {
      this.data[i] = r;
      this.data[i + 1] = g;
      this.data[i + 2] = b;
      this.data[i + 3] = a;
    } else {
      const sa = a / 255;
      const da = this.data[i + 3] / 255;
      const outA = sa + da * (1 - sa);
      this.data[i] = Math.round((r * sa + this.data[i] * da * (1 - sa)) / outA);
      this.data[i + 1] = Math.round((g * sa + this.data[i + 1] * da * (1 - sa)) / outA);
      this.data[i + 2] = Math.round((b * sa + this.data[i + 2] * da * (1 - sa)) / outA);
      this.data[i + 3] = Math.round(outA * 255);
    }
  }

  rect(x: number, y: number, w: number, h: number, hex: string, alpha = 255) {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        this.px(x + dx, y + dy, hex, alpha);
      }
    }
  }

  boxOutline(x: number, y: number, w: number, h: number, hex: string, alpha = 255) {
    this.rect(x, y, w, 1, hex, alpha);
    this.rect(x, y + h - 1, w, 1, hex, alpha);
    this.rect(x, y, 1, h, hex, alpha);
    this.rect(x + w - 1, y, 1, h, hex, alpha);
  }

  roundRect(x: number, y: number, w: number, h: number, hex: string, alpha = 255) {
    if (w < 3 || h < 3) {
      this.rect(x, y, w, h, hex, alpha);
      return;
    }
    this.rect(x + 1, y, w - 2, h, hex, alpha);
    this.rect(x, y + 1, w, h - 2, hex, alpha);
  }

  bitmap(ox: number, oy: number, rows: string[], palette: Record<string, string>, scale = 1, flipX = false) {
    for (let y = 0; y < rows.length; y++) {
      const row = rows[y];
      const len = row.length;
      for (let x = 0; x < len; x++) {
        const ch = row[x];
        if (ch === '.' || ch === ' ') continue;
        const col = palette[ch];
        if (!col) continue;
        const rx = flipX ? len - 1 - x : x;
        this.rect(ox + rx * scale, oy + y * scale, scale, scale, col);
      }
    }
  }

  blitFrom(
    src: PixelCanvas,
    sx: number,
    sy: number,
    sw: number,
    sh: number,
    dx: number,
    dy: number,
    scale = 1,
    tintHex?: string
  ) {
    let tr = 255, tg = 255, tb = 255;
    if (tintHex) {
      const clean = tintHex.startsWith('#') ? tintHex.slice(1) : tintHex;
      const n = parseInt(clean, 16);
      tr = (n >> 16) & 255;
      tg = (n >> 8) & 255;
      tb = n & 255;
    }
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const si = ((sy + y) * src.width + (sx + x)) * 4;
        const a = src.data[si + 3];
        if (a === 0) continue;
        const r = Math.round((src.data[si] * tr) / 255);
        const g = Math.round((src.data[si + 1] * tg) / 255);
        const b = Math.round((src.data[si + 2] * tb) / 255);
        const hex = ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
        this.rect(dx + x * scale, dy + y * scale, scale, scale, hex, a);
      }
    }
  }

  savePng(outPath: string) {
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    const png = new PNG({ width: this.width, height: this.height });
    png.data = Buffer.from(this.data);
    fs.writeFileSync(outPath, PNG.sync.write(png));
  }
}

const FONT_3X5: Record<string, string[]> = {
  A: ['.1.', '1.1', '111', '1.1', '1.1'],
  B: ['11.', '1.1', '11.', '1.1', '11.'],
  C: ['.11', '1..', '1..', '1..', '.11'],
  Ç: ['.11', '1..', '1..', '.11', '.1.'],
  D: ['11.', '1.1', '1.1', '1.1', '11.'],
  E: ['111', '1..', '11.', '1..', '111'],
  F: ['111', '1..', '11.', '1..', '1..'],
  G: ['.11', '1..', '1.1', '1.1', '.11'],
  Ğ: ['.1.', '.11', '1..', '1.1', '.11'],
  H: ['1.1', '1.1', '111', '1.1', '1.1'],
  I: ['111', '.1.', '.1.', '.1.', '111'],
  İ: ['.1.', '...', '.1.', '.1.', '.1.'],
  J: ['..1', '..1', '..1', '1.1', '.1.'],
  K: ['1.1', '1.1', '11.', '1.1', '1.1'],
  L: ['1..', '1..', '1..', '1..', '111'],
  M: ['1.1', '111', '1.1', '1.1', '1.1'],
  N: ['111', '1.1', '1.1', '1.1', '1.1'],
  O: ['.1.', '1.1', '1.1', '1.1', '.1.'],
  Ö: ['1.1', '.1.', '1.1', '1.1', '.1.'],
  P: ['11.', '1.1', '11.', '1..', '1..'],
  Q: ['.1.', '1.1', '1.1', '111', '..1'],
  R: ['11.', '1.1', '11.', '1.1', '1.1'],
  S: ['.11', '1..', '.1.', '..1', '11.'],
  Ş: ['.11', '1..', '.1.', '11.', '.1.'],
  T: ['111', '.1.', '.1.', '.1.', '.1.'],
  U: ['1.1', '1.1', '1.1', '1.1', '.1.'],
  Ü: ['1.1', '...', '1.1', '1.1', '.1.'],
  V: ['1.1', '1.1', '1.1', '.1.', '.1.'],
  W: ['1.1', '1.1', '111', '111', '1.1'],
  X: ['1.1', '1.1', '.1.', '1.1', '1.1'],
  Y: ['1.1', '1.1', '.1.', '.1.', '.1.'],
  Z: ['111', '..1', '.1.', '1..', '111'],
  '0': ['111', '1.1', '1.1', '1.1', '111'],
  '1': ['.1.', '11.', '.1.', '.1.', '111'],
  '2': ['11.', '..1', '.1.', '1..', '111'],
  '3': ['11.', '..1', '.1.', '..1', '11.'],
  '4': ['1.1', '1.1', '111', '..1', '..1'],
  '5': ['111', '1..', '11.', '..1', '11.'],
  '6': ['.11', '1..', '111', '1.1', '111'],
  '7': ['111', '..1', '.1.', '.1.', '.1.'],
  '8': ['111', '1.1', '111', '1.1', '111'],
  '9': ['111', '1.1', '111', '..1', '11.'],
  '&': ['.1.', '1.1', '.1.', '1.1', '.11'],
  '.': ['...', '...', '...', '...', '.1.'],
  ' ': ['...', '...', '...', '...', '...'],
};

export function drawPixelText(
  pc: PixelCanvas,
  text: string,
  cx: number,
  cy: number,
  color: string,
  shadow: string,
  scale = 1
) {
  const chars = [...text];
  const totalW = chars.length * 4 * scale - scale;
  const startX = Math.round(cx - totalW / 2);
  const startY = Math.round(cy - (5 * scale) / 2);
  chars.forEach((ch, idx) => {
    const glyph = FONT_3X5[ch] || FONT_3X5[ch.toUpperCase()] || FONT_3X5[' '];
    const gx = startX + idx * 4 * scale;
    pc.bitmap(gx, startY + scale, glyph, { '1': shadow }, scale);
    pc.bitmap(gx, startY, glyph, { '1': color }, scale);
  });
}
