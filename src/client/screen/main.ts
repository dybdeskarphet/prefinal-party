import '../styles/main.css';
import { PixiWorld } from '../engine/PixiWorld';
import { sfx } from '../engine/SoundFX';
import { ScreenNet } from './net';

async function bootstrap() {
  const canvas = document.getElementById('roomCanvas') as HTMLCanvasElement;
  const authOverlay = document.getElementById('authOverlay') as HTMLElement;
  const authForm = document.getElementById('authForm') as HTMLFormElement;
  const passwordInput = document.getElementById('screenPassword') as HTMLInputElement;
  const authError = document.getElementById('authError') as HTMLElement;

  const screenHud = document.getElementById('screenHud') as HTMLElement;
  const screenDot = document.getElementById('screenDot') as HTMLElement;
  const screenCount = document.getElementById('screenCount') as HTMLElement;
  const screenToast = document.getElementById('screenToast') as HTMLElement;
  const screenChatFeed = document.getElementById('screenChatFeed') as HTMLElement;
  const qrCard = document.getElementById('qrCard') as HTMLElement;
  const qrBox = document.getElementById('qrBox') as HTMLElement;
  const qrUrlLabel = document.getElementById('qrUrlLabel') as HTMLElement;
  const modDrawer = document.getElementById('modDrawer') as HTMLElement;
  const modList = document.getElementById('modList') as HTMLElement;
  const muteBtn = document.getElementById('btnScreenMute') as HTMLButtonElement;

  const world = new PixiWorld('full');
  await world.init(canvas);

  let screenToastTimer: ReturnType<typeof setTimeout> | null = null;
  function showScreenToast(text: string) {
    screenToast.textContent = text;
    screenToast.classList.remove('hidden');
    if (screenToastTimer) clearTimeout(screenToastTimer);
    screenToastTimer = setTimeout(() => screenToast.classList.add('hidden'), 3000);
  }

  function appendScreenChat(name: string, text: string) {
    const row = document.createElement('div');
    row.className = 'chat-line';
    const who = document.createElement('span');
    who.className = 'chat-author';
    who.textContent = `${name}: `;
    const body = document.createElement('span');
    body.className = 'chat-text';
    body.textContent = text;
    row.appendChild(who);
    row.appendChild(body);
    screenChatFeed.appendChild(row);
    while (screenChatFeed.children.length > 6) {
      screenChatFeed.removeChild(screenChatFeed.firstChild!);
    }
    setTimeout(() => {
      row.classList.add('fading');
      setTimeout(() => row.remove(), 500);
    }, 18_000);
  }

  const net = new ScreenNet({
    onStatus: (online) => screenDot.classList.toggle('offline', !online),
    onAuthLost: () => {
      screenHud.classList.add('hidden');
      authOverlay.classList.remove('hidden');
    },
    onBinaryTick: (tick) => world.applyBinaryTick(tick),
    onJson: (msg) => {
      if (msg.t === 'snapshot') {
        world.setSnapshot(msg.players, null);
      } else if (msg.t === 'ev') {
        world.applyControlEvent(msg);
      } else if (msg.t === 'beat') {
        world.triggerGlobalBeatDrop();
        showScreenToast(`💖 ${msg.by} BEAT DROP PATLATTI! 🎧`);
      } else if (msg.t === 'chat') {
        world.showChatBubble(msg.id, msg.text);
        appendScreenChat(msg.name, msg.text);
      }
    },
  });

  function renderModList() {
    const list = world.getPlayersList();
    if (list.length === 0) {
      modList.innerHTML = '<div style="font-size:12px;color:#ccb8c7;padding:8px 0;">Henüz kimse yok.</div>';
      return;
    }
    modList.innerHTML = '';
    for (const p of list) {
      const row = document.createElement('div');
      row.className = 'mod-row';
      const span = document.createElement('span');
      span.textContent = p.name;
      const kick = document.createElement('button');
      kick.type = 'button';
      kick.className = 'kick-btn';
      kick.textContent = 'Çıkar';
      kick.addEventListener('click', () => net.kickPlayer(p.id));
      row.appendChild(span);
      row.appendChild(kick);
      modList.appendChild(row);
    }
  }

  world.onCountChange = (count) => {
    screenCount.textContent = `${count} kişi içeride`;
    if (!modDrawer.classList.contains('hidden')) renderModList();
  };

  async function loadQr(publicUrl: string) {
    qrUrlLabel.textContent = (publicUrl || location.host).replace(/^https?:\/\//, '');
    try {
      const res = await fetch('/api/qr');
      if (res.ok) qrBox.innerHTML = await res.text();
    } catch {
      // ignore
    }
  }

  function unlockScreen(publicUrl: string) {
    authOverlay.classList.add('hidden');
    screenHud.classList.remove('hidden');
    void loadQr(publicUrl);
    net.connect();
  }

  authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    authError.textContent = '';
    try {
      const res = await fetch('/api/screen-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput.value }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (res.ok && data.ok) {
        sfx.playJoin();
        passwordInput.value = '';
        const st = (await (await fetch('/api/screen-status')).json()) as { publicUrl: string };
        unlockScreen(st.publicUrl);
      } else {
        sfx.playError();
        authError.textContent = data.error || 'Şifre yanlış!';
        authForm.classList.remove('shake');
        void authForm.offsetWidth;
        authForm.classList.add('shake');
        passwordInput.select();
      }
    } catch {
      authError.textContent = 'Sunucuya ulaşılamadı.';
    }
  });

  // Projector controls & keyboard shortcuts
  const toggleMute = () => {
    const muted = sfx.toggleMute();
    muteBtn.textContent = muted ? '🔇' : '🔊';
  };
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) void document.documentElement.requestFullscreen?.();
    else void document.exitFullscreen?.();
  };

  muteBtn.addEventListener('click', toggleMute);
  qrCard.addEventListener('click', () => qrCard.classList.toggle('large'));
  document.getElementById('btnToggleQr')!.addEventListener('click', () => qrCard.classList.toggle('hidden'));
  document.getElementById('btnModDrawer')!.addEventListener('click', () => {
    modDrawer.classList.toggle('hidden');
    if (!modDrawer.classList.contains('hidden')) renderModList();
  });
  document.getElementById('closeModBtn')!.addEventListener('click', () => modDrawer.classList.add('hidden'));
  document.getElementById('btnFullscreen')!.addEventListener('click', toggleFullscreen);

  window.addEventListener('keydown', (e) => {
    if (!authOverlay.classList.contains('hidden')) return;
    if (e.key === 'q' || e.key === 'Q') qrCard.classList.toggle('hidden');
    if (e.key === 's' || e.key === 'S') toggleMute();
    if (e.key === 'f' || e.key === 'F') toggleFullscreen();
    if (e.key === 'm' || e.key === 'M') {
      modDrawer.classList.toggle('hidden');
      if (!modDrawer.classList.contains('hidden')) renderModList();
    }
  });

  try {
    const st = (await (await fetch('/api/screen-status')).json()) as { authed: boolean; publicUrl: string };
    if (st.authed) unlockScreen(st.publicUrl);
  } catch {
    // stay on password gate
  }
}

void bootstrap();
