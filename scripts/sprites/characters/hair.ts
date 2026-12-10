import { AddRowFn, TINT_PAL, bob, drawSide } from './helpers';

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

export function registerHair(addRow: AddRowFn): void {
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
      return;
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
      return;
    } else {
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

  // Classic Gentleman Side-Part (`sidepart`)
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

  // Modern Clean Taper / Buzz Fade (`buzz`)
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
}
