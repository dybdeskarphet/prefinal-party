export const HELD_ITEMS = [
  'none',
  'cocktail',
  'soda',
  'pizza',
  'glowstick',
  'leblebi',
  'seytan_gulduren',
  'coffee',
  'tea',
  'golden_cup',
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
    pickupToast: '*kokteyl alır*',
    consumeToast: '*kokteyl içer*',
    consumeSfx: 'drink',
    burstColors: [0x38e8ff, 0xff4d8d, 0xffffff],
  },
  soda: {
    id: 'soda',
    index: HELD_ITEMS.indexOf('soda'),
    icon: '🥤',
    name: 'Buzlu Soda',
    useVerb: 'İç',
    pickupToast: '*soda alır*',
    consumeToast: '*soda içer*',
    consumeSfx: 'drink',
    burstColors: [0x38e8ff, 0xa8f0ff, 0xffffff],
  },
  pizza: {
    id: 'pizza',
    index: HELD_ITEMS.indexOf('pizza'),
    icon: '🍕',
    name: 'Sıcak Pizza',
    useVerb: 'Ye',
    pickupToast: '*pizza alır*',
    consumeToast: '*pizza yer*',
    consumeSfx: 'munch',
    burstColors: [0xffd166, 0xff7a45, 0xfff8db],
  },
  glowstick: {
    id: 'glowstick',
    index: HELD_ITEMS.indexOf('glowstick'),
    icon: '✨',
    name: 'Glowstick',
    useVerb: 'Salla & Bırak',
    pickupToast: '*glowstick alır*',
    consumeToast: '*glowstick sallar*',
    consumeSfx: 'sparkle',
    burstColors: [0x38e8ff, 0x2ee6a6, 0xff4d8d, 0xffd166],
  },
  leblebi: {
    id: 'leblebi',
    index: HELD_ITEMS.indexOf('leblebi'),
    icon: '🥜',
    name: 'Çorum Leblebisi',
    useVerb: 'Ye',
    pickupToast: '*leblebi alır*',
    consumeToast: '*leblebi yer*',
    consumeSfx: 'munch',
    burstColors: [0xffd166, 0xf4c44e, 0xfff8db],
  },
  seytan_gulduren: {
    id: 'seytan_gulduren',
    index: HELD_ITEMS.indexOf('seytan_gulduren'),
    icon: '🍷',
    name: 'Şeytan Güldüren',
    useVerb: 'İç',
    pickupToast: '*Şeytan Güldüren alır*',
    consumeToast: '*Şeytan Güldüren içer*',
    consumeSfx: 'drink',
    burstColors: [0xff4d8d, 0xb81d38, 0xffd166],
  },
  coffee: {
    id: 'coffee',
    index: HELD_ITEMS.indexOf('coffee'),
    icon: '☕',
    name: 'Filtre Kahve',
    useVerb: 'İç',
    pickupToast: '*kahve alır*',
    consumeToast: '*kahve içer*',
    consumeSfx: 'drink',
    burstColors: [0xd9a066, 0xffe3b3, 0xffffff],
  },
  tea: {
    id: 'tea',
    index: HELD_ITEMS.indexOf('tea'),
    icon: '🫖',
    name: 'İnce Belli Çay',
    useVerb: 'İç',
    pickupToast: '*çay alır*',
    consumeToast: '*çay içer*',
    consumeSfx: 'drink',
    burstColors: [0xff7a45, 0xffd166, 0xfff2cc],
  },
  golden_cup: {
    id: 'golden_cup',
    index: HELD_ITEMS.indexOf('golden_cup'),
    icon: '🏆',
    name: 'Altın Kupa',
    useVerb: 'Kaldır',
    pickupToast: '*altın kupa alır*',
    consumeToast: '*kupayı kaldırır*',
    consumeSfx: 'sparkle',
    burstColors: [0xffd166, 0xfff8db, 0xff4d8d, 0x38e8ff],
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
