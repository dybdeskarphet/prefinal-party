import fs from 'node:fs';
import path from 'node:path';
import { ROOM_HEIGHT, ROOM_WIDTH } from '../../src/shared/constants';
import { PixelCanvas } from './pixelCanvas';
import { drawNightPanorama } from './room/panorama';
import { drawVenueFloors } from './room/floors';
import { FurnitureFrame, generateFurnitureSheet } from './room/furniture';

export function generateRoomArt(outDir: string): {
  roomCanvas: PixelCanvas;
  furnitureCanvas: PixelCanvas;
  furnitureFrames: Record<string, FurnitureFrame>;
} {
  const roomCanvas = new PixelCanvas(ROOM_WIDTH, ROOM_HEIGHT);
  drawNightPanorama(roomCanvas);
  drawVenueFloors(roomCanvas);
  roomCanvas.savePng(path.join(outDir, 'room-base.png'));

  const { furnitureCanvas, furnitureFrames } = generateFurnitureSheet();
  furnitureCanvas.savePng(path.join(outDir, 'furniture.png'));
  fs.writeFileSync(path.join(outDir, 'furniture.json'), JSON.stringify({ frames: furnitureFrames }, null, 2));

  return { roomCanvas, furnitureCanvas, furnitureFrames };
}
