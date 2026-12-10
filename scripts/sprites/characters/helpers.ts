import { PixelCanvas } from '../pixelCanvas';

export const CHAR_FW = 32;
export const CHAR_FH = 44;

export type RowDrawFn = (pc: PixelCanvas, ox: number, oy: number, dir: number, step: number) => void;
export type AddRowFn = (name: string, draw: RowDrawFn) => void;

export const TINT_PAL: Record<string, string> = {
  o: '#1a1124',
  h: '#ffffff',
  m: '#e4deef',
  s: '#bcb3cc',
  d: '#8f85a3',
};

export const bob = (step: number): number => (step === 0 ? 0 : -1);

// Guaranteed exact horizontal centering on the 32px frame (center axis between x=15 and x=16)
export function drawCentered(
  pc: PixelCanvas,
  ox: number,
  oy: number,
  localY: number,
  bmp: string[],
  pal: Record<string, string>
): void {
  const w = bmp[0].length;
  const x = ox + Math.floor((CHAR_FW - w) / 2);
  pc.bitmap(x, oy + localY, bmp, pal);
}

// Place a bitmap cleanly mirrored around the 32px frame center when dir === 3
export function drawSide(
  pc: PixelCanvas,
  ox: number,
  oy: number,
  localX: number,
  localY: number,
  bmp: string[],
  pal: Record<string, string>,
  dir: number
): void {
  const flip = dir === 3;
  const w = bmp[0].length;
  const x = flip ? ox + (CHAR_FW - localX - w) : ox + localX;
  pc.bitmap(x, oy + localY, bmp, pal, 1, flip);
}
