import { DANCE_FLOOR } from './roomMap';

export const HALAY_MAX_MEMBERS = 48;

export const HALAY_CENTER = {
  x: DANCE_FLOOR.x + DANCE_FLOOR.w / 2, // 960
  y: DANCE_FLOOR.y + DANCE_FLOOR.h / 2, // 532
} as const;

// Fixed walkable spot just below the dance floor where everyone teleports on leaving halay
export const HALAY_EXIT = {
  x: 920,
  y: 764,
} as const;

export interface HalayState {
  members: number[];
  elapsedMs: number;
}

export interface HalayPose {
  x: number;
  y: number;
  dir: number;
  step: number;
  bounce: number;
  swayX: number;
  isLeader: boolean;
  rx: number;
  ry: number;
  beatPhase: number;
}

/** True when player is on the dance floor / in front of the DJ stage (the designated halay zone). */
export function isInHalayZone(x: number, y: number): boolean {
  return (
    x >= DANCE_FLOOR.x - 16 &&
    x <= DANCE_FLOOR.x + DANCE_FLOOR.w + 16 &&
    y >= DANCE_FLOOR.y - 36 &&
    y <= DANCE_FLOOR.y + DANCE_FLOOR.h + 16
  );
}

/** Computes adaptive ellipse radii so small groups dance tightly and large groups expand across the floor. */
export function getHalayRadii(memberCount: number): { rx: number; ry: number } {
  const n = Math.max(1, memberCount);
  const targetPerimeter = Math.max(360, n * 34);
  const rx = Math.max(76, Math.min(260, targetPerimeter / 5.05));
  const ry = Math.round(rx * 0.53);
  return { rx, ry };
}

/**
 * Fully deterministic pose for any member in the global halay ring.
 * Requires zero per-tick position packets from the server!
 */
export function computeHalayPose(index: number, memberCount: number, elapsedSec: number): HalayPose {
  const n = Math.max(1, memberCount);
  const { rx, ry } = getHalayRadii(n);

  // Ramanujan ellipse perimeter approximation for consistent shoulder-to-shoulder spacing (~30px)
  const perim = Math.PI * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry)));
  const tightSpacing = (30 / Math.max(1, perim)) * Math.PI * 2;
  const fullCircleSpacing = (Math.PI * 2) / n;
  const stepAngle = Math.min(fullCircleSpacing, tightSpacing);

  // Constant linear travel speed (~54 px/s) + rhythmic 1-2-3 halay pulse
  const omega = 54 / Math.max(76, rx);
  const beatPhase = elapsedSec * 5.2;
  const rhythmSurge = Math.sin(beatPhase) * 0.035;

  // Counter-clockwise march: index 0 is Halay Başı at the front, trailing indices follow behind
  const theta = elapsedSec * omega + rhythmSurge - index * stepAngle;

  const x = HALAY_CENTER.x + Math.cos(theta) * rx;
  const y = HALAY_CENTER.y + Math.sin(theta) * ry;

  // Tangent direction along counter-clockwise ellipse motion
  const tx = -Math.sin(theta) * rx;
  const ty = Math.cos(theta) * ry;
  const dir = Math.abs(tx) >= Math.abs(ty) ? (tx < 0 ? 2 : 3) : ty < 0 ? 1 : 0;

  // Lockstep synchronized footwork, bounce, and shoulder sway for all dancers
  const stepCycle = [0, 1, 0, 2];
  const step = stepCycle[((Math.floor(beatPhase) % 4) + 4) % 4];
  const bounce = Math.abs(Math.sin(beatPhase)) * 4.2;
  const swayX = Math.sin(beatPhase * 0.5) * 1.4;

  return {
    x,
    y,
    dir,
    step,
    bounce,
    swayX,
    isLeader: index === 0,
    rx,
    ry,
    beatPhase,
  };
}
