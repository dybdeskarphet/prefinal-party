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
  private cb: ScreenNetCallbacks;

  constructor(cb: ScreenNetCallbacks) {
    this.cb = cb;
  }

  private getWsUrl(): string {
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${location.host}/ws`;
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
      ws.send(JSON.stringify({ t: 'screen_hello' }));
    });

    ws.addEventListener('message', (ev) => {
      if (ev.data instanceof ArrayBuffer) {
        const tick = decodeBinaryTick(ev.data);
        if (tick) this.cb.onBinaryTick(tick);
        return;
      }
      if (typeof ev.data === 'string') {
        try {
          const msg = JSON.parse(ev.data) as ServerJsonMessage;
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
