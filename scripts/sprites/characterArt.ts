import fs from 'node:fs';
import path from 'node:path';
import { PixelCanvas } from './pixelCanvas';
import { CHAR_FH, CHAR_FW, RowDrawFn } from './characters/helpers';
import { registerBodyAndLegs } from './characters/body';
import { registerOutfits } from './characters/outfits';
import { registerHair } from './characters/hair';
import { registerHeldItems } from './characters/heldItems';

export { CHAR_FW, CHAR_FH };

// Hand-crafted 32x44 pixel-art character sprite sheet generator.
// Dedicated sculpted templates for ALL 4 directions:
//   dir 0 = Front (Down)
//   dir 1 = Back (Up)
//   dir 2 = Left profile
//   dir 3 = Right profile (true mirror of Left!)
export function generateCharacterArt(outDir: string): {
  charCanvas: PixelCanvas;
  charMeta: { frameWidth: number; frameHeight: number; dirs: number; steps: number; rows: Record<string, number> };
} {
  const DIRS = 4;
  const FRAMES = 3; // 0:idle, 1:stepL, 2:stepR
  const COLS_PER_ROW = DIRS * FRAMES;

  const rows: { name: string; draw: RowDrawFn }[] = [];
  const addRow = (name: string, draw: RowDrawFn) => rows.push({ name, draw });

  // Exact row registration order preserved for deterministic sprite sheet indices
  registerBodyAndLegs(addRow);
  registerOutfits(addRow);
  registerHair(addRow);
  registerHeldItems(addRow);

  const pc = new PixelCanvas(COLS_PER_ROW * CHAR_FW, rows.length * CHAR_FH);
  const rowIndex: Record<string, number> = {};

  rows.forEach((spec, rIdx) => {
    rowIndex[spec.name] = rIdx;
    const oy = rIdx * CHAR_FH;
    for (let dir = 0; dir < DIRS; dir++) {
      for (let step = 0; step < FRAMES; step++) {
        const ox = (dir * FRAMES + step) * CHAR_FW;
        spec.draw(pc, ox, oy, dir, step);
      }
    }
  });

  const charMeta = { frameWidth: CHAR_FW, frameHeight: CHAR_FH, dirs: DIRS, steps: FRAMES, rows: rowIndex };
  pc.savePng(path.join(outDir, 'characters.png'));
  fs.writeFileSync(path.join(outDir, 'characters.json'), JSON.stringify(charMeta, null, 2));

  return { charCanvas: pc, charMeta };
}
