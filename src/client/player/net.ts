import type { CharacterStyle, EmoteId } from '../../shared/constants';
import type { DecodedBinaryTick, ServerJsonMessage } from '../../shared/protocol';
import { WsClient } from '../shared/WsClient';

export interface PlayerNetCallbacks {
  onStatus: (online: boolean) => void;
  onJson: (msg: ServerJsonMessage) => void;
  onBinaryTick: (tick: DecodedBinaryTick) => void;
}

export interface JoinPayload {
  name: string;
  captcha: string;
  token: string | null;
  style: CharacterStyle;
}

export class PlayerNet {
  private client: WsClient;
  private getPayload: (() => JoinPayload) | null = null;

  constructor(callbacks: PlayerNetCallbacks) {
    this.client = new WsClient({
      reconnectDelayMs: 1400,
      stopCloseCodes: [4002, 4003],
      onStatus: callbacks.onStatus,
      onOpen: (ws) => {
        if (this.getPayload) {
          ws.send(JSON.stringify({ t: 'join', ...this.getPayload() }));
        }
      },
      onJson: callbacks.onJson,
      onBinaryTick: callbacks.onBinaryTick,
    });
  }

  connectAndJoin(getPayload: () => JoinPayload) {
    this.getPayload = getPayload;
    this.client.connect();
  }

  stopReconnect() {
    this.client.stop();
  }

  sendInput(dx: number, dy: number) {
    this.client.sendJson({ t: 'in', dx, dy });
  }

  sendEmote(e: EmoteId) {
    this.client.sendJson({ t: 'em', e });
  }

  sendInteract(targetId: number) {
    this.client.sendJson({ t: 'ix', targetId });
  }

  sendStyle(style: CharacterStyle) {
    this.client.sendJson({ t: 'style', style });
  }

  sendHoldItem(item: number) {
    this.client.sendJson({ t: 'hold', item });
  }

  sendSit(propId: string) {
    this.client.sendJson({ t: 'sit', propId });
  }

  sendBeatDrop() {
    this.client.sendJson({ t: 'beat' });
  }

  sendConfetti() {
    this.client.sendJson({ t: 'confetti' });
  }

  sendDiscoTheme() {
    this.client.sendJson({ t: 'disco' });
  }

  sendKaraoke() {
    this.client.sendJson({ t: 'karaoke' });
  }

  sendHalayJoin() {
    this.client.sendJson({ t: 'halay_join' });
  }

  sendHalayLeave() {
    this.client.sendJson({ t: 'halay_leave' });
  }

  sendPropFx(propId: string) {
    this.client.sendJson({ t: 'prop_fx', propId });
  }

  sendBoardPost(text: string) {
    this.client.sendJson({ t: 'board_post', text });
  }

  sendChat(text: string) {
    this.client.sendJson({ t: 'chat', text });
  }
}
