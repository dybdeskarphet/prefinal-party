export interface InputCallbacks {
  isActive: () => boolean;
  onDirection: (dx: number, dy: number) => void;
  onInteractKey: () => void;
}

export class PlayerInput {
  private curDx = 0;
  private curDy = 0;
  private pointerId: number | null = null;
  private keysDown = new Set<string>();
  private padEl: HTMLElement;
  private knobEl: HTMLElement;
  private arrows: Record<'up' | 'down' | 'left' | 'right', HTMLElement>;
  private cb: InputCallbacks;

  constructor(padEl: HTMLElement, knobEl: HTMLElement, cb: InputCallbacks) {
    this.padEl = padEl;
    this.knobEl = knobEl;
    this.cb = cb;
    this.arrows = {
      up: padEl.querySelector('[data-dir="up"]') as HTMLElement,
      down: padEl.querySelector('[data-dir="down"]') as HTMLElement,
      left: padEl.querySelector('[data-dir="left"]') as HTMLElement,
      right: padEl.querySelector('[data-dir="right"]') as HTMLElement,
    };
    this.bindTouchJoystick();
    this.bindKeyboard();
  }

  private setDirection(dx: number, dy: number, knobPxX?: number, knobPxY?: number) {
    this.arrows.up.classList.toggle('active', dy < 0);
    this.arrows.down.classList.toggle('active', dy > 0);
    this.arrows.left.classList.toggle('active', dx < 0);
    this.arrows.right.classList.toggle('active', dx > 0);

    const active = dx !== 0 || dy !== 0;
    this.padEl.classList.toggle('active', active);
    this.knobEl.classList.toggle('active', active);

    if (knobPxX !== undefined && knobPxY !== undefined) {
      this.knobEl.style.transform = `translate3d(${knobPxX.toFixed(1)}px, ${knobPxY.toFixed(1)}px, 0)`;
    } else {
      const mag = dx !== 0 && dy !== 0 ? 22 : 28;
      this.knobEl.style.transform = `translate3d(${dx * mag}px, ${dy * mag}px, 0)`;
    }

    if (dx === this.curDx && dy === this.curDy) return;
    this.curDx = dx;
    this.curDy = dy;
    this.cb.onDirection(dx, dy);
  }

  private updateFromPointer(clientX: number, clientY: number) {
    const rect = this.padEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const vx = clientX - cx;
    const vy = clientY - cy;
    const dist = Math.hypot(vx, vy);
    const maxRadius = rect.width * 0.31;

    if (dist < 9) {
      this.setDirection(0, 0, vx * 0.5, vy * 0.5);
      return;
    }

    const clampedDist = Math.min(dist, maxRadius);
    const nx = vx / dist;
    const ny = vy / dist;
    const kx = nx * clampedDist;
    const ky = ny * clampedDist;

    // Smooth 8-way direction snapping (comfortable 22.5° sectors)
    const dead = 0.38;
    const dx = Math.abs(nx) > dead ? (nx > 0 ? 1 : -1) : 0;
    const dy = Math.abs(ny) > dead ? (ny > 0 ? 1 : -1) : 0;
    this.setDirection(dx, dy, kx, ky);
  }

  private bindTouchJoystick() {
    this.padEl.addEventListener('pointerdown', (e) => {
      if (!this.cb.isActive()) return;
      e.preventDefault();
      this.pointerId = e.pointerId;
      this.knobEl.classList.add('dragging');
      try {
        this.padEl.setPointerCapture(e.pointerId);
      } catch {
        // iOS Safari may throw InvalidStateError on interrupted pointer capture
      }
      this.updateFromPointer(e.clientX, e.clientY);
    });

    this.padEl.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.pointerId) return;
      e.preventDefault();
      this.updateFromPointer(e.clientX, e.clientY);
    });

    const release = (e: PointerEvent) => {
      if (e.pointerId !== this.pointerId) return;
      this.pointerId = null;
      this.knobEl.classList.remove('dragging');
      this.setDirection(0, 0, 0, 0);
    };

    this.padEl.addEventListener('pointerup', release);
    this.padEl.addEventListener('pointercancel', release);
    this.padEl.addEventListener('lostpointercapture', release);
  }

  private isTypingTarget(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
  }

  private syncKeyboard() {
    if (!this.cb.isActive()) return;
    const left = this.keysDown.has('ArrowLeft') || this.keysDown.has('KeyA');
    const right = this.keysDown.has('ArrowRight') || this.keysDown.has('KeyD');
    const up = this.keysDown.has('ArrowUp') || this.keysDown.has('KeyW');
    const down = this.keysDown.has('ArrowDown') || this.keysDown.has('KeyS');
    this.setDirection((right ? 1 : 0) - (left ? 1 : 0), (down ? 1 : 0) - (up ? 1 : 0));
  }

  private bindKeyboard() {
    const moveKeys = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD']);

    window.addEventListener('keydown', (e) => {
      if (!this.cb.isActive() || this.isTypingTarget(e.target)) return;
      if (moveKeys.has(e.code)) {
        e.preventDefault();
        this.keysDown.add(e.code);
        this.syncKeyboard();
      } else if (e.code === 'Space' || e.code === 'KeyE') {
        e.preventDefault();
        this.cb.onInteractKey();
      }
    });

    window.addEventListener('keyup', (e) => {
      if (this.keysDown.delete(e.code)) {
        this.syncKeyboard();
      }
    });

    window.addEventListener('blur', () => {
      this.reset();
    });
  }

  reset() {
    this.keysDown.clear();
    this.pointerId = null;
    this.knobEl.classList.remove('dragging');
    this.setDirection(0, 0, 0, 0);
  }
}
