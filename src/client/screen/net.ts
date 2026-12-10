import {
  decodeBinaryTick,
  type DecodedBinaryTick,
  type ServerJsonMessage,
} from '../../shared/protocol';

export interface ScreenNetCallbacks {
  onStatus: (online: boolean) => void;
  onAuthLost: () => void;
  onJson: (msg: ServerJsonMessage) => void;
  onBinaryTick: (tick: DecodedBinaryTick) => void;
}

export class ScreenNet {
  private ws: WebSocket | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private lastRecvAt = 0;
  private cb: ScreenNetCallbacks;

  constructor(cb: ScreenNetCallbacks) {
    this.cb = cb;
  }

  private getWsUrl(): string {
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${location.host}/ws`;
  }

  private startHeartbeat(ws: WebSocket) {
    this.stopHeartbeat();
    this.lastRecvAt = Date.now();
    this.heartbeatTimer = setInterval(() => {
      if (this.ws !== ws || ws.readyState !== WebSocket.OPEN) {
        this.stopHeartbeat();
        return;
      }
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

  connect() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    this.cb.onStatus(false);
    const ws = new WebSocket(this.getWsUrl());
    ws.binaryType = 'arraybuffer';
    this.ws = ws;

    ws.addEventListener('open', () => {
      this.cb.onStatus(true);
      this.startHeartbeat(ws);
      ws.send(JSON.stringify({ t: 'screen_hello' }));
    });

    ws.addEventListener('message', (ev) => {
      this.lastRecvAt = Date.now();
      if (ev.data instanceof ArrayBuffer) {
        const tick = decodeBinaryTick(ev.data);
        if (tick) this.cb.onBinaryTick(tick);
        return;
      }
      if (typeof ev.data === 'string') {
        try {
          const msg = JSON.parse(ev.data) as ServerJsonMessage;
          if (msg.t === 'pong') return;
          if (msg.t === 'auth_error') {
            this.cb.onAuthLost();
            return;
          }
          this.cb.onJson(msg);
        } catch {
          // ignore
        }
      }
    });

    ws.addEventListener('close', (ev) => {
      if (this.ws === ws) this.ws = null;
      this.stopHeartbeat();
      this.cb.onStatus(false);
      if (ev.code === 4001) {
        this.cb.onAuthLost();
        return;
      }
      if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
      this.reconnectTimer = setTimeout(() => this.connect(), 1500);
    });
  }

  kickPlayer(id: number) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ t: 'kick', id }));
    }
  }
}
