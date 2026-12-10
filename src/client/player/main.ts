import '../styles/main.css';
import {
  DISCO_THEME_NAMES,
  ITEM_REGISTRY,
  getItemByIndex,
  sanitizeStyle,
  type CharacterStyle,
  type HoldableItemId,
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

const TAVLA_QUOTES = [
  '🎲 Düşeş! (6-6) Masayı süpürdün!',
  '🎲 Hepyek! (1-1) Sağlık olsun...',
  '🀄 Okey attın! Taşlar havada uçuştu!',
  '🎲 Kapı aldın, rakip kırıldı!',
];

const DART_QUOTES = [
  '🎯 BULLSEYE! Tam 50 puan!',
  '🎯 Triple 20! 60 puan geldi!',
  '🎯 180! Profesyonel atış!',
  '🎯 Kenardan sıyırdı ama stil 10/10!',
];

const POOL_QUOTES = [
  '🎱 8 Numara köşe cebine girdi!',
  '🎱 Müthiş bant vuruşu! Masa alkışlıyor!',
  '🎱 Çift top birden girdi!',
];

const FOOSBALL_QUOTES = [
  '⚽ GOOOL! 90\'a takıldı!',
  '⚽ Kaleci kurtardı, kontratak!',
  '⚽ Fırfır yasak ama efsane gol!',
];

const GACHA_COMMON_POOL: readonly HoldableItemId[] = [
  'cocktail',
  'soda',
  'pizza',
  'glowstick',
  'leblebi',
  'seytan_gulduren',
  'coffee',
  'tea',
];

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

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
  const propCycleCounters = new Map<string, number>();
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
        if (typeof msg.discoTheme === 'number') world.setDiscoTheme(msg.discoTheme, false);
        if (msg.boardNotes) ui.setBoardNotes(msg.boardNotes);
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

      if (msg.t === 'confetti') {
        world.triggerGlobalConfetti(msg.x, msg.y);
        ui.showToast(`🎊 ${msg.by} konfeti patlattı!`);
        return;
      }

      if (msg.t === 'confetti_cd') {
        const sec = Math.max(1, Math.ceil(msg.remainMs / 1000));
        ui.showToast(`⏳ Konfeti için ${sec} sn bekle!`);
        return;
      }

      if (msg.t === 'disco') {
        world.setDiscoTheme(msg.theme, true);
        const themeName = DISCO_THEME_NAMES[msg.theme] ?? 'Neon Club';
        ui.showToast(`🪩 ${msg.by} pisti "${themeName}" moduna aldı!`);
        return;
      }

      if (msg.t === 'karaoke') {
        world.triggerGlobalKaraoke(msg.id);
        ui.showToast(`🎤 ${msg.by} karaoke sahnesinde!`);
        return;
      }

      if (msg.t === 'board') {
        ui.setBoardNotes(msg.notes);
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
    const { kind, items } = prop.action;

    // 1. Declarative item pickup (zero hardcoded item indices or ternaries!)
    if (kind === 'grab_item' && items && items.length > 0) {
      const cursor = propCycleCounters.get(prop.id) ?? 0;
      const itemId = items[cursor % items.length];
      propCycleCounters.set(prop.id, cursor + 1);
      const item = ITEM_REGISTRY[itemId];
      world.playLocalPropFX(kind, prop);
      world.setLocalHeldItemOptimistic(item.index);
      net.sendHoldItem(item.index);
      ui.showToast(item.pickupToast);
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

    // 3. Global synced venue actions (server-validated & spam-protected)
    if (kind === 'dj_drop') {
      net.sendBeatDrop();
      return;
    }
    if (kind === 'confetti') {
      net.sendConfetti();
      return;
    }
    if (kind === 'disco_theme') {
      net.sendDiscoTheme();
      return;
    }
    if (kind === 'karaoke') {
      net.sendKaraoke();
      return;
    }
    if (kind === 'memory_board') {
      ui.openBoardModal();
      return;
    }

    // 4. Surprise Gacha Machine (14% chance for rare Golden Cup!)
    if (kind === 'gacha') {
      const isRare = Math.random() < 0.14;
      const itemId: HoldableItemId = isRare ? 'golden_cup' : pickRandom(GACHA_COMMON_POOL);
      const item = ITEM_REGISTRY[itemId];
      world.playLocalPropFX(kind, prop, isRare ? 1 : 0);
      world.setLocalHeldItemOptimistic(item.index);
      net.sendHoldItem(item.index);
      ui.showToast(isRare ? item.pickupToast : `🎰 Sürpriz: ${item.icon} ${item.name} çıktı!`);
      return;
    }

    // 5. Purely client-side prop interactions (ZERO server traffic!)
    if (kind === 'play_jukebox') {
      const curIdx = trackIdx;
      trackIdx += 1;
      world.playLocalPropFX(kind, prop, curIdx);
      ui.showToast(JUKEBOX_TRACKS[curIdx % JUKEBOX_TRACKS.length]);
      return;
    }

    world.playLocalPropFX(kind, prop);
    if (kind === 'enlighten_snail') {
      ui.showEnlightenmentPopup();
    } else if (kind === 'play_arcade') {
      const score = 1200 + Math.floor(Math.random() * 880) * 10;
      ui.showToast(`🕹️ YENİ REKOR: ${score} PUAN!`);
    } else if (kind === 'take_photo' || kind === 'photo_arch') {
      ui.showToast(kind === 'photo_arch' ? '📸 Neon kemerde efsane kare!' : '📸 Polaroid flaş patladı!');
    } else if (kind === 'warm_firepit') {
      ui.showToast('🔥 Teras ateşi içini ısıttı!');
    } else if (kind === 'play_tavla') {
      ui.showToast(pickRandom(TAVLA_QUOTES));
    } else if (kind === 'play_darts') {
      ui.showToast(pickRandom(DART_QUOTES));
    } else if (kind === 'play_pool') {
      ui.showToast(pickRandom(POOL_QUOTES));
    } else if (kind === 'play_foosball') {
      ui.showToast(pickRandom(FOOSBALL_QUOTES));
    } else if (kind === 'admire_view') {
      ui.showToast(pickRandom(VISTA_QUOTES));
    }
  }

  function handleConsumeHeldItem() {
    if (!joined) return;
    const item = getItemByIndex(world.getLocalHeldItem());
    if (!item) return;

    // Client-side ONLY consume animation, particles, sound & toast!
    world.playLocalConsumeFX(item.index);
    ui.showToast(item.consumeToast);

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
    onBoardPost: (text) => {
      if (!joined) return;
      net.sendBoardPost(text);
      ui.showToast('📝 Notun hatıra panosuna asıldı!');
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
