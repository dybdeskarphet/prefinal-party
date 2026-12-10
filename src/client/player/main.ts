import '../styles/main.css';
import {
  HELD_ITEMS,
  HELD_ITEM_META,
  sanitizeStyle,
  type CharacterStyle,
} from '../../shared/constants';
import type { FurnitureItem } from '../../shared/roomMap';
import { PixiWorld } from '../engine/PixiWorld';
import { PlayerInput } from './input';
import { PlayerNet } from './net';
import { PlayerUI, createRandomStyle } from './ui';

const STORAGE_KEY = 'prefinal_party_player_v2';

const JUKEBOX_TRACKS = [
  '♪ İyi Bir EM (Synthwave Remix)',
  '♪ Prefinal Lo-Fi Beats',
  '♪ Sabaha Kadar Neon Groove',
  '♪ Vize Sonrası Rahatlama Mix',
  '♪ Midnight Pixel Club',
];

const VISTA_QUOTES = [
  '🕰️ Saat Kulesi ve ışıklı köprü gece manzarası efsane!',
  '🌠 Yıldız kaydı! Finalden AA dileği tutuldu!',
  '🌙 Teras esintisi ve şehir ışıkları iyi geldi...',
];

interface SavedSession {
  name?: string;
  token?: string | null;
  style?: Partial<CharacterStyle>;
}

function loadSession(): SavedSession {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') as SavedSession;
  } catch {
    return {};
  }
}

function saveSession(data: SavedSession) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

async function bootstrap() {
  const canvas = document.getElementById('roomCanvas') as HTMLCanvasElement;
  const world = new PixiWorld('follow');
  await world.init(canvas);

  const saved = loadSession();
  let playerName = saved.name || '';
  let sessionToken: string | null = saved.token || null;
  let lastCaptcha = '';
  let joined = false;
  let localPlayerId: number | null = null;
  let autoReconnecting = false;
  let trackIdx = 0;
  let drinkToggle = 0;
  let styleSyncTimer: ReturnType<typeof setTimeout> | null = null;

  const initialStyle = saved.style ? sanitizeStyle(saved.style) : createRandomStyle();

  const net = new PlayerNet({
    onStatus: (online) => ui.setOnline(online),
    onBinaryTick: (tick) => world.applyBinaryTick(tick),
    onJson: (msg) => {
      if (msg.t === 'join_error') {
        if ((autoReconnecting || joined) && msg.field === 'captcha') {
          autoReconnecting = false;
          sessionToken = null;
          joined = false;
          net.stopReconnect();
          saveSession({ name: playerName, token: null, style: ui.style });
          ui.returnToGate('Oturum yenilendi, güvenlik sorusunu tekrar cevapla!');
          return;
        }
        ui.showJoinError(msg.error, msg.field);
        return;
      }

      if (msg.t === 'welcome') {
        joined = true;
        localPlayerId = msg.id;
        autoReconnecting = false;
        sessionToken = msg.token;
        saveSession({ name: playerName, token: sessionToken, style: ui.style });
        world.setSnapshot(msg.players, msg.id);
        ui.enterRoom();
        return;
      }

      if (msg.t === 'ev') {
        world.applyControlEvent(msg);
        return;
      }

      if (msg.t === 'beat') {
        world.triggerGlobalBeatDrop();
        ui.showToast(`💖 ${msg.by} BEAT DROP PATLATTI! 🎧`);
        return;
      }

      if (msg.t === 'beat_cd') {
        const sec = Math.max(1, Math.ceil(msg.remainMs / 1000));
        ui.showToast(`⏳ Beat Drop için ${sec} sn bekle!`);
        return;
      }

      if (msg.t === 'chat') {
        world.showChatBubble(msg.id, msg.text);
        ui.appendChatMessage(msg.name, msg.text, msg.id === localPlayerId);
        return;
      }

      if (msg.t === 'kicked') {
        joined = false;
        sessionToken = null;
        net.stopReconnect();
        saveSession({ name: playerName, token: null, style: ui.style });
        ui.returnToGate(msg.reason);
      }
    },
  });

  function handlePropAction(prop: FurnitureItem) {
    if (!joined || !prop.action) return;
    const kind = prop.action.kind;

    // 1. Grabbing a held item: sync ONLY the tiny 3-bit item index so everyone sees it in hand!
    if (kind === 'grab_drink') {
      const barDrinks = [1, 2, 6] as const; // 1=cocktail, 2=soda, 6=seytan_gulduren
      const itemIdx = barDrinks[drinkToggle % barDrinks.length];
      drinkToggle = (drinkToggle + 1) % barDrinks.length;
      world.playLocalPropFX(kind, prop);
      world.setLocalHeldItemOptimistic(itemIdx);
      net.sendHoldItem(itemIdx);
      const msg =
        itemIdx === 1
          ? '🍹 Neon kokteyl aldın!'
          : itemIdx === 2
            ? '🥤 Buzlu soda aldın!'
            : '🍷 Şeytan Güldüren aldın!';
      ui.showToast(msg);
      return;
    }

    if (kind === 'grab_pizza') {
      world.playLocalPropFX(kind, prop);
      world.setLocalHeldItemOptimistic(3); // 3=pizza
      net.sendHoldItem(3);
      ui.showToast('🍕 Sıcacık bir dilim pizza kaptın!');
      return;
    }

    if (kind === 'grab_leblebi') {
      world.playLocalPropFX(kind, prop);
      world.setLocalHeldItemOptimistic(5); // 5=leblebi
      net.sendHoldItem(5);
      ui.showToast('🥜 Taze kavrulmuş Çorum leblebisi kaptın!');
      return;
    }

    if (kind === 'grab_glowstick') {
      world.playLocalPropFX(kind, prop);
      world.setLocalHeldItemOptimistic(4); // 4=glowstick
      net.sendHoldItem(4);
      ui.showToast('✨ Neon glowstick aldın, dans pistine!');
      return;
    }

    // 2. Synced Sitting on ANY chair, armchair, barstool, or 3-seater sofa!
    if (kind === 'sit' && prop.seats && prop.seats.length > 0) {
      const ok = world.sitLocalOptimistic(prop);
      if (!ok) {
        ui.showToast('🛋️ Bu koltuk tamamen dolu!');
        return;
      }
      net.sendSit(prop.id);
      ui.showToast('🪑 Oturdun! Kalkmak için hareket et.');
      return;
    }

    // 3. Global Beat Drop (10s server cooldown, synced heart shockwave to everyone!)
    if (kind === 'dj_drop') {
      net.sendBeatDrop();
      return;
    }

    // 4. Purely client-side prop interactions (ZERO server traffic!)
    world.playLocalPropFX(kind, prop);
    if (kind === 'enlighten_snail') {
      ui.showEnlightenmentPopup();
    } else if (kind === 'play_arcade') {
      const score = 1200 + Math.floor(Math.random() * 880) * 10;
      ui.showToast(`🕹️ YENİ REKOR: ${score} PUAN!`);
    } else if (kind === 'play_jukebox') {
      const track = JUKEBOX_TRACKS[trackIdx % JUKEBOX_TRACKS.length];
      trackIdx += 1;
      ui.showToast(track);
    } else if (kind === 'take_photo') {
      ui.showToast('📸 Flaş patladı! Harika poz!');
    } else if (kind === 'admire_view') {
      ui.showToast(VISTA_QUOTES[Math.floor(Math.random() * VISTA_QUOTES.length)]);
    }
  }

  function handleConsumeHeldItem() {
    if (!joined) return;
    const itemIdx = world.getLocalHeldItem();
    const key = HELD_ITEMS[itemIdx] ?? 'none';
    if (key === 'none') return;

    // Client-side ONLY consume animation, particles, sound & toast!
    world.playLocalConsumeFX(itemIdx);
    ui.showToast(HELD_ITEM_META[key].toast);

    // Server only gets "item = 0" so others simply see the item disappear from your hand
    world.setLocalHeldItemOptimistic(0);
    net.sendHoldItem(0);
  }

  const ui = new PlayerUI(world.atlas, playerName, initialStyle, {
    onSubmitJoin: (name, captcha, style) => {
      if (!sessionToken && captcha.replace(/[\s.]+/g, '').toLowerCase() !== 'em') {
        ui.showJoinError('Olmadı! Hocanın notlarını hatırla: "İyi bir ..."', 'captcha');
        return;
      }
      playerName = name;
      lastCaptcha = captcha;
      autoReconnecting = false;
      saveSession({ name: playerName, token: sessionToken, style });
      net.connectAndJoin(() => ({
        name: playerName,
        captcha: lastCaptcha,
        token: sessionToken,
        style: ui.style,
      }));
    },
    onLiveStyleChange: (style) => {
      saveSession({ name: playerName, token: sessionToken, style });
      // Instant 0ms visual feedback on your own character
      world.setLocalStyleOptimistic(style);
      // Trailing debounce guarantees your exact final choice ALWAYS reaches the server without being dropped
      if (styleSyncTimer) clearTimeout(styleSyncTimer);
      styleSyncTimer = setTimeout(() => {
        styleSyncTimer = null;
        if (joined) net.sendStyle({ ...ui.style });
      }, 220);
    },
    onEmote: (emote) => {
      if (!joined) return;
      world.spawnOptimisticEmote(emote);
      net.sendEmote(emote);
    },
    onInteract: (targetId) => {
      if (!joined) return;
      net.sendInteract(targetId);
    },
    onPropAction: handlePropAction,
    onConsumeHeldItem: handleConsumeHeldItem,
    onChat: (text) => {
      if (!joined) return;
      net.sendChat(text);
    },
  });

  world.onCountChange = (count) => ui.setPlayerCount(count);
  world.onNearbyPlayerChange = (target) => ui.setNearbyTarget(target);
  world.onNearbyPropChange = (prop) => ui.setNearbyProp(prop);
  world.onLocalHeldItemChange = (itemIdx) => ui.setHeldItem(itemIdx);

  new PlayerInput(
    document.getElementById('dpad') as HTMLElement,
    document.getElementById('dpadNub') as HTMLElement,
    {
      isActive: () => joined,
      onDirection: (dx, dy) => {
        world.setLocalInput(dx, dy);
        net.sendInput(dx, dy);
      },
      onInteractKey: () => ui.triggerInteract(),
    }
  );

  if (sessionToken && playerName) {
    autoReconnecting = true;
    net.connectAndJoin(() => ({
      name: playerName,
      captcha: '',
      token: sessionToken,
      style: ui.style,
    }));
  }
}

void bootstrap();
