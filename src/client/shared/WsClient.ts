import {
  decodeBinaryTick,
  type DecodedBinaryTick,
  type ServerJsonMessage,
} from '../../shared/protocol';

export interface WsClientOptions {
  reconnectDelayMs?: number;
  heartbeatMs?: number;
  zombieTimeoutMs?: number;
  stopCloseCodes?: readonly number[];
  onStatus: (online: boolean) => void;
  onOpen: (ws: WebSocket) => void;
  onJson: (msg: ServerJsonMessage) => void;
  onBinaryTick: (tick: DecodedBinaryTick) => void;
  onClose?: (ev: CloseEvent) => void;
}

/**
 * Shared resilient WebSocket transport for both Player (/) and Projector (/screen):
 * handles heartbeat ping/pong, mobile/Safari zombie-socket watchdog, wake recovery,
 * auto-reconnect, and binary tick decoding in one place.
 */
export class WsClient {
  private ws: WebSocket | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private lastRecvAt = 0;
  private shouldReconnect = false;
  private opts: WsClientOptions;

  constructor(opts: WsClientOptions) {
    this.opts = opts;
    const wakeCheck = () => {
      if (!this.shouldReconnect) return;
      if (!this.ws || this.ws.readyState === WebSocket.CLOSED || this.ws.readyState === WebSocket.CLOSING) {
        this.connect();
      } else if (this.ws.readyState === WebSocket.OPEN && Date.now() - this.lastRecvAt > 25_000) {
        try {
          this.ws.send('{"t":"ping"}');
        } catch {
          this.ws.close();
        }
      }
    };
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) wakeCheck();
    });
    window.addEventListener('online', wakeCheck);
  }

  private getWsUrl(): string {
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${location.host}/ws`;
  }

  private startHeartbeat(ws: WebSocket) {
    this.stopHeartbeat();
    this.lastRecvAt = Date.now();
    const interval = this.opts.heartbeatMs ?? 18_000;
    const timeout = this.opts.zombieTimeoutMs ?? 38_000;
    this.heartbeatTimer = setInterval(() => {
      if (this.ws !== ws || ws.readyState !== WebSocket.OPEN) {
        this.stopHeartbeat();
        return;
      }
      if (Date.now() - this.lastRecvAt > timeout) {
        ws.close(4009, 'Heartbeat timeout');
        return;
      }
      try {
        ws.send('{"t":"ping"}');
      } catch {
        ws.close();
      }
    }, interval);
  }

  private stopHeartbeat() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  connect() {
    this.shouldReconnect = true;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.opts.onOpen(this.ws);
      return;
    }
    if (this.ws && this.ws.readyState === WebSocket.CONNECTING) {
      return;
    }

    this.opts.onStatus(false);
    const ws = new WebSocket(this.getWsUrl());
    ws.binaryType = 'arraybuffer';
    this.ws = ws;

    ws.addEventListener('open', () => {
      this.opts.onStatus(true);
      this.startHeartbeat(ws);
      this.opts.onOpen(ws);
    });

    ws.addEventListener('message', (ev) => {
      this.lastRecvAt = Date.now();
      if (ev.data instanceof ArrayBuffer) {
        const tick = decodeBinaryTick(ev.data);
        if (tick) this.opts.onBinaryTick(tick);
        return;
      }
      if (typeof ev.data === 'string') {
        try {
          const msg = JSON.parse(ev.data) as ServerJsonMessage;
          if (msg.t === 'pong') return;
          this.opts.onJson(msg);
        } catch {
          // ignore malformed frames
        }
      }
    });

    ws.addEventListener('close', (ev) => {
      if (this.ws === ws) this.ws = null;
      this.stopHeartbeat();
      this.opts.onStatus(false);
      this.opts.onClose?.(ev);
      if (this.opts.stopCloseCodes?.includes(ev.code)) {
        this.shouldReconnect = false;
        return;
      }
      if (this.shouldReconnect) {
        if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
        this.reconnectTimer = setTimeout(() => this.connect(), this.opts.reconnectDelayMs ?? 1400);
      }
    });
  }

  stop() {
    this.shouldReconnect = false;
    this.stopHeartbeat();
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  sendJson(payload: object) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }
}
