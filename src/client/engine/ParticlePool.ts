import { Container, Sprite, Texture } from 'pixi.js';

interface SparkParticle {
  sp: Sprite;
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  age: number;
  life: number;
}

const HEART_COLORS = [0xff4d8d, 0xff85c0, 0xffd166, 0xffffff, 0x38e8ff] as const;
const ENLIGHTEN_COLORS = [0xfff9db, 0xffd166, 0x38e8ff, 0xffffff, 0xffe382] as const;

// Parametric heart curve centered at (0,0), roughly [-16..16] x [-17..13]
export function heartPoint(angle: number): [number, number] {
  const s = Math.sin(angle);
  const x = 16 * s * s * s;
  const y = -(13 * Math.cos(angle) - 5 * Math.cos(2 * angle) - 2 * Math.cos(3 * angle) - Math.cos(4 * angle));
  return [x, y];
}

/**
 * Zero-GC pre-allocated Sprite particle pool using shared Texture.WHITE (1 batched WebGL draw call).
 */
export class ParticlePool {
  readonly layer = new Container();
  private pool: SparkParticle[] = [];
  private cursor = 0;

  constructor(size = 180) {
    for (let i = 0; i < size; i++) {
      const sp = new Sprite(Texture.WHITE);
      sp.anchor.set(0.5);
      sp.visible = false;
      this.layer.addChild(sp);
      this.pool.push({
        sp,
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        gravity: 0,
        age: 0,
        life: 0,
      });
    }
  }

  spawn(
    x: number,
    y: number,
    vx: number,
    vy: number,
    gravity: number,
    life: number,
    color: number,
    size: number
  ) {
    const len = this.pool.length;
    for (let n = 0; n < len; n++) {
      const idx = (this.cursor + n) % len;
      const p = this.pool[idx];
      if (!p.active) {
        this.cursor = (idx + 1) % len;
        p.active = true;
        p.x = x;
        p.y = y;
        p.vx = vx;
        p.vy = vy;
        p.gravity = gravity;
        p.age = 0;
        p.life = life;
        p.sp.tint = color;
        p.sp.width = size;
        p.sp.height = size;
        p.sp.alpha = 1;
        p.sp.position.set(x, y);
        p.sp.visible = true;
        return;
      }
    }
  }

  spawnBurst(x: number, y: number, colors: readonly number[] = [0xffd166, 0xff4d8d, 0x38e8ff, 0x2ee6a6], count = 10) {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.55;
      const spd = 26 + Math.random() * 48;
      this.spawn(
        x,
        y,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd - 24,
        58,
        0.55 + Math.random() * 0.4,
        colors[i % colors.length],
        3
      );
    }
  }

  spawnHeartBurst(cx: number, cy: number) {
    for (let i = 0; i < 36; i++) {
      const ang = (i / 36) * Math.PI * 2;
      const [hx, hy] = heartPoint(ang);
      this.spawn(
        cx + hx * 0.8,
        cy + hy * 0.8,
        hx * 7.5,
        hy * 7.5,
        0,
        1.55 + (i % 3) * 0.18,
        HEART_COLORS[i % HEART_COLORS.length],
        4
      );
    }
  }

  spawnEnlightenment(x: number, y: number) {
    for (let i = 0; i < 24; i++) {
      const spreadX = (Math.random() - 0.5) * 34;
      this.spawn(
        x + spreadX,
        y - Math.random() * 14,
        (Math.random() - 0.5) * 16,
        -(32 + Math.random() * 46),
        -8,
        0.9 + Math.random() * 0.7,
        ENLIGHTEN_COLORS[i % ENLIGHTEN_COLORS.length],
        3
      );
    }
  }

  update(dt: number) {
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        p.sp.visible = false;
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.sp.position.set(p.x, p.y);
      p.sp.alpha = 1 - p.age / p.life;
    }
  }
}
