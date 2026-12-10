import { AbstractRenderer, Application, Container, Rectangle, Sprite, Texture, TextureSource } from 'pixi.js';
import {
  INTERACT_RANGE,
  getItemByIndex,
  type CharacterStyle,
  type EmoteId,
  type InteractKind,
  type PlayerPublic,
} from '../../shared/constants';
import type { DecodedBinaryTick } from '../../shared/protocol';
import {
  HALAY_CENTER,
  HALAY_EXIT,
  computeHalayPose,
  getHalayRadii,
  isInHalayZone,
  type HalayState,
} from '../../shared/halay';
import {
  FURNITURE,
  findFurnitureById,
  findNearbyInteractiveProp,
  findSeatAtPosition,
  isOnDanceFloor,
  pickBestSeat,
  stepPlayerMovement,
  type FurnitureItem,
  type PropActionKind,
} from '../../shared/roomMap';
import { Camera } from './Camera';
import { CharacterActor, createSharedActorTextures, type SharedActorTextures } from './CharacterActor';
import { FloatingOverlays } from './FloatingOverlays';
import { LightingFX } from './LightingFX';
import { sfx } from './SoundFX';
import { SpriteAtlas } from './SpriteAtlas';

export class PixiWorld {
  readonly atlas = new SpriteAtlas();
  private app!: Application;
  private mode: 'full' | 'follow';

  private world = new Container();
  private ySortLayer = new Container();
  private overlays = new FloatingOverlays();
  private lighting!: LightingFX;
  private camera: Camera;

  private actors = new Map<number, CharacterActor>();
  private sharedActorTex!: SharedActorTextures;
  private nextProximityCheckAt = 0;

  private localId: number | null = null;
  private localDx = 0;
  private localDy = 0;
  private nearbyTargetId: number | null = null;
  private nearbyPropId: string | null = null;
  private lastOptimisticEmote: { e: EmoteId; at: number } | null = null;
  private seytanTripUntil = 0;
  private nextSeytanSparkleAt = 0;
  private halayMembers: number[] = [];
  private halayMemberIndex = new Map<number, number>();
  private halayOriginElapsed = 0;
  private localInHalayZone = false;
  private lastHalayUiSig = '';
  private elapsed = 0;

  onCountChange?: (count: number) => void;
  onNearbyPlayerChange?: (target: { id: number; name: string } | null) => void;
  onNearbyPropChange?: (prop: FurnitureItem | null) => void;
  onPropSpriteClick?: (prop: FurnitureItem) => void;
  onLocalHeldItemChange?: (heldItem: number) => void;
  onHalayUiChange?: (state: { inHalay: boolean; inZone: boolean; count: number }) => void;

  constructor(mode: 'full' | 'follow') {
    this.mode = mode;
    this.camera = new Camera(mode);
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

    this.world.addChild(new Sprite(this.atlas.roomTexture));
    this.world.addChild(this.lighting.floorLayer);

    this.ySortLayer.sortableChildren = true;
    for (const f of FURNITURE) {
      const tex = this.atlas.getFurniture(f.kind);
      const sp = new Sprite(tex);
      sp.position.set(f.x, f.y);
      if (f.frontOverlayOffsetY != null) {
        const cutY = f.frontOverlayOffsetY;
        sp.zIndex = Math.round((f.y + cutY - 1) * 10);
        this.ySortLayer.addChild(sp);

        // Foreground backrest strip renders IN FRONT OF seated players and BEHIND walking-in-front players
        const fgTex = new Texture({
          source: tex.source,
          frame: new Rectangle(tex.frame.x, tex.frame.y + cutY, tex.frame.width, tex.frame.height - cutY),
        });
        const fgSp = new Sprite(fgTex);
        fgSp.position.set(f.x, f.y + cutY);
        fgSp.zIndex = Math.round((f.colY + f.colH) * 10);
        this.ySortLayer.addChild(fgSp);
      } else {
        sp.zIndex = Math.round((f.colY + f.colH) * 10);
        if (f.kind === 'manifest_girls') {
          sp.eventMode = 'static';
          sp.cursor = 'pointer';
          sp.on('pointertap', () => this.onPropSpriteClick?.(f));
        }
        this.ySortLayer.addChild(sp);
      }
    }
    this.world.addChild(this.ySortLayer);
    this.world.addChild(this.lighting.overlayLayer);
    this.world.addChild(this.lighting.particleLayer);
    this.world.addChild(this.overlays.layer);
    this.app.stage.addChild(this.world);

    this.app.ticker.add((ticker) => {
      const dt = Math.min(0.05, ticker.deltaMS / 1000);
      this.elapsed += dt;
      this.tick(dt);
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.app.ticker.stop();
      else this.app.ticker.start();
    });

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
    this.overlays.spawnEmote(this.atlas, me, 'sparkle', this.elapsed);
  }

  playLocalConsumeFX(itemIdx: number) {
    if (this.localId == null) return;
    const me = this.actors.get(this.localId);
    const item = getItemByIndex(itemIdx);
    if (!me || !item) return;
    me.hopUntil = Math.max(me.hopUntil, this.elapsed + 0.42);
    if (item.id === 'seytan_gulduren') {
      sfx.playSeytanTrip();
      this.seytanTripUntil = this.elapsed + 5.0;
      this.nextSeytanSparkleAt = this.elapsed;
      this.lighting.spawnBurst(me.rx, me.ry - 24, [0xff4d8d, 0x38e8ff, 0xffd166, 0x2ee6a6, 0xb56cff], 28);
      return;
    }
    if (item.consumeSfx === 'munch') sfx.playMunch();
    else if (item.consumeSfx === 'sparkle') sfx.playEmote();
    else sfx.playDrink();
    this.lighting.spawnBurst(me.rx, me.ry - 25, item.burstColors, item.consumeSfx === 'sparkle' ? 16 : 12);
  }

  setDiscoTheme(theme: number, withSfx = false) {
    this.lighting.setDiscoTheme(theme);
    if (withSfx) sfx.playDiscoSwitch();
  }

  setWishCount(count: number) {
    this.lighting.setWishCount(count);
  }

  isLocalInHalay(): boolean {
    return this.localId != null && this.halayMemberIndex.has(this.localId);
  }

  setHalayState(halay: HalayState, withSfx = false, action?: 'start' | 'join' | 'leave') {
    const prevSet = new Set(this.halayMembers);
    this.halayMembers = [...halay.members];
    this.halayMemberIndex.clear();
    for (let i = 0; i < this.halayMembers.length; i++) {
      this.halayMemberIndex.set(this.halayMembers[i], i);
    }

    if (this.halayMembers.length > 0) {
      this.halayOriginElapsed = this.elapsed - halay.elapsedMs / 1000;
    }

    // Clear halay flag for anyone who left and snap them cleanly to the fixed exit point
    for (const prevId of prevSet) {
      if (!this.halayMemberIndex.has(prevId)) {
        const actor = this.actors.get(prevId);
        if (actor) {
          actor.inHalay = false;
          actor.halayLeader = false;
          actor.moving = false;
          actor.dir = 0;
          actor.sx = HALAY_EXIT.x;
          actor.sy = HALAY_EXIT.y;
          actor.rx = HALAY_EXIT.x;
          actor.ry = HALAY_EXIT.y;
          if (prevId === this.localId) {
            this.overlays.showActionStatus(actor, '*halaydan çıkar*', this.elapsed);
          }
        }
      }
    }

    if (this.isLocalInHalay()) {
      this.localDx = 0;
      this.localDy = 0;
    }

    if (withSfx && (action === 'start' || action === 'join')) {
      sfx.playHalayJoin();
      this.lighting.spawnBurst(HALAY_CENTER.x, HALAY_CENTER.y, [0xffd166, 0xff4d8d, 0x38e8ff, 0xfff8db], 18);
    }

    this.emitHalayUiState();
  }

  private emitHalayUiState() {
    const inHalay = this.isLocalInHalay();
    const inZone = inHalay || this.localInHalayZone;
    const count = this.halayMembers.length;
    const sig = `${inHalay ? 1 : 0}:${inZone ? 1 : 0}:${count}`;
    if (sig !== this.lastHalayUiSig) {
      this.lastHalayUiSig = sig;
      this.onHalayUiChange?.({ inHalay, inZone, count });
    }
  }

  triggerGlobalBeatDrop() {
    sfx.playBeatDrop();
    this.lighting.triggerBeatDrop(this.elapsed);
    for (const actor of this.actors.values()) {
      if (isOnDanceFloor(actor.rx, actor.ry)) {
        actor.hopUntil = Math.max(actor.hopUntil, this.elapsed + 0.55);
      }
    }
  }

  triggerGlobalConfetti(x: number, y: number) {
    sfx.playConfetti();
    this.lighting.triggerConfetti(x, y);
  }

  triggerGlobalKaraoke(playerId: number) {
    sfx.playKaraoke();
    const actor = this.actors.get(playerId);
    if (actor) {
      actor.hopUntil = Math.max(actor.hopUntil, this.elapsed + 0.55);
      this.lighting.triggerKaraokeSpotlight(actor.rx, actor.ry, this.elapsed);
      this.overlays.spawnEmote(this.atlas, actor, 'music', this.elapsed);
      this.overlays.showActionStatus(actor, '*karaoke söyler*', this.elapsed);
    }
  }

  triggerSyncedPropFX(
    playerId: number,
    propId: string,
    kind: PropActionKind,
    note?: string,
    extraNum = 0
  ) {
    const prop = findFurnitureById(propId);
    const actor = this.actors.get(playerId) ?? null;
    const isLocalOrScreen = this.mode === 'full' || playerId === this.localId;
    const cx = prop ? prop.x + prop.w / 2 : actor?.rx ?? 0;
    const cy = prop ? prop.y + prop.h * 0.45 : actor?.ry ?? 0;

    if (actor) actor.hopUntil = Math.max(actor.hopUntil, this.elapsed + 0.4);

    if (kind === 'play_arcade') {
      if (isLocalOrScreen) sfx.playArcade();
      this.lighting.spawnBurst(cx, cy, [0x2ee6a6, 0xffd166, 0xff4d8d], 14);
    } else if (kind === 'play_jukebox') {
      if (isLocalOrScreen) sfx.playJukebox(extraNum);
      this.lighting.spawnBurst(cx, cy, [0x38e8ff, 0xff4d8d, 0xb56cff], 14);
      if (actor) this.overlays.spawnEmote(this.atlas, actor, 'music', this.elapsed);
    } else if (kind === 'take_photo' || kind === 'photo_arch') {
      if (isLocalOrScreen) sfx.playCamera();
      this.lighting.triggerCameraFlash(actor ? actor.rx : cx, actor ? actor.ry : cy, this.elapsed);
    } else if (kind === 'admire_view') {
      if (isLocalOrScreen) sfx.playJukebox(1);
      this.lighting.spawnShootingStar();
      if (actor) this.overlays.spawnEmote(this.atlas, actor, 'sparkle', this.elapsed);
    } else if (kind === 'warm_firepit') {
      if (isLocalOrScreen) sfx.playUiTap();
      this.lighting.spawnBurst(cx, cy - 4, [0xff5722, 0xff9800, 0xffd166], 18);
      if (actor) this.overlays.spawnEmote(this.atlas, actor, 'heart', this.elapsed);
    } else if (kind === 'play_pool' || kind === 'play_foosball' || kind === 'play_darts' || kind === 'play_tavla') {
      if (isLocalOrScreen) sfx.playGameHit();
      this.lighting.spawnBurst(cx, cy, [0x2ee6a6, 0xffd166, 0x38e8ff, 0xff4d8d], 16);
    } else if (kind === 'gift_box') {
      if (isLocalOrScreen) sfx.playPickup();
      this.lighting.spawnBurst(cx, cy - 4, [0xff4d8d, 0xffd166, 0x2ee6a6, 0x38e8ff], 18);
      if (actor) this.overlays.spawnEmote(this.atlas, actor, 'party', this.elapsed);
    } else if (kind === 'gacha') {
      if (isLocalOrScreen) sfx.playGacha(extraNum === 1);
      this.lighting.spawnBurst(cx, cy, [0xffd166, 0x2ee6a6, 0xff4d8d, 0x38e8ff], extraNum === 1 ? 28 : 16);
      if (actor && extraNum === 1) this.overlays.spawnEmote(this.atlas, actor, 'sparkle', this.elapsed);
    } else if (kind === 'manifest_snap') {
      sfx.playFingerSnap();
      this.lighting.triggerManifestSnap(cx, cy, this.elapsed);
      this.overlays.showWorldBubble(
        -100,
        cx,
        (prop ? prop.y : cy) - 10,
        note || 'SANA ALKIŞ YOK ANCA FINGER SNAP!',
        this.elapsed,
        0xff4d8d
      );
      return;
    } else if (kind === 'enlighten_snail') {
      this.lighting.spawnBurst(cx + 12, cy, [0xff4d8d, 0x38e8ff, 0xffd166, 0x2ee6a6, 0xb56cff], 16);
      if (actor) {
        actor.enlightenUntil = this.elapsed + 5.2;
        if (isLocalOrScreen) sfx.playEnlightenment();
        this.lighting.spawnEnlightenment(actor.rx, actor.ry);
        this.overlays.spawnEmote(this.atlas, actor, 'sparkle', this.elapsed);
      }
    }

    if (actor && note && kind !== 'enlighten_snail') {
      this.overlays.showActionStatus(actor, note, this.elapsed);
    }
  }

  showLocalActionStatus(text: string) {
    if (this.localId == null) return;
    const me = this.actors.get(this.localId);
    if (me) this.overlays.showActionStatus(me, text, this.elapsed);
  }

  playLocalPropFX(kind: PropActionKind, prop: FurnitureItem) {
    const cx = prop.x + prop.w / 2;
    const cy = prop.y + prop.h * 0.45;
    const me = this.localId != null ? this.actors.get(this.localId) : null;
    if (me) me.hopUntil = Math.max(me.hopUntil, this.elapsed + 0.36);

    if (kind === 'sit') {
      sfx.playUiTap();
    } else {
      sfx.playPickup();
      this.lighting.spawnBurst(cx, cy, [0x38e8ff, 0xffd166, 0xff4d8d], 10);
    }
  }

  setLocalInput(dx: number, dy: number) {
    if (this.isLocalInHalay()) {
      this.localDx = 0;
      this.localDy = 0;
      return;
    }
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
    this.lastHalayUiSig = '';

    for (const p of list) {
      const actor = new CharacterActor(p, p.id === localId, this.atlas, this.sharedActorTex);
      this.actors.set(p.id, actor);
      this.ySortLayer.addChild(actor.root);
    }

    if (localId != null && this.actors.has(localId)) {
      const me = this.actors.get(localId)!;
      this.camera.snapTo(me.rx, me.ry);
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
        if (actor.id === this.localId) this.onLocalHeldItemChange?.(m.heldItem);
      }
      if (!this.halayMemberIndex.has(m.id) && (actor.id !== this.localId || (this.localDx === 0 && this.localDy === 0))) {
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
      const actor = this.actors.get(em.playerId);
      if (actor) {
        this.overlays.spawnEmote(this.atlas, actor, em.emote, this.elapsed + Math.min(0.16, i * 0.028));
      }
      if (this.mode === 'full' && i === 0) sfx.playEmote();
    }

    for (let i = 0; i < tick.interacts.length; i++) {
      const ix = tick.interacts[i];
      this.spawnInteraction(ix.fromId, ix.toId, ix.kind, this.elapsed + Math.min(0.12, i * 0.03));
      if (i === 0 && (this.mode === 'full' || ix.fromId === this.localId || ix.toId === this.localId)) {
        sfx.playInteract();
      }
    }
  }

  spawnOptimisticEmote(emote: EmoteId) {
    if (this.localId == null) return;
    const me = this.actors.get(this.localId);
    if (!me) return;
    this.lastOptimisticEmote = { e: emote, at: this.elapsed };
    this.overlays.spawnEmote(this.atlas, me, emote, this.elapsed);
    sfx.playEmote();
  }

  showChatBubble(playerId: number, text: string) {
    const actor = this.actors.get(playerId);
    if (actor) this.overlays.showChatBubble(actor, text, this.elapsed);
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
    this.overlays.spawnInteractionIcon(this.atlas, kind, mx, my - 4, startAt);
  }

  private tick(dt: number) {
    const t = this.elapsed;
    const remoteLerp = 1 - Math.exp(-16 * dt);
    const halayCount = this.halayMembers.length;
    const halayElapsed = halayCount > 0 ? Math.max(0, t - this.halayOriginElapsed) : 0;
    const halaySnapLerp = 1 - Math.exp(-18 * dt);

    for (const actor of this.actors.values()) {
      const halayIdx = this.halayMemberIndex.get(actor.id);
      if (halayIdx !== undefined && halayCount > 0) {
        const pose = computeHalayPose(halayIdx, halayCount, halayElapsed);
        actor.inHalay = true;
        if (Math.hypot(pose.x - actor.rx, pose.y - actor.ry) < 8) {
          actor.rx = pose.x;
          actor.ry = pose.y;
        } else {
          actor.rx += (pose.x - actor.rx) * halaySnapLerp;
          actor.ry += (pose.y - actor.ry) * halaySnapLerp;
        }
        actor.sx = pose.x;
        actor.sy = pose.y;
        actor.dir = pose.dir;
        actor.moving = true;
        actor.halayStep = pose.step;
        actor.halayBounce = pose.bounce;
        actor.halaySwayX = pose.swayX;
        actor.halayLeader = pose.isLeader;
        actor.halayBeatPhase = pose.beatPhase;
        continue;
      }

      if (actor.inHalay) {
        actor.inHalay = false;
        actor.halayLeader = false;
      }

      if (actor.id === this.localId) {
        if (this.localDx !== 0 || this.localDy !== 0) {
          const pred = stepPlayerMovement(actor.rx, actor.ry, this.localDx, this.localDy, dt);
          actor.rx = pred.x;
          actor.ry = pred.y;
          actor.moving = pred.moved;
        }
        const errX = actor.sx - actor.rx;
        const errY = actor.sy - actor.ry;
        if (Math.hypot(errX, errY) > 30) {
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

    // Update floor halay guide ring + shoulder links
    if (halayCount > 0) {
      const { rx, ry } = getHalayRadii(halayCount);
      const orderedPos: { x: number; y: number }[] = [];
      for (let i = 0; i < halayCount; i++) {
        const a = this.actors.get(this.halayMembers[i]);
        if (a) orderedPos.push({ x: a.rx, y: a.ry });
      }
      this.lighting.updateHalayVisuals(t, orderedPos, rx, ry);
    } else {
      this.lighting.updateHalayVisuals(t, [], 0, 0);
    }

    // Proximity checks for local player (10 Hz)
    const me = this.localId != null ? this.actors.get(this.localId) ?? null : null;
    if (me && t >= this.nextProximityCheckAt) {
      this.nextProximityCheckAt = t + 0.1;
      const meInHalay = this.isLocalInHalay();
      this.localInHalayZone = meInHalay || isInHalayZone(me.rx, me.ry);
      this.emitHalayUiState();

      let nearest: CharacterActor | null = null;
      if (!meInHalay) {
        let bestSq = INTERACT_RANGE * INTERACT_RANGE;
        for (const other of this.actors.values()) {
          if (other.id === this.localId) continue;
          const dSq = (other.rx - me.rx) ** 2 + (other.ry - me.ry) ** 2;
          if (dSq <= bestSq) {
            bestSq = dSq;
            nearest = other;
          }
        }
      }
      const nearProp = meInHalay ? null : findNearbyInteractiveProp(me.rx, me.ry);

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

    const cull = this.camera.update(this.world, this.app.screen.width, this.app.screen.height, dt, me);

    for (const actor of this.actors.values()) {
      const isLocal = actor.id === this.localId;
      if (
        cull.enabled &&
        !isLocal &&
        (actor.rx < cull.minX || actor.rx > cull.maxX || actor.ry < cull.minY || actor.ry > cull.maxY)
      ) {
        if (actor.root.visible) actor.root.visible = false;
        continue;
      }
      if (!actor.root.visible) actor.root.visible = true;
      actor.updateVisuals(t, isLocal, actor.id === this.nearbyTargetId);
    }

    this.lighting.update(t, dt);
    if (me && t < this.seytanTripUntil && t >= this.nextSeytanSparkleAt) {
      this.nextSeytanSparkleAt = t + 0.22;
      this.lighting.spawnBurst(
        me.rx + (Math.random() - 0.5) * 40,
        me.ry - 16 + (Math.random() - 0.5) * 28,
        [0xff4d8d, 0x38e8ff, 0xffd166, 0x2ee6a6, 0xb56cff],
        7
      );
    }
    this.overlays.update(t, this.actors);
  }
}
