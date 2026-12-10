import fs from 'node:fs';
import path from 'node:path';
import { PixelCanvas } from './pixelCanvas';

export function generateEmotesArt(outDir: string) {
  const size = 14;
  const sprites: Record<string, { palette: Record<string, string>; rows: string[] }> = {
    party: {
      palette: { o: '#1b0d26', '1': '#ffd166', '2': '#ff4d8d', '3': '#38e8ff', '4': '#2ee6a6', w: '#fff8db' },
      rows: [
        '.....2...4....',
        '...3....2.....',
        '....o...o.3...',
        '...o1o.2..o...',
        '..o1w1o..4....',
        '..o121o.......',
        '.o1121o.......',
        '.o1w1o........',
        'o121o.........',
        'o11o..........',
        'ooo...........',
        '..............',
        '..............',
        '..............',
      ],
    },
    heart: {
      palette: { o: '#2b0b1d', '1': '#ff4d8d', '2': '#ff8fb8', w: '#ffe5f0' },
      rows: [
        '..............',
        '..ooo....ooo..',
        '.o111o..o111o.',
        'o12w11oo11111o',
        'o122111111111o',
        'o111111111111o',
        '.o1111111111o.',
        '..o11111111o..',
        '...o111111o...',
        '....o1111o....',
        '.....o11o.....',
        '......oo......',
        '..............',
        '..............',
      ],
    },
    music: {
      palette: { o: '#121836', '1': '#38e8ff', '2': '#b2f5ff' },
      rows: [
        '.....ooooooo..',
        '....o1111111o.',
        '....o1222221o.',
        '....o1o...o1o.',
        '....o1o...o1o.',
        '....o1o..oo1o.',
        '..ooo1o.o121o.',
        '.o1211o.o111o.',
        '.o1111o..ooo..',
        '..oooo........',
        '..............',
        '..............',
        '..............',
        '..............',
      ],
    },
    dance: {
      palette: { o: '#1b0d29', '1': '#b56cff', '2': '#ffd166', '3': '#38e8ff', w: '#ffffff' },
      rows: [
        '.....oooo.....',
        '....o2w22o....',
        '....o2222o....',
        '..oo.oooo.oo..',
        '.o11oo11oo11o.',
        '..ooo1111ooo..',
        '....o1331o....',
        '....o1111o....',
        '...o1o..o1o...',
        '..o1o....o1o..',
        '..oo......oo..',
        '..............',
        '..............',
        '..............',
      ],
    },
    sparkle: {
      palette: { o: '#3b200d', '1': '#ffd166', w: '#fffbe6', '2': '#ff7a45' },
      rows: [
        '......oo......',
        '.....o11o.....',
        '.....o1wo.....',
        '....o1ww1o....',
        '.ooo1wwww1ooo.',
        'o11wwwwwwww11o',
        'o12wwwwwwww21o',
        '.ooo1wwww1ooo.',
        '....o1ww1o....',
        '.....o12o.....',
        '.....o22o.....',
        '......oo......',
        '..............',
        '..............',
      ],
    },
    highfive: {
      palette: { o: '#3b1c0e', '1': '#ffd166', w: '#fffbe6', '2': '#ff4d8d' },
      rows: [
        '.o....oo....o.',
        '..o..o11o..o..',
        '...oo1ww1oo...',
        '..o11wwww11o..',
        '.o1wwwwwwww1o.',
        'o12wwwwwwww21o',
        '.o1wwwwwwww1o.',
        '..o12wwww21o..',
        '...oo2222oo...',
        '..o..o22o..o..',
        '.o....oo....o.',
        '..............',
        '..............',
        '..............',
      ],
    },
    cheers: {
      palette: { o: '#1b0d26', g: '#d9f5ff', '1': '#ffd166', w: '#ffffff', '2': '#ff4d8d' },
      rows: [
        '.....w..w.....',
        '...w..ww..w...',
        '.oooo....oooo.',
        'og11go..og22go',
        'og11go..og22go',
        '.oggo....oggo.',
        '..oo......oo..',
        '..oo......oo..',
        '.oooo....oooo.',
        '..............',
        '..............',
        '..............',
        '..............',
        '..............',
      ],
    },
    wave: {
      palette: { o: '#2b1514', '1': '#ffe5cc', '2': '#e0a875', '3': '#38e8ff' },
      rows: [
        '..3...oo..3...',
        '.3..oo11o..3..',
        '...o1o11oo....',
        '..o11o1111o...',
        '..o1111111o...',
        '..o1111121o...',
        '...o11122o....',
        '....o122o.....',
        '.....ooo......',
        '..............',
        '..............',
        '..............',
        '..............',
        '..............',
      ],
    },
  };

  const keys = Object.keys(sprites);
  const pc = new PixelCanvas(keys.length * size, size);
  const frames: Record<string, { x: number; y: number; w: number; h: number }> = {};

  keys.forEach((k, idx) => {
    const ox = idx * size;
    frames[k] = { x: ox, y: 0, w: size, h: size };
    pc.bitmap(ox, 0, sprites[k].rows, sprites[k].palette, 1);
  });

  pc.savePng(path.join(outDir, 'emotes.png'));
  fs.writeFileSync(path.join(outDir, 'emotes.json'), JSON.stringify({ frames }, null, 2));
}
