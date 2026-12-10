import {
  EMOTES,
  EMOTE_COOLDOWN_MS,
  HAIR_COLORS,
  HAIR_LABELS,
  HAIR_STYLES,
  HELD_ITEMS,
  HELD_ITEM_META,
  INTERACT_COOLDOWN_MS,
  OUTFIT_COLORS,
  OUTFIT_LABELS,
  OUTFIT_STYLES,
  SKIN_TONES,
  type BodyType,
  type CharacterStyle,
  type EmoteId,
  type HairStyle,
  type OutfitStyle,
} from '../../shared/constants';
import type { FurnitureItem } from '../../shared/roomMap';
import { sfx } from '../engine/SoundFX';
import type { SpriteAtlas } from '../engine/SpriteAtlas';

const FEMININE_OUTFITS: readonly OutfitStyle[] = ['dress', 'gown', 'skirt', 'crop_jeans', 'overalls', 'leather', 'varsity', 'turtleneck', 'tuxedo', 'hoodie'];
const FEMININE_HAIRS: readonly HairStyle[] = ['long', 'bob', 'ponytail', 'bun', 'braids', 'poof', 'headphones'];
const CLASSIC_OUTFITS: readonly OutfitStyle[] = ['suit', 'tuxedo', 'vest', 'shirt', 'varsity', 'leather', 'turtleneck', 'hoodie', 'jacket', 'overalls'];
const CLASSIC_HAIRS: readonly HairStyle[] = ['sidepart', 'quiff', 'short', 'buzz', 'poof', 'cap', 'headphones', 'long', 'bun'];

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

export interface PlayerUICallbacks {
  onSubmitJoin: (name: string, captcha: string, style: CharacterStyle) => void;
  onLiveStyleChange: (style: CharacterStyle) => void;
  onEmote: (emote: EmoteId) => void;
  onInteract: (targetId: number) => void;
  onPropAction: (prop: FurnitureItem) => void;
  onConsumeHeldItem: () => void;
  onChat: (text: string) => void;
}

export class PlayerUI {
  readonly joinOverlay = document.getElementById('joinOverlay') as HTMLElement;
  readonly joinForm = document.getElementById('joinForm') as HTMLFormElement;
  readonly nameInput = document.getElementById('nameInput') as HTMLInputElement;
  readonly captchaInput = document.getElementById('captchaInput') as HTMLInputElement;
  readonly joinError = document.getElementById('joinError') as HTMLElement;
  readonly avatarPreview = document.getElementById('avatarPreview') as HTMLCanvasElement;
  readonly livePreview = document.getElementById('livePreview') as HTMLCanvasElement;

  readonly hud = document.getElementById('hud') as HTMLElement;
  readonly connDot = document.getElementById('connDot') as HTMLElement;
  readonly playerCount = document.getElementById('playerCount') as HTMLElement;
  readonly interactBtn = document.getElementById('interactBtn') as HTMLButtonElement;
  readonly propBtn = document.getElementById('propBtn') as HTMLButtonElement;
  readonly consumeBtn = document.getElementById('consumeBtn') as HTMLButtonElement;
  readonly localToast = document.getElementById('localToast') as HTMLElement;
  readonly enlightenPopup = document.getElementById('enlightenPopup') as HTMLElement;
  readonly emoteBar = document.getElementById('emoteBar') as HTMLElement;
  readonly stylePopover = document.getElementById('stylePopover') as HTMLElement;
  readonly muteBtn = document.getElementById('muteBtn') as HTMLButtonElement;
  readonly chatFeed = document.getElementById('chatFeed') as HTMLElement;
  readonly chatBar = document.getElementById('chatBar') as HTMLFormElement;
  readonly chatInput = document.getElementById('chatInput') as HTMLInputElement;

  private outfitSwatches = document.getElementById('outfitSwatches') as HTMLElement;
  private hairSwatches = document.getElementById('hairSwatches') as HTMLElement;
  private skinSwatches = document.getElementById('skinSwatches') as HTMLElement;
  private outfitChips = document.getElementById('outfitChips') as HTMLElement;
  private hairChips = document.getElementById('hairChips') as HTMLElement;

  private liveSwatches = document.getElementById('liveSwatches') as HTMLElement;
  private liveHairSwatches = document.getElementById('liveHairSwatches') as HTMLElement;
  private liveSkinSwatches = document.getElementById('liveSkinSwatches') as HTMLElement;
  private liveOutfitChips = document.getElementById('liveOutfitChips') as HTMLElement;
  private liveHairChips = document.getElementById('liveHairChips') as HTMLElement;

  private btnBodyFem = document.getElementById('btnBodyFeminine') as HTMLButtonElement;
  private btnBodyCls = document.getElementById('btnBodyClassic') as HTMLButtonElement;
  private liveBodyFem = document.getElementById('liveBodyFeminine') as HTMLButtonElement;
  private liveBodyCls = document.getElementById('liveBodyClassic') as HTMLButtonElement;

  private emoteBtns: HTMLButtonElement[] = [];
  private lastEmoteAt = 0;
  private lastInteractAt = 0;
  private lastPropAt = 0;
  private lastChatAt = 0;
  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private enlightenTimer: ReturnType<typeof setTimeout> | null = null;
  private nearbyTarget: { id: number; name: string } | null = null;
  private nearbyProp: FurnitureItem | null = null;

  style: CharacterStyle;
  private atlas: SpriteAtlas;
  private cb: PlayerUICallbacks;
  private previewTimer: ReturnType<typeof setInterval> | null = null;
  private previewStepIdx = 0;

  constructor(atlas: SpriteAtlas, initialName: string, initialStyle: CharacterStyle, cb: PlayerUICallbacks) {
    this.atlas = atlas;
    this.style = { ...initialStyle };
    this.cb = cb;

    if (initialName) this.nameInput.value = initialName;

    // Build all direct visual pickers (Join Card + Live Style Popover)
    this.buildSwatchList(this.outfitSwatches, OUTFIT_COLORS, 'outfitColor', false);
    this.buildSwatchList(this.hairSwatches, HAIR_COLORS, 'hairColor', false);
    this.buildSwatchList(this.skinSwatches, SKIN_TONES, 'skinTone', false);
    this.buildChipList(this.outfitChips, OUTFIT_STYLES, OUTFIT_LABELS, 'outfitStyle', false);
    this.buildChipList(this.hairChips, HAIR_STYLES, HAIR_LABELS, 'hairStyle', false);

    this.buildSwatchList(this.liveSwatches, OUTFIT_COLORS, 'outfitColor', true);
    this.buildSwatchList(this.liveHairSwatches, HAIR_COLORS, 'hairColor', true);
    this.buildSwatchList(this.liveSkinSwatches, SKIN_TONES, 'skinTone', true);
    this.buildChipList(this.liveOutfitChips, OUTFIT_STYLES, OUTFIT_LABELS, 'outfitStyle', true);
    this.buildChipList(this.liveHairChips, HAIR_STYLES, HAIR_LABELS, 'hairStyle', true);

    this.buildEmoteButtons();
    this.bindEvents();
    this.syncActiveStates();
    this.startPreviewLoop();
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
        if (live) this.cb.onLiveStyleChange({ ...this.style });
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
        if (live) this.cb.onLiveStyleChange({ ...this.style });
      });
      container.appendChild(btn);
    }
  }

  private buildEmoteButtons() {
    this.emoteBar.innerHTML = '';
    this.emoteBtns = [];
    for (const em of EMOTES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'emote-btn';
      btn.title = em.label;
      const c = document.createElement('canvas');
      c.width = 28;
      c.height = 28;
      this.atlas.drawEmoteToCanvas(c, em.id);
      btn.appendChild(c);
      btn.addEventListener('click', () => this.triggerEmote(em.id));
      this.emoteBar.appendChild(btn);
      this.emoteBtns.push(btn);
    }
  }

  private setBodyType(bt: BodyType, live: boolean) {
    sfx.playUiTap();
    this.style.bodyType = bt;
    if (bt === 'feminine' && !['dress', 'gown', 'skirt', 'crop_jeans', 'overalls'].includes(this.style.outfitStyle)) {
      this.style.outfitStyle = 'dress';
    }
    if (bt === 'feminine' && (this.style.hairStyle === 'short' || this.style.hairStyle === 'quiff' || this.style.hairStyle === 'sidepart' || this.style.hairStyle === 'buzz')) {
      this.style.hairStyle = 'long';
    }
    if (bt === 'classic' && ['dress', 'gown', 'skirt', 'crop_jeans'].includes(this.style.outfitStyle)) {
      this.style.outfitStyle = 'suit';
    }
    if (bt === 'classic' && ['long', 'bob', 'ponytail', 'braids'].includes(this.style.hairStyle)) {
      this.style.hairStyle = 'sidepart';
    }
    this.syncActiveStates();
    if (live) this.cb.onLiveStyleChange({ ...this.style });
  }

  private syncActiveStates() {
    const isFem = this.style.bodyType === 'feminine';
    this.btnBodyFem.classList.toggle('active', isFem);
    this.btnBodyCls.classList.toggle('active', !isFem);
    this.liveBodyFem.classList.toggle('active', isFem);
    this.liveBodyCls.classList.toggle('active', !isFem);

    const mark = (container: HTMLElement, activeVal: string) => {
      container.querySelectorAll<HTMLElement>('[data-val]').forEach((el) => {
        el.classList.toggle('active', el.dataset.val === activeVal);
      });
    };

    mark(this.outfitSwatches, this.style.outfitColor);
    mark(this.liveSwatches, this.style.outfitColor);
    mark(this.hairSwatches, this.style.hairColor);
    mark(this.liveHairSwatches, this.style.hairColor);
    mark(this.skinSwatches, this.style.skinTone);
    mark(this.liveSkinSwatches, this.style.skinTone);
    mark(this.outfitChips, this.style.outfitStyle);
    mark(this.liveOutfitChips, this.style.outfitStyle);
    mark(this.hairChips, this.style.hairStyle);
    mark(this.liveHairChips, this.style.hairStyle);
    this.renderVisiblePreview();
  }

  private bindEvents() {
    this.btnBodyFem.addEventListener('click', () => this.setBodyType('feminine', false));
    this.btnBodyCls.addEventListener('click', () => this.setBodyType('classic', false));
    this.liveBodyFem.addEventListener('click', () => this.setBodyType('feminine', true));
    this.liveBodyCls.addEventListener('click', () => this.setBodyType('classic', true));

    document.getElementById('btnRandomize')!.addEventListener('click', () => {
      sfx.playUiTap();
      this.style = createRandomStyle(this.style.bodyType);
      this.syncActiveStates();
    });

    document.getElementById('liveRandomize')!.addEventListener('click', () => {
      sfx.playUiTap();
      this.style = createRandomStyle(this.style.bodyType);
      this.syncActiveStates();
      this.cb.onLiveStyleChange({ ...this.style });
    });

    document.getElementById('openStyleBtn')!.addEventListener('click', () => {
      sfx.playUiTap();
      this.stylePopover.classList.toggle('hidden');
      this.syncPreviewLoopState();
    });
    document.getElementById('closeStyleBtn')!.addEventListener('click', () => {
      this.stylePopover.classList.add('hidden');
      this.syncPreviewLoopState();
    });

    this.muteBtn.addEventListener('click', () => {
      const muted = sfx.toggleMute();
      this.muteBtn.textContent = muted ? '🔇' : '🔊';
    });

    const openChat = () => {
      sfx.playUiTap();
      this.stylePopover.classList.add('hidden');
      this.syncPreviewLoopState();
      this.chatBar.classList.remove('hidden');
      this.chatInput.focus();
    };
    const closeChat = () => {
      this.chatBar.classList.add('hidden');
      this.chatInput.blur();
    };

    document.getElementById('openChatBtn')!.addEventListener('click', () => {
      if (this.chatBar.classList.contains('hidden')) openChat();
      else closeChat();
    });
    document.getElementById('closeChatBtn')!.addEventListener('click', closeChat);

    this.chatBar.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = this.chatInput.value.trim();
      if (!text) {
        closeChat();
        return;
      }
      const now = Date.now();
      if (now - this.lastChatAt < 1400) {
        this.showToast('⏳ Çok hızlı yazıyorsun, 1 sn bekle!');
        return;
      }
      this.lastChatAt = now;
      this.cb.onChat(text);
      this.chatInput.value = '';
      if (window.innerWidth <= 768) closeChat();
    });

    window.addEventListener('keydown', (e) => {
      if (!this.joinOverlay.classList.contains('hidden')) return;
      if (e.key === 'Escape' && !this.chatBar.classList.contains('hidden')) {
        closeChat();
      } else if (e.key === 'Enter' && this.chatBar.classList.contains('hidden')) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'BUTTON') {
          e.preventDefault();
          openChat();
        }
      }
    });

    this.interactBtn.addEventListener('click', () => this.triggerInteract());
    this.propBtn.addEventListener('click', () => this.triggerPropAction());
    this.consumeBtn.addEventListener('click', () => this.cb.onConsumeHeldItem());

    this.enlightenPopup.addEventListener('click', () => {
      this.enlightenPopup.classList.add('hidden');
    });

    this.joinForm.addEventListener('submit', (e) => {
      e.preventDefault();
      this.joinError.textContent = '';
      const name = this.nameInput.value.trim();
      if (!name) {
        this.showJoinError('Önce adını yazmalısın!', 'name');
        return;
      }
      this.cb.onSubmitJoin(name, this.captchaInput.value, { ...this.style });
    });
  }

  private renderVisiblePreview() {
    const step = [0, 1, 0, 2][this.previewStepIdx & 3];
    if (!this.joinOverlay.classList.contains('hidden')) {
      this.atlas.renderCharacterPreview(this.avatarPreview, this.style, 0, step);
    } else if (!this.stylePopover.classList.contains('hidden')) {
      this.atlas.renderCharacterPreview(this.livePreview, this.style, 0, step);
    }
  }

  private syncPreviewLoopState() {
    const visible =
      !this.joinOverlay.classList.contains('hidden') ||
      !this.stylePopover.classList.contains('hidden');
    if (visible && !this.previewTimer) {
      this.renderVisiblePreview();
      this.previewTimer = setInterval(() => {
        this.previewStepIdx = (this.previewStepIdx + 1) & 3;
        this.renderVisiblePreview();
      }, 260);
    } else if (!visible && this.previewTimer) {
      clearInterval(this.previewTimer);
      this.previewTimer = null;
    }
  }

  private startPreviewLoop() {
    this.syncPreviewLoopState();
  }

  destroy() {
    if (this.previewTimer) {
      clearInterval(this.previewTimer);
      this.previewTimer = null;
    }
  }

  appendChatMessage(name: string, text: string, isSelf: boolean) {
    const row = document.createElement('div');
    row.className = isSelf ? 'chat-line self' : 'chat-line';
    const who = document.createElement('span');
    who.className = 'chat-author';
    who.textContent = `${name}: `;
    const body = document.createElement('span');
    body.className = 'chat-text';
    body.textContent = text;
    row.appendChild(who);
    row.appendChild(body);
    this.chatFeed.appendChild(row);
    while (this.chatFeed.children.length > 4) {
      this.chatFeed.removeChild(this.chatFeed.firstChild!);
    }
    setTimeout(() => {
      row.classList.add('fading');
      setTimeout(() => row.remove(), 450);
    }, 14_000);
  }

  showEnlightenmentPopup() {
    this.enlightenPopup.classList.remove('hidden');
    if (this.enlightenTimer) clearTimeout(this.enlightenTimer);
    this.enlightenTimer = setTimeout(() => {
      this.enlightenPopup.classList.add('hidden');
    }, 4200);
  }

  showToast(text: string) {
    this.localToast.textContent = text;
    this.localToast.classList.remove('hidden');
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.localToast.classList.add('hidden');
    }, 2400);
  }

  showJoinError(msg: string, field?: 'captcha' | 'name' | 'general') {
    sfx.playError();
    this.joinError.textContent = msg;
    this.joinForm.classList.remove('shake');
    void this.joinForm.offsetWidth;
    this.joinForm.classList.add('shake');
    if (field === 'captcha') this.captchaInput.focus();
    else if (field === 'name') this.nameInput.focus();
  }

  enterRoom() {
    sfx.playJoin();
    this.joinError.textContent = '';
    this.joinOverlay.classList.add('hidden');
    this.hud.classList.remove('hidden');
    this.syncPreviewLoopState();
  }

  returnToGate(reason?: string) {
    this.joinOverlay.classList.remove('hidden');
    this.hud.classList.add('hidden');
    this.stylePopover.classList.add('hidden');
    if (reason) this.joinError.textContent = reason;
    this.syncPreviewLoopState();
  }

  setOnline(online: boolean) {
    this.connDot.classList.toggle('offline', !online);
  }

  setPlayerCount(count: number) {
    this.playerCount.textContent = `${count} kişi`;
  }

  setNearbyTarget(target: { id: number; name: string } | null) {
    this.nearbyTarget = target;
    if (target) {
      this.interactBtn.disabled = false;
      this.interactBtn.classList.add('ready');
      this.interactBtn.textContent = `🤝 ${target.name} ile çak!`;
    } else {
      this.interactBtn.disabled = true;
      this.interactBtn.classList.remove('ready');
      this.interactBtn.textContent = 'Yakınlaş & Selamla';
    }
  }

  setNearbyProp(prop: FurnitureItem | null) {
    this.nearbyProp = prop;
    if (prop && prop.action) {
      this.propBtn.textContent = prop.action.label;
      this.propBtn.classList.remove('hidden');
    } else {
      this.propBtn.classList.add('hidden');
    }
  }

  setHeldItem(itemIdx: number) {
    const key = HELD_ITEMS[itemIdx] ?? 'none';
    if (key === 'none') {
      this.consumeBtn.classList.add('hidden');
      return;
    }
    const meta = HELD_ITEM_META[key];
    this.consumeBtn.textContent = `${meta.icon} ${meta.name} ${meta.useVerb}`;
    this.consumeBtn.classList.remove('hidden');
  }

  triggerEmote(emote: EmoteId) {
    const now = performance.now();
    if (now - this.lastEmoteAt < EMOTE_COOLDOWN_MS + 20) return;
    this.lastEmoteAt = now;
    this.cb.onEmote(emote);
    this.emoteBtns.forEach((b) => b.classList.add('cooling'));
    setTimeout(() => this.emoteBtns.forEach((b) => b.classList.remove('cooling')), EMOTE_COOLDOWN_MS + 20);
  }

  triggerInteract() {
    if (!this.nearbyTarget) {
      if (this.nearbyProp) this.triggerPropAction();
      return;
    }
    const now = performance.now();
    if (now - this.lastInteractAt < INTERACT_COOLDOWN_MS + 40) return;
    this.lastInteractAt = now;
    this.cb.onInteract(this.nearbyTarget.id);
    this.interactBtn.classList.add('cooling');
    setTimeout(() => this.interactBtn.classList.remove('cooling'), INTERACT_COOLDOWN_MS + 40);
  }

  triggerPropAction() {
    if (!this.nearbyProp) return;
    const now = performance.now();
    if (now - this.lastPropAt < 500) return;
    this.lastPropAt = now;
    this.cb.onPropAction(this.nearbyProp);
  }
}
