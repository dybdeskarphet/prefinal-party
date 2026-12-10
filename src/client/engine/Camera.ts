import type { Container } from 'pixi.js';
import { ROOM_HEIGHT, ROOM_WIDTH } from '../../shared/constants';

export interface CullBounds {
  enabled: boolean;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export class Camera {
  private mode: 'full' | 'follow';
  private x = ROOM_WIDTH / 2;
  private y = ROOM_HEIGHT / 2;
  private initialized = false;

  constructor(mode: 'full' | 'follow') {
    this.mode = mode;
  }

  snapTo(x: number, y: number) {
    this.x = x;
    this.y = y;
    this.initialized = true;
  }

  update(
    world: Container,
    vw: number,
    vh: number,
    dt: number,
    target: { rx: number; ry: number } | null
  ): CullBounds {
    if (this.mode === 'full') {
      const scale = Math.min(vw / ROOM_WIDTH, vh / ROOM_HEIGHT);
      const ox = (vw - ROOM_WIDTH * scale) / 2;
      const oy = (vh - ROOM_HEIGHT * scale) / 2;
      world.scale.set(scale);
      world.position.set(Math.round(ox), Math.round(oy));
      return { enabled: false, minX: -Infinity, maxX: Infinity, minY: -Infinity, maxY: Infinity };
    }

    if (target) {
      const camLerp = 1 - Math.exp(-9 * dt);
      if (!this.initialized) {
        this.x = target.rx;
        this.y = target.ry;
        this.initialized = true;
      } else {
        this.x += (target.rx - this.x) * camLerp;
        this.y += (target.ry - this.y) * camLerp;
      }
    }

    const minSide = Math.min(vw, vh);
    const desiredSpan = vw < vh ? 300 : 380;
    const scale = Math.max(vw / ROOM_WIDTH, vh / ROOM_HEIGHT, minSide / desiredSpan);
    const viewW = vw / scale;
    const viewH = vh / scale;
    const halfW = viewW / 2;
    const halfH = viewH / 2;
    const cx = viewW >= ROOM_WIDTH ? ROOM_WIDTH / 2 : Math.max(halfW, Math.min(ROOM_WIDTH - halfW, this.x));
    const cy = viewH >= ROOM_HEIGHT ? ROOM_HEIGHT / 2 : Math.max(halfH, Math.min(ROOM_HEIGHT - halfH, this.y));

    world.scale.set(scale);
    world.position.set(Math.round(vw / 2 - cx * scale), Math.round(vh / 2 - cy * scale));

    return {
      enabled: true,
      minX: cx - halfW - 68,
      maxX: cx + halfW + 68,
      minY: cy - halfH - 68,
      maxY: cy + halfH + 84,
    };
  }
}
