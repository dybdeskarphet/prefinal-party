import QRCode from 'qrcode';
import { PUBLIC_URL } from './config';

let cachedQrSvg: string | null = null;

export async function getQrSvg(): Promise<string> {
  if (cachedQrSvg) return cachedQrSvg;
  cachedQrSvg = await QRCode.toString(PUBLIC_URL, {
    type: 'svg',
    margin: 1,
    color: { dark: '#24141e', light: '#fff9ed' },
  });
  return cachedQrSvg;
}
