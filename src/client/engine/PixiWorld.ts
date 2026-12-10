import {
  AbstractRenderer,
  Application,
  BitmapText,
  Container,
  Graphics,
  Sprite,
  Texture,
  TextureSource,
} from 'pixi.js';
import {
  HELD_ITEMS,
  INTERACT_RANGE,
  ROOM_HEIGHT,
  ROOM_WIDTH,
  type CharacterStyle,
  type EmoteId,
  type HeldItem,
  type InteractKind,
  type PlayerPublic,
} from '../../shared/constants';
import type { DecodedBinaryTick } from '../../shared/protocol';
import {
  FURNITURE,
  findNearbyInteractiveProp,
  findSeatAtPosition,
  isOnDanceFloor,
  pickBestSeat,
  stepPlayerMovement,
  type FurnitureItem,
  type PropActionKind,
} from '../../shared/roomMap';
import { LightingFX } from './LightingFX';
import { sfx } from './SoundFX';
import { SpriteAtlas, type BakedCharacterSheet } from './SpriteAtlas';

interface FloatingEmote {
  sprite: Sprite;
  playerId: number;
  x: number;
  y: number;
  startAt: number;
  dur: number;
  seed: number;
}

interface FloatingBubble {
  root: Container;
  playerId: number;
  x: number;
  y: number;
  startAt: number;
  dur: number;
}

interface SharedActorTextures {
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

function createSharedActorTextures(): SharedActorTextures {
  return {
    shadow: createEllipseTexture(18, 8, '#090512', 0.48),
    ringLocal: createEllipseTexture(24, 10, '#ffd166', 0.36),
    ringNearby: createEllipseTexture(24, 10, '#38e8ff', 0.4),
  };
}

class CharacterActor {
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

  readonly root = new Container();
  private bodyGroup = new Container();
  private enlightenGfx: Graphics | null = null;
  private ringSp: Sprite;
  private shadowSp: Sprite;
  // Single baked composite sprite (replaces 8 layered sprites -> ~70% fewer scene nodes!)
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

    // Shared dynamic BitmapFont atlas -> 1 batched WebGL draw call for 100+ player names!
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

    // Cache dance-floor & seat lookups (zero scans for stationary actors!)
    if (rxi !== this.lastPosKeyX || ryi !== this.lastPosKeyY || this.moving !== this.lastMovingForSeat) {
      this.lastPosKeyX = rxi;
      this.lastPosKeyY = ryi;
      this.lastMovingForSeat = this.moving;
      this.cachedOnDance = isOnDanceFloor(rxi, ryi);
      this.cachedSeatHit = this.moving ? null : findSeatAtPosition(this.rx, this.ry);
    }

    const onDance = this.cachedOnDance;
    const seatHit = this.cachedSeatHit;
    const step = this.moving
      ? [0, 1, 0, 2][Math.floor(t * 9 + this.id) % 4]
      : onDance && !seatHit
        ? [0, 1, 0, 2][Math.floor(t * 4.5 + this.id) % 4]
        : 0;

    // Integer bitmask signature (zero string allocations!)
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
    const danceBounce = !seatHit && onDance && !this.moving ? Math.abs(Math.sin(t * 7.2 + this.id * 0.7)) * 2.8 : 0;
    const hopOffset = this.hopUntil > t ? Math.sin(((this.hopUntil - t) / 0.42) * Math.PI) * 8 : 0;
    const enlightenLift = enlightened ? 3.5 + Math.sin(t * 4.5) * 2.2 : 0;
    const sitDrop = seatHit ? seatHit.seat.sitDrop : 0;
    this.bodyGroup.y = Math.round(sitDrop - danceBounce - hopOffset - enlightenLift);
    this.shadowSp.alpha = seatHit ? 0.3 : enlightened ? 0.25 : 1;
    this.nameBg.y = -47 + this.bodyGroup.y;
    this.nameText.y = -47 + this.bodyGroup.y;

    // Lazy-allocated Enlightenment Aura Beam + Golden Halo (only exists while enlightened!)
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

    const desiredRing: 'none' | 'local' | 'nearby' = isLocal ? 'local' : isNearby ? 'nearby' : 'none';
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
    // Guarantee seated character ALWAYS renders strictly ON TOP OF the furniture they're sitting on!
    const sortY = seatHit
      ? Math.max(seatHit.seat.sortY, seatHit.prop.colY + seatHit.prop.colH + 4 + seatHit.seatIndex * 0.25)
      : this.ry;
    this.root.zIndex = Math.round(sortY * 10);
  }

  destroy() {
    this.atlas.releaseBakedCharacter(this.baked);
    this.baked = null;
    this.root.destroy({ children: true });
  }
}

export class PixiWorld {
  readonly atlas = new SpriteAtlas();
  private app!: Application;
  private mode: 'full' | 'follow';

  private world = new Container();
  private ySortLayer = new Container();
  private fxLayer = new Container();
  private lighting!: LightingFX;

  private actors = new Map<number, CharacterActor>();
  private floatingEmotes: FloatingEmote[] = [];
  private chatBubbles = new Map<number, FloatingBubble>();
  private sharedActorTex!: SharedActorTextures;
  private nextProximityCheckAt = 0;

  private localId: number | null = null;
  private localDx = 0;
  private localDy = 0;
  private nearbyTargetId: number | null = null;
  private nearbyPropId: string | null = null;
  private lastOptimisticEmote: { e: EmoteId; at: number } | null = null;

  private camX = ROOM_WIDTH / 2;
  private camY = ROOM_HEIGHT / 2;
  private camInit = false;
  private elapsed = 0;

  onCountChange?: (count: number) => void;
  onNearbyPlayerChange?: (target: { id: number; name: string } | null) => void;
  onNearbyPropChange?: (prop: FurnitureItem | null) => void;
  onLocalHeldItemChange?: (heldItem: number) => void;

  constructor(mode: 'full' | 'follow') {
    this.mode = mode;
  }

  async init(canvas: HTMLCanvasElement): Promise<void> {
    AbstractRenderer.defaultOptions.roundPixels = true;
    TextureSource.defaultOptions.scaleMode = 'nearest';

    this.app = new Application();
    await this.app.init({
      canvas,
      preference: 'webgl',
      resizeTo: window,
      backgroundColor: 0x0d081a,
      antialias: false,
      roundPixels: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true,
    });

    await this.atlas.load();
    this.sharedActorTex = createSharedActorTextures();
    this.lighting = new LightingFX();

    const roomSprite = new Sprite(this.atlas.roomTexture);
    this.world.addChild(roomSprite);
    this.world.addChild(this.lighting.floorLayer);

    this.ySortLayer.sortableChildren = true;
    for (const f of FURNITURE) {
      const sp = new Sprite(this.atlas.getFurniture(f.kind));
      sp.position.set(f.x, f.y);
      sp.zIndex = Math.round((f.colY + f.colH) * 10);
      this.ySortLayer.addChild(sp);
    }
    this.world.addChild(this.ySortLayer);
    this.world.addChild(this.lighting.overlayLayer);
    this.world.addChild(this.lighting.particleLayer);
    this.world.addChild(this.fxLayer);
    this.app.stage.addChild(this.world);

    this.app.ticker.add((ticker) => {
      const dt = Math.min(0.05, ticker.deltaMS / 1000);
      this.elapsed += dt;
      this.tick(dt);
    });

    // Pause GPU loop cleanly when phone screen locks or tab is backgrounded
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.app.ticker.stop();
      else this.app.ticker.start();
    });

    // Keep renderer sized accurately on iOS Safari address bar & keyboard transitions
    window.visualViewport?.addEventListener('resize', () => {
      this.app.resize();
    });
  }

  getPlayerCount(): number {
    return this.actors.size;
  }

  getPlayersList(): { id: number; name: string }[] {
    return Array.from(this.actors.values())
      .map((a) => ({ id: a.id, name: a.name }))
      .sort((a, b) => a.name.localeCompare(b.name, 'tr'));
  }

  getLocalHeldItem(): number {
    if (this.localId == null) return 0;
    return this.actors.get(this.localId)?.heldItem ?? 0;
  }

  setLocalHeldItemOptimistic(itemIdx: number) {
    if (this.localId == null) return;
    const me = this.actors.get(this.localId);
    if (!me) return;
    me.heldItem = itemIdx;
    me.hopUntil = Math.max(me.hopUntil, this.elapsed + 0.3);
    this.onLocalHeldItemChange?.(itemIdx);
  }

  setLocalStyleOptimistic(style: CharacterStyle) {
    if (this.localId == null) return;
    const me = this.actors.get(this.localId);
    if (!me) return;
    me.style = { ...style };
    me.rebakeStyle();
  }

  sitLocalOptimistic(prop: FurnitureItem): boolean {
    if (this.localId == null || !prop.seats || prop.seats.length === 0) return false;
    const me = this.actors.get(this.localId);
    if (!me) return false;
    const others: { x: number; y: number }[] = [];
    for (const other of this.actors.values()) {
      if (other.id !== this.localId) others.push({ x: other.rx, y: other.ry });
    }
    const chosen = pickBestSeat(prop, me.rx, me.ry, others);
    if (!chosen) return false;
    me.rx = chosen.seat.x;
    me.ry = chosen.seat.y;
    me.sx = chosen.seat.x;
    me.sy = chosen.seat.y;
    me.dir = chosen.seat.dir;
    me.moving = false;
    me.hopUntil = Math.max(me.hopUntil, this.elapsed + 0.25);
    sfx.playUiTap();
    return true;
  }

  triggerLocalEnlightenment() {
    if (this.localId == null) return;
    const me = this.actors.get(this.localId);
    if (!me) return;
    me.enlightenUntil = this.elapsed + 5.2;
    sfx.playEnlightenment();
    this.lighting.spawnEnlightenment(me.rx, me.ry);
    this.spawnEmote(this.localId, 'sparkle', this.elapsed);
  }

  // Client-side ONLY consume visual/audio feedback (others just see heldItem -> 0!)
  playLocalConsumeFX(itemIdx: number) {
    if (this.localId == null) return;
    const me = this.actors.get(this.localId);
    if (!me) return;
    const name = HELD_ITEMS[itemIdx] ?? 'none';
    me.hopUntil = Math.max(me.hopUntil, this.elapsed + 0.42);
    if (name === 'pizza' || name === 'leblebi') {
      sfx.playMunch();
      this.lighting.spawnBurst(me.rx, me.ry - 24, [0xffd166, 0xff7a45, 0xfff8db], 10);
    } else if (name === 'glowstick') {
      sfx.playEmote();
      this.lighting.spawnBurst(me.rx, me.ry - 26, [0x38e8ff, 0x2ee6a6, 0xff4d8d, 0xffd166], 16);
    } else {
      sfx.playDrink();
      this.lighting.spawnBurst(me.rx, me.ry - 26, [0x38e8ff, 0xff4d8d, 0xffffff], 12);
    }
  }

  triggerGlobalBeatDrop() {
    sfx.playBeatDrop();
    this.lighting.triggerBeatDrop(this.elapsed);
    // Everyone on the dance floor does a joyful synchronized jump!
    for (const actor of this.actors.values()) {
      if (isOnDanceFloor(actor.rx, actor.ry)) {
        actor.hopUntil = Math.max(actor.hopUntil, this.elapsed + 0.55);
      }
    }
  }

  // Client-side ONLY prop interactions (zero server load!)
  playLocalPropFX(kind: PropActionKind, prop: FurnitureItem) {
    const cx = prop.x + prop.w / 2;
    const cy = prop.y + prop.h * 0.45;
    if (this.localId != null) {
      const me = this.actors.get(this.localId);
      if (me) me.hopUntil = Math.max(me.hopUntil, this.elapsed + 0.36);
    }

    if (kind === 'play_arcade') {
      sfx.playArcade();
      this.lighting.spawnBurst(cx, cy, [0x2ee6a6, 0xffd166, 0xff4d8d], 12);
    } else if (kind === 'play_jukebox') {
      sfx.playJukebox();
      this.lighting.spawnBurst(cx, cy, [0x38e8ff, 0xff4d8d, 0xb56cff], 12);
      if (this.localId != null) this.spawnEmote(this.localId, 'music', this.elapsed);
    } else if (kind === 'take_photo') {
      sfx.playCamera();
      this.lighting.triggerCameraFlash(cx, cy);
    } else if (kind === 'admire_view') {
      sfx.playJukebox();
      this.lighting.spawnShootingStar();
      if (this.localId != null) this.spawnEmote(this.localId, 'sparkle', this.elapsed);
    } else if (kind === 'enlighten_snail') {
      this.lighting.spawnBurst(cx + 12, cy, [0xff4d8d, 0x38e8ff, 0xffd166, 0x2ee6a6, 0xb56cff], 14);
      this.triggerLocalEnlightenment();
    } else if (kind === 'sit') {
      sfx.playUiTap();
    } else {
      sfx.playPickup();
      this.lighting.spawnBurst(cx, cy, [0x38e8ff, 0xffd166, 0xff4d8d], 10);
    }
  }

  setLocalInput(dx: number, dy: number) {
    this.localDx = dx;
    this.localDy = dy;
    if (this.localId == null) return;
    const me = this.actors.get(this.localId);
    if (!me) return;
    if (dx !== 0 || dy !== 0) {
      const curSeat = findSeatAtPosition(me.rx, me.ry);
      if (curSeat) {
        me.rx = curSeat.seat.standX;
        me.ry = curSeat.seat.standY;
        me.sx = curSeat.seat.standX;
        me.sy = curSeat.seat.standY;
      }
      if (Math.abs(dx) >= Math.abs(dy)) me.dir = dx < 0 ? 2 : 3;
      else me.dir = dy < 0 ? 1 : 0;
    }
  }

  setSnapshot(list: PlayerPublic[], localId: number | null) {
    for (const a of this.actors.values()) {
      this.ySortLayer.removeChild(a.root);
      a.destroy();
    }
    this.actors.clear();
    this.localId = localId;

    for (const p of list) {
      const actor = new CharacterActor(p, p.id === localId, this.atlas, this.sharedActorTex);
      this.actors.set(p.id, actor);
      this.ySortLayer.addChild(actor.root);
    }

    if (localId != null && this.actors.has(localId)) {
      const me = this.actors.get(localId)!;
      this.camX = me.rx;
      this.camY = me.ry;
      this.camInit = true;
      this.onLocalHeldItemChange?.(me.heldItem);
    }

    this.onCountChange?.(this.actors.size);
  }

  applyControlEvent(ev: { j?: PlayerPublic[]; l?: number[]; m?: PlayerPublic[] }) {
    if (ev.j) {
      for (const p of ev.j) {
        if (this.actors.has(p.id)) continue;
        const actor = new CharacterActor(p, p.id === this.localId, this.atlas, this.sharedActorTex);
        actor.hopUntil = this.elapsed + 0.36;
        this.actors.set(p.id, actor);
        this.ySortLayer.addChild(actor.root);
        this.lighting.spawnBurst(p.x, p.y - 16, [0xffd166, 0x38e8ff], 6);
        if (this.mode === 'full') sfx.playJoin();
      }
    }
    if (ev.l) {
      for (const id of ev.l) {
        const actor = this.actors.get(id);
        if (!actor) continue;
        this.ySortLayer.removeChild(actor.root);
        actor.destroy();
        this.actors.delete(id);
      }
    }
    if (ev.m) {
      for (const meta of ev.m) {
        const actor = this.actors.get(meta.id);
        if (actor) {
          actor.name = meta.name;
          actor.style = meta.style;
          actor.heldItem = meta.heldItem ?? actor.heldItem;
          actor.redrawNameplate(actor.id === this.localId);
          actor.rebakeStyle();
        } else {
          const fresh = new CharacterActor(meta, meta.id === this.localId, this.atlas, this.sharedActorTex);
          this.actors.set(meta.id, fresh);
          this.ySortLayer.addChild(fresh.root);
        }
      }
    }
    this.onCountChange?.(this.actors.size);
  }

  applyBinaryTick(tick: DecodedBinaryTick) {
    for (let i = 0; i < tick.moved.length; i++) {
      const m = tick.moved[i];
      const actor = this.actors.get(m.id);
      if (!actor) continue;
      actor.sx = m.x;
      actor.sy = m.y;
      if (actor.heldItem !== m.heldItem) {
        actor.heldItem = m.heldItem;
        if (actor.id === this.localId) {
          this.onLocalHeldItemChange?.(m.heldItem);
        }
      }
      if (actor.id !== this.localId || (this.localDx === 0 && this.localDy === 0)) {
        actor.dir = m.dir;
        actor.moving = m.moving;
      }
    }

    for (let i = 0; i < tick.emotes.length; i++) {
      const em = tick.emotes[i];
      if (
        em.playerId === this.localId &&
        this.lastOptimisticEmote &&
        this.elapsed - this.lastOptimisticEmote.at < 0.65 &&
        this.lastOptimisticEmote.e === em.emote
      ) {
        continue;
      }
      const stagger = Math.min(0.16, i * 0.028);
      this.spawnEmote(em.playerId, em.emote, this.elapsed + stagger);
      if (this.mode === 'full' && i === 0) sfx.playEmote();
    }

    for (let i = 0; i < tick.interacts.length; i++) {
      const ix = tick.interacts[i];
      const stagger = Math.min(0.12, i * 0.03);
      this.spawnInteraction(ix.fromId, ix.toId, ix.kind, this.elapsed + stagger);
      if (i === 0 && (this.mode === 'full' || ix.fromId === this.localId || ix.toId === this.localId)) {
        sfx.playInteract();
      }
    }
  }

  spawnOptimisticEmote(emote: EmoteId) {
    if (this.localId == null) return;
    this.lastOptimisticEmote = { e: emote, at: this.elapsed };
    this.spawnEmote(this.localId, emote, this.elapsed);
    sfx.playEmote();
  }

  showChatBubble(playerId: number, text: string) {
    const actor = this.actors.get(playerId);
    if (!actor) return;
    const prev = this.chatBubbles.get(playerId);
    if (prev) {
      this.fxLayer.removeChild(prev.root);
      prev.root.destroy({ children: true });
      this.chatBubbles.delete(playerId);
    }

    const short = text.length > 36 ? `${text.slice(0, 35)}…` : text;
    const root = new Container();
    const label = new BitmapText({
      text: short,
      style: {
        fontFamily: 'ui-monospace, Menlo, Consolas, monospace',
        fontSize: 9,
        fontWeight: 'bold',
        fill: 0xffffff,
      },
      resolution: 2,
    });
    label.anchor.set(0.5, 0.5);
    label.tint = 0xfff8eb;

    const padW = Math.min(200, Math.ceil(label.width) + 12);
    const padH = 15;
    const border = new Sprite(Texture.WHITE);
    border.anchor.set(0.5, 0.5);
    border.width = padW + 2;
    border.height = padH + 2;
    border.tint = 0x38e8ff;
    border.alpha = 0.85;

    const bg = new Sprite(Texture.WHITE);
    bg.anchor.set(0.5, 0.5);
    bg.width = padW;
    bg.height = padH;
    bg.tint = 0x140c26;
    bg.alpha = 0.92;

    root.addChild(border);
    root.addChild(bg);
    root.addChild(label);
    root.position.set(Math.round(actor.rx), Math.round(actor.ry - 66));
    this.fxLayer.addChild(root);

    this.chatBubbles.set(playerId, {
      root,
      playerId,
      x: actor.rx,
      y: actor.ry - 66,
      startAt: this.elapsed,
      dur: 4.5,
    });
  }

  private spawnEmote(playerId: number, emoteId: string, startAt: number) {
    const actor = this.actors.get(playerId);
    if (!actor) return;
    if (this.floatingEmotes.length > 64) {
      const old = this.floatingEmotes.shift()!;
      this.fxLayer.removeChild(old.sprite);
      old.sprite.destroy();
    }
    actor.hopUntil = Math.max(actor.hopUntil, startAt + 0.32);
    const sp = new Sprite(this.atlas.getEmote(emoteId));
    sp.anchor.set(0.5);
    sp.visible = false;
    this.fxLayer.addChild(sp);
    this.floatingEmotes.push({
      sprite: sp,
      playerId,
      x: actor.rx,
      y: actor.ry - 50,
      startAt,
      dur: 1.45,
      seed: (Math.random() - 0.5) * 10,
    });
  }

  private spawnInteraction(fromId: number, toId: number, kind: InteractKind, startAt: number) {
    const a = this.actors.get(fromId);
    const b = this.actors.get(toId);
    if (!a || !b) return;
    a.hopUntil = Math.max(a.hopUntil, startAt + 0.44);
    b.hopUntil = Math.max(b.hopUntil, startAt + 0.44);
    const mx = (a.rx + b.rx) / 2;
    const my = (a.ry + b.ry) / 2 - 26;
    this.lighting.spawnBurst(mx, my, [0xffd166, 0xff4d8d, 0x38e8ff, 0xfff8db], 14);

    const sp = new Sprite(this.atlas.getEmote(kind));
    sp.anchor.set(0.5);
    sp.visible = false;
    this.fxLayer.addChild(sp);
    this.floatingEmotes.push({
      sprite: sp,
      playerId: -1,
      x: mx,
      y: my - 4,
      startAt,
      dur: 1.2,
      seed: 0,
    });
  }

  private tick(dt: number) {
    const t = this.elapsed;
    const remoteLerp = 1 - Math.exp(-16 * dt);

    for (const actor of this.actors.values()) {
      if (actor.id === this.localId) {
        if (this.localDx !== 0 || this.localDy !== 0) {
          const pred = stepPlayerMovement(actor.rx, actor.ry, this.localDx, this.localDy, dt);
          actor.rx = pred.x;
          actor.ry = pred.y;
          actor.moving = pred.moved;
        }
        const errX = actor.sx - actor.rx;
        const errY = actor.sy - actor.ry;
        const errDist = Math.hypot(errX, errY);
        if (errDist > 30) {
          actor.rx = actor.sx;
          actor.ry = actor.sy;
        } else {
          const pull = this.localDx === 0 && this.localDy === 0 ? 1 - Math.exp(-14 * dt) : 1 - Math.exp(-4.5 * dt);
          actor.rx += errX * pull;
          actor.ry += errY * pull;
        }
      } else {
        actor.rx += (actor.sx - actor.rx) * remoteLerp;
        actor.ry += (actor.sy - actor.ry) * remoteLerp;
      }
    }

    // Proximity checks for local player (throttled to 10 Hz instead of 60 Hz!)
    if (this.localId != null && t >= this.nextProximityCheckAt) {
      this.nextProximityCheckAt = t + 0.1;
      const me = this.actors.get(this.localId);
      let nearest: CharacterActor | null = null;
      let nearProp: FurnitureItem | null = null;
      if (me) {
        let bestSq = INTERACT_RANGE * INTERACT_RANGE;
        for (const other of this.actors.values()) {
          if (other.id === this.localId) continue;
          const dSq = (other.rx - me.rx) ** 2 + (other.ry - me.ry) ** 2;
          if (dSq <= bestSq) {
            bestSq = dSq;
            nearest = other;
          }
        }
        nearProp = findNearbyInteractiveProp(me.rx, me.ry);
      }

      const nextPlayerId = nearest ? nearest.id : null;
      if (nextPlayerId !== this.nearbyTargetId) {
        this.nearbyTargetId = nextPlayerId;
        this.onNearbyPlayerChange?.(nearest ? { id: nearest.id, name: nearest.name } : null);
      }

      const nextPropId = nearProp ? nearProp.id : null;
      if (nextPropId !== this.nearbyPropId) {
        this.nearbyPropId = nextPropId;
        this.onNearbyPropChange?.(nearProp);
      }
    }

    // Compute camera transform FIRST so phone mode can viewport-cull off-screen actors!
    const vw = this.app.screen.width;
    const vh = this.app.screen.height;
    let scale: number;
    let ox: number;
    let oy: number;
    let cullMinX = -Infinity;
    let cullMaxX = Infinity;
    let cullMinY = -Infinity;
    let cullMaxY = Infinity;

    if (this.mode === 'full') {
      scale = Math.min(vw / ROOM_WIDTH, vh / ROOM_HEIGHT);
      ox = (vw - ROOM_WIDTH * scale) / 2;
      oy = (vh - ROOM_HEIGHT * scale) / 2;
    } else {
      const me = this.localId != null ? this.actors.get(this.localId) : null;
      if (me) {
        const camLerp = 1 - Math.exp(-9 * dt);
        if (!this.camInit) {
          this.camX = me.rx;
          this.camY = me.ry;
          this.camInit = true;
        } else {
          this.camX += (me.rx - this.camX) * camLerp;
          this.camY += (me.ry - this.camY) * camLerp;
        }
      }
      const minSide = Math.min(vw, vh);
      const desiredSpan = vw < vh ? 300 : 380;
      scale = Math.max(vw / ROOM_WIDTH, vh / ROOM_HEIGHT, minSide / desiredSpan);
      const viewW = vw / scale;
      const viewH = vh / scale;
      const halfW = viewW / 2;
      const halfH = viewH / 2;
      const cx = viewW >= ROOM_WIDTH ? ROOM_WIDTH / 2 : Math.max(halfW, Math.min(ROOM_WIDTH - halfW, this.camX));
      const cy = viewH >= ROOM_HEIGHT ? ROOM_HEIGHT / 2 : Math.max(halfH, Math.min(ROOM_HEIGHT - halfH, this.camY));
      ox = vw / 2 - cx * scale;
      oy = vh / 2 - cy * scale;
      // Generous 68px world-space margin so entering players & nameplates never pop in late
      cullMinX = cx - halfW - 68;
      cullMaxX = cx + halfW + 68;
      cullMinY = cy - halfH - 68;
      cullMaxY = cy + halfH + 84;
    }

    this.world.scale.set(scale);
    this.world.position.set(Math.round(ox), Math.round(oy));

    // Viewport-culled actor updates (cuts phone CPU/GPU ~60-75% when 100 guests spread out!)
    const isFollow = this.mode === 'follow';
    for (const actor of this.actors.values()) {
      const isLocal = actor.id === this.localId;
      if (
        isFollow &&
        !isLocal &&
        (actor.rx < cullMinX || actor.rx > cullMaxX || actor.ry < cullMinY || actor.ry > cullMaxY)
      ) {
        if (actor.root.visible) actor.root.visible = false;
        continue;
      }
      if (!actor.root.visible) actor.root.visible = true;
      actor.updateVisuals(t, isLocal, actor.id === this.nearbyTargetId);
    }

    this.lighting.update(t, dt);

    for (let i = this.floatingEmotes.length - 1; i >= 0; i--) {
      const em = this.floatingEmotes[i];
      const age = t - em.startAt;
      if (age < 0) continue;
      if (age >= em.dur) {
        this.fxLayer.removeChild(em.sprite);
        em.sprite.destroy();
        this.floatingEmotes.splice(i, 1);
        continue;
      }
      em.sprite.visible = true;
      const prog = age / em.dur;
      const owner = em.playerId >= 0 ? this.actors.get(em.playerId) : null;
      const bx = owner ? owner.rx : em.x;
      const by = owner ? owner.ry - 52 : em.y;
      em.sprite.position.set(
        Math.round(bx + em.seed * prog + Math.sin(age * 7) * 1.4),
        Math.round(by - prog * 28)
      );
      em.sprite.alpha = prog < 0.14 ? prog / 0.14 : prog > 0.7 ? (1 - prog) / 0.3 : 1;
      const pop = prog < 0.14 ? 1.55 - (prog / 0.14) * 0.25 : 1.3;
      em.sprite.scale.set(pop);
    }

    for (const [pid, b] of this.chatBubbles) {
      const age = t - b.startAt;
      if (age >= b.dur) {
        this.fxLayer.removeChild(b.root);
        b.root.destroy({ children: true });
        this.chatBubbles.delete(pid);
        continue;
      }
      const owner = this.actors.get(pid);
      const bx = owner ? owner.rx : b.x;
      const by = owner ? owner.ry - 66 : b.y;
      b.root.position.set(Math.round(bx), Math.round(by));
      const prog = age / b.dur;
      b.root.alpha = prog < 0.08 ? prog / 0.08 : prog > 0.82 ? (1 - prog) / 0.18 : 1;
    }
  }
}
