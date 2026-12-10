/**
 * Shared ephemeral live chat feed rendered into a DOM container on both Phone (/) and Projector (/screen).
 */
export class ChatFeed {
  private container: HTMLElement;
  private maxLines: number;
  private ttlMs: number;

  constructor(container: HTMLElement, maxLines = 4, ttlMs = 14_000) {
    this.container = container;
    this.maxLines = maxLines;
    this.ttlMs = ttlMs;
  }

  append(name: string, text: string, isSelf = false) {
    const row = document.createElement('div');
    row.className = isSelf ? 'chat-line self' : 'chat-line';

    const who = document.createElement('span');
    who.className = 'chat-author';
    who.textContent = `${name}: `;

    const body = document.createElement('span');
    body.className = 'chat-text';
    body.textContent = text;

    row.appendChild(who);
    row.appendChild(body);
    this.container.appendChild(row);

    while (this.container.children.length > this.maxLines) {
      this.container.removeChild(this.container.firstChild!);
    }

    setTimeout(() => {
      row.classList.add('fading');
      setTimeout(() => row.remove(), 480);
    }, this.ttlMs);
  }
}
