import { describe, expect, test } from 'bun:test';
import { HELD_ITEMS } from '../src/shared/items';
import {
  BINARY_TICK_MAGIC,
  decodeBinaryTick,
  encodeBinaryTick,
  type EmoteEvent,
  type InteractEvent,
  type MovedEntry,
} from '../src/shared/protocol';

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.slice().buffer;
}

describe('binary tick protocol', () => {
  test('roundtrips moved entries (including all heldItem values 0..6), emotes, and interacts', () => {
    const moved: MovedEntry[] = HELD_ITEMS.map((_, idx) => ({
      id: 100 + idx,
      x: 123.4 + idx * 10.5,
      y: 456.7 + idx * 5.2,
      dir: idx % 4,
      moving: idx % 2 === 1,
      heldItem: idx,
    }));
    const emotes: EmoteEvent[] = [
      { playerId: 101, emote: 'heart' },
      { playerId: 106, emote: 'sparkle' },
    ];
    const interacts: InteractEvent[] = [
      { fromId: 101, toId: 102, kind: 'highfive' },
      { fromId: 103, toId: 104, kind: 'cheers' },
    ];

    const encoded = encodeBinaryTick(moved, emotes, interacts);
    expect(encoded[0]).toBe(BINARY_TICK_MAGIC);

    const decoded = decodeBinaryTick(toArrayBuffer(encoded));
    expect(decoded).not.toBeNull();
    expect(decoded!.moved.length).toBe(moved.length);
    for (let i = 0; i < moved.length; i++) {
      expect(decoded!.moved[i].id).toBe(moved[i].id);
      expect(decoded!.moved[i].x).toBeCloseTo(moved[i].x, 1);
      expect(decoded!.moved[i].y).toBeCloseTo(moved[i].y, 1);
      expect(decoded!.moved[i].dir).toBe(moved[i].dir);
      expect(decoded!.moved[i].moving).toBe(moved[i].moving);
      expect(decoded!.moved[i].heldItem).toBe(moved[i].heldItem);
    }
    expect(decoded!.emotes).toEqual(emotes);
    expect(decoded!.interacts).toEqual(interacts);
  });

  test('reusable scratch buffer produces clean independent payloads across consecutive calls', () => {
    const first = encodeBinaryTick(
      [{ id: 1, x: 500, y: 300, dir: 2, moving: true, heldItem: 6 }],
      [{ playerId: 1, emote: 'dance' }],
      []
    ).slice();
    const second = encodeBinaryTick(
      [{ id: 2, x: 700, y: 400, dir: 0, moving: false, heldItem: 0 }],
      [],
      []
    ).slice();

    const d1 = decodeBinaryTick(first.buffer)!;
    const d2 = decodeBinaryTick(second.buffer)!;
    expect(d1.moved[0]).toMatchObject({ id: 1, dir: 2, moving: true, heldItem: 6 });
    expect(d1.emotes).toEqual([{ playerId: 1, emote: 'dance' }]);
    expect(d2.moved[0]).toMatchObject({ id: 2, dir: 0, moving: false, heldItem: 0 });
    expect(d2.emotes).toEqual([]);
  });

  test('rejects invalid magic byte or truncated buffers', () => {
    expect(decodeBinaryTick(new Uint8Array([0x00, 0, 0, 0, 0]).buffer)).toBeNull();
    expect(decodeBinaryTick(new Uint8Array([BINARY_TICK_MAGIC, 0]).buffer)).toBeNull();
  });
});
