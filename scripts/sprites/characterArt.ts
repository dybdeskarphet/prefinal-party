import fs from 'node:fs';
import path from 'node:path';
import { PixelCanvas } from './pixelCanvas';

export const CHAR_FW = 32;
export const CHAR_FH = 44;

// Hand-crafted 32x44 pixel-art character sprite sheet generator.
// Dedicated sculpted templates for ALL 4 directions:
//   dir 0 = Front (Down)
//   dir 1 = Back (Up)
//   dir 2 = Left profile
//   dir 3 = Right profile (true mirror of Left!)
export function generateCharacterArt(outDir: string): {
  charCanvas: PixelCanvas;
  charMeta: { frameWidth: number; frameHeight: number; dirs: number; steps: number; rows: Record<string, number> };
} {
  const FW = CHAR_FW;
  const FH = CHAR_FH;
  const DIRS = 4;
  const FRAMES = 3; // 0:idle, 1:stepL, 2:stepR
  const COLS_PER_ROW = DIRS * FRAMES;

  type RowSpec = {
    name: string;
    draw: (pc: PixelCanvas, ox: number, oy: number, dir: number, step: number) => void;
  };

  const rows: RowSpec[] = [];
  const addRow = (name: string, draw: RowSpec['draw']) => rows.push({ name, draw });

  const TINT_PAL: Record<string, string> = {
    o: '#1a1124',
    h: '#ffffff',
    m: '#e4deef',
    s: '#bcb3cc',
    d: '#8f85a3',
  };

  const bob = (step: number) => (step === 0 ? 0 : -1);

  // Guaranteed exact horizontal centering on the 32px frame (center axis between x=15 and x=16)
  const drawCentered = (
    pc: PixelCanvas,
    ox: number,
    oy: number,
    localY: number,
    bmp: string[],
    pal: Record<string, string>
  ) => {
    const w = bmp[0].length;
    const x = ox + Math.floor((FW - w) / 2);
    pc.bitmap(x, oy + localY, bmp, pal);
  };

  // Helper to place a bitmap cleanly mirrored around the 32px frame center when dir === 3
  const drawSide = (
    pc: PixelCanvas,
    ox: number,
    oy: number,
    localX: number,
    localY: number,
    bmp: string[],
    pal: Record<string, string>,
    dir: number
  ) => {
    const flip = dir === 3;
    const w = bmp[0].length;
    const x = flip ? ox + (FW - localX - w) : ox + localX;
    pc.bitmap(x, oy + localY, bmp, pal, 1, flip);
  };

  // =========================================================================
  // 1. ANATOMICAL SKIN BASE (Front, Back, and Proper Side Profile!)
  // =========================================================================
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

  // =========================================================================
  // 3. FOURTEEN DETAILED PARTY OUTFITS (All 4 Directions Properly Crafted!)
  // =========================================================================

  // Reusable clean side-profile sleeve & torso helper (fits 32x44 side head seamlessly!)
  const SIDE_TORSO_LONG = [
    '..oooooo..',
    '.ohhhhhho.',
    '.ohhhhhho.',
    '.ohommmho.',
    '.ohommmho.',
    '.ohommmho.',
    '.omommmmo.',
    '.ooosssso.',
    '..osssso..',
    '..oooooo..',
  ]; // 10x10 at localX=11, localY=18

  const SIDE_TORSO_SHORT = [
    '..oooooo..',
    '.ohhhhhho.',
    '.ohhhhhho.',
    '.ohommmho.',
    '.ooosssso.',
    '..ommmmo..',
    '..ommmmo..',
    '..osssso..',
    '..oooooo..',
  ];

  // 1) TAKIM ELBİSE (Suit & Tie) — strictly symmetric 16px center-aligned
  addRow('outfit_suit_base', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0) {
      drawCentered(pc, ox, oy, 19 + b, ['hh', 'hh', 'mm', 'mm', 'ss', 'mm', 'ss'], TINT_PAL);
      pc.rect(ox + 19, oy + 22 + b, 2, 1, '#ffffff');
    } else if (dir === 2 || dir === 3) {
      drawSide(pc, ox, oy, 12, 20 + b, ['hh', 'mm', 'ss'], TINT_PAL, dir);
    }
  });
  addRow('outfit_suit_acc', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    const pal = { o: '#100c18', j: '#232436', l: '#3a3d5c', d: '#181826', w: '#f7f9ff', g: '#ffd166' };
    if (dir === 0) {
      drawCentered(
        pc,
        ox,
        oy,
        18 + b,
        [
          '..oo..oooo..oo..',
          '.ojloow..woojlo.',
          'oojjlww..wwljjoo',
          'ojjjjlw..wljjjjo',
          'ojjjjll..ll..jjo',
          'ojjodjj..jjdojj0'.replace('0', 'o'),
          'ojjodjjggjjdojjo',
          'ojjodjjggjjdojjo',
          'ooodjjjjjjjjdooo',
          '...odjjjjjjdo...',
          '...odjjddjjdo...',
          '...ooooddoooo...',
        ],
        pal
      );
    } else if (dir === 1) {
      drawCentered(
        pc,
        ox,
        oy,
        18 + b,
        [
          '..oooooooooooo..',
          '.ojlllllllllljo.',
          'oojjjjjjjjjjjjoo',
          'ojjjjjjjjjjjjjjo',
          'ojjjjjjjjjjjjjjo',
          'ojjodjjjjjjdojjo',
          'ojjodjjjjjjdojjo',
          'ojjodjjjjjjdojjo',
          'ooodjjjjjjjjdooo',
          '...odjjjjjjdo...',
          '...odjjjjjjdo...',
          '...oooooooooo...',
        ],
        pal
      );
    } else {
      drawSide(
        pc,
        ox,
        oy,
        11,
        18 + b,
        [
          '..oooooo..',
          '.owljjjjo.',
          '.o..ljjjo.',
          '.o..ojljo.',
          '.ojlojljo.',
          '.ojjojllo.',
          '.ojjojjjo.',
          '.oddojjdo.',
          '..odjjjdo.',
          '..odjjjdo.',
          '...ooooo..',
        ],
        pal,
        dir
      );
    }
  });

  // 2) RENKLİ BLAZER / SMOKİN — strictly symmetric
  addRow('outfit_tuxedo_base', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0 || dir === 1) {
      drawCentered(
        pc,
        ox,
        oy,
        18 + b,
        [
          '..oooooooooooo..',
          '.ohhhhhhhhhhhho.',
          'oohhhhhhhhhhhhoo',
          'ohhhhhhhhhhhhhho',
          'ohhhhhhhhhhhhhho',
          'ohhommmmmmmohhho',
          'omhommmmmmmomhmo',
          'omhommmmmmmomhmo',
          'ooomssssssssmooo',
          '...osssssssso...',
          '...osssssssso...',
          '...oooooooooo...',
        ],
        TINT_PAL
      );
    } else {
      drawSide(pc, ox, oy, 11, 18 + b, SIDE_TORSO_LONG, TINT_PAL, dir);
    }
  });
  addRow('outfit_tuxedo_acc', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    const pal = { o: '#100c18', k: '#1e192e', l: '#342b4d', g: '#ffd166' };
    if (dir === 0) {
      drawCentered(pc, ox, oy, 18 + b, ['.okkkko.', 'olkkkklo', 'olkkkklo', '.olkklo.', '.olkklo.', '..oggo..', '..okko..'], pal);
    } else if (dir === 2 || dir === 3) {
      drawSide(pc, ox, oy, 12, 19 + b, ['ok', 'ol', 'ol', 'og'], pal, dir);
    }
  });

  // 3) YELEK (Sleek Single-Color Monochrome Tailored Waistcoat!)
  addRow('outfit_vest_base', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0 || dir === 1) {
      drawCentered(
        pc,
        ox,
        oy,
        18 + b,
        [
          '..oooooooooooo..',
          '.osshhhhhhhhss0.'.replace('0', 'o'),
          'oosshhhhhhhhssoo',
          'osshhhhhhhhhhsso',
          'ossommmmmmmmmsso',
          'ooommmmmmmmmmooo',
          '...ommmmmmmmo...',
          '...osssssssso...',
          '...osssddssso...',
          '...ooossssooo...',
        ],
        TINT_PAL
      );
    } else {
      drawSide(pc, ox, oy, 11, 18 + b, SIDE_TORSO_SHORT, TINT_PAL, dir);
    }
  });
  addRow('outfit_vest_acc', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0) {
      // Subtle tailored V-collar seam & minimal brass buttons (clean monochrome look!)
      const pal = { d: '#1a1124', g: '#ffd166' };
      drawCentered(pc, ox, oy, 19 + b, ['d....d', '.d..d.', '..dd..', '..gg..', '......', '..gg..'], pal);
    }
  });

  // 4) DERİ CEKET (Symmetric 16px Jet-Black Biker Jacket over Colored Tee!)
  addRow('outfit_leather_base', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0) {
      drawCentered(pc, ox, oy, 19 + b, ['hhhhhh', 'hhhhhh', 'mmmmmm', 'mmmmmm', 'mmmmmm', 'ssssss', 'ssssss', 'ssssss'], TINT_PAL);
    } else if (dir === 2 || dir === 3) {
      drawSide(pc, ox, oy, 12, 20 + b, ['hh', 'mm', 'mm', 'ss', 'ss'], TINT_PAL, dir);
    }
  });
  addRow('outfit_leather_acc', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    const pal = { o: '#0c0814', k: '#201e2b', h: '#3b374d', z: '#cbd5e8', b: '#15131c' };
    if (dir === 0) {
      drawCentered(
        pc,
        ox,
        oy,
        18 + b,
        [
          '..oooo....oooo..',
          '.okhhko..okhhko.',
          'ookhhko..okhhkoo',
          'okkkkko..okkkkko',
          'okkkkkz..zkkkkko',
          'okkookk..kkookko',
          'okkookk..kkookko',
          'obkoobk..kbookbo',
          'oooobbboobbboooo',
          '...ozzzzzzzzo...',
          '...oooooooooo...',
        ],
        pal
      );
    } else if (dir === 1) {
      drawCentered(
        pc,
        ox,
        oy,
        18 + b,
        [
          '..oooooooooooo..',
          '.okhhhhhhhhhhko.',
          'ookkkkkkkkkkkkoo',
          'okkkkkkkkkkkkkko',
          'okkkkkkkkkkkkkko',
          'okkokkkkkkkkokko',
          'okkokkkkkkkkokko',
          'obkobbbbbbbbokbo',
          'oooobbbbbbbboooo',
          '...oooooooooo...',
        ],
        pal
      );
    } else {
      drawSide(
        pc,
        ox,
        oy,
        11,
        18 + b,
        [
          '..oooooo..',
          '.ohkkkkko.',
          '.ozkkkkko.',
          '.okohkkko.',
          '.okohkkko.',
          '.okohkkko.',
          '.obobbbbo.',
          '.ooobbbbo.',
          '..ozzzzo..',
          '..oooooo..',
        ],
        pal,
        dir
      );
    }
  });

  // 5) KOLEJ CEKETİ (Symmetric 16px University Varsity Jacket!)
  addRow('outfit_varsity_base', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0 || dir === 1) {
      drawCentered(
        pc,
        ox,
        oy,
        18 + b,
        [
          '.oooooooooo.',
          'ohhhhhhhhhho',
          'ohhhhhhhhhho',
          'ohhhhhhhhhho',
          'ommmmmmmmmmo',
          'ommmmmmmmmmo',
          'ommmmmmmmmmo',
          'osssssssssso',
          'oooooooooooo',
        ],
        TINT_PAL
      );
    } else {
      drawSide(pc, ox, oy, 11, 18 + b, ['..oooooo..', '.ohhhhhho.', '.ohhhhhho.', '.ohhhhhho.', '.ommmmmmo.', '.ommmmmmo.', '.osssssso.', '..oooooo..'], TINT_PAL, dir);
    }
  });
  addRow('outfit_varsity_acc', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    const pal = { o: '#160f21', w: '#f7f3e8', s: '#d6cfc0', g: '#ffd166', k: '#201830' };
    if (dir === 0) {
      drawCentered(
        pc,
        ox,
        oy,
        19 + b,
        [
          '.oww........wwo.',
          'ooww...gg...wwoo',
          'owwo...kk...owwo',
          'owwo...kk.g.owwo',
          'oswo...kk...owso',
          'okko...kk...okko',
          'oooo.kggggk.oooo',
        ],
        pal
      );
    } else if (dir === 1) {
      drawCentered(
        pc,
        ox,
        oy,
        19 + b,
        [
          '.oww........wwo.',
          'ooww........wwoo',
          'owwo........owwo',
          'owwo........owwo',
          'oswo........owso',
          'okko........okko',
          'oooo.kggggk.oooo',
        ],
        pal
      );
    } else {
      drawSide(pc, ox, oy, 13, 19 + b, ['oooo', 'owwo', 'owwo', 'owwo', 'oswo', 'okko', 'oooo'], pal, dir);
    }
  });

  // 6) BOĞAZLI & ZİNCİR (NEW! Sleek Turtleneck + Gold Chain!)
  addRow('outfit_turtleneck_base', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0 || dir === 1) {
      pc.bitmap(
        ox + 8,
        oy + 17 + b,
        [
          '.....oooooo.....',
          '..ooohhhhhhooo..',
          '.ohhhhhhhhhhhho.',
          'oohhhhhhhhhhhhoo',
          'ohhhohhhhhhohhho',
          'omhhohhhhhhohhmo',
          'omhhommmmmmoohmo',
          'omhhommmmmmoohmo',
          'ooomossssssomooo',
          '...osssssssso...',
          '...oooooooooo...',
        ],
        TINT_PAL
      );
    } else {
      drawSide(pc, ox, oy, 11, 17 + b, ['...oooo...', '..ohhhho..', '.ohhhhhho.', '.ohommmho.', '.ohommmho.', '.ohommmho.', '.omommmmo.', '.ooosssso.', '..osssso..', '..oooooo..'], TINT_PAL, dir);
    }
  });
  addRow('outfit_turtleneck_acc', (pc, ox, oy, dir, step) => {
    if (dir !== 0) return;
    const b = bob(step);
    // Stylish gold pixel chain!
    pc.bitmap(ox + 13, oy + 19 + b, ['g....g', '.g..g.', '..gg..'], { g: '#ffd166' });
  });

  // 7) GÖMLEK (Smart Casual Button-Down)
  addRow('outfit_shirt_base', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0 || dir === 1) {
      pc.bitmap(
        ox + 8,
        oy + 18 + b,
        [
          '..oooooooooooo..',
          '.ohhhhhhhhhhhho.',
          'oohhhhhhhhhhhhoo',
          'ohhhohhhhhhohhho',
          'omhhohhhhhhohhmo',
          'oooommmmmmmmoooo',
          '...ommmmmmmmo...',
          '...ommmmmmmmo...',
          '...osssssssso...',
          '...oooooooooo...',
        ],
        TINT_PAL
      );
    } else {
      drawSide(pc, ox, oy, 11, 18 + b, SIDE_TORSO_SHORT, TINT_PAL, dir);
    }
  });
  addRow('outfit_shirt_acc', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0) {
      pc.rect(ox + 15, oy + 20 + b, 2, 1, '#1a1124', 90);
      pc.px(ox + 15, oy + 22 + b, '#ffffff');
      pc.px(ox + 15, oy + 25 + b, '#ffffff');
      pc.rect(ox + 11, oy + 27 + b, 10, 2, '#1f1829');
      pc.rect(ox + 15, oy + 27 + b, 2, 2, '#ffd166');
    } else if (dir === 2 || dir === 3) {
      drawSide(pc, ox, oy, 12, 26 + b, ['kkkkkkkk'], { k: '#1f1829' }, dir);
    }
  });

  // 8) OVERSIZE HOODIE
  addRow('outfit_hoodie_base', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0 || dir === 1) {
      pc.bitmap(
        ox + 8,
        oy + 18 + b,
        [
          '..oooooooooooo..',
          '.ohhhhhhhhhhhho.',
          'oohhhhhhhhhhhhoo',
          'ohhhhhhhhhhhhhho',
          'ohhhohhhhhhohhho',
          'omhhohhhhhhohhmo',
          'omhhommmmmmoohmo',
          'omhhommmmmmoohmo',
          'ooomossssssomooo',
          '...osssssssso...',
          '...oooooooooo...',
        ],
        TINT_PAL
      );
    } else {
      drawSide(pc, ox, oy, 11, 18 + b, SIDE_TORSO_LONG, TINT_PAL, dir);
    }
  });
  addRow('outfit_hoodie_acc', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0) {
      pc.rect(ox + 14, oy + 20 + b, 1, 4, '#ffffff');
      pc.rect(ox + 17, oy + 20 + b, 1, 4, '#ffffff');
      pc.boxOutline(ox + 12, oy + 25 + b, 8, 3, '#1a1124', 90);
    } else if (dir === 1) {
      pc.roundRect(ox + 11, oy + 18 + b, 10, 5, '#ffffff', 75);
    } else {
      // Side hood bunched behind neck!
      drawSide(pc, ox, oy, 17, 17 + b, ['ooo', 'owo', 'ooo'], { o: '#1a1124', w: '#d7d0e6' }, dir);
    }
  });

  // 9) BOMBER CEKET
  addRow('outfit_jacket_base', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0 || dir === 1) {
      pc.bitmap(
        ox + 8,
        oy + 18 + b,
        [
          '..oooooooooooo..',
          '.ohhhhhhhhhhhho.',
          'oohhhhhhhhhhhhoo',
          'ohhhhhhhhhhhhhho',
          'ohhhohhhhhhohhho',
          'omhhohhhhhhohhmo',
          'omhhommmmmmoohmo',
          'ooomossssssomooo',
          '...oddddddddo...',
          '...oooooooooo...',
        ],
        TINT_PAL
      );
    } else {
      drawSide(pc, ox, oy, 11, 18 + b, SIDE_TORSO_LONG, TINT_PAL, dir);
    }
  });
  addRow('outfit_jacket_acc', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0) {
      pc.rect(ox + 14, oy + 19 + b, 4, 9, '#f5f7ff');
      pc.rect(ox + 13, oy + 19 + b, 1, 9, '#1a1124', 120);
      pc.rect(ox + 18, oy + 19 + b, 1, 9, '#1a1124', 120);
      pc.rect(ox + 15, oy + 22 + b, 2, 2, '#ff4d8d');
    } else if (dir === 2 || dir === 3) {
      drawSide(pc, ox, oy, 12, 20 + b, ['w', 'w', 'w', 'w', 'w'], { w: '#f5f7ff' }, dir);
    }
  });

  // 10) PARTİ ELBİSESİ (Cocktail Dress — clean front, back, and side silhouette!)
  addRow('outfit_dress_base', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0 || dir === 1) {
      pc.bitmap(
        ox + 8,
        oy + 18 + b,
        [
          '....oo....oo....',
          '...oohoooohoo...',
          '...ohhhhhhhho...',
          '...ohhhhhhhho...',
          '....omhhhhmo....',
          '....ommmmmmo....',
          '....osssssso....',
          '...ohhhhhhhho...',
          '..ohhhmhhmhhho..',
          '..ohhhmhhmhhho..',
          '.ohhhmmhhmmhhho.',
          '.ohhhmmhhmmhhho.',
          '.omhhmmhhmmhhmo.',
          'oomhsmmhhmmshmoo',
          'osshsmmhhmmshsso',
          '.osssssssssssso.',
          '..oooooooooooo..',
        ],
        TINT_PAL
      );
    } else {
      drawSide(
        pc,
        ox,
        oy,
        10,
        18 + b,
        [
          '....oooo....',
          '...ohhhho...',
          '...ohhhho...',
          '...omhhmo...',
          '...ommmmo...',
          '...osssso...',
          '..ohhhhhho..',
          '..ohhmhhho..',
          '.ohhhmhhhho.',
          '.ohhhmhhhho.',
          '.omhhmhhhmo.',
          'oomhsmhhshoo',
          'osshsmhhshso',
          '.osssssssso.',
          '..oooooooo..',
        ],
        TINT_PAL,
        dir
      );
    }
  });
  addRow('outfit_dress_acc', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    const pal = { g: '#ffd166', w: '#fff5d6', p: '#ff85c0' };
    if (dir === 0 || dir === 1) {
      pc.bitmap(ox + 12, oy + 24 + b, ['gwwggwwg', '...gp...'], pal);
      pc.bitmap(ox + 10, oy + 32 + b, ['w.w.w.w.w.w.'], pal);
    } else {
      drawSide(pc, ox, oy, 13, 24 + b, ['gwwggw'], pal, dir);
      drawSide(pc, ox, oy, 11, 30 + b, ['w.w.w.w.w'], pal, dir);
    }
  });

  // 11) GECE ABİYESİ (Evening Gown)
  addRow('outfit_gown_base', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0 || dir === 1) {
      pc.bitmap(
        ox + 8,
        oy + 19 + b,
        [
          '..oooooooooooo..',
          '.ohhhhhhhhhhhho.',
          '..oohhhhhhhhoo..',
          '...omhhhhhhmo...',
          '....ommmmmmo....',
          '....osssssso....',
          '...ohhhhhhhho...',
          '..ohhhmhhmhhho..',
          '..ohhhmhhmhhho..',
          '..ohhhmhhmhhho..',
          '.ohhhmmhhmmhhho.',
          '.ohhhmmhhmmhhho.',
          '.omhhmmhhmmhhmo.',
          '.omhhmmhhmmhhmo.',
          'oomhsmmhhmmshmoo',
          'oomhsmmhhmmshmoo',
          'osshsmmhhmmshsso',
          'ossssmmhhmmsssso',
          '.osssssssssssso.',
          '..oooooooooooo..',
        ],
        TINT_PAL
      );
    } else {
      drawSide(
        pc,
        ox,
        oy,
        10,
        19 + b,
        [
          '...oooooo...',
          '..ohhhhhho..',
          '...omhhmo...',
          '...ommmmo...',
          '...osssso...',
          '..ohhhhhho..',
          '..ohhmhhho..',
          '..ohhmhhho..',
          '.ohhhmhhhho.',
          '.ohhhmhhhho.',
          '.omhhmhhhmo.',
          '.omhhmhhhmo.',
          'oomhsmhhshoo',
          'osshsmhhshso',
          'ossssmhhssso',
          '.osssssssso.',
          '..oooooooo..',
        ],
        TINT_PAL,
        dir
      );
    }
  });
  addRow('outfit_gown_acc', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    const pal = { g: '#ffd166', w: '#fff8e0' };
    if (dir === 0) {
      pc.bitmap(ox + 12, oy + 24 + b, ['wggggggw'], pal);
      pc.px(ox + 15, oy + 20 + b, '#ffd166');
      pc.px(ox + 16, oy + 20 + b, '#fff8e0');
      pc.px(ox + 13, oy + 31 + b, '#fff8e0');
      pc.px(ox + 18, oy + 34 + b, '#ffd166');
    } else if (dir === 1) {
      pc.bitmap(ox + 12, oy + 24 + b, ['wggggggw'], pal);
    } else {
      drawSide(pc, ox, oy, 13, 24 + b, ['wggggw'], pal, dir);
    }
  });

  // 12) KAZAK & PİLELİ ETEK
  addRow('outfit_skirt_base', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0 || dir === 1) {
      pc.bitmap(
        ox + 8,
        oy + 18 + b,
        [
          '...oooooooooo...',
          '..ohhhhhhhhhho..',
          '.ohhhhhhhhhhhho.',
          '.ohhomhhhhmohho.',
          '.omhomhhhhmohmo.',
          '.omhommmmmmoomo.',
          '.ooossssssssooo.',
        ],
        TINT_PAL
      );
    } else {
      drawSide(pc, ox, oy, 11, 18 + b, ['..oooooo..', '.ohhhhhho.', '.ohommmho.', '.ohommmho.', '.ooosssso.', '..osssso..'], TINT_PAL, dir);
    }
  });
  addRow('outfit_skirt_acc', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    const pal = { o: '#140c21', a: '#261a3b', b: '#3d2a5e', c: '#543b80', g: '#ffd166' };
    if (dir === 0 || dir === 1) {
      pc.bitmap(
        ox + 9,
        oy + 25 + b,
        [
          '..oggggggggo..',
          '.oabacbbcabao.',
          '.oabacbbcabao.',
          'ooabacbbcabaoo',
          'oaabacbbcabaao',
          'oaabacbbcabaao',
          'oaaaaaaaaaaaao',
          '.oooooooooooo.',
        ],
        pal
      );
    } else {
      drawSide(pc, ox, oy, 10, 25 + b, ['..oggggggo..', '.oabacbabao.', '.oabacbabao.', 'ooabacbabaoo', 'oaabacbabaao', 'oaaaaaaaaaao', '.oooooooooo.'], pal, dir);
    }
  });

  // 13) CROP & JEAN
  addRow('outfit_crop_jeans_base', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0 || dir === 1) {
      pc.bitmap(ox + 9, oy + 18 + b, ['..oooooooooo..', '.ohhhhhhhhhho.', 'ohhhohhhhohhho', 'omhhohhhhohhmo', 'oooommmmmmmooo', '....ossssso...'], TINT_PAL);
    } else {
      drawSide(pc, ox, oy, 11, 18 + b, ['..oooooo..', '.ohhhhhho.', '.ohommmho.', '.ooosssso.'], TINT_PAL, dir);
    }
  });
  addRow('outfit_crop_jeans_acc', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    const pal = { o: '#160f21', a: '#364670', b: '#4c6094', g: '#ffd166' };
    if (dir === 0 || dir === 1) {
      pc.bitmap(ox + 11, oy + 26 + b, ['oooggggooo', 'oabbbbbbao', 'oabaaaaabo', 'oaaaaaaaao'], pal);
    } else {
      drawSide(pc, ox, oy, 12, 26 + b, ['ooggggoo', 'oabbbbao', 'oaaaaaao'], pal, dir);
    }
  });

  // 14) SALOPET
  addRow('outfit_overalls_base', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0 || dir === 1) {
      pc.bitmap(ox + 9, oy + 18 + b, ['..oooooooooo..', '.ohhhhhhhhhho.', 'ohhhohhhhohhho', 'omhhohhhhohhmo', 'oooohhhhhhhooo', '...ommmmmmo...', '...osssssso...'], TINT_PAL);
    } else {
      drawSide(pc, ox, oy, 11, 18 + b, ['..oooooo..', '.ohhhhhho.', '.ohommmho.', '.ooosssso.'], TINT_PAL, dir);
    }
  });
  addRow('outfit_overalls_acc', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    const pal = { o: '#160f21', a: '#354f8a', b: '#4d6db5', g: '#ffd166' };
    if (dir === 0 || dir === 1) {
      pc.bitmap(
        ox + 10,
        oy + 19 + b,
        ['..oo....oo..', '..oa....ao..', '..oa....ao..', '..ogaaaago..', '.oabbbbbbao.', '.oabaaaaabo', '.oaaaaaaaao.', '.oaaaaaaaao.', '.oaaaaaaaao.', '..oooooooo..'],
        pal
      );
    } else {
      drawSide(pc, ox, oy, 12, 19 + b, ['..oo..', '..oa..', '.ogao.', 'oabbbo', 'oaaaao', 'oaaaao', 'oaaaao', 'oooooo'], pal, dir);
    }
  });

  // =========================================================================
  // 4. TWELVE HAIRSTYLES — Dedicated Front, Back, AND Side-Profile Art!
  // =========================================================================
  const CROWN_FRONT = [
    '...oooooooooo...',
    '..ohhhhhhhhhho..',
    '.ohhhhhhhhhhhho.',
    '.omhhmhhhhmhhmo.',
    'oommmmmmmmmmmmoo',
  ];

  // Full rounded back-of-head hair (dir === 1) — clean outline, zero horizontal seam!
  const BACK_HEAD_SHORT = [
    '...oooooooooo...',
    '..ohhhhhhhhhho..',
    '.ohhhhhhhhhhhho.',
    '.ohhhmmmmmmhhho.',
    'oohmmmmmmmmmmhoo',
    'ommmmmmmmmmmmmmo',
    'ommmmmmmmmmmmmmo',
    '.ommmmmmmmmmmmo.',
    '.osssssssssssso.',
    '..osssssssssso..',
    '...oooooooooo...',
  ];

  // Proper narrow side-profile crown facing LEFT (13px wide at localX=10, localY=4)
  const CROWN_SIDE_SHORT = [
    '..ooooooooo..',
    '.ohhhhhhhhho.',
    'ohhhhhhhhhhho',
    'omhhmhhhhmmmo',
    'oo....ommmmmo',
    '......ommmmmo',
    '.......osssso',
    '........osss0'.replace('0', 'o'),
    '.........oooo',
  ];

  // --- Back Hair Layers (drawn BEHIND body) ---
  addRow('hair_long_back', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0) {
      pc.bitmap(
        ox + 8,
        oy + 8 + b,
        [
          '..oooooooooooo..',
          '.osssssssssssso.',
          'osssssssssssssso',
          'osmmssssssssmmso',
          'osmmssssssssmmso',
          'osmmssssssssmmso',
          'osmmssssssssmmso',
          'osmmssssssssmmso',
          'osmmssssssssmmso',
          'osmmssssssssmmso',
          'osmmssssssssmmso',
          'osssssssssssssso',
          '.osssssssssssso.',
          '.oossssssssssoo.',
          '..oossssssssoo..',
          '...oooooooooo...',
        ],
        TINT_PAL
      );
    } else if (dir === 1) {
      return; // drawn in hair_long_front so it cleanly covers the back of the head!
    } else {
      // Sleek side-profile flowing long hair cascading behind neck/shoulders!
      drawSide(
        pc,
        ox,
        oy,
        15,
        8 + b,
        [
          '..oooooo..',
          '.ommmmmmo.',
          'ommmmmmmmo',
          'ommmhmmmmo',
          'ommmhmmmmo',
          'ommmmmmmmo',
          'ommmhmmmmo',
          'ommmmmmmmo',
          'osssssssso',
          'osssssssso',
          '.osssssso.',
          '.osssssso.',
          '..osssso..',
          '...oooo...',
        ],
        TINT_PAL,
        dir
      );
    }
  });

  addRow('hair_bob_back', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0) {
      pc.bitmap(
        ox + 8,
        oy + 8 + b,
        [
          '..oooooooooooo..',
          '.osssssssssssso.',
          'osssssssssssssso',
          'osmmssssssssmmso',
          'osmmssssssssmmso',
          'osmmssssssssmmso',
          'osmmssssssssmmso',
          'osssssssssssssso',
          '.oossssssssssoo.',
          '..oooooooooooo..',
        ],
        TINT_PAL
      );
    } else if (dir === 1) {
      return; // drawn in hair_bob_front so it cleanly covers the back of the head!
    } else {
      drawSide(
        pc,
        ox,
        oy,
        15,
        8 + b,
        ['.oooooo.', 'ommmmmmo', 'ommmhmmo', 'ommmmmmo', 'ommmmmmo', 'osssssso', '.osssso.', '..oooo..'],
        TINT_PAL,
        dir
      );
    }
  });

  addRow('hair_ponytail_back', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    const sway = step === 1 ? -1 : step === 2 ? 1 : 0;
    const tail = ['.ooo.', 'ohmho', 'ohmho', 'omhmo', 'omhmo', 'ommmo', 'ommmo', 'ossso', 'ossso', '.oso.', '..o..'];
    if (dir === 0) {
      pc.bitmap(ox + 20 + sway, oy + 8 + b, tail, TINT_PAL);
    } else if (dir === 1) {
      // Drawn in front layer for dir===1 so ponytail sits ON TOP of the back of the head!
      return;
    } else {
      // Side profile: ponytail flows neatly off the BACK of the head!
      drawSide(pc, ox, oy, 21 + (dir === 2 ? sway : -sway), 8 + b, tail, TINT_PAL, dir);
    }
  });

  addRow('hair_braids_back', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    const braid = ['ooo', 'oho', 'omo', 'oho', 'omo', 'oho', 'omo', 'oso', 'oho', 'omo', 'oso', 'ooo'];
    if (dir === 0) {
      pc.bitmap(ox + 8, oy + 11 + b, braid, TINT_PAL);
      pc.bitmap(ox + 21, oy + 11 + b, braid, TINT_PAL);
    } else if (dir === 1) {
      pc.bitmap(ox + 10, oy + 12 + b, braid, TINT_PAL);
      pc.bitmap(ox + 19, oy + 12 + b, braid, TINT_PAL);
    } else {
      drawSide(pc, ox, oy, 17, 11 + b, braid, TINT_PAL, dir);
    }
  });

  // --- Front Hair Layers (all 12 hairstyles, clean in all 4 directions!) ---
  addRow('hair_short_front', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0) {
      pc.bitmap(ox + 8, oy + 4 + b, CROWN_FRONT, TINT_PAL);
      pc.rect(ox + 10, oy + 8 + b, 2, 4, '#bcb3cc');
      pc.rect(ox + 20, oy + 8 + b, 2, 4, '#bcb3cc');
      pc.rect(ox + 12, oy + 9 + b, 4, 1, '#ffffff');
      pc.rect(ox + 17, oy + 9 + b, 3, 1, '#e4deef');
    } else if (dir === 1) {
      pc.bitmap(ox + 8, oy + 4 + b, BACK_HEAD_SHORT, TINT_PAL);
    } else {
      drawSide(pc, ox, oy, 10, 4 + b, CROWN_SIDE_SHORT, TINT_PAL, dir);
    }
  });

  addRow('hair_quiff_front', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0) {
      pc.bitmap(
        ox + 8,
        oy + 2 + b,
        ['....oooooooo....', '..oohhhhhhhhoo..', '.ohhhhhhhhhhhho.', '.ohhhmhhhhhhhho.', '.ommmmmmmmmmmmo.', 'oommmo....ommmoo'],
        TINT_PAL
      );
    } else if (dir === 1) {
      pc.bitmap(ox + 8, oy + 2 + b, ['....oooooooo....', '..oohhhhhhhhoo..', ...BACK_HEAD_SHORT.slice(1)], TINT_PAL);
    } else {
      drawSide(
        pc,
        ox,
        oy,
        9,
        2 + b,
        [
          '..ooooooooo...',
          '.ohhhhhhhhhho.',
          'ohhhhhhhhhhhho',
          'omhhmhhhhmmmmo',
          '.oo....ommmmmo',
          '.......ommmmmo',
          '........osssso',
          '.........osss0'.replace('0', 'o'),
          '..........oooo',
        ],
        TINT_PAL,
        dir
      );
    }
  });

  // NEW! Classic Gentleman Side-Part (`sidepart`)
  addRow('hair_sidepart_front', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0) {
      pc.bitmap(
        ox + 8,
        oy + 4 + b,
        ['...oooooooooo...', '..ohhhohhhhhho..', '.ohhhhomhhhhhho.', '.omhhmmhhhhhhmo.', 'oommo.ommmmmmm0o'.replace('0', 'o')],
        TINT_PAL
      );
    } else if (dir === 1) {
      pc.bitmap(ox + 8, oy + 4 + b, BACK_HEAD_SHORT, TINT_PAL);
    } else {
      drawSide(pc, ox, oy, 10, 4 + b, CROWN_SIDE_SHORT, TINT_PAL, dir);
    }
  });

  // NEW! Modern Clean Taper / Buzz Fade (`buzz`)
  addRow('hair_buzz_front', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0) {
      pc.bitmap(ox + 9, oy + 5 + b, ['..oooooooooo..', '.ommmmmmmmmmo.', 'oossssssssssoo'], TINT_PAL);
    } else if (dir === 1) {
      pc.bitmap(
        ox + 9,
        oy + 5 + b,
        ['..oooooooooo..', '.ommmmmmmmmmo.', 'ommmmmmmmmmmmo', 'osssssssssssso', 'osssssssssssso', '.osssssssssso.', '..oooooooooo..'],
        TINT_PAL
      );
    } else {
      drawSide(pc, ox, oy, 10, 5 + b, ['..oooooooo..', '.ommmmmmmmo.', 'oo...osssso.', '......ossso.', '.......ooo..'], TINT_PAL, dir);
    }
  });

  addRow('hair_long_front', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0) {
      pc.bitmap(ox + 8, oy + 4 + b, CROWN_FRONT, TINT_PAL);
      pc.rect(ox + 9, oy + 8 + b, 2, 12, '#e4deef');
      pc.rect(ox + 21, oy + 8 + b, 2, 12, '#e4deef');
      pc.rect(ox + 11, oy + 8 + b, 4, 2, '#ffffff');
      pc.rect(ox + 17, oy + 8 + b, 4, 2, '#ffffff');
    } else if (dir === 1) {
      // Full lush flowing back view of long hair (drawn OVER head skin!)
      pc.bitmap(
        ox + 8,
        oy + 4 + b,
        [
          '...oooooooooo...',
          '..ohhhhhhhhhho..',
          '.ohhhhhhhhhhhho.',
          '.ohhhmmmmmmhhho.',
          'oohmmmmmmmmmmhoo',
          'ommmmmmmmmmmmmmo',
          'ommmhmmmmmmhmmmo',
          'ommmhmmmmmmhmmmo',
          'ommmmmmmmmmmmmmo',
          'ommmmmmmmmmmmmmo',
          'ommmhmmmmmmhmmmo',
          'ommmmmmmmmmmmmmo',
          'osssssssssssssso',
          'osssssssssssssso',
          '.osssssssssssso.',
          '.oossssssssssoo.',
          '..oossssssssoo..',
          '...oooooooooo...',
        ],
        TINT_PAL
      );
    } else {
      drawSide(pc, ox, oy, 10, 4 + b, CROWN_SIDE_SHORT, TINT_PAL, dir);
    }
  });

  addRow('hair_bob_front', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0) {
      pc.bitmap(ox + 8, oy + 4 + b, CROWN_FRONT, TINT_PAL);
      pc.rect(ox + 9, oy + 8 + b, 2, 9, '#ffffff');
      pc.rect(ox + 21, oy + 8 + b, 2, 9, '#ffffff');
      pc.rect(ox + 11, oy + 8 + b, 10, 2, '#ffffff');
    } else if (dir === 1) {
      pc.bitmap(
        ox + 8,
        oy + 4 + b,
        [
          '...oooooooooo...',
          '..ohhhhhhhhhho..',
          '.ohhhhhhhhhhhho.',
          '.ohhhmmmmmmhhho.',
          'oohmmmmmmmmmmhoo',
          'ommmmmmmmmmmmmmo',
          'ommmmmmmmmmmmmmo',
          'ommmmmmmmmmmmmmo',
          'osssssssssssssso',
          '.oossssssssssoo.',
          '..oooooooooooo..',
        ],
        TINT_PAL
      );
    } else {
      drawSide(pc, ox, oy, 10, 4 + b, CROWN_SIDE_SHORT, TINT_PAL, dir);
    }
  });

  addRow('hair_ponytail_front', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0) {
      pc.bitmap(ox + 8, oy + 4 + b, CROWN_FRONT, TINT_PAL);
      pc.rect(ox + 11, oy + 8 + b, 4, 2, '#ffffff');
      pc.rect(ox + 17, oy + 8 + b, 4, 2, '#e4deef');
    } else if (dir === 1) {
      const sway = step === 1 ? -1 : step === 2 ? 1 : 0;
      pc.bitmap(ox + 8, oy + 4 + b, BACK_HEAD_SHORT, TINT_PAL);
      // Centered ponytail flowing neatly down the back!
      pc.bitmap(ox + 13 + sway, oy + 9 + b, ['.oooo.', 'ohmmho', 'ohmmho', 'ommmmo', 'ommmmo', 'osssso', 'osssso', '.osso.', '..oo..'], TINT_PAL);
    } else {
      drawSide(pc, ox, oy, 10, 4 + b, CROWN_SIDE_SHORT, TINT_PAL, dir);
    }
  });

  addRow('hair_bun_front', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0) {
      pc.bitmap(ox + 12, oy + 0 + b, ['..oooo..', '.ohhhho.', '.ohmmho.', '..oooo..'], TINT_PAL);
      pc.bitmap(ox + 8, oy + 4 + b, CROWN_FRONT, TINT_PAL);
      pc.rect(ox + 11, oy + 8 + b, 4, 2, '#e4deef');
      pc.rect(ox + 17, oy + 8 + b, 4, 2, '#e4deef');
    } else if (dir === 1) {
      pc.bitmap(ox + 12, oy + 0 + b, ['..oooo..', '.ohhhho.', '.ohmmho.', '..oooo..'], TINT_PAL);
      pc.bitmap(ox + 8, oy + 4 + b, BACK_HEAD_SHORT, TINT_PAL);
    } else {
      drawSide(pc, ox, oy, 15, 0 + b, ['.oooo.', 'ohhhho', 'ohmmho', '.oooo.'], TINT_PAL, dir);
      drawSide(pc, ox, oy, 10, 4 + b, CROWN_SIDE_SHORT, TINT_PAL, dir);
    }
  });

  addRow('hair_braids_front', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0) {
      pc.bitmap(ox + 8, oy + 4 + b, CROWN_FRONT, TINT_PAL);
      pc.rect(ox + 11, oy + 8 + b, 4, 2, '#ffffff');
      pc.rect(ox + 17, oy + 8 + b, 4, 2, '#ffffff');
    } else if (dir === 1) {
      pc.bitmap(ox + 8, oy + 4 + b, BACK_HEAD_SHORT, TINT_PAL);
    } else {
      drawSide(pc, ox, oy, 10, 4 + b, CROWN_SIDE_SHORT, TINT_PAL, dir);
    }
  });

  addRow('hair_poof_front', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0) {
      pc.bitmap(ox + 7, oy + 2 + b, ['...oooooooooo...', '.oohhhhhhhhhhoo.', 'ohhhhhhhhhhhhhho', 'ohhmhhhhhhhhmhho', 'ommmmmmmmmmmmmmo', 'oommmmo..ommmmoo'], TINT_PAL);
    } else if (dir === 1) {
      pc.bitmap(
        ox + 7,
        oy + 2 + b,
        ['...oooooooooo...', '.oohhhhhhhhhhoo.', 'ohhhhhhhhhhhhhho', 'ohhhhhhhhhhhhhho', 'ommmmmmmmmmmmmmo', 'ommmmmmmmmmmmmmo', 'osssssssssssssso', '.osssssssssssso.', '..oooooooooooo..'],
        TINT_PAL
      );
    } else {
      drawSide(
        pc,
        ox,
        oy,
        9,
        2 + b,
        ['..ooooooooo..', '.ohhhhhhhhhho', 'ohhhhhhhhhhho', 'ohhmhhhhhhmho', 'ommmmo.ommmmo', '.oooo..ommmmo', '........osss0'.replace('0', 'o'), '.........oooo'],
        TINT_PAL,
        dir
      );
    }
  });

  addRow('hair_cap_front', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0) {
      pc.bitmap(ox + 9, oy + 4 + b, ['..oooooooooo..', '.ohhhhhhhhhho.', '.ommmmmmmmmmo.', '.oooooooooooo.'], TINT_PAL);
      pc.rect(ox + 10, oy + 8 + b, 12, 2, '#1a1124');
      pc.rect(ox + 11, oy + 8 + b, 10, 1, '#bcb3cc');
    } else if (dir === 1) {
      pc.bitmap(ox + 8, oy + 5 + b, BACK_HEAD_SHORT, TINT_PAL);
      pc.bitmap(ox + 9, oy + 4 + b, ['..oooooooooo..', '.ohhhhhhhhhho.', '.ommmmmmmmmmo.', '.oooooooooooo.'], TINT_PAL);
    } else {
      // Side profile baseball cap with forward visor!
      drawSide(
        pc,
        ox,
        oy,
        7,
        4 + b,
        ['.....oooooooo..', '....ohhhhhhhho.', '....ommmmmmmmo.', 'oooooooooooooo.', 'osssssssssssso.', 'oooooooooooooo.'],
        TINT_PAL,
        dir
      );
    }
  });

  addRow('hair_headphones_front', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0) pc.bitmap(ox + 8, oy + 4 + b, CROWN_FRONT, TINT_PAL);
    else if (dir === 1) pc.bitmap(ox + 8, oy + 4 + b, BACK_HEAD_SHORT, TINT_PAL);
    else drawSide(pc, ox, oy, 10, 4 + b, CROWN_SIDE_SHORT, TINT_PAL, dir);
  });

  // --- Hair Accessories (All 4 Directions!) ---
  addRow('acc_bun', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0 || dir === 1) pc.rect(ox + 13, oy + 4 + b, 6, 2, '#ff4d8d');
    else drawSide(pc, ox, oy, 15, 4 + b, ['pppppp', 'pppppp'], { p: '#ff4d8d' }, dir);
  });
  addRow('acc_braids', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0) {
      pc.rect(ox + 8, oy + 21 + b, 3, 2, '#ffd166');
      pc.rect(ox + 21, oy + 21 + b, 3, 2, '#ffd166');
    } else if (dir === 1) {
      pc.rect(ox + 10, oy + 22 + b, 3, 2, '#ffd166');
      pc.rect(ox + 19, oy + 22 + b, 3, 2, '#ffd166');
    } else {
      drawSide(pc, ox, oy, 17, 21 + b, ['ggg', 'ggg'], { g: '#ffd166' }, dir);
    }
  });
  addRow('acc_ponytail', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0) pc.rect(ox + 20, oy + 8 + b, 3, 2, '#ff85c0');
    else if (dir === 1) pc.rect(ox + 14, oy + 9 + b, 4, 2, '#ff85c0');
    else drawSide(pc, ox, oy, 20, 8 + b, ['ppp', 'ppp'], { p: '#ff85c0' }, dir);
  });
  addRow('acc_cap', (pc, ox, oy, dir, step) => {
    if (dir !== 0) return;
    const b = bob(step);
    pc.rect(ox + 15, oy + 5 + b, 2, 2, '#ffffff');
  });
  addRow('acc_headphones', (pc, ox, oy, dir, step) => {
    const b = bob(step);
    if (dir === 0 || dir === 1) {
      pc.rect(ox + 9, oy + 4 + b, 14, 2, '#38e8ff');
      pc.rect(ox + 8, oy + 9 + b, 3, 6, '#140e24');
      pc.rect(ox + 21, oy + 9 + b, 3, 6, '#140e24');
      pc.rect(ox + 8, oy + 11 + b, 3, 3, '#ff4d8d');
      pc.rect(ox + 21, oy + 11 + b, 3, 3, '#ff4d8d');
    } else {
      // Side profile over-ear headphone cup!
      drawSide(
        pc,
        ox,
        oy,
        14,
        4 + b,
        ['.cc.', '.cc.', '.cc.', '.cc.', 'oooo', 'oppo', 'oppo', 'oppo', 'oooo'],
        { c: '#38e8ff', o: '#140e24', p: '#ff4d8d' },
        dir
      );
    }
  });

  // =========================================================================
  // 5. HELD ITEM LAYERS (clean in Front, Back, Left & Right!)
  // =========================================================================
  const handPos = (ox: number, oy: number, dir: number, step: number): [number, number] => {
    const b = bob(step);
    const swing = step === 1 ? -1 : step === 2 ? 1 : 0;
    if (dir === 2) return [ox + 8 + swing, oy + 26 + b];
    if (dir === 3) return [ox + 22 - swing, oy + 26 + b];
    if (dir === 1) return [ox + 24, oy + 25 + b + swing];
    return [ox + 24, oy + 25 + b - swing];
  };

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

  const sheetW = COLS_PER_ROW * FW;
  const sheetH = rows.length * FH;
  const pc = new PixelCanvas(sheetW, sheetH);
  const rowIndex: Record<string, number> = {};

  rows.forEach((spec, rIdx) => {
    rowIndex[spec.name] = rIdx;
    const oy = rIdx * FH;
    for (let dir = 0; dir < DIRS; dir++) {
      for (let step = 0; step < FRAMES; step++) {
        const ox = (dir * FRAMES + step) * FW;
        spec.draw(pc, ox, oy, dir, step);
      }
    }
  });

  const charMeta = { frameWidth: FW, frameHeight: FH, dirs: DIRS, steps: FRAMES, rows: rowIndex };
  pc.savePng(path.join(outDir, 'characters.png'));
  fs.writeFileSync(path.join(outDir, 'characters.json'), JSON.stringify(charMeta, null, 2));

  return { charCanvas: pc, charMeta };
}
