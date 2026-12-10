export const HELD_ITEMS = [
  'none',
  'cocktail',
  'soda',
  'pizza',
  'glowstick',
  'leblebi',
  'seytan_gulduren',
] as const;

export type HeldItem = (typeof HELD_ITEMS)[number];
export type HoldableItemId = Exclude<HeldItem, 'none'>;
export type ConsumeSfxKind = 'drink' | 'munch' | 'sparkle';

export interface ItemDefinition {
  id: HoldableItemId;
  index: number;
  icon: string;
  name: string;
  useVerb: string;
  pickupToast: string;
  consumeToast: string;
  consumeSfx: ConsumeSfxKind;
  burstColors: readonly number[];
}

export const ITEM_REGISTRY: Record<HoldableItemId, ItemDefinition> = {
  cocktail: {
    id: 'cocktail',
    index: HELD_ITEMS.indexOf('cocktail'),
    icon: '🍹',
    name: 'Neon Kokteyl',
    useVerb: 'İç',
    pickupToast: '🍹 Neon kokteyl aldın!',
    consumeToast: '🍹 Ferahlatıcı! Enerji +100',
    consumeSfx: 'drink',
    burstColors: [0x38e8ff, 0xff4d8d, 0xffffff],
  },
  soda: {
    id: 'soda',
    index: HELD_ITEMS.indexOf('soda'),
    icon: '🥤',
    name: 'Buzlu Soda',
    useVerb: 'İç',
    pickupToast: '🥤 Buzlu soda aldın!',
    consumeToast: '🥤 Ohh buz gibi!',
    consumeSfx: 'drink',
    burstColors: [0x38e8ff, 0xa8f0ff, 0xffffff],
  },
  pizza: {
    id: 'pizza',
    index: HELD_ITEMS.indexOf('pizza'),
    icon: '🍕',
    name: 'Sıcak Pizza',
    useVerb: 'Ye',
    pickupToast: '🍕 Sıcacık bir dilim pizza kaptın!',
    consumeToast: '🍕 Prefinal pizzası gibisi yok!',
    consumeSfx: 'munch',
    burstColors: [0xffd166, 0xff7a45, 0xfff8db],
  },
  glowstick: {
    id: 'glowstick',
    index: HELD_ITEMS.indexOf('glowstick'),
    icon: '✨',
    name: 'Glowstick',
    useVerb: 'Salla & Bırak',
    pickupToast: '✨ Neon glowstick aldın, dans pistine!',
    consumeToast: '✨ Neon parıltısı!',
    consumeSfx: 'sparkle',
    burstColors: [0x38e8ff, 0x2ee6a6, 0xff4d8d, 0xffd166],
  },
  leblebi: {
    id: 'leblebi',
    index: HELD_ITEMS.indexOf('leblebi'),
    icon: '🥜',
    name: 'Çorum Leblebisi',
    useVerb: 'Ye',
    pickupToast: '🥜 Taze kavrulmuş Çorum leblebisi kaptın!',
    consumeToast: '🥜 Çıtır Çorum leblebisi! Bir avuç daha mı alsan?',
    consumeSfx: 'munch',
    burstColors: [0xffd166, 0xf4c44e, 0xfff8db],
  },
  seytan_gulduren: {
    id: 'seytan_gulduren',
    index: HELD_ITEMS.indexOf('seytan_gulduren'),
    icon: '🍷',
    name: 'Şeytan Güldüren',
    useVerb: 'İç',
    pickupToast: '🍷 Şeytan Güldüren aldın!',
    consumeToast: '🍷 Şeytan Güldüren içtin!',
    consumeSfx: 'drink',
    burstColors: [0xff4d8d, 0xb81d38, 0xffd166],
  },
};

export function getItemByIndex(idx: number): ItemDefinition | null {
  const id = HELD_ITEMS[idx];
  if (!id || id === 'none') return null;
  return ITEM_REGISTRY[id];
}

export function getItemIndex(id: HeldItem): number {
  const idx = HELD_ITEMS.indexOf(id);
  return idx >= 0 ? idx : 0;
}
