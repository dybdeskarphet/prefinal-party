import { AddRowFn, TINT_PAL, bob, drawSide } from './helpers';

const HEAD_FRONT = [
  '....oooooo....',
  '..oohhhhhhoo..',
  '.ohhhhhhhhhho.',
  '.ohhhhhhhhhho.',
  'oohhhhhhhhhhoo',
  'omhhhhhhhhhhmo',
  '.ohhhhhhhhhho.',
  '.omhhhhhhhhmo.',
  '..omhhhhhhmo..',
  '...oommmmoo...',
  '....oossoo....',
  '....osmmso....',
]; // 14x12 at (9, 6)

// Sculpted side-profile head facing LEFT (12x12 at (10, 6))
const HEAD_SIDE = [
  '...oooooo...',
  '..ohhhhhho..',
  '.ohhhhhhhho.',
  '.ohhhhhhhho.',
  'ohhhhhhhhhoo',
  'ohhhhhhhhhmo',
  '.ohhhhhhhho.',
  '.omhhhhhhmo.',
  '..oomhhhmo..',
  '...oommmoo..',
  '....oosso...',
  '....osmmo...',
];

export function registerBodyAndLegs(addRow: AddRowFn): void {
  // =========================================================================
  // 1. ANATOMICAL SKIN BASE (Front, Back, and Proper Side Profile!)
  // =========================================================================
  for (const bodyType of ['classic', 'feminine'] as const) {
    const isFem = bodyType === 'feminine';

    addRow(`skin_${bodyType}`, (pc, ox, oy, dir, step) => {
      const b = bob(step);
      if (dir === 0 || dir === 1) {
        pc.bitmap(ox + 9, oy + 6 + b, HEAD_FRONT, TINT_PAL);
        const armSwing = step === 1 ? -1 : step === 2 ? 1 : 0;
        const torsoSkin = isFem
          ? [
              '...oooooooo...',
              '..omhhhhhhmo..',
              '.omhohhhhohmo.',
              '.omhohhhhohmo.',
              '.omhohhhhohmo.',
              '.omhoossssohmo'.slice(0, 14),
            ]
          : [
              '..oooooooooo..',
              '.omhhhhhhhhmo.',
              'omhhohhhhohhmo',
              'omhhohhhhohhmo',
              'omhhohhhhohhmo',
              'omhhoossssohmo'.slice(0, 14),
            ];
        pc.bitmap(ox + 9, oy + 18 + b, torsoSkin, TINT_PAL);
        const hxL = isFem ? ox + 9 : ox + 8;
        const hxR = isFem ? ox + 20 : ox + 21;
        pc.bitmap(hxL, oy + 24 + b + armSwing, ['ooo', 'oho', 'omo', 'ooo'], TINT_PAL);
        pc.bitmap(hxR, oy + 24 + b - armSwing, ['ooo', 'oho', 'omo', 'ooo'], TINT_PAL);

        const lY = step === 1 ? -2 : step === 2 ? 1 : 0;
        const rY = step === 2 ? -2 : step === 1 ? 1 : 0;
        pc.bitmap(ox + 12, oy + 31 + lY, ['ooo', 'oho', 'oho', 'omo', 'omo', 'oso', 'oso', 'ooo'], TINT_PAL);
        pc.bitmap(ox + 17, oy + 31 + rY, ['ooo', 'oho', 'oho', 'omo', 'omo', 'oso', 'oso', 'ooo'], TINT_PAL);
      } else {
        drawSide(pc, ox, oy, 10, 6 + b, HEAD_SIDE, TINT_PAL, dir);
        // Side-profile neck/torso + arm swinging naturally
        const armShift = step === 1 ? -2 : step === 2 ? 2 : 0;
        drawSide(pc, ox, oy, 12, 18 + b, ['oooooooo', 'omhhhhmo', 'omhhhhmo', 'omhhhhmo', 'omhhhhmo', 'oossssoo'], TINT_PAL, dir);
        drawSide(pc, ox, oy, 14 + armShift, 25 + b, ['oooo', 'ohmo', 'omso', 'oooo'], TINT_PAL, dir);
        // Side bare legs (for dress/skirt)
        const backStride = step === 1 ? 2 : step === 2 ? -2 : 0;
        const frontStride = step === 1 ? -2 : step === 2 ? 2 : 0;
        drawSide(pc, ox, oy, 14 + backStride, 31, ['oooo', 'osso', 'osso', 'osso', 'osso', 'osso', 'osso', 'oooo'], TINT_PAL, dir);
        drawSide(pc, ox, oy, 14 + frontStride, 31, ['oooo', 'ohmo', 'ohmo', 'ommo', 'ommo', 'omso', 'omso', 'oooo'], TINT_PAL, dir);
      }
    });

    // Expressive Face (Front + Side Profile; Hidden on Back!)
    addRow(`face_${bodyType}`, (pc, ox, oy, dir, step) => {
      if (dir === 1) return;
      const b = bob(step);
      const ey = oy + 11 + b;
      if (dir === 0) {
        pc.rect(ox + 12, ey - 1, 2, 1, '#3b2434', 175);
        pc.rect(ox + 18, ey - 1, 2, 1, '#3b2434', 175);
        pc.rect(ox + 12, ey, 2, isFem ? 3 : 2, '#181024');
        pc.px(ox + 12, ey, '#ffffff');
        pc.px(ox + 13, ey + 1, '#4c3e75');
        pc.rect(ox + 18, ey, 2, isFem ? 3 : 2, '#181024');
        pc.px(ox + 18, ey, '#ffffff');
        pc.px(ox + 19, ey + 1, '#4c3e75');
        if (isFem) {
          pc.px(ox + 11, ey, '#181024');
          pc.px(ox + 20, ey, '#181024');
          pc.rect(ox + 11, ey + 3, 2, 1, '#ff7aa8', 175);
          pc.rect(ox + 19, ey + 3, 2, 1, '#ff7aa8', 175);
          pc.rect(ox + 15, ey + 4, 2, 1, '#e86f93', 195);
        } else {
          pc.px(ox + 12, ey + 2, '#ff8aa8', 95);
          pc.px(ox + 19, ey + 2, '#ff8aa8', 95);
          pc.rect(ox + 15, ey + 4, 2, 1, '#6e4548', 135);
        }
      } else {
        // Side-profile eye, brow, cheek & subtle lip tucked cleanly inside profile
        const faceBmp = isFem
          ? [
              '.bb..',
              '.wev.',
              '.ee..',
              '..pp.',
              '.l...',
            ]
          : [
              '.bb..',
              '.we..',
              '.ee..',
              '..p..',
            ];
        const facePal: Record<string, string> = {
          b: '#3b2434',
          w: '#ffffff',
          e: '#181024',
          v: '#181024',
          p: '#ff7aa8',
          l: '#e86f93',
        };
        drawSide(pc, ox, oy, 11, 10 + b, faceBmp, facePal, dir);
      }
    });
  }

  // =========================================================================
  // 2. FOOTWEAR & TROUSER LAYERS (Front, Back, and Clean Side Stride!)
  // =========================================================================
  const drawTrouserRow = (
    name: string,
    pal: Record<string, string>,
    shoeTop: string,
    shoeBot: string
  ) => {
    addRow(name, (pc, ox, oy, dir, step) => {
      const p = { ...pal, t: shoeTop, u: shoeBot };
      if (dir === 0 || dir === 1) {
        const lOff = step === 1 ? -2 : step === 2 ? 1 : 0;
        const rOff = step === 2 ? -2 : step === 1 ? 1 : 0;
        pc.bitmap(ox + 11, oy + 27, ['oooooooooo', 'oabbbbbbao', 'oabaaaaabo', 'oaaaaaaaao'], p);
        pc.bitmap(ox + 11, oy + 30 + lOff, ['ooooo', 'oabao', 'oabao', 'oabao', 'oaaao', 'oaaao', 'oaaao', 'ottto', 'ouuuo', 'ooooo'], p);
        pc.bitmap(ox + 16, oy + 30 + rOff, ['ooooo', 'oabao', 'oabao', 'oabao', 'oaaao', 'oaaao', 'oaaao', 'ottto', 'ouuuo', 'ooooo'], p);
      } else {
        // Proper side-profile pelvis + staggered walking legs
        drawSide(pc, ox, oy, 12, 27, ['oooooooo', 'oabbbbao', 'oaaaaaao', 'oaaaaaao'], p, dir);
        const backX = step === 1 ? 2 : step === 2 ? -2 : 0;
        const frontX = step === 1 ? -2 : step === 2 ? 2 : 0;
        if (step !== 0) {
          drawSide(pc, ox, oy, 13 + backX, 30, ['ooooo', 'occco', 'occco', 'occco', 'occco', 'occco', 'occco', 'ottto', 'ouuuo', 'ooooo'], p, dir);
        }
        drawSide(pc, ox, oy, 13 + frontX, 30, ['ooooo', 'oabao', 'oabao', 'oabao', 'oaaao', 'oaaao', 'oaaao', 'ottto', 'ouuuo', 'ooooo'], p, dir);
      }
    });
  };

  drawTrouserRow('legs_jeans', { o: '#160f21', a: '#364670', b: '#4c6094', c: '#263252' }, '#f4f7ff', '#38e8ff');
  drawTrouserRow('legs_formal', { o: '#100c18', a: '#242333', b: '#35344a', c: '#1a1926' }, '#2d2838', '#14111c');
  drawTrouserRow('legs_chinos', { o: '#160f21', a: '#4a4359', b: '#635a75', c: '#352f42' }, '#e8edf7', '#ff4d8d');

  addRow('legs_heels', (pc, ox, oy, dir, step) => {
    const pal = { o: '#160c1a', a: '#2e162c', b: '#ff4d8d', g: '#ffd166' };
    if (dir === 0 || dir === 1) {
      const lOff = step === 1 ? -2 : step === 2 ? 1 : 0;
      const rOff = step === 2 ? -2 : step === 1 ? 1 : 0;
      pc.bitmap(ox + 11, oy + 37 + lOff, ['oooo', 'oago', 'obbo', 'oooo'], pal);
      pc.bitmap(ox + 17, oy + 37 + rOff, ['oooo', 'oago', 'obbo', 'oooo'], pal);
    } else {
      const backX = step === 1 ? 2 : step === 2 ? -2 : 0;
      const frontX = step === 1 ? -2 : step === 2 ? 2 : 0;
      if (step !== 0) drawSide(pc, ox, oy, 13 + backX, 37, ['ooooo', 'oaaao', 'obbbo', 'ooooo'], pal, dir);
      drawSide(pc, ox, oy, 13 + frontX, 37, ['ooooo', 'oagao', 'obbbo', 'ooooo'], pal, dir);
    }
  });

  addRow('legs_boots', (pc, ox, oy, dir, step) => {
    const pal = { o: '#160c1a', k: '#f0edf7', a: '#24152b', b: '#42294d', g: '#ffd166' };
    if (dir === 0 || dir === 1) {
      const lOff = step === 1 ? -2 : step === 2 ? 1 : 0;
      const rOff = step === 2 ? -2 : step === 1 ? 1 : 0;
      pc.bitmap(ox + 11, oy + 34 + lOff, ['oooo', 'okko', 'oabo', 'oago', 'oaao', 'oooo'], pal);
      pc.bitmap(ox + 17, oy + 34 + rOff, ['oooo', 'okko', 'oabo', 'oago', 'oaao', 'oooo'], pal);
    } else {
      const backX = step === 1 ? 2 : step === 2 ? -2 : 0;
      const frontX = step === 1 ? -2 : step === 2 ? 2 : 0;
      if (step !== 0) drawSide(pc, ox, oy, 13 + backX, 34, ['ooooo', 'okkko', 'oaaao', 'oaaao', 'oaaao', 'ooooo'], pal, dir);
      drawSide(pc, ox, oy, 13 + frontX, 34, ['ooooo', 'okkko', 'oabao', 'oagao', 'oaaao', 'ooooo'], pal, dir);
    }
  });
}
