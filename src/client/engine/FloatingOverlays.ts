import { BitmapText, Container, Graphics, Sprite, Texture } from 'pixi.js';
import type { CharacterActor } from './CharacterActor';
import type { SpriteAtlas } from './SpriteAtlas';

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
  offsetY: number;
  x: number;
  y: number;
  startAt: number;
  dur: number;
  driftUp: number;
}

/**
 * Manages in-world floating emotes, interaction icons, chat bubbles,
 * and distinct RPG-style italic action/status badges (*... yapar*).
 */
export class FloatingOverlays {
  readonly layer = new Container();
  private emotes: FloatingEmote[] = [];
  private bubbles = new Map<number, FloatingBubble>();
  private statuses = new Map<number, FloatingBubble>();

  spawnEmote(atlas: SpriteAtlas, actor: CharacterActor, emoteId: string, startAt: number) {
    if (this.emotes.length > 64) {
      const old = this.emotes.shift()!;
      this.layer.removeChild(old.sprite);
      old.sprite.destroy();
    }
    actor.hopUntil = Math.max(actor.hopUntil, startAt + 0.32);
    const sp = new Sprite(atlas.getEmote(emoteId));
    sp.anchor.set(0.5);
    sp.visible = false;
    this.layer.addChild(sp);
    this.emotes.push({
      sprite: sp,
      playerId: actor.id,
      x: actor.rx,
      y: actor.ry - 50,
      startAt,
      dur: 1.45,
      seed: (Math.random() - 0.5) * 10,
    });
  }

  spawnInteractionIcon(atlas: SpriteAtlas, kind: string, x: number, y: number, startAt: number) {
    const sp = new Sprite(atlas.getEmote(kind));
    sp.anchor.set(0.5);
    sp.visible = false;
    this.layer.addChild(sp);
    this.emotes.push({
      sprite: sp,
      playerId: -1,
      x,
      y,
      startAt,
      dur: 1.2,
      seed: 0,
    });
  }

  // Normal player speech bubble (bright cyan speech frame)
  showChatBubble(actor: CharacterActor, text: string, nowSec: number) {
    this.clearEntry(this.bubbles, actor.id);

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
    this.layer.addChild(root);

    this.bubbles.set(actor.id, {
      root,
      playerId: actor.id,
      offsetY: -66,
      x: actor.rx,
      y: actor.ry - 66,
      startAt: nowSec,
      dur: 4.5,
      driftUp: 0,
    });
  }

  // Distinct RPG-style action/status pill (*... içer*, *... oynar*) — softer translucent rounded capsule, italic muted text
  showActionStatus(actor: CharacterActor, text: string, nowSec: number) {
    this.clearEntry(this.statuses, actor.id);

    const short = text.length > 34 ? `${text.slice(0, 33)}…` : text;
    const root = new Container();
    const label = new BitmapText({
      text: short,
      style: {
        fontFamily: 'ui-monospace, Menlo, Consolas, monospace',
        fontSize: 8.5,
        fontStyle: 'italic',
        fill: 0xffffff,
      },
      resolution: 2,
    });
    label.anchor.set(0.5, 0.5);
    label.tint = 0xd9cee8;

    const padW = Math.min(188, Math.ceil(label.width) + 14);
    const padH = 14;
    const pill = new Graphics();
    pill
      .roundRect(-padW / 2, -padH / 2, padW, padH, 7)
      .fill({ color: 0x0b0714, alpha: 0.72 })
      .stroke({ color: 0xa692bd, width: 1, alpha: 0.55 });

    root.addChild(pill);
    root.addChild(label);
    root.position.set(Math.round(actor.rx), Math.round(actor.ry - 58));
    this.layer.addChild(root);

    this.statuses.set(actor.id, {
      root,
      playerId: actor.id,
      offsetY: -58,
      x: actor.rx,
      y: actor.ry - 58,
      startAt: nowSec,
      dur: 2.7,
      driftUp: 8,
    });
  }

  // World-anchored announcement pill (used e.g. above Manifest Girls stage)
  showWorldBubble(key: number, x: number, y: number, text: string, nowSec: number, borderTint = 0xff4d8d) {
    this.clearEntry(this.bubbles, key);

    const root = new Container();
    const label = new BitmapText({
      text,
      style: {
        fontFamily: 'ui-monospace, Menlo, Consolas, monospace',
        fontSize: 9,
        fontWeight: 'bold',
        fill: 0xffffff,
      },
      resolution: 2,
    });
    label.anchor.set(0.5, 0.5);
    label.tint = 0xfff6cc;

    const padW = Math.min(280, Math.ceil(label.width) + 16);
    const padH = 17;
    const box = new Graphics();
    box
      .roundRect(-padW / 2, -padH / 2, padW, padH, 5)
      .fill({ color: 0x240b33, alpha: 0.94 })
      .stroke({ color: borderTint, width: 1.5, alpha: 0.95 });

    root.addChild(box);
    root.addChild(label);
    root.position.set(Math.round(x), Math.round(y));
    this.layer.addChild(root);

    this.bubbles.set(key, {
      root,
      playerId: key,
      offsetY: 0,
      x,
      y,
      startAt: nowSec,
      dur: 4.2,
      driftUp: 0,
    });
  }

  private clearEntry(map: Map<number, FloatingBubble>, key: number) {
    const prev = map.get(key);
    if (!prev) return;
    this.layer.removeChild(prev.root);
    prev.root.destroy({ children: true });
    map.delete(key);
  }

  private updateMap(map: Map<number, FloatingBubble>, t: number, actors: ReadonlyMap<number, CharacterActor>) {
    for (const [pid, b] of map) {
      const age = t - b.startAt;
      if (age >= b.dur) {
        this.layer.removeChild(b.root);
        b.root.destroy({ children: true });
        map.delete(pid);
        continue;
      }
      const prog = age / b.dur;
      const owner = pid >= 0 ? actors.get(pid) : null;
      const bx = owner ? owner.rx : b.x;
      const by = (owner ? owner.ry + b.offsetY : b.y) - b.driftUp * prog;
      b.root.position.set(Math.round(bx), Math.round(by));
      b.root.alpha = prog < 0.08 ? prog / 0.08 : prog > 0.78 ? (1 - prog) / 0.22 : 1;
    }
  }

  update(t: number, actors: ReadonlyMap<number, CharacterActor>) {
    for (let i = this.emotes.length - 1; i >= 0; i--) {
      const em = this.emotes[i];
      const age = t - em.startAt;
      if (age < 0) continue;
      if (age >= em.dur) {
        this.layer.removeChild(em.sprite);
        em.sprite.destroy();
        this.emotes.splice(i, 1);
        continue;
      }
      em.sprite.visible = true;
      const prog = age / em.dur;
      const owner = em.playerId >= 0 ? actors.get(em.playerId) : null;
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

    this.updateMap(this.bubbles, t, actors);
    this.updateMap(this.statuses, t, actors);
  }
}
