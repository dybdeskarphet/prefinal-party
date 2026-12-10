import { AddRowFn, TINT_PAL, bob, drawCentered, drawSide } from './helpers';

// Reusable clean side-profile sleeve & torso templates (fit 32x44 side head seamlessly!)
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

export function registerOutfits(addRow: AddRowFn): void {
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

  // 6) BOĞAZLI & ZİNCİR (Sleek Turtleneck + Gold Chain)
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
}
