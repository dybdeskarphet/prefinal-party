import {
  HAIR_COLORS,
  HAIR_LABELS,
  HAIR_STYLES,
  OUTFIT_COLORS,
  OUTFIT_LABELS,
  OUTFIT_STYLES,
  SKIN_TONES,
  type BodyType,
  type CharacterStyle,
  type HairStyle,
  type OutfitStyle,
} from '../../shared/constants';
import { sfx } from '../engine/SoundFX';
import type { SpriteAtlas } from '../engine/SpriteAtlas';

const FEMININE_OUTFITS: readonly OutfitStyle[] = [
  'dress',
  'gown',
  'skirt',
  'crop_jeans',
  'overalls',
  'leather',
  'varsity',
  'turtleneck',
  'tuxedo',
  'hoodie',
];
const FEMININE_HAIRS: readonly HairStyle[] = ['long', 'bob', 'ponytail', 'bun', 'braids', 'poof', 'headphones'];
const CLASSIC_OUTFITS: readonly OutfitStyle[] = [
  'suit',
  'tuxedo',
  'vest',
  'shirt',
  'varsity',
  'leather',
  'turtleneck',
  'hoodie',
  'jacket',
  'overalls',
];
const CLASSIC_HAIRS: readonly HairStyle[] = [
  'sidepart',
  'quiff',
  'short',
  'buzz',
  'poof',
  'cap',
  'headphones',
  'long',
  'bun',
];

function randomFrom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function createRandomStyle(bodyType?: BodyType): CharacterStyle {
  const bt: BodyType = bodyType ?? (Math.random() < 0.5 ? 'feminine' : 'classic');
  return {
    bodyType: bt,
    outfitStyle: randomFrom(bt === 'feminine' ? FEMININE_OUTFITS : CLASSIC_OUTFITS),
    outfitColor: randomFrom(OUTFIT_COLORS),
    skinTone: randomFrom(SKIN_TONES),
    hairStyle: randomFrom(bt === 'feminine' ? FEMININE_HAIRS : CLASSIC_HAIRS),
    hairColor: randomFrom(HAIR_COLORS),
  };
}

export interface StylePickerPanel {
  isVisible: () => boolean;
  previewCanvas: HTMLCanvasElement;
  btnFem: HTMLButtonElement;
  btnCls: HTMLButtonElement;
  btnRandomize: HTMLButtonElement;
  outfitSwatches: HTMLElement;
  hairSwatches: HTMLElement;
  skinSwatches: HTMLElement;
  outfitChips: HTMLElement;
  hairChips: HTMLElement;
  live: boolean;
}

/**
 * Manages any number of synchronized character style picker panels (Join Card + Live Style Popover)
 * and pauses its 4fps walk preview timer completely while all panels are hidden.
 */
export class StylePicker {
  style: CharacterStyle;
  private atlas: SpriteAtlas;
  private panels: StylePickerPanel[];
  private onLiveChange: (style: CharacterStyle) => void;
  private previewTimer: ReturnType<typeof setInterval> | null = null;
  private previewStepIdx = 0;

  constructor(
    atlas: SpriteAtlas,
    initialStyle: CharacterStyle,
    panels: StylePickerPanel[],
    onLiveChange: (style: CharacterStyle) => void
  ) {
    this.atlas = atlas;
    this.style = { ...initialStyle };
    this.panels = panels;
    this.onLiveChange = onLiveChange;

    for (const p of panels) {
      this.buildSwatchList(p.outfitSwatches, OUTFIT_COLORS, 'outfitColor', p.live);
      this.buildSwatchList(p.hairSwatches, HAIR_COLORS, 'hairColor', p.live);
      this.buildSwatchList(p.skinSwatches, SKIN_TONES, 'skinTone', p.live);
      this.buildChipList(p.outfitChips, OUTFIT_STYLES, OUTFIT_LABELS, 'outfitStyle', p.live);
      this.buildChipList(p.hairChips, HAIR_STYLES, HAIR_LABELS, 'hairStyle', p.live);

      p.btnFem.addEventListener('click', () => this.setBodyType('feminine', p.live));
      p.btnCls.addEventListener('click', () => this.setBodyType('classic', p.live));
      p.btnRandomize.addEventListener('click', () => {
        sfx.playUiTap();
        this.style = createRandomStyle(this.style.bodyType);
        this.syncActiveStates();
        if (p.live) this.onLiveChange({ ...this.style });
      });
    }

    this.syncActiveStates();
    this.syncPreviewLoop();
  }

  private buildSwatchList(
    container: HTMLElement,
    colors: readonly string[],
    prop: 'outfitColor' | 'hairColor' | 'skinTone',
    live: boolean
  ) {
    container.innerHTML = '';
    for (const color of colors) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatch';
      btn.dataset.val = color;
      btn.style.background = color;
      btn.addEventListener('click', () => {
        sfx.playUiTap();
        this.style[prop] = color;
        this.syncActiveStates();
        if (live) this.onLiveChange({ ...this.style });
      });
      container.appendChild(btn);
    }
  }

  private buildChipList<T extends string>(
    container: HTMLElement,
    items: readonly T[],
    labels: Record<T, string>,
    prop: 'outfitStyle' | 'hairStyle',
    live: boolean
  ) {
    container.innerHTML = '';
    for (const item of items) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip';
      btn.dataset.val = item;
      btn.textContent = labels[item];
      btn.addEventListener('click', () => {
        sfx.playUiTap();
        (this.style[prop] as string) = item;
        this.syncActiveStates();
        if (live) this.onLiveChange({ ...this.style });
      });
      container.appendChild(btn);
    }
  }

  private setBodyType(bt: BodyType, live: boolean) {
    sfx.playUiTap();
    this.style.bodyType = bt;
    if (bt === 'feminine' && !['dress', 'gown', 'skirt', 'crop_jeans', 'overalls'].includes(this.style.outfitStyle)) {
      this.style.outfitStyle = 'dress';
    }
    if (
      bt === 'feminine' &&
      (this.style.hairStyle === 'short' ||
        this.style.hairStyle === 'quiff' ||
        this.style.hairStyle === 'sidepart' ||
        this.style.hairStyle === 'buzz')
    ) {
      this.style.hairStyle = 'long';
    }
    if (bt === 'classic' && ['dress', 'gown', 'skirt', 'crop_jeans'].includes(this.style.outfitStyle)) {
      this.style.outfitStyle = 'suit';
    }
    if (bt === 'classic' && ['long', 'bob', 'ponytail', 'braids'].includes(this.style.hairStyle)) {
      this.style.hairStyle = 'sidepart';
    }
    this.syncActiveStates();
    if (live) this.onLiveChange({ ...this.style });
  }

  private syncActiveStates() {
    const isFem = this.style.bodyType === 'feminine';
    const mark = (container: HTMLElement, activeVal: string) => {
      container.querySelectorAll<HTMLElement>('[data-val]').forEach((el) => {
        el.classList.toggle('active', el.dataset.val === activeVal);
      });
    };

    for (const p of this.panels) {
      p.btnFem.classList.toggle('active', isFem);
      p.btnCls.classList.toggle('active', !isFem);
      mark(p.outfitSwatches, this.style.outfitColor);
      mark(p.hairSwatches, this.style.hairColor);
      mark(p.skinSwatches, this.style.skinTone);
      mark(p.outfitChips, this.style.outfitStyle);
      mark(p.hairChips, this.style.hairStyle);
    }
    this.renderVisiblePreview();
  }

  private renderVisiblePreview() {
    const step = [0, 1, 0, 2][this.previewStepIdx & 3];
    for (const p of this.panels) {
      if (p.isVisible()) {
        this.atlas.renderCharacterPreview(p.previewCanvas, this.style, 0, step);
      }
    }
  }

  syncPreviewLoop() {
    const anyVisible = this.panels.some((p) => p.isVisible());
    if (anyVisible && !this.previewTimer) {
      this.renderVisiblePreview();
      this.previewTimer = setInterval(() => {
        this.previewStepIdx = (this.previewStepIdx + 1) & 3;
        this.renderVisiblePreview();
      }, 260);
    } else if (!anyVisible && this.previewTimer) {
      clearInterval(this.previewTimer);
      this.previewTimer = null;
    }
  }

  destroy() {
    if (this.previewTimer) {
      clearInterval(this.previewTimer);
      this.previewTimer = null;
    }
  }
}
