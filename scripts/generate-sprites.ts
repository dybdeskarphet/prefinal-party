import fs from 'node:fs';
import path from 'node:path';
import { FURNITURE } from '../src/shared/roomMap';
import { generateCharacterArt } from './sprites/characterArt';
import { generateEmotesArt } from './sprites/emotesArt';
import { PixelCanvas } from './sprites/pixelCanvas';
import { generateRoomArt } from './sprites/roomArt';

const OUT_DIR = path.resolve(import.meta.dir, '../src/assets/generated');
fs.mkdirSync(OUT_DIR, { recursive: true });

const { roomCanvas, furnitureCanvas, furnitureFrames } = generateRoomArt(OUT_DIR);
generateEmotesArt(OUT_DIR);
const { charCanvas, charMeta } = generateCharacterArt(OUT_DIR);

console.log('Generated 4-direction 32x44 14-outfit Character & Neon Lounge sprite sheets in src/assets/generated/');

const previewIdx = process.argv.indexOf('--preview');
if (previewIdx !== -1 && process.argv[previewIdx + 1]) {
  const previewDir = path.resolve(process.argv[previewIdx + 1]);
  fs.mkdirSync(previewDir, { recursive: true });

  const blitChar = (
    target: PixelCanvas,
    c: { body: string; outfit: string; color: string; hair: string; hcol: string; skin: string; legs: string; held?: string },
    dir: number,
    step: number,
    dx: number,
    dy: number,
    scale: number
  ) => {
    const col = dir * charMeta.steps + step;
    const hairTint = c.hair === 'cap' ? c.color : c.hcol;
    const drawLayer = (rowName: string, tint?: string) => {
      const rIdx = charMeta.rows[rowName];
      if (rIdx === undefined) return;
      target.blitFrom(
        charCanvas,
        col * charMeta.frameWidth,
        rIdx * charMeta.frameHeight,
        charMeta.frameWidth,
        charMeta.frameHeight,
        dx,
        dy,
        scale,
        tint
      );
    };
    drawLayer(`hair_${c.hair}_back`, hairTint);
    drawLayer(`skin_${c.body}`, c.skin);
    drawLayer(c.legs);
    drawLayer(`outfit_${c.outfit}_base`, c.color);
    drawLayer(`outfit_${c.outfit}_acc`);
    drawLayer(`face_${c.body}`);
    drawLayer(`hair_${c.hair}_front`, hairTint);
    drawLayer(`acc_${c.hair}`);
    if (c.held) drawLayer(c.held);
  };

  // 1. Full assembled 1280x720 venue preview (verifies EVERY zone & furniture placement!)
  const assembled = new PixelCanvas(roomCanvas.width, roomCanvas.height);
  assembled.blitFrom(roomCanvas, 0, 0, roomCanvas.width, roomCanvas.height, 0, 0, 1);
  const sorted = [...FURNITURE].sort((a, b) => a.colY + a.colH - (b.colY + b.colH));
  for (const f of sorted) {
    const fr = furnitureFrames[f.kind];
    if (!fr) throw new Error(`Missing furniture frame for kind: ${f.kind}`);
    assembled.blitFrom(furnitureCanvas, fr.x, fr.y, fr.w, fr.h, f.x, f.y, 1);
  }
  assembled.savePng(path.join(previewDir, 'venue-1280x720.png'));

  // 2. All 14 Outfits Centered Alignment Showcase (7x2 grid @ 3x)
  const all14 = [
    { body: 'classic', outfit: 'suit', color: '#ff4d8d', hair: 'sidepart', hcol: '#1e1828', skin: '#f5c89b', legs: 'legs_formal' },
    { body: 'classic', outfit: 'tuxedo', color: '#38b6ff', hair: 'short', hcol: '#593420', skin: '#ffe5cc', legs: 'legs_formal' },
    { body: 'classic', outfit: 'vest', color: '#b56cff', hair: 'quiff', hcol: '#1e1828', skin: '#e0a875', legs: 'legs_formal' },
    { body: 'classic', outfit: 'shirt', color: '#2ee6a6', hair: 'sidepart', hcol: '#a64626', skin: '#f5c89b', legs: 'legs_chinos' },
    { body: 'classic', outfit: 'varsity', color: '#ff4d8d', hair: 'cap', hcol: '#ff4d8d', skin: '#ffe5cc', legs: 'legs_jeans' },
    { body: 'classic', outfit: 'leather', color: '#38e8ff', hair: 'buzz', hcol: '#1e1828', skin: '#c48450', legs: 'legs_jeans' },
    { body: 'classic', outfit: 'turtleneck', color: '#ffd166', hair: 'quiff', hcol: '#593420', skin: '#f5c89b', legs: 'legs_chinos' },
    { body: 'classic', outfit: 'hoodie', color: '#6c75ff', hair: 'headphones', hcol: '#1e1828', skin: '#e0a875', legs: 'legs_jeans' },
    { body: 'classic', outfit: 'jacket', color: '#ff7a45', hair: 'poof', hcol: '#1e1828', skin: '#995e36', legs: 'legs_jeans' },
    { body: 'feminine', outfit: 'dress', color: '#ff4d8d', hair: 'long', hcol: '#593420', skin: '#ffe5cc', legs: 'legs_heels' },
    { body: 'feminine', outfit: 'gown', color: '#6c75ff', hair: 'bun', hcol: '#1e1828', skin: '#f5c89b', legs: 'legs_heels' },
    { body: 'feminine', outfit: 'skirt', color: '#ffd166', hair: 'ponytail', hcol: '#a64626', skin: '#ffe5cc', legs: 'legs_boots' },
    { body: 'feminine', outfit: 'crop_jeans', color: '#2ee6a6', hair: 'bob', hcol: '#ff5e95', skin: '#f5c89b', legs: 'legs_jeans' },
    { body: 'feminine', outfit: 'overalls', color: '#ff85c0', hair: 'braids', hcol: '#e8ba50', skin: '#e0a875', legs: 'legs_jeans' },
  ];
  const S = 3;
  const cw = charMeta.frameWidth * S + 8;
  const ch = charMeta.frameHeight * S + 12;
  const allSheet = new PixelCanvas(7 * cw + 16, 2 * ch + 16);
  allSheet.rect(0, 0, allSheet.width, allSheet.height, '#160e26');
  all14.forEach((c, idx) => {
    blitChar(allSheet, c, 0, 0, 8 + (idx % 7) * cw, 8 + Math.floor(idx / 7) * ch, S);
  });
  allSheet.savePng(path.join(previewDir, 'all-14-outfits.png'));
  console.log(`Saved 1280x720 venue & all-14-outfits previews to ${previewDir}`);
}
