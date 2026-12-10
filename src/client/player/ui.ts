import {
  EMOTES,
  EMOTE_COOLDOWN_MS,
  INTERACT_COOLDOWN_MS,
  ITEM_REGISTRY,
  getItemByIndex,
  type CharacterStyle,
  type EmoteId,
  type HoldableItemId,
} from '../../shared/constants';
import type { BoardNote } from '../../shared/protocol';
import type { FurnitureItem } from '../../shared/roomMap';
import { sfx } from '../engine/SoundFX';
import type { SpriteAtlas } from '../engine/SpriteAtlas';
import { ChatFeed } from '../shared/ChatFeed';
import { StylePicker, createRandomStyle } from './StylePicker';

export { createRandomStyle };

export interface PlayerUICallbacks {
  onSubmitJoin: (name: string, captcha: string, style: CharacterStyle) => void;
  onLiveStyleChange: (style: CharacterStyle) => void;
  onEmote: (emote: EmoteId) => void;
  onInteract: (targetId: number) => void;
  onPropAction: (prop: FurnitureItem) => void;
  onConsumeHeldItem: () => void;
  onHalayToggle: () => void;
  onChat: (text: string) => void;
  onBoardPost: (text: string) => void;
}

export class PlayerUI {
  readonly joinOverlay = document.getElementById('joinOverlay') as HTMLElement;
  readonly joinForm = document.getElementById('joinForm') as HTMLFormElement;
  readonly nameInput = document.getElementById('nameInput') as HTMLInputElement;
  readonly captchaInput = document.getElementById('captchaInput') as HTMLInputElement;
  readonly joinError = document.getElementById('joinError') as HTMLElement;

  readonly hud = document.getElementById('hud') as HTMLElement;
  readonly connDot = document.getElementById('connDot') as HTMLElement;
  readonly playerCount = document.getElementById('playerCount') as HTMLElement;
  readonly interactBtn = document.getElementById('interactBtn') as HTMLButtonElement;
  readonly propBtn = document.getElementById('propBtn') as HTMLButtonElement;
  readonly consumeBtn = document.getElementById('consumeBtn') as HTMLButtonElement;
  readonly halayBtn = document.getElementById('halayBtn') as HTMLButtonElement;
  readonly dpad = document.getElementById('dpad') as HTMLElement;
  readonly drinkPicker = document.getElementById('drinkPicker') as HTMLElement;
  readonly seytanFx = document.getElementById('seytanFx') as HTMLElement;
  readonly roomCanvas = document.getElementById('roomCanvas') as HTMLCanvasElement;
  readonly localToast = document.getElementById('localToast') as HTMLElement;
  readonly enlightenPopup = document.getElementById('enlightenPopup') as HTMLElement;
  readonly emoteBar = document.getElementById('emoteBar') as HTMLElement;
  readonly stylePopover = document.getElementById('stylePopover') as HTMLElement;
  readonly muteBtn = document.getElementById('muteBtn') as HTMLButtonElement;
  readonly chatBar = document.getElementById('chatBar') as HTMLFormElement;
  readonly chatInput = document.getElementById('chatInput') as HTMLInputElement;
  readonly boardModal = document.getElementById('boardModal') as HTMLElement;
  readonly boardNotesEl = document.getElementById('boardNotes') as HTMLElement;
  readonly boardForm = document.getElementById('boardForm') as HTMLFormElement;
  readonly boardInput = document.getElementById('boardInput') as HTMLInputElement;

  private chatFeed: ChatFeed;
  private picker: StylePicker;
  private emoteBtns: HTMLButtonElement[] = [];
  private lastEmoteAt = 0;
  private lastInteractAt = 0;
  private lastPropAt = 0;
  private lastChatAt = 0;
  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private enlightenTimer: ReturnType<typeof setTimeout> | null = null;
  private seytanTimer: ReturnType<typeof setTimeout> | null = null;
  private nearbyTarget: { id: number; name: string } | null = null;
  private nearbyProp: FurnitureItem | null = null;

  private atlas: SpriteAtlas;
  private cb: PlayerUICallbacks;

  constructor(atlas: SpriteAtlas, initialName: string, initialStyle: CharacterStyle, cb: PlayerUICallbacks) {
    this.atlas = atlas;
    this.cb = cb;

    if (initialName) this.nameInput.value = initialName;

    this.chatFeed = new ChatFeed(document.getElementById('chatFeed') as HTMLElement, 4, 14_000);
    this.picker = new StylePicker(
      atlas,
      initialStyle,
      [
        {
          isVisible: () => !this.joinOverlay.classList.contains('hidden'),
          previewCanvas: document.getElementById('avatarPreview') as HTMLCanvasElement,
          btnFem: document.getElementById('btnBodyFeminine') as HTMLButtonElement,
          btnCls: document.getElementById('btnBodyClassic') as HTMLButtonElement,
          btnRandomize: document.getElementById('btnRandomize') as HTMLButtonElement,
          outfitSwatches: document.getElementById('outfitSwatches') as HTMLElement,
          hairSwatches: document.getElementById('hairSwatches') as HTMLElement,
          skinSwatches: document.getElementById('skinSwatches') as HTMLElement,
          outfitChips: document.getElementById('outfitChips') as HTMLElement,
          hairChips: document.getElementById('hairChips') as HTMLElement,
          live: false,
        },
        {
          isVisible: () => !this.stylePopover.classList.contains('hidden'),
          previewCanvas: document.getElementById('livePreview') as HTMLCanvasElement,
          btnFem: document.getElementById('liveBodyFeminine') as HTMLButtonElement,
          btnCls: document.getElementById('liveBodyClassic') as HTMLButtonElement,
          btnRandomize: document.getElementById('liveRandomize') as HTMLButtonElement,
          outfitSwatches: document.getElementById('liveSwatches') as HTMLElement,
          hairSwatches: document.getElementById('liveHairSwatches') as HTMLElement,
          skinSwatches: document.getElementById('liveSkinSwatches') as HTMLElement,
          outfitChips: document.getElementById('liveOutfitChips') as HTMLElement,
          hairChips: document.getElementById('liveHairChips') as HTMLElement,
          live: true,
        },
      ],
      cb.onLiveStyleChange
    );

    this.buildEmoteButtons();
    this.bindEvents();
  }

  get style(): CharacterStyle {
    return this.picker.style;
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

  private bindEvents() {
    document.getElementById('openStyleBtn')!.addEventListener('click', () => {
      sfx.playUiTap();
      this.stylePopover.classList.toggle('hidden');
      this.picker.syncPreviewLoop();
    });
    document.getElementById('closeStyleBtn')!.addEventListener('click', () => {
      this.stylePopover.classList.add('hidden');
      this.picker.syncPreviewLoop();
    });

    this.muteBtn.addEventListener('click', () => {
      const muted = sfx.toggleMute();
      this.muteBtn.textContent = muted ? '🔇' : '🔊';
    });

    const openChat = () => {
      sfx.playUiTap();
      this.stylePopover.classList.add('hidden');
      this.picker.syncPreviewLoop();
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
        this.showToast('Çok hızlı yazıyorsun, 1 sn bekle');
        return;
      }
      this.lastChatAt = now;
      this.cb.onChat(text);
      this.chatInput.value = '';
      if (window.innerWidth <= 768) closeChat();
    });

    window.addEventListener('keydown', (e) => {
      if (!this.joinOverlay.classList.contains('hidden')) return;
      if (e.key === 'Escape' && !this.boardModal.classList.contains('hidden')) {
        this.boardModal.classList.add('hidden');
      } else if (e.key === 'Escape' && !this.drinkPicker.classList.contains('hidden')) {
        this.closeDrinkPicker();
      } else if (e.key === 'Escape' && !this.chatBar.classList.contains('hidden')) {
        closeChat();
      } else if (
        e.key === 'Enter' &&
        this.chatBar.classList.contains('hidden') &&
        this.boardModal.classList.contains('hidden')
      ) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'BUTTON') {
          e.preventDefault();
          openChat();
        }
      }
    });

    document.getElementById('closeBoardBtn')!.addEventListener('click', () => {
      this.boardModal.classList.add('hidden');
    });
    this.boardModal.addEventListener('click', (e) => {
      if (e.target === this.boardModal) this.boardModal.classList.add('hidden');
    });
    this.boardForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = this.boardInput.value.trim();
      if (!text) return;
      this.cb.onBoardPost(text);
      this.boardInput.value = '';
    });

    this.interactBtn.addEventListener('click', () => this.triggerInteract());
    this.propBtn.addEventListener('click', () => this.triggerPropAction());
    this.consumeBtn.addEventListener('click', () => this.cb.onConsumeHeldItem());
    this.halayBtn.addEventListener('click', () => this.cb.onHalayToggle());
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

  destroy() {
    this.picker.destroy();
  }

  appendChatMessage(name: string, text: string, isSelf: boolean) {
    this.chatFeed.append(name, text, isSelf);
  }

  openBoardModal() {
    this.boardModal.classList.remove('hidden');
    this.boardInput.focus();
  }

  setBoardNotes(notes: readonly BoardNote[]) {
    this.boardNotesEl.innerHTML = '';
    if (notes.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'board-note';
      empty.style.opacity = '0.75';
      empty.textContent = 'Henüz dilek asılmadı — ilk dilek kağıdını sen as!';
      this.boardNotesEl.appendChild(empty);
      return;
    }
    for (const n of notes) {
      const row = document.createElement('div');
      row.className = 'board-note';
      const author = document.createElement('span');
      author.className = 'board-note-author';
      author.textContent = `${n.by}:`;
      const body = document.createElement('span');
      body.textContent = n.text;
      row.appendChild(author);
      row.appendChild(body);
      this.boardNotesEl.appendChild(row);
    }
  }

  triggerSeytanTripScreen(durationMs = 5000) {
    this.seytanFx.classList.remove('hidden');
    this.roomCanvas.classList.add('seytan-trip');
    if (this.seytanTimer) clearTimeout(this.seytanTimer);
    this.seytanTimer = setTimeout(() => {
      this.seytanFx.classList.add('hidden');
      this.roomCanvas.classList.remove('seytan-trip');
      this.seytanTimer = null;
    }, durationMs);
  }

  openDrinkPicker(items: readonly HoldableItemId[], onPick: (itemId: HoldableItemId) => void) {
    if (!this.drinkPicker.classList.contains('hidden')) {
      this.closeDrinkPicker();
      return;
    }
    this.drinkPicker.innerHTML = '';
    for (const id of items) {
      const def = ITEM_REGISTRY[id];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'drink-opt-btn';
      btn.textContent = `${def.icon} ${def.name}`;
      btn.addEventListener('click', () => {
        this.closeDrinkPicker();
        onPick(id);
      });
      this.drinkPicker.appendChild(btn);
    }
    this.drinkPicker.classList.remove('hidden');
  }

  closeDrinkPicker() {
    this.drinkPicker.classList.add('hidden');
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
    this.localToast.classList.toggle('status-action', text.startsWith('*') && text.endsWith('*'));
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
    this.picker.syncPreviewLoop();
  }

  returnToGate(reason?: string) {
    this.joinOverlay.classList.remove('hidden');
    this.hud.classList.add('hidden');
    this.stylePopover.classList.add('hidden');
    if (reason) this.joinError.textContent = reason;
    this.picker.syncPreviewLoop();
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
    if (this.nearbyProp?.id !== prop?.id) {
      this.closeDrinkPicker();
    }
    this.nearbyProp = prop;
    if (prop && prop.action) {
      this.propBtn.textContent = prop.action.label;
      this.propBtn.classList.remove('hidden');
    } else {
      this.propBtn.classList.add('hidden');
    }
  }

  setHeldItem(itemIdx: number) {
    const item = getItemByIndex(itemIdx);
    if (!item) {
      this.consumeBtn.classList.add('hidden');
      return;
    }
    this.consumeBtn.textContent = `${item.icon} ${item.name} ${item.useVerb}`;
    this.consumeBtn.classList.remove('hidden');
  }

  setHalayState(state: { inHalay: boolean; inZone: boolean; count: number }) {
    this.dpad.classList.toggle('locked', state.inHalay);
    if (state.inHalay) {
      this.closeDrinkPicker();
      this.halayBtn.textContent = 'Halaydan Çık';
      this.halayBtn.classList.add('in-halay');
      this.halayBtn.classList.remove('hidden');
      return;
    }
    this.halayBtn.classList.remove('in-halay');
    if (state.inZone) {
      this.halayBtn.textContent = state.count > 0 ? `Halaya Katıl (${state.count})` : 'Halay Başlat';
      this.halayBtn.classList.remove('hidden');
    } else {
      this.halayBtn.classList.add('hidden');
    }
  }

  private triggerEmote(emote: EmoteId) {
    const now = Date.now();
    if (now - this.lastEmoteAt < EMOTE_COOLDOWN_MS) return;
    this.lastEmoteAt = now;
    this.cb.onEmote(emote);
    for (const b of this.emoteBtns) b.classList.add('cooling');
    setTimeout(() => {
      for (const b of this.emoteBtns) b.classList.remove('cooling');
    }, EMOTE_COOLDOWN_MS);
  }

  triggerPropAction() {
    if (!this.nearbyProp) return;
    const now = Date.now();
    if (now - this.lastPropAt < 550) return;
    this.lastPropAt = now;
    this.cb.onPropAction(this.nearbyProp);
  }

  triggerInteract() {
    if (!this.nearbyTarget) {
      if (this.nearbyProp) this.triggerPropAction();
      return;
    }
    const now = Date.now();
    if (now - this.lastInteractAt < INTERACT_COOLDOWN_MS) return;
    this.lastInteractAt = now;
    this.cb.onInteract(this.nearbyTarget.id);
    this.interactBtn.classList.add('cooling');
    setTimeout(() => this.interactBtn.classList.remove('cooling'), INTERACT_COOLDOWN_MS);
  }
}
