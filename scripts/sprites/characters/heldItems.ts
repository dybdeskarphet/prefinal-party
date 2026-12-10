import { AddRowFn, bob } from './helpers';

function handPos(ox: number, oy: number, dir: number, step: number): [number, number] {
  const b = bob(step);
  const swing = step === 1 ? -1 : step === 2 ? 1 : 0;
  if (dir === 2) return [ox + 8 + swing, oy + 26 + b];
  if (dir === 3) return [ox + 22 - swing, oy + 26 + b];
  if (dir === 1) return [ox + 24, oy + 25 + b + swing];
  return [ox + 24, oy + 25 + b - swing];
}

export function registerHeldItems(addRow: AddRowFn): void {
  addRow('held_cocktail', (pc, ox, oy, dir, step) => {
    const [hx, hy] = handPos(ox, oy, dir, step);
    pc.rect(hx - 2, hy - 5, 7, 7, '#1a1124');
    pc.rect(hx - 1, hy - 4, 5, 5, '#ff4d8d');
    pc.rect(hx, hy - 3, 2, 2, '#ffd6e7');
    pc.rect(hx + 2, hy - 7, 1, 3, '#38e8ff');
    pc.rect(hx, hy + 2, 3, 1, '#cbd5e8');
  });

  addRow('held_soda', (pc, ox, oy, dir, step) => {
    const [hx, hy] = handPos(ox, oy, dir, step);
    pc.rect(hx - 2, hy - 5, 6, 8, '#1a1124');
    pc.rect(hx - 1, hy - 4, 4, 6, '#38e8ff');
    pc.rect(hx, hy - 3, 1, 4, '#ffffff');
    pc.rect(hx + 1, hy - 8, 1, 4, '#ffffff');
  });

  addRow('held_pizza', (pc, ox, oy, dir, step) => {
    const [hx, hy] = handPos(ox, oy, dir, step);
    pc.rect(hx - 2, hy - 4, 7, 2, '#c48341');
    pc.rect(hx - 1, hy - 2, 5, 3, '#ffd166');
    pc.rect(hx, hy + 1, 3, 2, '#ffd166');
    pc.px(hx + 1, hy + 3, '#ffd166');
    pc.px(hx, hy - 1, '#e84118');
    pc.px(hx + 2, hy, '#e84118');
  });

  addRow('held_glowstick', (pc, ox, oy, dir, step) => {
    const [hx, hy] = handPos(ox, oy, dir, step);
    const wave = step === 1 ? -1 : step === 2 ? 1 : 0;
    pc.rect(hx + wave - 1, hy - 9, 4, 11, '#38e8ff', 110);
    pc.rect(hx + wave, hy - 8, 2, 9, '#2ee6a6');
    pc.rect(hx + wave, hy - 7, 1, 7, '#ffffff');
  });

  addRow('held_leblebi', (pc, ox, oy, dir, step) => {
    const [hx, hy] = handPos(ox, oy, dir, step);
    // Warm paper cone (külah) overflowing with golden roasted Çorum leblebisi!
    pc.rect(hx - 2, hy - 3, 7, 6, '#1a1124');
    pc.rect(hx - 1, hy - 2, 5, 4, '#f5e2c4');
    pc.rect(hx, hy + 2, 3, 2, '#d4b48c');
    pc.px(hx + 1, hy + 4, '#1a1124');
    // Golden roasted leblebi mound at top
    pc.rect(hx - 1, hy - 5, 5, 3, '#ffd166');
    pc.px(hx, hy - 6, '#ffe382');
    pc.px(hx + 2, hy - 6, '#ffd166');
    pc.px(hx, hy - 4, '#7a4518');
    pc.px(hx + 2, hy - 5, '#7a4518');
  });

  addRow('held_seytan_gulduren', (pc, ox, oy, dir, step) => {
    const [hx, hy] = handPos(ox, oy, dir, step);
    // Deep crimson bar drink glass ("Şeytan Güldüren")
    pc.rect(hx - 2, hy - 5, 7, 7, '#1a1124');
    pc.rect(hx - 1, hy - 4, 5, 5, '#b81d38');
    pc.rect(hx, hy - 4, 2, 2, '#ff6b81');
    pc.rect(hx + 1, hy - 7, 1, 3, '#ffd166');
    pc.rect(hx, hy + 2, 3, 1, '#cbd5e8');
  });

  addRow('held_coffee', (pc, ox, oy, dir, step) => {
    const [hx, hy] = handPos(ox, oy, dir, step);
    // Hot prefinal paper coffee cup with sleeve & rising steam
    pc.rect(hx - 2, hy - 5, 7, 8, '#1a1124');
    pc.rect(hx - 1, hy - 4, 5, 6, '#f5efe6');
    pc.rect(hx - 1, hy - 2, 5, 3, '#9c6644');
    pc.rect(hx - 2, hy - 5, 7, 2, '#2d1e17');
    pc.px(hx, hy - 7, '#ffffff', 165);
    pc.px(hx + 2, hy - 8, '#ffffff', 135);
  });

  addRow('held_tea', (pc, ox, oy, dir, step) => {
    const [hx, hy] = handPos(ox, oy, dir, step);
    // Classic Turkish tulip tea glass ("ince belli") with saucer
    pc.rect(hx - 2, hy + 1, 7, 2, '#cbd5e8');
    pc.rect(hx - 1, hy - 5, 5, 6, '#1a1124');
    pc.rect(hx, hy - 4, 3, 4, '#c43e1c');
    pc.px(hx, hy - 4, '#ff9f43');
    pc.px(hx + 1, hy - 6, '#ffffff', 180);
  });

  addRow('held_golden_cup', (pc, ox, oy, dir, step) => {
    const [hx, hy] = handPos(ox, oy, dir, step);
    // Rare Gacha prize: glowing Golden Trophy Cup!
    pc.rect(hx - 3, hy - 6, 9, 5, '#1a1124');
    pc.rect(hx - 2, hy - 5, 7, 4, '#ffd166');
    pc.rect(hx - 1, hy - 5, 2, 3, '#fff9db');
    pc.rect(hx, hy - 1, 3, 3, '#d49a2a');
    pc.rect(hx - 1, hy + 1, 5, 2, '#ffd166');
    pc.px(hx - 2, hy - 7, '#ffffff');
    pc.px(hx + 4, hy - 7, '#38e8ff');
  });
}
