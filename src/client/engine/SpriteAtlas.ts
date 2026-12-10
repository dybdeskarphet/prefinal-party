import { Rectangle, Texture, type TextureSource } from 'pixi.js';
import { getLegsRowForOutfit, type CharacterStyle } from '../../shared/constants';
import type { FurnitureKind } from '../../shared/roomMap';

// Vite static ES imports -> automatically content-hashed in dist/assets/*-<hash>.png!
// Eliminates Cloudflare Edge / browser stale sprite cache bugs permanently.
import roomBaseUrl from '../../assets/generated/room-base.png';
import furnitureUrl from '../../assets/generated/furniture.png';
import furnitureJson from '../../assets/generated/furniture.json';
import emotesUrl from '../../assets/generated/emotes.png';
import emotesJson from '../../assets/generated/emotes.json';
import charactersUrl from '../../assets/generated/characters.png';
import charactersJson from '../../assets/generated/characters.json';

interface FrameRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface CharacterAtlasJson {
  frameWidth: number;
  frameHeight: number;
  dirs: number;
  steps: number;
  rows: Record<string, number>;
}

export interface BakedCharacterSheet {
  key: string;
  source: TextureSource;
  canvas: HTMLCanvasElement;
  frames: Texture[]; // 12 frames = dir * 3 + step
  refCount: number;
}

export class SpriteAtlas {
  roomTexture!: Texture;
  private furnitureTextures = new Map<string, Texture>();
  private emoteTextures = new Map<string, Texture>();
  private charSource!: TextureSource;
  private charMeta: CharacterAtlasJson = charactersJson;
  private charFrameCache = new Map<string, Texture>();
  private bakedStyles = new Map<string, BakedCharacterSheet>();
  private previewScratch: HTMLCanvasElement | null = null;
  private bakeScratch: HTMLCanvasElement | null = null;

  charImage!: HTMLImageElement;
  emoteImage!: HTMLImageElement;
  emoteFrames: Record<string, FrameRect> = emotesJson.frames;

  async load(): Promise<void> {
    const loadImg = (src: string) =>
      new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.decoding = 'sync';
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
      });

    const [roomImg, furnImg, emoteImg, charImg] = await Promise.all([
      loadImg(roomBaseUrl),
      loadImg(furnitureUrl),
      loadImg(emotesUrl),
      loadImg(charactersUrl),
    ]);

    this.charImage = charImg;
    this.emoteImage = emoteImg;

    const roomTex = Texture.from(roomImg);
    const furnTex = Texture.from(furnImg);
    const emoteTex = Texture.from(emoteImg);
    const charTex = Texture.from(charImg);

    for (const tex of [roomTex, furnTex, emoteTex, charTex]) {
      tex.source.scaleMode = 'nearest';
    }

    this.roomTexture = roomTex;

    for (const [key, r] of Object.entries(furnitureJson.frames as Record<string, FrameRect>)) {
      this.furnitureTextures.set(
        key,
        new Texture({ source: furnTex.source, frame: new Rectangle(r.x, r.y, r.w, r.h) })
      );
    }

    for (const [key, r] of Object.entries(this.emoteFrames)) {
      this.emoteTextures.set(
        key,
        new Texture({ source: emoteTex.source, frame: new Rectangle(r.x, r.y, r.w, r.h) })
      );
    }

    this.charSource = charTex.source;
  }

  getFurniture(kind: FurnitureKind): Texture {
    return this.furnitureTextures.get(kind) ?? Texture.EMPTY;
  }

  getEmote(id: string): Texture {
    return this.emoteTextures.get(id) ?? Texture.EMPTY;
  }

  getCharFrame(rowName: string, dir: number, step: number): Texture {
    const rIdx = this.charMeta.rows[rowName];
    if (rIdx === undefined) return Texture.EMPTY;
    const key = `${rIdx}:${dir}:${step}`;
    let tex = this.charFrameCache.get(key);
    if (!tex) {
      const fw = this.charMeta.frameWidth;
      const fh = this.charMeta.frameHeight;
      const col = dir * this.charMeta.steps + step;
      tex = new Texture({
        source: this.charSource,
        frame: new Rectangle(col * fw, rIdx * fh, fw, fh),
      });
      this.charFrameCache.set(key, tex);
    }
    return tex;
  }

  drawEmoteToCanvas(canvas: HTMLCanvasElement, emoteId: string) {
    const frame = this.emoteFrames[emoteId];
    if (!frame || !this.emoteImage) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(this.emoteImage, frame.x, frame.y, frame.w, frame.h, 0, 0, canvas.width, canvas.height);
  }

  styleKey(style: CharacterStyle): string {
    return `${style.bodyType}|${style.outfitStyle}|${style.outfitColor}|${style.skinTone}|${style.hairStyle}|${style.hairColor}`;
  }

  /**
   * Composites all 8 character layers (hair, skin, legs, outfit, face, accessories)
   * across all 4 directions x 3 walk frames into a single 384x44 GPU Texture strip!
   * Drops 8 sprites per player -> 1 sprite (~70% fewer scene-graph nodes & draw work).
   */
  acquireBakedCharacter(style: CharacterStyle): BakedCharacterSheet {
    const key = this.styleKey(style);
    const existing = this.bakedStyles.get(key);
    if (existing) {
      existing.refCount += 1;
      return existing;
    }

    const fw = this.charMeta.frameWidth;
    const fh = this.charMeta.frameHeight;
    const totalCols = this.charMeta.dirs * this.charMeta.steps;
    const stripW = fw * totalCols;

    const outCanvas = document.createElement('canvas');
    outCanvas.width = stripW;
    outCanvas.height = fh;
    const octx = outCanvas.getContext('2d')!;
    octx.imageSmoothingEnabled = false;

    if (!this.bakeScratch) {
      this.bakeScratch = document.createElement('canvas');
      this.bakeScratch.width = stripW;
      this.bakeScratch.height = fh;
    }
    const bctx = this.bakeScratch.getContext('2d')!;
    bctx.imageSmoothingEnabled = false;

    const drawStripLayer = (rowName: string, tintHex: string | null) => {
      const rIdx = this.charMeta.rows[rowName];
      if (rIdx === undefined) return;
      const sy = rIdx * fh;
      if (!tintHex) {
        octx.drawImage(this.charImage, 0, sy, stripW, fh, 0, 0, stripW, fh);
        return;
      }
      bctx.clearRect(0, 0, stripW, fh);
      bctx.globalCompositeOperation = 'source-over';
      bctx.drawImage(this.charImage, 0, sy, stripW, fh, 0, 0, stripW, fh);
      bctx.globalCompositeOperation = 'multiply';
      bctx.fillStyle = tintHex;
      bctx.fillRect(0, 0, stripW, fh);
      bctx.globalCompositeOperation = 'destination-in';
      bctx.drawImage(this.charImage, 0, sy, stripW, fh, 0, 0, stripW, fh);
      bctx.globalCompositeOperation = 'source-over';
      octx.drawImage(this.bakeScratch!, 0, 0);
    };

    const legsRow = getLegsRowForOutfit(style.outfitStyle);
    const hairTint = style.hairStyle === 'cap' ? style.outfitColor : style.hairColor;

    drawStripLayer(`hair_${style.hairStyle}_back`, hairTint);
    drawStripLayer(`skin_${style.bodyType}`, style.skinTone);
    drawStripLayer(legsRow, null);
    drawStripLayer(`outfit_${style.outfitStyle}_base`, style.outfitColor);
    drawStripLayer(`outfit_${style.outfitStyle}_acc`, null);
    drawStripLayer(`face_${style.bodyType}`, null);
    drawStripLayer(`hair_${style.hairStyle}_front`, hairTint);
    drawStripLayer(`acc_${style.hairStyle}`, null);

    const baseTex = Texture.from(outCanvas);
    baseTex.source.scaleMode = 'nearest';
    const frames: Texture[] = new Array(totalCols);
    for (let i = 0; i < totalCols; i++) {
      frames[i] = new Texture({
        source: baseTex.source,
        frame: new Rectangle(i * fw, 0, fw, fh),
      });
    }

    const sheet: BakedCharacterSheet = {
      key,
      source: baseTex.source,
      canvas: outCanvas,
      frames,
      refCount: 1,
    };
    this.bakedStyles.set(key, sheet);
    return sheet;
  }

  releaseBakedCharacter(sheet: BakedCharacterSheet | null) {
    if (!sheet) return;
    sheet.refCount -= 1;
    if (sheet.refCount <= 0) {
      this.bakedStyles.delete(sheet.key);
      for (const f of sheet.frames) f.destroy(false);
      sheet.source.destroy();
      // Immediately reclaim offscreen canvas backing memory on iOS Safari
      sheet.canvas.width = 0;
      sheet.canvas.height = 0;
    }
  }

  renderCharacterPreview(canvas: HTMLCanvasElement, style: CharacterStyle, dir = 0, step = 0) {
    if (!this.charImage || !this.charMeta) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const fw = this.charMeta.frameWidth;
    const fh = this.charMeta.frameHeight;
    const sx = (dir * this.charMeta.steps + step) * fw;

    if (!this.previewScratch) {
      this.previewScratch = document.createElement('canvas');
      this.previewScratch.width = fw;
      this.previewScratch.height = fh;
    }
    const buf = this.previewScratch;
    const bctx = buf.getContext('2d')!;
    bctx.imageSmoothingEnabled = false;

    const drawLayer = (rowName: string, tintHex: string | null) => {
      const rIdx = this.charMeta.rows[rowName];
      if (rIdx === undefined) return;
      const sy = rIdx * fh;
      bctx.clearRect(0, 0, fw, fh);
      bctx.globalCompositeOperation = 'source-over';
      bctx.drawImage(this.charImage, sx, sy, fw, fh, 0, 0, fw, fh);
      if (tintHex) {
        bctx.globalCompositeOperation = 'multiply';
        bctx.fillStyle = tintHex;
        bctx.fillRect(0, 0, fw, fh);
        bctx.globalCompositeOperation = 'destination-in';
        bctx.drawImage(this.charImage, sx, sy, fw, fh, 0, 0, fw, fh);
        bctx.globalCompositeOperation = 'source-over';
      }
      ctx.drawImage(buf, 0, 0, fw, fh, 0, 0, canvas.width, canvas.height);
    };

    const legsRow = getLegsRowForOutfit(style.outfitStyle);
    const hairTint = style.hairStyle === 'cap' ? style.outfitColor : style.hairColor;

    ctx.fillStyle = 'rgba(12, 6, 22, 0.38)';
    ctx.fillRect(Math.round(canvas.width * 0.24), Math.round(canvas.height * 0.89), Math.round(canvas.width * 0.52), 6);

    drawLayer(`hair_${style.hairStyle}_back`, hairTint);
    drawLayer(`skin_${style.bodyType}`, style.skinTone);
    drawLayer(legsRow, null);
    drawLayer(`outfit_${style.outfitStyle}_base`, style.outfitColor);
    drawLayer(`outfit_${style.outfitStyle}_acc`, null);
    drawLayer(`face_${style.bodyType}`, null);
    drawLayer(`hair_${style.hairStyle}_front`, hairTint);
    drawLayer(`acc_${style.hairStyle}`, null);
  }
}
