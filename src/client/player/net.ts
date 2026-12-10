import type { CharacterStyle, EmoteId } from '../../shared/constants';
import {
  decodeBinaryTick,
  type DecodedBinaryTick,
  type ServerJsonMessage,
} from '../../shared/protocol';

export interface PlayerNetCallbacks {
  onStatus: (online: boolean) => void;
  onJson: (msg: ServerJsonMessage) => void;
  onBinaryTick: (tick: DecodedBinaryTick) => void;
}

export class PlayerNet {
  private ws: WebSocket | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private lastRecvAt = 0;
  private lastPayloadFn: (() => { name: string; captcha: string; token: string | null; style: CharacterStyle }) | null = null;
  private shouldReconnect = false;
  private pendingJoin: (() => void) | null = null;
  private callbacks: PlayerNetCallbacks;

  constructor(callbacks: PlayerNetCallbacks) {
    this.callbacks = callbacks;

    // Immediately verify/restore socket when waking from phone sleep or regaining network
    const wakeCheck = () => {
      if (!this.shouldReconnect || !this.lastPayloadFn) return;
      if (!this.ws || this.ws.readyState === WebSocket.CLOSED || this.ws.readyState === WebSocket.CLOSING) {
        this.connectAndJoin(this.lastPayloadFn);
      } else if (this.ws.readyState === WebSocket.OPEN) {
        if (Date.now() - this.lastRecvAt > 25_000) {
          // Probe stale socket immediately; watchdog will reconnect if dead
          try {
            this.ws.send('{"t":"ping"}');
          } catch {
            this.ws.close();
          }
        }
      }
    };
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) wakeCheck();
    });
    window.addEventListener('online', wakeCheck);
  }

  private startHeartbeat(ws: WebSocket) {
    this.stopHeartbeat();
    this.lastRecvAt = Date.now();
    this.heartbeatTimer = setInterval(() => {
      if (this.ws !== ws || ws.readyState !== WebSocket.OPEN) {
        this.stopHeartbeat();
        return;
      }
      // If no server packet/pong arrived for >38s, socket is a zombie (common on mobile NAT/Safari)
      if (Date.now() - this.lastRecvAt > 38_000) {
        ws.close(4009, 'Heartbeat timeout');
        return;
      }
      try {
        ws.send('{"t":"ping"}');
      } catch {
        ws.close();
      }
    }, 18_000);
  }

  private stopHeartbeat() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  private getWsUrl(): string {
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${location.host}/ws`;
  }

  connectAndJoin(getPayload: () => { name: string; captcha: string; token: string | null; style: CharacterStyle }) {
    this.shouldReconnect = true;
    this.lastPayloadFn = getPayload;
    const sendJoin = () => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        const p = getPayload();
        this.ws.send(JSON.stringify({ t: 'join', ...p }));
      }
    };
    this.pendingJoin = sendJoin;

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      sendJoin();
      return;
    }
    if (this.ws && this.ws.readyState === WebSocket.CONNECTING) {
      return;
    }

    this.callbacks.onStatus(false);
    const ws = new WebSocket(this.getWsUrl());
    ws.binaryType = 'arraybuffer';
    this.ws = ws;

    ws.addEventListener('open', () => {
      this.callbacks.onStatus(true);
      this.startHeartbeat(ws);
      this.pendingJoin?.();
    });

    ws.addEventListener('message', (ev) => {
      this.lastRecvAt = Date.now();
      if (ev.data instanceof ArrayBuffer) {
        const tick = decodeBinaryTick(ev.data);
        if (tick) this.callbacks.onBinaryTick(tick);
        return;
      }
      if (typeof ev.data === 'string') {
        try {
          const msg = JSON.parse(ev.data) as ServerJsonMessage;
          if (msg.t === 'pong') return;
          this.callbacks.onJson(msg);
        } catch {
          // ignore malformed frames
        }
      }
    });

    ws.addEventListener('close', (ev) => {
      if (this.ws === ws) this.ws = null;
      this.stopHeartbeat();
      this.callbacks.onStatus(false);
      if (ev.code === 4002 || ev.code === 4003) {
        this.shouldReconnect = false;
        return;
      }
      if (this.shouldReconnect) {
        if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
        this.reconnectTimer = setTimeout(() => {
          this.connectAndJoin(getPayload);
        }, 1400);
      }
    });
  }

  stopReconnect() {
    this.shouldReconnect = false;
    this.stopHeartbeat();
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
  }

  sendInput(dx: number, dy: number) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ t: 'in', dx, dy }));
    }
  }

  sendEmote(e: EmoteId) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ t: 'em', e }));
    }
  }

  sendInteract(targetId: number) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ t: 'ix', targetId }));
    }
  }

  sendStyle(style: CharacterStyle) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ t: 'style', style }));
    }
  }

  sendHoldItem(item: number) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ t: 'hold', item }));
    }
  }

  sendSit(propId: string) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ t: 'sit', propId }));
    }
  }

  sendBeatDrop() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ t: 'beat' }));
    }
  }

  sendChat(text: string) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ t: 'chat', text }));
    }
  }
}
