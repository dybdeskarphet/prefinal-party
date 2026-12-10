import { BitmapText, Container, Graphics, Sprite, Texture } from 'pixi.js';
import {
  HELD_ITEMS,
  type CharacterStyle,
  type HeldItem,
  type PlayerPublic,
} from '../../shared/constants';
import { findSeatAtPosition, isOnDanceFloor } from '../../shared/roomMap';
import type { BakedCharacterSheet, SpriteAtlas } from './SpriteAtlas';

export interface SharedActorTextures {
  shadow: Texture;
  ringLocal: Texture;
  ringNearby: Texture;
}

function createEllipseTexture(w: number, h: number, color: string, alpha: number): Texture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  return Texture.from(c);
}

export function createSharedActorTextures(): SharedActorTextures {
  return {
    shadow: createEllipseTexture(18, 8, '#090512', 0.48),
    ringLocal: createEllipseTexture(24, 10, '#ffd166', 0.36),
    ringNearby: createEllipseTexture(24, 10, '#38e8ff', 0.4),
  };
}

export class CharacterActor {
  readonly id: number;
  name: string;
  style: CharacterStyle;

  sx: number;
  sy: number;
  rx: number;
  ry: number;
  dir: number;
  moving: boolean;
  heldItem: number;
  hopUntil = 0;
  enlightenUntil = 0;
  inHalay = false;
  halayStep = 0;
  halayBounce = 0;
  halaySwayX = 0;
  halayLeader = false;
  halayBeatPhase = 0;

  readonly root = new Container();
  private bodyGroup = new Container();
  private enlightenGfx: Graphics | null = null;
  private mendilGfx: Graphics | null = null;
  private ringSp: Sprite;
  private shadowSp: Sprite;
  private bodySprite = new Sprite();
  private heldSprite = new Sprite();

  private nameBg = new Sprite(Texture.WHITE);
  private nameText: BitmapText;

  private baked: BakedCharacterSheet | null = null;
  private atlas: SpriteAtlas;
  private styleVer = 1;
  private lastFrameSig = -1;
  private lastRingState: 'none' | 'local' | 'nearby' = 'none';
  private lastPosKeyX = NaN;
  private lastPosKeyY = NaN;
  private lastMovingForSeat = true;
  private cachedOnDance = false;
  private cachedSeatHit: ReturnType<typeof findSeatAtPosition> = null;
  private sharedTex: SharedActorTextures;

  constructor(p: PlayerPublic, isLocal: boolean, atlas: SpriteAtlas, sharedTex: SharedActorTextures) {
    this.id = p.id;
    this.name = p.name;
    this.style = p.style;
    this.sx = p.x;
    this.sy = p.y;
    this.rx = p.x;
    this.ry = p.y;
    this.dir = p.dir;
    this.moving = p.moving;
    this.heldItem = p.heldItem || 0;
    this.atlas = atlas;
    this.sharedTex = sharedTex;

    this.ringSp = new Sprite(Texture.EMPTY);
    this.ringSp.anchor.set(0.5);
    this.ringSp.visible = false;

    this.shadowSp = new Sprite(sharedTex.shadow);
    this.shadowSp.anchor.set(0.5);

    this.root.addChild(this.ringSp);
    this.root.addChild(this.shadowSp);

    this.bodySprite.anchor.set(0.5, 1);
    this.bodySprite.position.set(0, 2);
    this.heldSprite.anchor.set(0.5, 1);
    this.heldSprite.position.set(0, 2);
    this.heldSprite.visible = false;
    this.bodyGroup.addChild(this.bodySprite);
    this.bodyGroup.addChild(this.heldSprite);
    this.root.addChild(this.bodyGroup);

    this.nameBg.anchor.set(0.5, 0.5);
    this.nameBg.height = 11;
    this.nameBg.position.set(0, -47);

    this.nameText = new BitmapText({
      text: p.name,
      style: {
        fontFamily: 'ui-monospace, Menlo, Consolas, monospace',
        fontSize: 9,
        fontWeight: 'bold',
        fill: 0xffffff,
      },
      resolution: 2,
    });
    this.nameText.anchor.set(0.5, 0.5);
    this.nameText.position.set(0, -47);

    this.root.addChild(this.nameBg);
    this.root.addChild(this.nameText);
    this.redrawNameplate(isLocal);
    this.rebakeStyle();
  }

  redrawNameplate(isLocal: boolean) {
    this.nameText.text = this.name;
    this.nameText.tint = isLocal ? 0x160d24 : 0xf7f5ff;
    const padW = Math.min(86, Math.ceil(this.nameText.width) + 8);
    this.nameBg.width = padW;
    this.nameBg.tint = isLocal ? 0xffd166 : 0x140c24;
    this.nameBg.alpha = isLocal ? 0.94 : 0.8;
  }

  rebakeStyle() {
    const nextKey = this.atlas.styleKey(this.style);
    if (this.baked && this.baked.key === nextKey) return;
    const prev = this.baked;
    this.baked = this.atlas.acquireBakedCharacter(this.style);
    this.atlas.releaseBakedCharacter(prev);
    this.styleVer += 1;
    this.lastFrameSig = -1;
  }

  updateVisuals(t: number, isLocal: boolean, isNearby: boolean) {
    const rxi = Math.round(this.rx);
    const ryi = Math.round(this.ry);

    if (rxi !== this.lastPosKeyX || ryi !== this.lastPosKeyY || this.moving !== this.lastMovingForSeat) {
      this.lastPosKeyX = rxi;
      this.lastPosKeyY = ryi;
      this.lastMovingForSeat = this.moving;
      this.cachedOnDance = isOnDanceFloor(rxi, ryi);
      this.cachedSeatHit = this.moving ? null : findSeatAtPosition(this.rx, this.ry);
    }

    const onDance = this.cachedOnDance;
    const seatHit = this.inHalay ? null : this.cachedSeatHit;
    const step = this.inHalay
      ? this.halayStep
      : this.moving
        ? [0, 1, 0, 2][Math.floor(t * 9 + this.id) % 4]
        : onDance && !seatHit
          ? [0, 1, 0, 2][Math.floor(t * 4.5 + this.id) % 4]
          : 0;

    const frameSig = (this.styleVer << 10) | ((this.heldItem & 0x0f) << 6) | ((this.dir & 0x03) << 4) | (step & 0x0f);
    if (frameSig !== this.lastFrameSig && this.baked) {
      this.lastFrameSig = frameSig;
      this.bodySprite.texture = this.baked.frames[this.dir * 3 + step] ?? Texture.EMPTY;

      const heldName: HeldItem = HELD_ITEMS[this.heldItem] ?? 'none';
      if (heldName !== 'none') {
        this.heldSprite.visible = true;
        this.heldSprite.texture = this.atlas.getCharFrame(`held_${heldName}`, this.dir, step);
      } else {
        this.heldSprite.visible = false;
        this.heldSprite.texture = Texture.EMPTY;
      }
    }

    const enlightened = this.enlightenUntil > t;
    const danceBounce = this.inHalay
      ? this.halayBounce
      : !seatHit && onDance && !this.moving
        ? Math.abs(Math.sin(t * 7.2 + this.id * 0.7)) * 2.8
        : 0;
    const hopOffset = this.hopUntil > t ? Math.sin(((this.hopUntil - t) / 0.42) * Math.PI) * 8 : 0;
    const enlightenLift = enlightened ? 3.5 + Math.sin(t * 4.5) * 2.2 : 0;
    const sitDrop = seatHit ? seatHit.seat.sitDrop : 0;
    this.bodyGroup.x = this.inHalay ? Math.round(this.halaySwayX) : 0;
    this.bodyGroup.y = Math.round(sitDrop - danceBounce - hopOffset - enlightenLift);
    this.shadowSp.visible = !seatHit;
    this.shadowSp.alpha = enlightened ? 0.25 : 1;
    this.nameBg.y = -47 + this.bodyGroup.y;
    this.nameText.y = -47 + this.bodyGroup.y;

    // Waving pixel-art mendil (handkerchief) for Halay Başı (leader)
    if (this.inHalay && this.halayLeader) {
      if (!this.mendilGfx) {
        this.mendilGfx = new Graphics();
        this.bodyGroup.addChild(this.mendilGfx);
      }
      const mg = this.mendilGfx;
      mg.visible = true;
      mg.clear();
      const side = this.dir === 2 ? -1 : 1;
      const whip = Math.sin(this.halayBeatPhase * 2);
      const handX = side * 10;
      const handY = -27 + Math.round(whip * 2.5);
      const tipX = handX + side * (7 + Math.round(Math.cos(this.halayBeatPhase * 2) * 3));
      const tipY = handY - 9 + Math.round(whip * 4);
      // Dark pixel outline + fluttering white handkerchief with gold hem
      mg.moveTo(handX, handY)
        .lineTo(tipX, tipY)
        .lineTo(tipX + side * 4, tipY + 7)
        .lineTo(handX + side * 2, handY + 3)
        .closePath()
        .fill({ color: 0xfffdf5, alpha: 0.96 })
        .stroke({ color: 0xffd166, width: 1.5, alpha: 0.95 });
    } else if (this.mendilGfx && this.mendilGfx.visible) {
      this.mendilGfx.clear();
      this.mendilGfx.visible = false;
    }

    if (enlightened) {
      if (!this.enlightenGfx) {
        this.enlightenGfx = new Graphics();
        this.root.addChildAt(this.enlightenGfx, 2);
      }
      const eg = this.enlightenGfx;
      eg.visible = true;
      eg.clear();
      const rem = this.enlightenUntil - t;
      const fade = Math.min(1, rem / 0.9);
      const pulse = 0.72 + 0.28 * Math.sin(t * 6.5);
      eg.rect(-15, -96, 30, 98)
        .fill({ color: 0xffe885, alpha: 0.16 * fade * pulse })
        .rect(-8, -96, 16, 98)
        .fill({ color: 0xffffff, alpha: 0.18 * fade * pulse })
        .ellipse(0, 0, 16 + Math.sin(t * 5) * 2, 7)
        .stroke({ color: 0xffd166, width: 2, alpha: 0.85 * fade })
        .ellipse(0, 0, 11, 4.5)
        .fill({ color: 0xfff6cc, alpha: 0.32 * fade });
      const haloY = -43 + this.bodyGroup.y;
      eg.ellipse(0, haloY, 10, 3.5)
        .stroke({ color: 0xffd166, width: 2.2, alpha: 0.95 * fade })
        .ellipse(0, haloY, 8, 2.5)
        .stroke({ color: 0xffffff, width: 1, alpha: 0.85 * fade });
    } else if (this.enlightenGfx && this.enlightenGfx.visible) {
      this.enlightenGfx.clear();
      this.enlightenGfx.visible = false;
    }

    const desiredRing: 'none' | 'local' | 'nearby' = seatHit
      ? 'none'
      : isLocal
        ? 'local'
        : isNearby
          ? 'nearby'
          : 'none';
    if (desiredRing !== this.lastRingState) {
      this.lastRingState = desiredRing;
      if (desiredRing === 'local') {
        this.ringSp.texture = this.sharedTex.ringLocal;
        this.ringSp.visible = true;
      } else if (desiredRing === 'nearby') {
        this.ringSp.texture = this.sharedTex.ringNearby;
        this.ringSp.visible = true;
      } else {
        this.ringSp.visible = false;
      }
    }

    this.root.position.set(rxi, ryi);
    const sortY = seatHit ? seatHit.seat.sortY + seatHit.seatIndex * 0.25 : this.ry;
    this.root.zIndex = Math.round(sortY * 10);
  }

  destroy() {
    this.atlas.releaseBakedCharacter(this.baked);
    this.baked = null;
    this.root.destroy({ children: true });
  }
}
