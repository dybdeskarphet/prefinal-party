import type { DecodedBinaryTick, ServerJsonMessage } from '../../shared/protocol';
import { WsClient } from '../shared/WsClient';

export interface ScreenNetCallbacks {
  onStatus: (online: boolean) => void;
  onAuthLost: () => void;
  onJson: (msg: ServerJsonMessage) => void;
  onBinaryTick: (tick: DecodedBinaryTick) => void;
}

export class ScreenNet {
  private client: WsClient;

  constructor(cb: ScreenNetCallbacks) {
    this.client = new WsClient({
      reconnectDelayMs: 1500,
      stopCloseCodes: [4001],
      onStatus: cb.onStatus,
      onOpen: (ws) => ws.send(JSON.stringify({ t: 'screen_hello' })),
      onJson: (msg) => {
        if (msg.t === 'auth_error') {
          cb.onAuthLost();
          return;
        }
        cb.onJson(msg);
      },
      onBinaryTick: cb.onBinaryTick,
      onClose: (ev) => {
        if (ev.code === 4001) cb.onAuthLost();
      },
    });
  }

  connect() {
    this.client.connect();
  }

  kickPlayer(id: number) {
    this.client.sendJson({ t: 'kick', id });
  }

  deleteBoardNote(id: number) {
    this.client.sendJson({ t: 'board_delete', id });
  }
}
