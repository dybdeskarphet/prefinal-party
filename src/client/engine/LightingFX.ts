import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { ROOM_HEIGHT, ROOM_WIDTH } from '../../shared/constants';
import { HALAY_CENTER } from '../../shared/halay';
import { DANCE_FLOOR, FURNITURE, LANDMARKS } from '../../shared/roomMap';
import { DanceFloorShader } from './DanceFloorShader';
import { ParticlePool, heartPoint } from './ParticlePool';

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
}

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

export class LightingFX {
  readonly floorLayer = new Container();
  readonly overlayLayer = new Container();
  readonly particleLayer: Container;

  private danceFloor: DanceFloorShader;
  private particles: ParticlePool;
  private heartWaveGfx = new Graphics();
  private djEqGfx = new Graphics();
  private laserGfx = new Graphics();
  private vistaGfx = new Graphics();
  private fairyGfx = new Graphics();
  private wishTreeGfx = new Graphics();
  private halayFloorGfx = new Graphics();
  private halayLinkGfx = new Graphics();
  private stageFxGfx = new Graphics();
  private flashGfx = new Graphics();
  private wishCount = 0;
  private halayWasActive = false;
  private spotlights: Sprite[] = [];
  private ambientGlows: { sp: Sprite; baseAlpha: number; freq: number; phase: number }[] = [];
  private glowTex: Texture;
  private shootingStars: ShootingStar[] = [];

  private nextLaserAt = 0;
  private nextEqAt = 0;
  private nextVistaAt = 0;
  private nextFairyAt = 0;
  private heartWaveWasActive = false;
  private stageFxWasActive = false;

  private beatBoostUntil = 0;
  private heartWaveStart = -999;
  private readonly heartWaveDur = 2.6;
  private flashAlpha = 0;
  private karaokeSpot: { x: number; y: number; until: number } | null = null;
  private photoFrame: { x: number; y: number; until: number } | null = null;
  private manifestSnapFx: { x: number; y: number; start: number; until: number } | null = null;

  constructor() {
    this.glowTex = createGlowTexture(64);
    this.particles = new ParticlePool(260);
    this.particleLayer = this.particles.layer;
    this.danceFloor = new DanceFloorShader(this.floorLayer);
    this.floorLayer.addChild(this.halayFloorGfx);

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

    // Derive ambient halos directly from LANDMARKS + FURNITURE.glow (zero duplicated coordinates!)
    const glowDefs: [number, number, number, number, number, number][] = [
      [LANDMARKS.saatKulesiX, 40, 148, 0xffd166, 0.25, 1.5],
      [(LANDMARKS.bridgeStartX + LANDMARKS.bridgeEndX) / 2, 52, 240, 0xff4d8d, 0.14, 1.9],
      [ROOM_WIDTH / 2, LANDMARKS.neonSignY, 360, 0xff4d8d, 0.16, 2.0],
    ];
    for (const f of FURNITURE) {
      if (!f.glow) continue;
      glowDefs.push([
        f.x + f.w / 2,
        f.y + f.h / 2 + (f.glow.offsetY ?? 0),
        f.glow.size,
        f.glow.color,
        f.glow.alpha,
        f.glow.freq,
      ]);
    }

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
    this.overlayLayer.addChild(this.wishTreeGfx);
    this.overlayLayer.addChild(this.halayLinkGfx);
    this.overlayLayer.addChild(this.stageFxGfx);
    this.overlayLayer.addChild(this.flashGfx);
  }

  setWishCount(count: number) {
    this.wishCount = Math.max(0, Math.min(10, count | 0));
    this.redrawWishPapers();
  }

  private redrawWishPapers() {
    const g = this.wishTreeGfx;
    g.clear();
    if (this.wishCount <= 0) return;
    // Branch slots on wish-tree (x=140, y=266, w=92, h=112)
    const slots: [number, number, number][] = [
      [182, 294, 0xfff6cc],
      [170, 308, 0xff85c0],
      [196, 310, 0x38e8ff],
      [162, 324, 0xffd166],
      [184, 326, 0x9effdb],
      [206, 324, 0xfff6cc],
      [158, 342, 0x38e8ff],
      [176, 344, 0xff85c0],
      [194, 342, 0xffd166],
      [212, 340, 0x9effdb],
    ];
    for (let i = 0; i < this.wishCount && i < slots.length; i++) {
      const [px, py, col] = slots[i];
      g.rect(px, py - 2, 1, 2).fill({ color: 0xffd166, alpha: 0.9 });
      g.rect(px - 2, py, 5, 6).fill({ color: 0x0a0614, alpha: 0.85 });
      g.rect(px - 1, py + 1, 3, 4).fill({ color: col, alpha: 0.96 });
    }
  }

  setDiscoTheme(theme: number) {
    this.danceFloor.setTheme(theme);
  }

  triggerBeatDrop(nowSec: number) {
    this.beatBoostUntil = nowSec + 3.2;
    this.heartWaveStart = nowSec;
    this.particles.spawnHeartBurst(DANCE_FLOOR.x + DANCE_FLOOR.w / 2, DANCE_FLOOR.y + DANCE_FLOOR.h / 2);
  }

  triggerConfetti(x: number, y: number) {
    const colors = [0xff4d8d, 0x38e8ff, 0xffd166, 0x2ee6a6, 0xb56cff, 0xff7a45];
    this.particles.spawnBurst(x, y - 16, colors, 28);
    this.particles.spawnBurst(
      DANCE_FLOOR.x + DANCE_FLOOR.w * 0.5,
      DANCE_FLOOR.y + DANCE_FLOOR.h * 0.35,
      colors,
      34
    );
  }

  triggerKaraokeSpotlight(x: number, y: number, nowSec: number) {
    this.karaokeSpot = { x, y, until: nowSec + 4.4 };
    this.particles.spawnBurst(x, y - 24, [0xffd166, 0xff4d8d, 0x38e8ff, 0xffffff], 18);
  }

  triggerManifestSnap(x: number, y: number, nowSec: number) {
    this.manifestSnapFx = { x, y, start: nowSec, until: nowSec + 3.4 };
    this.particles.spawnBurst(x, y - 12, [0xff4d8d, 0xffd166, 0xffffff, 0xb56cff, 0x38e8ff], 32);
    this.particles.spawnBurst(x - 36, y - 4, [0xff4d8d, 0xffd166, 0xffffff], 14);
    this.particles.spawnBurst(x + 36, y - 4, [0x38e8ff, 0xffd166, 0xffffff], 14);
  }

  spawnShootingStar() {
    this.shootingStars.push({
      x: 160 + Math.random() * (ROOM_WIDTH - 480),
      y: 6 + Math.random() * 18,
      vx: 165 + Math.random() * 70,
      vy: 34 + Math.random() * 18,
      age: 0,
      life: 0.75,
    });
  }

  triggerCameraFlash(x: number, y: number, nowSec?: number) {
    this.flashAlpha = 0.62;
    this.particles.spawnBurst(x, y - 18, [0xffffff, 0x38e8ff, 0xff85c0, 0xffd166], 18);
    if (nowSec !== undefined) {
      this.photoFrame = { x, y, until: nowSec + 2.4 };
    }
  }

  spawnEnlightenment(x: number, y: number) {
    this.particles.spawnEnlightenment(x, y);
  }

  spawnBurst(x: number, y: number, colors?: readonly number[], count = 10) {
    this.particles.spawnBurst(x, y, colors, count);
  }

  updateHalayVisuals(t: number, positions: readonly { x: number; y: number }[], rx: number, ry: number) {
    const active = positions.length > 0;
    if (!active) {
      if (this.halayWasActive) {
        this.halayFloorGfx.clear();
        this.halayLinkGfx.clear();
        this.halayWasActive = false;
      }
      return;
    }
    this.halayWasActive = true;
    const pulse = 0.65 + 0.35 * Math.sin(t * 5.2);

    // Glowing golden-pink track ring on the dance floor
    const fg = this.halayFloorGfx;
    fg.clear();
    fg.ellipse(HALAY_CENTER.x, HALAY_CENTER.y, rx, ry)
      .stroke({ color: 0xffd166, width: 2.5, alpha: 0.42 + 0.25 * pulse })
      .ellipse(HALAY_CENTER.x, HALAY_CENTER.y, rx + 7, ry + 4)
      .stroke({ color: 0xff4d8d, width: 1.5, alpha: 0.22 + 0.18 * pulse });

    // Glowing shoulder/hand-link chain between adjacent dancers in the halay
    const lg = this.halayLinkGfx;
    lg.clear();
    if (positions.length >= 2) {
      const shoulderY = -17;
      for (let i = 0; i < positions.length - 1; i++) {
        const a = positions[i];
        const b = positions[i + 1];
        if (Math.hypot(b.x - a.x, b.y - a.y) > 72) continue;
        lg.moveTo(a.x, a.y + shoulderY)
          .lineTo(b.x, b.y + shoulderY)
          .stroke({ color: i === 0 ? 0xffd166 : 0xff85c0, width: 2.2, alpha: 0.52 });
      }
      // Close the loop visually when the halay chain wraps all the way around
      if (positions.length >= 6) {
        const first = positions[0];
        const last = positions[positions.length - 1];
        if (Math.hypot(first.x - last.x, first.y - last.y) <= 48) {
          lg.moveTo(last.x, last.y + shoulderY)
            .lineTo(first.x, first.y + shoulderY)
            .stroke({ color: 0xffd166, width: 2.2, alpha: 0.48 });
        }
      }
    }
  }

  update(t: number, dt: number) {
    const boosted = t < this.beatBoostUntil;
    const heartAge = t - this.heartWaveStart;
    const heartActive = heartAge >= 0 && heartAge < this.heartWaveDur;
    const beat = Math.floor(t * (boosted ? 6.0 : 2.3));
    const dfCx = DANCE_FLOOR.x + DANCE_FLOOR.w / 2;
    const dfCy = DANCE_FLOOR.y + DANCE_FLOOR.h / 2;

    // 1. GPU GLSL LED Dance Floor (0% CPU!)
    this.danceFloor.update(beat, heartActive, heartActive ? heartAge / this.heartWaveDur : 0);

    // 2. Expanding Heart Shockwave Rings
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

    // 3. Sweeping disco spotlights
    for (let i = 0; i < this.spotlights.length; i++) {
      const sp = this.spotlights[i];
      sp.x = DANCE_FLOOR.x + DANCE_FLOOR.w * (0.14 + i * 0.18) + Math.sin(t * (1.1 + i * 0.25) + i * 1.5) * 62;
      sp.y = DANCE_FLOOR.y + DANCE_FLOOR.h * 0.5 + Math.cos(t * (1.3 + i * 0.2) + i) * 82;
      sp.alpha = boosted ? 0.36 : 0.19;
    }

    // 4. DJ Stage Lasers (30 Hz)
    if (t >= this.nextLaserAt) {
      this.nextLaserAt = t + 0.033;
      const lg = this.laserGfx;
      lg.clear();
      const djX = LANDMARKS.djCenterX;
      const djY = LANDMARKS.djLaserOriginY;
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

    // 5. DJ Booth Live EQ Wall (20 Hz)
    if (t >= this.nextEqAt) {
      this.nextEqAt = t + 0.05;
      const eq = this.djEqGfx;
      eq.clear();
      for (let i = 0; i < 26; i++) {
        const lvl = 3 + Math.floor((Math.sin(t * (boosted ? 18 : 9.2) + i * 0.6) * 0.5 + 0.5) * 18);
        eq.rect(LANDMARKS.djEqLeftX + i * 8.4, LANDMARKS.djEqBaseY - lvl, 6, lvl).fill(EQ_COLORS[i % EQ_COLORS.length]);
      }
    }

    // 6. City Panorama, Bay Reflections, Disco Snail & Shooting Stars
    if (Math.random() < dt * 0.08 && this.shootingStars.length < 2) {
      this.spawnShootingStar();
    }
    for (let i = this.shootingStars.length - 1; i >= 0; i--) {
      const s = this.shootingStars[i];
      s.age += dt;
      if (s.age >= s.life) this.shootingStars.splice(i, 1);
      else {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
      }
    }

    if (t >= this.nextVistaAt) {
      this.nextVistaAt = t + (this.shootingStars.length > 0 ? 0.033 : 0.055);
      const vg = this.vistaGfx;
      vg.clear();

      const clockPulse = 0.22 + 0.14 * Math.sin(t * 2.2);
      vg.circle(LANDMARKS.saatKulesiX, LANDMARKS.saatKulesiClockY, 7).fill({ color: 0xfff6cc, alpha: clockPulse });
      vg.rect(LANDMARKS.saatKulesiX - 1, 1, 3, 3).fill({ color: 0xff4d8d, alpha: 0.45 + 0.45 * Math.sin(t * 4.0) });

      for (let i = 0; i < 30; i++) {
        const wx = 26 + i * 64 + ((i * 19) % 22);
        if (wx >= ROOM_WIDTH - 24 || (wx > LANDMARKS.saatKulesiX - 74 && wx < LANDMARKS.bridgeEndX)) continue;
        const wy = 48 + ((i * 7) % 24);
        const col = i % 5 === 0 ? 0x38e8ff : i % 7 === 0 ? 0xff85c0 : 0xffd166;
        vg.rect(wx, wy, 2, 2).fill({ color: col, alpha: 0.25 + 0.55 * (Math.sin(t * 2.4 + i * 1.7) * 0.5 + 0.5) });
      }

      for (let i = 0; i < 36; i++) {
        const wx = 30 + i * 52 + Math.sin(t * 1.6 + i * 1.9) * 5;
        if (wx >= ROOM_WIDTH - 24) continue;
        const wy = 86 + (i % 4) * 4;
        const col =
          Math.abs(wx - LANDMARKS.moonX) < 36
            ? 0xffe382
            : wx > LANDMARKS.bridgeStartX && wx < LANDMARKS.bridgeEndX
              ? 0xff85c0
              : Math.abs(wx - LANDMARKS.saatKulesiX) < 32
                ? 0xffd166
                : 0x38e8ff;
        vg.rect(Math.round(wx), wy, 8, 1.5).fill({ color: col, alpha: 0.25 + 0.35 * (Math.sin(t * 3 + i * 2.1) * 0.5 + 0.5) });
      }

      // Terrace firepit flickering flame embers
      const fpx = LANDMARKS.firepitX;
      const fpy = LANDMARKS.firepitY;
      vg.circle(fpx, fpy - 2, 11 + Math.sin(t * 9) * 2.5).fill({ color: 0xff9800, alpha: 0.22 });
      for (let e = 0; e < 3; e++) {
        const prog = (t * 0.9 + e * 0.33) % 1;
        vg.rect(
          Math.round(fpx - 5 + Math.sin(t * 4 + e * 2.1) * 5 + e * 3),
          Math.round(fpy - 6 - prog * 18),
          2,
          2
        ).fill({ color: e % 2 === 0 ? 0xffd166 : 0xff5722, alpha: (1 - prog) * 0.85 });
      }

      const sIdx = Math.floor(t * 6.5);
      const sColA = SNAIL_COLORS[sIdx % SNAIL_COLORS.length];
      const sColB = SNAIL_COLORS[(sIdx + 2) % SNAIL_COLORS.length];
      const sgx = LANDMARKS.snailGlowX;
      const sgy = LANDMARKS.snailGlowY;
      vg.circle(sgx, sgy + 1, 9 + Math.sin(t * 7) * 1.5).fill({ color: sColA, alpha: 0.26 });
      vg.rect(sgx - 9, sgy - 2, 2, 2).fill({ color: sColA, alpha: 0.9 });
      vg.rect(sgx - 6, sgy - 1, 2, 2).fill({ color: sColB, alpha: 0.9 });
      for (let k = 0; k < 4; k++) {
        const ang = t * 3.8 + (k * Math.PI) / 2;
        vg.rect(Math.round(sgx + Math.cos(ang) * 8), Math.round(sgy + Math.sin(ang) * 5), 2, 2).fill({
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

    // 7. Breathing ambient halos
    for (let i = 0; i < this.ambientGlows.length; i++) {
      const g = this.ambientGlows[i];
      g.sp.alpha = g.baseAlpha + Math.sin(t * g.freq + g.phase) * 0.035 + (boosted ? 0.05 : 0);
    }

    // 8. Terrace Fairy Lights (12 Hz)
    if (t >= this.nextFairyAt) {
      this.nextFairyAt = t + 0.083;
      const fl = this.fairyGfx;
      fl.clear();
      for (let i = 0, lx = 28; lx < ROOM_WIDTH - 28; i++, lx += 36) {
        const droop = Math.round(Math.sin(((lx % 144) / 144) * Math.PI) * 5);
        const glow = 0.5 + 0.5 * Math.sin(t * 3.0 + i * 1.15);
        const col = BULB_COLORS[i % BULB_COLORS.length];
        fl.rect(lx - 2, LANDMARKS.fairyY - 1 + droop, 6, 6).fill({ color: col, alpha: glow * 0.25 });
        fl.rect(lx, LANDMARKS.fairyY + 1 + droop, 2, 2).fill({ color: col, alpha: 0.8 + glow * 0.2 });
      }
    }

    // 8b. Karaoke spotlight beam + Polaroid sparkle frame + Manifest Finger Snap glam shockwave!
    const hasKaraoke = this.karaokeSpot != null && t < this.karaokeSpot.until;
    const hasPhoto = this.photoFrame != null && t < this.photoFrame.until;
    const hasManifest = this.manifestSnapFx != null && t < this.manifestSnapFx.until;
    if (hasKaraoke || hasPhoto || hasManifest) {
      const sg = this.stageFxGfx;
      sg.clear();
      if (hasKaraoke && this.karaokeSpot) {
        const rem = this.karaokeSpot.until - t;
        const fade = Math.min(1, rem / 0.8);
        const pulse = 0.78 + 0.22 * Math.sin(t * 7);
        const kx = this.karaokeSpot.x;
        const ky = this.karaokeSpot.y;
        sg.moveTo(kx - 10, ky - 110)
          .lineTo(kx + 10, ky - 110)
          .lineTo(kx + 38, ky + 6)
          .lineTo(kx - 38, ky + 6)
          .closePath()
          .fill({ color: 0xffd166, alpha: 0.16 * fade * pulse })
          .ellipse(kx, ky + 2, 30, 12)
          .stroke({ color: 0xff4d8d, width: 2.5, alpha: 0.85 * fade })
          .ellipse(kx, ky + 2, 22, 8)
          .fill({ color: 0x38e8ff, alpha: 0.2 * fade });
      }
      if (hasPhoto && this.photoFrame) {
        const rem = this.photoFrame.until - t;
        const fade = Math.min(1, rem / 0.6);
        const px = this.photoFrame.x;
        const py = this.photoFrame.y - 24;
        sg.rect(px - 26, py - 30, 52, 60)
          .stroke({ color: 0xffffff, width: 3, alpha: 0.92 * fade })
          .rect(px - 23, py - 27, 46, 44)
          .stroke({ color: 0x38e8ff, width: 1.5, alpha: 0.85 * fade })
          .rect(px - 24, py + 19, 48, 9)
          .fill({ color: 0xffffff, alpha: 0.85 * fade });
      }
      if (hasManifest && this.manifestSnapFx) {
        const mf = this.manifestSnapFx;
        const age = t - mf.start;
        const dur = mf.until - mf.start;
        const prog = Math.min(1, age / dur);
        const fade = Math.min(1, (mf.until - t) / 0.75);
        const mx = mf.x;
        const my = mf.y;
        // Twin glam neon pop-star spotlights sweeping the 6 Manifest girls
        const sweep = Math.sin(t * 6.5) * 28;
        sg.moveTo(mx - 42, my - 120)
          .lineTo(mx - 22, my - 120)
          .lineTo(mx + 22 + sweep, my + 24)
          .lineTo(mx - 52 + sweep, my + 24)
          .closePath()
          .fill({ color: 0xff4d8d, alpha: 0.18 * fade })
          .moveTo(mx + 22, my - 120)
          .lineTo(mx + 42, my - 120)
          .lineTo(mx + 52 - sweep, my + 24)
          .lineTo(mx - 22 - sweep, my + 24)
          .closePath()
          .fill({ color: 0xffd166, alpha: 0.16 * fade });

        // Expanding pink & gold finger-snap shockwave rings + 8-point glam rays!
        const r1 = 18 + Math.min(1, prog * 2.2) * 86;
        const r2 = 10 + Math.min(1, Math.max(0, prog * 2.2 - 0.25)) * 74;
        if (prog < 0.65) {
          const ringA = (1 - prog / 0.65) * 0.9;
          sg.ellipse(mx, my, r1, r1 * 0.48).stroke({ color: 0xff4d8d, width: 3, alpha: ringA });
          sg.ellipse(mx, my, r2, r2 * 0.48).stroke({ color: 0xffd166, width: 2, alpha: ringA * 0.9 });
          for (let k = 0; k < 8; k++) {
            const ang = (k * Math.PI) / 4 + age * 2.2;
            const x1 = mx + Math.cos(ang) * (r2 * 0.45);
            const y1 = my - 10 + Math.sin(ang) * (r2 * 0.3);
            const x2 = mx + Math.cos(ang) * (r1 * 0.9);
            const y2 = my - 10 + Math.sin(ang) * (r1 * 0.55);
            sg.moveTo(x1, y1).lineTo(x2, y2).stroke({ color: k % 2 === 0 ? 0xffd166 : 0xffffff, width: 2, alpha: ringA });
          }
        }
      }
      this.stageFxWasActive = true;
    } else if (this.stageFxWasActive) {
      this.stageFxGfx.clear();
      this.stageFxWasActive = false;
      this.karaokeSpot = null;
      this.photoFrame = null;
      this.manifestSnapFx = null;
    }

    // 9. Camera flash fade
    if (this.flashAlpha > 0.01) {
      this.flashGfx.clear();
      this.flashGfx.rect(0, 0, ROOM_WIDTH, ROOM_HEIGHT).fill({ color: 0xffffff, alpha: this.flashAlpha });
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.5);
      if (this.flashAlpha <= 0.01) this.flashGfx.clear();
    }

    // 10. Pooled particles
    this.particles.update(dt);
  }
}
