import { Container, Graphics, Mesh, MeshGeometry, Shader, Sprite, Texture } from 'pixi.js';
import { ROOM_HEIGHT, ROOM_WIDTH } from '../../shared/constants';
import { DANCE_FLOOR } from '../../shared/roomMap';

// Single-Quad (2-triangle) GPU Fragment Shader for the 720-tile LED Dance Floor + 60fps Heart Wave!
// Written in portable GLSL ES 1.00 (WebGL1 + WebGL2 + Safari Metal/ANGLE compatible).
const DANCE_VERT_GL = /* glsl */ `
  precision mediump float;
  attribute vec2 aPosition;
  attribute vec2 aUV;
  varying vec2 vUV;

  uniform mat3 uProjectionMatrix;
  uniform mat3 uWorldTransformMatrix;
  uniform mat3 uTransformMatrix;

  void main() {
    vUV = aUV;
    mat3 mvp = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix;
    gl_Position = vec4((mvp * vec3(aPosition, 1.0)).xy, 0.0, 1.0);
  }
`;

const DANCE_FRAG_GL = /* glsl */ `
  precision mediump float;
  varying vec2 vUV;

  uniform float uBeat;
  uniform float uHeartActive;
  uniform float uWaveProg;
  uniform vec2 uGrid;
  uniform vec2 uSize;

  vec3 paletteColor(float idx) {
    float k = mod(floor(idx), 6.0);
    if (k < 0.5) return vec3(0.298, 0.114, 0.420); // 0x4c1d6b
    if (k < 1.5) return vec3(0.482, 0.173, 0.749); // 0x7b2cbf
    if (k < 2.5) return vec3(0.788, 0.094, 0.431); // 0xc9186e
    if (k < 3.5) return vec3(0.114, 0.306, 0.537); // 0x1d4e89
    if (k < 4.5) return vec3(0.000, 0.545, 0.545); // 0x008b8b
    return vec3(0.416, 0.173, 0.439);              // 0x6a2c70
  }

  void main() {
    vec2 cellPos = vUV * uGrid;
    vec2 cell = floor(cellPos);
    vec2 cellFrac = fract(cellPos);

    // Crisp 1px dark grout seam around each 16x16 LED tile
    if (cellFrac.x < 0.0625 || cellFrac.x > 0.9375 || cellFrac.y < 0.0625 || cellFrac.y > 0.9375) {
      gl_FragColor = vec4(0.0);
      return;
    }

    vec3 col;
    float alpha;

    if (uHeartActive > 0.5) {
      float waveRadius = 0.25 + uWaveProg * 2.15;
      vec2 tileCenterPx = (cell + 0.5) * (uSize / uGrid);
      vec2 dfCenter = uSize * 0.5;
      float nx = (tileCenterPx.x - dfCenter.x) / (118.0 * waveRadius);
      float ny = -(tileCenterPx.y - dfCenter.y) / (108.0 * waveRadius);
      float nx2 = nx * nx;
      float ny2 = ny * ny;
      float base = nx2 + ny2 - 1.0;
      float eq = abs(base * base * base - nx2 * ny2 * ny);
      if (eq < 0.32) {
        col = eq < 0.12 ? vec3(1.0, 0.820, 0.400) : vec3(1.0, 0.302, 0.553);
        alpha = (1.0 - uWaveProg * 0.55) * 0.88;
      } else {
        col = paletteColor(cell.x + cell.y + uBeat);
        alpha = 0.36;
      }
    } else {
      float mode = mod(floor(uBeat / 12.0), 2.0);
      float waveVal = mode < 0.5
        ? (cell.x + cell.y + uBeat)
        : (floor(length(cell - uGrid * 0.5)) + uBeat);
      float pulse = mod(cell.x * 3.0 + cell.y * 5.0 + uBeat, 13.0);
      if (pulse < 0.5) {
        col = vec3(1.0, 0.820, 0.400); // 0xffd166
        alpha = 0.54;
      } else {
        col = paletteColor(waveVal);
        alpha = 0.42;
      }
    }

    // Premultiplied alpha output matching PixiJS WebGL blend pipeline
    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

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

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
}

const PARTICLE_POOL_SIZE = 180;
const HEART_COLORS = [0xff4d8d, 0xff85c0, 0xffd166, 0xffffff, 0x38e8ff] as const;
const ENLIGHTEN_COLORS = [0xfff9db, 0xffd166, 0x38e8ff, 0xffffff, 0xffe382] as const;
const BEAM_COLORS = [0x38e8ff, 0xff4d8d, 0x2ee6a6, 0xb56cff] as const;
const EQ_COLORS = [0xff4d8d, 0xff7a45, 0xffd166, 0x2ee6a6, 0x38e8ff, 0xb56cff] as const;
const SNAIL_COLORS = [0xff4d8d, 0x38e8ff, 0xffd166, 0x2ee6a6, 0xb56cff] as const;
const BULB_COLORS = [0xffd166, 0xff4d8d, 0x38e8ff, 0x2ee6a6, 0xffe382] as const;

function createGlowTexture(size = 64): Texture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 2, half, half, half);
  grad.addColorStop(0, 'rgba(255,255,255,0.92)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.34)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return Texture.from(c);
}

// Parametric heart curve centered at (0,0), roughly [-16..16] x [-17..13]
function heartPoint(angle: number): [number, number] {
  const s = Math.sin(angle);
  const x = 16 * s * s * s;
  const y = -(13 * Math.cos(angle) - 5 * Math.cos(2 * angle) - 2 * Math.cos(3 * angle) - Math.cos(4 * angle));
  return [x, y];
}

export class LightingFX {
  readonly floorLayer = new Container();
  readonly overlayLayer = new Container();
  readonly particleLayer = new Container();

  private danceShader: Shader | null = null;
  private heartWaveGfx = new Graphics();
  private djEqGfx = new Graphics();
  private laserGfx = new Graphics();
  private vistaGfx = new Graphics();
  private fairyGfx = new Graphics();
  private flashGfx = new Graphics();
  private spotlights: Sprite[] = [];
  private ambientGlows: { sp: Sprite; baseAlpha: number; freq: number; phase: number }[] = [];
  private glowTex: Texture;

  // Zero-GC pre-allocated Sprite particle pool (1 batched WebGL draw call!)
  private particlePool: SparkParticle[] = [];
  private particleCursor = 0;
  private shootingStars: ShootingStar[] = [];

  private nextLaserAt = 0;
  private nextEqAt = 0;
  private nextVistaAt = 0;
  private nextFairyAt = 0;
  private heartWaveWasActive = false;

  private beatBoostUntil = 0;
  private heartWaveStart = -999;
  private readonly heartWaveDur = 2.6;
  private flashAlpha = 0;

  constructor() {
    this.glowTex = createGlowTexture(64);

    // Pre-allocate pooled pixel particles using shared Texture.WHITE
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const sp = new Sprite(Texture.WHITE);
      sp.anchor.set(0.5);
      sp.visible = false;
      this.particleLayer.addChild(sp);
      this.particlePool.push({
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

    // Single-quad GPU GLSL Shader for the 720-tile LED dance floor (2 triangles, 0% CPU!)
    try {
      const danceGeo = new MeshGeometry({
        positions: new Float32Array([
          0, 0,
          DANCE_FLOOR.w, 0,
          DANCE_FLOOR.w, DANCE_FLOOR.h,
          0, DANCE_FLOOR.h,
        ]),
        uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
        indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
      });
      this.danceShader = Shader.from({
        gl: { vertex: DANCE_VERT_GL, fragment: DANCE_FRAG_GL },
        resources: {
          danceUniforms: {
            uBeat: { value: 0, type: 'f32' },
            uHeartActive: { value: 0, type: 'f32' },
            uWaveProg: { value: 0, type: 'f32' },
            uGrid: { value: new Float32Array([DANCE_FLOOR.w / 16, DANCE_FLOOR.h / 16]), type: 'vec2<f32>' },
            uSize: { value: new Float32Array([DANCE_FLOOR.w, DANCE_FLOOR.h]), type: 'vec2<f32>' },
          },
        },
      });
      const danceMesh = new Mesh({ geometry: danceGeo, shader: this.danceShader });
      danceMesh.position.set(DANCE_FLOOR.x, DANCE_FLOOR.y);
      this.floorLayer.addChild(danceMesh);
    } catch {
      const fallback = new Sprite(Texture.WHITE);
      fallback.position.set(DANCE_FLOOR.x, DANCE_FLOOR.y);
      fallback.width = DANCE_FLOOR.w;
      fallback.height = DANCE_FLOOR.h;
      fallback.tint = 0x4c1d6b;
      fallback.alpha = 0.35;
      this.floorLayer.addChild(fallback);
    }

    const spotColors = [0xff4d8d, 0x38e8ff, 0xb56cff, 0xffd166, 0x2ee6a6];
    for (let i = 0; i < 5; i++) {
      const sp = new Sprite(this.glowTex);
      sp.anchor.set(0.5);
      sp.tint = spotColors[i];
      sp.blendMode = 'add';
      sp.alpha = 0.2;
      sp.width = 132;
      sp.height = 132;
      this.floorLayer.addChild(sp);
      this.spotlights.push(sp);
    }

    // Calibrated additive neon & candle halos across the 1440x832 City Terrace + Club
    const glowDefs: [number, number, number, number, number, number][] = [
      [636, 40, 148, 0xffd166, 0.25, 1.5],     // Çorum Saat Kulesi warm uplight
      [914, 52, 240, 0xff4d8d, 0.14, 1.9],     // Illuminated Suspension Bridge glow
      [297, 148, 86, 0xffd166, 0.24, 3.4],     // Terrace table 1 candle
      [577, 144, 92, 0xffd166, 0.25, 3.1],     // Terrace table 2 candle
      [863, 144, 92, 0xffd166, 0.25, 3.3],     // Terrace table 3 candle
      [1105, 148, 86, 0xffd166, 0.24, 3.6],    // Terrace table 4 candle
      [720, 214, 360, 0xff4d8d, 0.16, 2.0],    // PREFİNAL PARTİSİ neon sign
      [720, 272, 260, 0x38e8ff, 0.17, 4.2],    // Centerpiece DJ Stage
      [116, 280, 150, 0x38e8ff, 0.19, 1.8],    // Photo Booth ring light
      [389, 282, 130, 0xff4d8d, 0.18, 3.0],    // Jukebox
      [58, 398, 160, 0xff4d8d, 0.22, 2.2],     // VIP neon floor lamp
      [1308, 360, 240, 0xff4d8d, 0.17, 1.6],   // Neon Cocktail Bar
      [1298, 502, 98, 0xffd166, 0.16, 2.2],    // Çorum Leblebi copper bowl glow
      [1376, 618, 160, 0xff4d8d, 0.22, 2.5],   // Arcade neon floor lamp
      [1220, 618, 220, 0x38e8ff, 0.14, 2.8],   // Arcade cabinets CRT glow
    ];

    glowDefs.forEach(([x, y, size, color, baseAlpha, freq], idx) => {
      const sp = new Sprite(this.glowTex);
      sp.anchor.set(0.5);
      sp.position.set(x, y);
      sp.tint = color;
      sp.blendMode = 'add';
      sp.width = size;
      sp.height = size * 0.85;
      sp.alpha = baseAlpha;
      this.overlayLayer.addChild(sp);
      this.ambientGlows.push({ sp, baseAlpha, freq, phase: idx * 1.1 });
    });

    this.overlayLayer.addChild(this.vistaGfx);
    this.overlayLayer.addChild(this.laserGfx);
    this.overlayLayer.addChild(this.djEqGfx);
    this.overlayLayer.addChild(this.heartWaveGfx);
    this.overlayLayer.addChild(this.fairyGfx);
    this.overlayLayer.addChild(this.flashGfx);
  }

  private allocParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    gravity: number,
    life: number,
    color: number,
    size: number
  ) {
    for (let n = 0; n < PARTICLE_POOL_SIZE; n++) {
      const idx = (this.particleCursor + n) % PARTICLE_POOL_SIZE;
      const p = this.particlePool[idx];
      if (!p.active) {
        this.particleCursor = (idx + 1) % PARTICLE_POOL_SIZE;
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

  // Global Beat Drop: Expanding Heart Shockwave from exact center of Dance Floor!
  triggerBeatDrop(nowSec: number) {
    this.beatBoostUntil = nowSec + 3.2;
    this.heartWaveStart = nowSec;

    const cx = DANCE_FLOOR.x + DANCE_FLOOR.w / 2;
    const cy = DANCE_FLOOR.y + DANCE_FLOOR.h / 2;

    // 36 glowing pooled pixel particles bursting outward in a crisp HEART silhouette!
    for (let i = 0; i < 36; i++) {
      const ang = (i / 36) * Math.PI * 2;
      const [hx, hy] = heartPoint(ang);
      this.allocParticle(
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

  spawnShootingStar() {
    this.shootingStars.push({
      x: 160 + Math.random() * 940,
      y: 6 + Math.random() * 18,
      vx: 165 + Math.random() * 70,
      vy: 34 + Math.random() * 18,
      age: 0,
      life: 0.75,
    });
  }

  triggerCameraFlash(x: number, y: number) {
    this.flashAlpha = 0.72;
    this.spawnBurst(x, y - 18, [0xffffff, 0x38e8ff, 0xff85c0, 0xffd166], 18);
  }

  spawnEnlightenment(x: number, y: number) {
    for (let i = 0; i < 24; i++) {
      const spreadX = (Math.random() - 0.5) * 34;
      this.allocParticle(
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

  spawnBurst(x: number, y: number, colors: readonly number[] = [0xffd166, 0xff4d8d, 0x38e8ff, 0x2ee6a6], count = 10) {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.55;
      const spd = 26 + Math.random() * 48;
      this.allocParticle(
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

  update(t: number, dt: number) {
    const boosted = t < this.beatBoostUntil;
    const heartAge = t - this.heartWaveStart;
    const heartActive = heartAge >= 0 && heartAge < this.heartWaveDur;
    const beat = Math.floor(t * (boosted ? 6.0 : 2.3));

    const dfCx = DANCE_FLOOR.x + DANCE_FLOOR.w / 2;
    const dfCy = DANCE_FLOOR.y + DANCE_FLOOR.h / 2;

    // 1. LED Dance Floor — 100% GPU GLSL Shader (just 3 float uniform updates, 60fps silky smooth!)
    if (this.danceShader) {
      const danceU = this.danceShader.resources.danceUniforms.uniforms;
      danceU.uBeat = beat;
      danceU.uHeartActive = heartActive ? 1.0 : 0.0;
      danceU.uWaveProg = heartActive ? heartAge / this.heartWaveDur : 0.0;
    }

    // 2. Expanding Heart Shockwave Rings (only cleared/drawn while active, plus 1 clean clear on end)
    if (heartActive) {
      const hwg = this.heartWaveGfx;
      hwg.clear();
      const p = heartAge / this.heartWaveDur;
      const rings = [
        { delay: 0, color: 0xff4d8d, width: 4 },
        { delay: 0.14, color: 0xffd166, width: 3 },
        { delay: 0.28, color: 0xff85c0, width: 2 },
      ];
      for (const ring of rings) {
        const rp = (p - ring.delay) / (1 - ring.delay);
        if (rp <= 0 || rp >= 1) continue;
        const ease = 1 - Math.pow(1 - rp, 2.2);
        const scale = 0.8 + ease * 15.5;
        const alpha = (1 - rp) * 0.92;
        const steps = 40;
        for (let i = 0; i <= steps; i++) {
          const [hx, hy] = heartPoint((i / steps) * Math.PI * 2);
          const px = dfCx + hx * scale;
          const py = dfCy + hy * scale;
          if (i === 0) hwg.moveTo(px, py);
          else hwg.lineTo(px, py);
        }
        hwg.closePath().stroke({ color: ring.color, width: ring.width, alpha });
      }
    } else if (this.heartWaveWasActive) {
      this.heartWaveGfx.clear();
    }
    this.heartWaveWasActive = heartActive;

    // 3. Sweeping disco spotlights across huge dance floor (cheap sprite transforms)
    for (let i = 0; i < this.spotlights.length; i++) {
      const sp = this.spotlights[i];
      sp.x = DANCE_FLOOR.x + DANCE_FLOOR.w * (0.14 + i * 0.18) + Math.sin(t * (1.1 + i * 0.25) + i * 1.5) * 62;
      sp.y = DANCE_FLOOR.y + DANCE_FLOOR.h * 0.5 + Math.cos(t * (1.3 + i * 0.2) + i) * 82;
      sp.alpha = boosted ? 0.36 : 0.19;
    }

    // 4. Sweeping DJ Stage Laser Beams (throttled to 30 Hz)
    if (t >= this.nextLaserAt) {
      this.nextLaserAt = t + 0.033;
      const lg = this.laserGfx;
      lg.clear();
      const djX = 720;
      const djY = 268;
      const beamAlpha = boosted ? 0.24 : 0.085;
      for (let i = 0; i < 4; i++) {
        const baseSpan = (i - 1.5) * 136;
        const sweep = Math.sin(t * (boosted ? 4.2 : 1.15) + i * 1.6) * 90;
        const tx = djX + baseSpan + sweep;
        const ty = DANCE_FLOOR.y + DANCE_FLOOR.h * 0.86;
        lg.moveTo(djX + (i - 1.5) * 30, djY)
          .lineTo(tx - 14, ty)
          .lineTo(tx + 14, ty)
          .closePath()
          .fill({ color: BEAM_COLORS[i], alpha: beamAlpha });
      }
    }

    // 5. Wide DJ booth live EQ wall (throttled to 20 Hz)
    if (t >= this.nextEqAt) {
      this.nextEqAt = t + 0.05;
      const eq = this.djEqGfx;
      eq.clear();
      for (let i = 0; i < 26; i++) {
        const lvl = 3 + Math.floor((Math.sin(t * (boosted ? 18 : 9.2) + i * 0.6) * 0.5 + 0.5) * 18);
        eq.rect(612 + i * 8.4, 290 - lvl, 6, lvl).fill(EQ_COLORS[i % EQ_COLORS.length]);
      }
    }

    // 6. Rich City Night Panorama Live FX (20 Hz idle, 30 Hz during shooting star)
    if (Math.random() < dt * 0.08 && this.shootingStars.length < 2) {
      this.spawnShootingStar();
    }
    for (let i = this.shootingStars.length - 1; i >= 0; i--) {
      const s = this.shootingStars[i];
      s.age += dt;
      if (s.age >= s.life) {
        this.shootingStars.splice(i, 1);
      } else {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
      }
    }

    if (t >= this.nextVistaAt) {
      this.nextVistaAt = t + (this.shootingStars.length > 0 ? 0.033 : 0.055);
      const vg = this.vistaGfx;
      vg.clear();

      // Subtle warm shimmer on Çorum Saat Kulesi clock face & finial beacon
      const clockPulse = 0.22 + 0.14 * Math.sin(t * 2.2);
      vg.circle(636, 20, 7).fill({ color: 0xfff6cc, alpha: clockPulse });
      vg.rect(635, 1, 3, 3).fill({ color: 0xff4d8d, alpha: 0.45 + 0.45 * Math.sin(t * 4.0) });

      // Twinkling metropolitan skyline windows
      for (let i = 0; i < 22; i++) {
        const wx = 26 + i * 64 + ((i * 19) % 22);
        if (wx > 565 && wx < 1120) continue;
        const wy = 48 + ((i * 7) % 24);
        const col = i % 5 === 0 ? 0x38e8ff : i % 7 === 0 ? 0xff85c0 : 0xffd166;
        const alpha = 0.25 + 0.55 * (Math.sin(t * 2.4 + i * 1.7) * 0.5 + 0.5);
        vg.rect(wx, wy, 2, 2).fill({ color: col, alpha });
      }

      // Shimmering bay water reflections under Saat Kulesi, Bridge & Moon
      for (let i = 0; i < 28; i++) {
        const wx = 30 + i * 50 + Math.sin(t * 1.6 + i * 1.9) * 5;
        const wy = 86 + (i % 4) * 4;
        const col =
          wx > 1210 && wx < 1280
            ? 0xffe382
            : wx > 712 && wx < 1116
              ? 0xff85c0
              : wx > 605 && wx < 668
                ? 0xffd166
                : 0x38e8ff;
        const alpha = 0.25 + 0.35 * (Math.sin(t * 3 + i * 2.1) * 0.5 + 0.5);
        vg.rect(Math.round(wx), wy, 8, 1.5).fill({ color: col, alpha });
      }

      // Animated RAINBOW DISCO-BALL shimmer on the Terrace Corner Snail (x=1395, y=180)
      const sIdx = Math.floor(t * 6.5);
      const sColA = SNAIL_COLORS[sIdx % SNAIL_COLORS.length];
      const sColB = SNAIL_COLORS[(sIdx + 2) % SNAIL_COLORS.length];
      vg.circle(1395, 181, 9 + Math.sin(t * 7) * 1.5).fill({ color: sColA, alpha: 0.26 });
      vg.rect(1386, 178, 2, 2).fill({ color: sColA, alpha: 0.9 });
      vg.rect(1389, 179, 2, 2).fill({ color: sColB, alpha: 0.9 });
      for (let k = 0; k < 4; k++) {
        const ang = t * 3.8 + (k * Math.PI) / 2;
        const sx = 1395 + Math.cos(ang) * 8;
        const sy = 180 + Math.sin(ang) * 5;
        vg.rect(Math.round(sx), Math.round(sy), 2, 2).fill({
          color: SNAIL_COLORS[(sIdx + k) % SNAIL_COLORS.length],
          alpha: 0.85,
        });
      }

      for (let i = 0; i < this.shootingStars.length; i++) {
        const s = this.shootingStars[i];
        const a = 1 - s.age / s.life;
        vg.moveTo(s.x, s.y)
          .lineTo(s.x - s.vx * 0.12, s.y - s.vy * 0.12)
          .stroke({ color: 0xfff6cc, width: 2, alpha: a });
        vg.rect(s.x - 1, s.y - 1, 3, 3).fill({ color: 0xffffff, alpha: a });
      }
    }

    // 7. Breathing ambient halos (cheap sprite alpha updates)
    for (let i = 0; i < this.ambientGlows.length; i++) {
      const g = this.ambientGlows[i];
      g.sp.alpha = g.baseAlpha + Math.sin(t * g.freq + g.phase) * 0.035 + (boosted ? 0.05 : 0);
    }

    // 8. Warm twinkling fairy string lights along terrace railing (throttled to 12 Hz)
    if (t >= this.nextFairyAt) {
      this.nextFairyAt = t + 0.083;
      const fl = this.fairyGfx;
      fl.clear();
      for (let i = 0, lx = 28; lx < ROOM_WIDTH - 28; i++, lx += 36) {
        const droop = Math.round(Math.sin(((lx % 144) / 144) * Math.PI) * 5);
        const glow = 0.5 + 0.5 * Math.sin(t * 3.0 + i * 1.15);
        const col = BULB_COLORS[i % BULB_COLORS.length];
        fl.rect(lx - 2, 107 + droop, 6, 6).fill({ color: col, alpha: glow * 0.25 });
        fl.rect(lx, 109 + droop, 2, 2).fill({ color: col, alpha: 0.8 + glow * 0.2 });
      }
    }

    // 9. Camera flash fade
    if (this.flashAlpha > 0.01) {
      this.flashGfx.clear();
      this.flashGfx.rect(0, 0, ROOM_WIDTH, ROOM_HEIGHT).fill({ color: 0xffffff, alpha: this.flashAlpha });
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.5);
      if (this.flashAlpha <= 0.01) this.flashGfx.clear();
    }

    // 10. Update pooled Sprite particles (zero GC allocations!)
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const p = this.particlePool[i];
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
