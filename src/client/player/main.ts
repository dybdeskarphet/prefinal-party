import '../styles/main.css';
import {
  DISCO_THEME_NAMES,
  ITEM_REGISTRY,
  getItemByIndex,
  sanitizeStyle,
  type CharacterStyle,
} from '../../shared/constants';
import type { FurnitureItem } from '../../shared/roomMap';
import { PixiWorld } from '../engine/PixiWorld';
import { PlayerInput } from './input';
import { PlayerNet } from './net';
import { PlayerUI, createRandomStyle } from './ui';

const STORAGE_KEY = 'prefinal_party_player_v2';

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
  let activeBuildId: string | null = null;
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
        if (msg.buildId) {
          if (activeBuildId && activeBuildId !== msg.buildId) {
            window.location.reload();
            return;
          }
          activeBuildId = msg.buildId;
        }
        joined = true;
        localPlayerId = msg.id;
        autoReconnecting = false;
        sessionToken = msg.token;
        saveSession({ name: playerName, token: sessionToken, style: ui.style });
        world.setSnapshot(msg.players, msg.id);
        if (typeof msg.discoTheme === 'number') world.setDiscoTheme(msg.discoTheme, false);
        const notes = msg.boardNotes ?? [];
        ui.setBoardNotes(notes);
        world.setWishCount(notes.length);
        if (msg.halay) world.setHalayState(msg.halay, false);
        ui.enterRoom();
        return;
      }

      if (msg.t === 'ev') {
        world.applyControlEvent(msg);
        return;
      }

      if (msg.t === 'beat') {
        world.triggerGlobalBeatDrop();
        ui.showToast(`*${msg.by} beat drop atar*`);
        return;
      }

      if (msg.t === 'beat_cd') {
        const sec = Math.max(1, Math.ceil(msg.remainMs / 1000));
        ui.showToast(`Beat Drop için ${sec} sn bekle`);
        return;
      }

      if (msg.t === 'confetti') {
        world.triggerGlobalConfetti(msg.x, msg.y);
        ui.showToast(`*${msg.by} konfeti patlatır*`);
        return;
      }

      if (msg.t === 'confetti_cd') {
        const sec = Math.max(1, Math.ceil(msg.remainMs / 1000));
        ui.showToast(`Konfeti için ${sec} sn bekle`);
        return;
      }

      if (msg.t === 'disco') {
        world.setDiscoTheme(msg.theme, true);
        const themeName = DISCO_THEME_NAMES[msg.theme] ?? 'Neon Club';
        ui.showToast(`*${msg.by} ışıkları değiştirir (${themeName})*`);
        return;
      }

      if (msg.t === 'karaoke') {
        world.triggerGlobalKaraoke(msg.id);
        ui.showToast(`*${msg.by} karaoke söyler*`);
        return;
      }

      if (msg.t === 'halay') {
        world.setHalayState({ members: msg.members, elapsedMs: msg.elapsedMs }, true, msg.action);
        if (msg.action === 'start' && msg.by) {
          ui.showToast(`*${msg.by} halay başlatır*`);
        } else if (msg.action === 'join' && msg.by) {
          ui.showToast(`*${msg.by} halaya katılır*`);
        }
        return;
      }

      if (msg.t === 'prop_fx') {
        world.triggerSyncedPropFX(msg.id, msg.propId, msg.kind, msg.note, msg.extra ?? 0);
        if (msg.id === localPlayerId && msg.kind === 'enlighten_snail') {
          ui.showEnlightenmentPopup();
        }
        return;
      }

      if (msg.t === 'prop_fx_cd') {
        const sec = Math.max(1, Math.ceil(msg.remainMs / 1000));
        ui.showToast(`Biraz bekle (${sec} sn)`);
        return;
      }

      if (msg.t === 'board') {
        ui.setBoardNotes(msg.notes);
        world.setWishCount(msg.notes.length);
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

    // 1. Declarative item pickup (multi-item bars/samovar open a choice menu!)
    if (kind === 'grab_item' && items && items.length > 0) {
      const equipItem = (itemId: (typeof items)[number]) => {
        const item = ITEM_REGISTRY[itemId];
        world.playLocalPropFX(kind, prop);
        world.setLocalHeldItemOptimistic(item.index);
        world.showLocalActionStatus(item.pickupToast);
        net.sendHoldItem(item.index);
      };
      if (items.length > 1) {
        ui.openDrinkPicker(items, equipItem);
      } else {
        equipItem(items[0]);
      }
      return;
    }

    // 2. Synced sitting on any chair, armchair, barstool, floor cushion, or sofa
    if (kind === 'sit' && prop.seats && prop.seats.length > 0) {
      const ok = world.sitLocalOptimistic(prop);
      if (!ok) {
        ui.showToast('Bu koltuk dolu');
        return;
      }
      net.sendSit(prop.id);
      world.showLocalActionStatus('*oturur*');
      return;
    }

    // 3. Dedicated global venue actions & New Year Wish Tree modal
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
    if (kind === 'wish_tree') {
      ui.openBoardModal();
      return;
    }

    // 4. All other interactive props broadcast synced FX to everyone (with server cooldown!)
    net.sendPropFx(prop.id);
  }

  function handleConsumeHeldItem() {
    if (!joined) return;
    const item = getItemByIndex(world.getLocalHeldItem());
    if (!item) return;

    world.playLocalConsumeFX(item.index);
    world.showLocalActionStatus(item.consumeToast);
    if (item.id === 'seytan_gulduren') {
      ui.triggerSeytanTripScreen(5000);
    }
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
      world.setLocalStyleOptimistic(style);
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
    onHalayToggle: () => {
      if (!joined) return;
      if (world.isLocalInHalay()) net.sendHalayLeave();
      else net.sendHalayJoin();
    },
    onChat: (text) => {
      if (!joined) return;
      net.sendChat(text);
    },
    onBoardPost: (text) => {
      if (!joined) return;
      net.sendBoardPost(text);
      world.showLocalActionStatus('*dilek asar*');
    },
  });

  world.onCountChange = (count) => ui.setPlayerCount(count);
  world.onNearbyPlayerChange = (target) => ui.setNearbyTarget(target);
  world.onNearbyPropChange = (prop) => ui.setNearbyProp(prop);
  world.onPropSpriteClick = (prop) => handlePropAction(prop);
  world.onLocalHeldItemChange = (itemIdx) => ui.setHeldItem(itemIdx);

  const input = new PlayerInput(
    document.getElementById('dpad') as HTMLElement,
    document.getElementById('dpadNub') as HTMLElement,
    {
      isActive: () => joined && !world.isLocalInHalay(),
      onDirection: (dx, dy) => {
        world.setLocalInput(dx, dy);
        net.sendInput(dx, dy);
      },
      onInteractKey: () => ui.triggerInteract(),
    }
  );

  world.onHalayUiChange = (state) => {
    if (state.inHalay) input.reset();
    ui.setHalayState(state);
  };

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
