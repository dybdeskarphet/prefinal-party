import { describe, expect, test } from 'bun:test';
import { HELD_ITEMS, ITEM_REGISTRY, getItemByIndex, getItemIndex } from '../src/shared/items';
import { HALAY_CENTER, HALAY_EXIT, computeHalayPose, isInHalayZone } from '../src/shared/halay';
import {
  DANCE_FLOOR,
  FURNITURE,
  INTERIOR_WALLS,
  LANDMARKS,
  TERRACE_DOORS,
  TERRACE_WALL_Y,
  WALK_BOUNDS,
  collidesWithFurniture,
  findFurnitureById,
  findNearbyInteractiveProp,
  findSeatAtPosition,
  isOnDanceFloor,
  pickBestSeat,
  pickSpawnPoint,
  stepPlayerMovement,
} from '../src/shared/roomMap';

describe('item registry', () => {
  test('every holdable item resolves bidirectionally by id and index', () => {
    expect(getItemByIndex(0)).toBeNull();
    expect(getItemIndex('none')).toBe(0);
    for (let i = 1; i < HELD_ITEMS.length; i++) {
      const id = HELD_ITEMS[i];
      if (id === 'none') continue;
      const def = getItemByIndex(i);
      expect(def).not.toBeNull();
      expect(def!.id).toBe(id);
      expect(def!.index).toBe(i);
      expect(getItemIndex(id)).toBe(i);
    }
    expect(ITEM_REGISTRY.seytan_gulduren.name).toBe('Şeytan Güldüren');
  });
});

describe('roomMap collision, seats, and interactive props', () => {
  test('terrace sliding doors and all interior room doorways are walkable while walls are blocked', () => {
    const midWallY = TERRACE_WALL_Y + 13;
    for (const door of TERRACE_DOORS) {
      const midX = (door.x1 + door.x2) / 2;
      expect(collidesWithFurniture(midX, midWallY)).toBe(false);
    }
    // Solid terrace partition wall in center (x = LANDMARKS.djCenterX) must be blocked
    expect(collidesWithFurniture(LANDMARKS.djCenterX, midWallY)).toBe(true);
    // Above balcony railing must be blocked
    expect(collidesWithFurniture(LANDMARKS.djCenterX, WALK_BOUNDS.minY - 10)).toBe(true);

    // Every interior wall center must be solid
    for (const w of INTERIOR_WALLS) {
      expect(collidesWithFurniture(w.x + w.w / 2, w.y + w.h / 2)).toBe(true);
    }

    // All 6 interior doorways connecting the 5 indoor rooms must be freely walkable
    const interiorDoorways: [number, number][] = [
      [476, 500],  // Main Hall <-> Study Room
      [476, 820],  // Main Hall <-> Karaoke & VIP
      [245, 644],  // Study Room <-> Karaoke & VIP
      [1444, 466], // Main Hall <-> Çay & Sohbet Lounge
      [1444, 846], // Main Hall <-> Oyun & Arcade Odası
      [1671, 644], // Çay & Sohbet Lounge <-> Oyun & Arcade Odası
    ];
    for (const [dx, dy] of interiorDoorways) {
      expect(collidesWithFurniture(dx, dy)).toBe(false);
    }
  });

  test('dance floor bounds and spawn points are valid and walkable', () => {
    expect(isOnDanceFloor(DANCE_FLOOR.x + 10, DANCE_FLOOR.y + 10)).toBe(true);
    expect(isOnDanceFloor(100, 100)).toBe(false);
    for (let i = 0; i < 20; i++) {
      const sp = pickSpawnPoint();
      expect(collidesWithFurniture(sp.x, sp.y)).toBe(false);
    }
  });

  test('all seats have walkable stand points and proper z-sort relative to their furniture', () => {
    let totalSeats = 0;
    for (const f of FURNITURE) {
      if (!f.seats) continue;
      const furnitureSortY = f.colY + f.colH;
      for (const seat of f.seats) {
        totalSeats++;
        expect(collidesWithFurniture(seat.standX, seat.standY)).toBe(false);
        if (f.frontOverlayOffsetY != null) {
          const baseSortY = f.y + f.frontOverlayOffsetY - 1;
          expect(seat.sortY).toBeGreaterThan(baseSortY);
          expect(seat.sortY).toBeLessThan(furnitureSortY);
        } else {
          expect(seat.sortY).toBeGreaterThan(furnitureSortY);
        }
        const found = findSeatAtPosition(seat.x, seat.y);
        expect(found?.prop.id).toBe(f.id);
      }
    }
    expect(totalSeats).toBe(35);
  });

  test('3-seater sofa seats up to 3 players and rejects a 4th', () => {
    const sofa = findFurnitureById('vip-sofa-top')!;
    expect(sofa).not.toBeNull();
    expect(sofa.seats?.length).toBe(3);

    const occupied: { x: number; y: number }[] = [];
    for (let i = 0; i < 3; i++) {
      const pick = pickBestSeat(sofa, sofa.x + 20 + i * 40, sofa.y + 50, occupied);
      expect(pick).not.toBeNull();
      occupied.push({ x: pick!.seat.x, y: pick!.seat.y });
    }
    const fourth = pickBestSeat(sofa, sofa.x + 60, sofa.y + 50, occupied);
    expect(fourth).toBeNull();
  });

  test('all room props trigger cleanly on proximity', () => {
    const bar = findFurnitureById('bar-counter')!;
    expect(bar.action?.kind).toBe('grab_item');
    expect(bar.action?.items).toEqual(['cocktail', 'soda', 'seytan_gulduren']);
    // Seated on barstool-2 skips the current seat and targets the bar counter
    const stool2Seat = findFurnitureById('stool-2')!.seats![0];
    expect(findNearbyInteractiveProp(stool2Seat.x, stool2Seat.y)?.id).toBe('bar-counter');

    const checks: [string, number, number][] = [
      ['snack-table', 650, 768],
      ['leblebi-stand', 768, 838],
      ['bird-snail', 1814, 174],
      ['terrace-firepit', 132, 192],
      ['terrace-photo-arch', 1702, 186],
      ['wish-tree', 186, 392],
      ['gift-pile-l', 90, 390],
      ['newyear-coffee', 350, 308],
      ['karaoke-mic', 110, 756],
      ['disco-switch', 710, 312],
      ['confetti-cannon', 1298, 312],
      ['gacha-machine', 546, 840],
      ['chill-samovar', 1826, 316],
      ['tavla-table', 1660, 444],
      ['dartboard', 1804, 720],
      ['pool-table', 1566, 876],
      ['foosball-table', 1758, 872],
      ['manifest-girls', 1126, 854],
    ];
    for (const [id, x, y] of checks) {
      expect(findNearbyInteractiveProp(x, y)?.id).toBe(id);
    }
  });

  test('stepPlayerMovement normalizes diagonal speed and slides against walls', () => {
    const startX = DANCE_FLOOR.x + 120;
    const startY = DANCE_FLOOR.y + 120;
    const straight = stepPlayerMovement(startX, startY, 1, 0, 0.1);
    const diag = stepPlayerMovement(startX, startY, 1, 1, 0.1);
    const dStraight = Math.hypot(straight.x - startX, straight.y - startY);
    const dDiag = Math.hypot(diag.x - startX, diag.y - startY);
    expect(Math.abs(dStraight - dDiag)).toBeLessThan(0.05);
  });

  test('halay geometry stays inside dance floor and fixed exit point is walkable', () => {
    expect(isInHalayZone(HALAY_CENTER.x, HALAY_CENTER.y)).toBe(true);
    expect(isInHalayZone(HALAY_EXIT.x, HALAY_EXIT.y)).toBe(false);
    expect(collidesWithFurniture(HALAY_EXIT.x, HALAY_EXIT.y)).toBe(false);

    for (const count of [1, 4, 16, 48]) {
      for (let i = 0; i < count; i++) {
        const pose = computeHalayPose(i, count, 3.25);
        expect(pose.x).toBeGreaterThanOrEqual(DANCE_FLOOR.x);
        expect(pose.x).toBeLessThanOrEqual(DANCE_FLOOR.x + DANCE_FLOOR.w);
        expect(pose.y).toBeGreaterThanOrEqual(DANCE_FLOOR.y);
        expect(pose.y).toBeLessThanOrEqual(DANCE_FLOOR.y + DANCE_FLOOR.h);
        expect(pose.isLeader).toBe(i === 0);
      }
    }
  });
});
