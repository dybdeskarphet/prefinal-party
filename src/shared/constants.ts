export const TILE = 16;
export const COLS = 90;
export const ROWS = 52;
export const ROOM_WIDTH = COLS * TILE;   // 1440
export const ROOM_HEIGHT = ROWS * TILE;  // 832 (panoramic city + rooftop terrace + spacious club!)

export const PLAYER_RADIUS = 8;
export const PLAYER_SPEED = 116; // logical px / sec
export const INTERACT_RANGE = 66;

export const SIM_HZ = 20;
export const BROADCAST_HZ = 15;

export const MAX_PLAYERS = 160;
export const EMOTE_COOLDOWN_MS = 700;
export const INTERACT_COOLDOWN_MS = 1800;
export const STYLE_COOLDOWN_MS = 200;
export const HOLD_COOLDOWN_MS = 450;
export const CHAT_COOLDOWN_MS = 1600;
export const MAX_CHAT_LENGTH = 90;
export const BEAT_DROP_COOLDOWN_MS = 10_000;
export const DISCONNECT_GRACE_MS = 25_000;
export const MAX_EMOTES_PER_TICK = 14;
export const MAX_INTERACTS_PER_TICK = 8;

export const BODY_TYPES = ['classic', 'feminine'] as const;
export type BodyType = (typeof BODY_TYPES)[number];

export const OUTFIT_STYLES = [
  'suit',
  'tuxedo',
  'vest',
  'shirt',
  'varsity',
  'leather',
  'turtleneck',
  'hoodie',
  'jacket',
  'dress',
  'gown',
  'skirt',
  'crop_jeans',
  'overalls',
] as const;
export type OutfitStyle = (typeof OUTFIT_STYLES)[number];

export const OUTFIT_LABELS: Record<OutfitStyle, string> = {
  suit: 'Takım Elbise',
  tuxedo: 'Blazer',
  vest: 'Yelek',
  shirt: 'Gömlek',
  varsity: 'Kolej Ceketi',
  leather: 'Deri Ceket',
  turtleneck: 'Boğazlı & Zincir',
  hoodie: 'Hoodie',
  jacket: 'Bomber',
  dress: 'Parti Elbisesi',
  gown: 'Gece Abiyesi',
  skirt: 'Kazak & Etek',
  crop_jeans: 'Crop & Jean',
  overalls: 'Salopet',
};

export function getLegsRowForOutfit(
  outfit: OutfitStyle
): 'legs_formal' | 'legs_chinos' | 'legs_heels' | 'legs_boots' | 'legs_jeans' {
  if (outfit === 'suit' || outfit === 'tuxedo' || outfit === 'vest') return 'legs_formal';
  if (outfit === 'turtleneck' || outfit === 'shirt') return 'legs_chinos';
  if (outfit === 'dress' || outfit === 'gown') return 'legs_heels';
  if (outfit === 'skirt') return 'legs_boots';
  return 'legs_jeans';
}

export const HAIR_STYLES = [
  'sidepart',
  'quiff',
  'short',
  'buzz',
  'long',
  'bob',
  'ponytail',
  'bun',
  'braids',
  'poof',
  'cap',
  'headphones',
] as const;
export type HairStyle = (typeof HAIR_STYLES)[number];

export const HAIR_LABELS: Record<HairStyle, string> = {
  sidepart: 'Yandan Ayırma',
  quiff: 'Fönlü',
  short: 'Kısa',
  buzz: 'Kısa Fade',
  long: 'Uzun',
  bob: 'Küt',
  ponytail: 'At Kuyruğu',
  bun: 'Topuz',
  braids: 'Örgü',
  poof: 'Kıvırcık',
  cap: 'Şapka',
  headphones: 'Kulaklık',
};

export const OUTFIT_COLORS = [
  '#ff4d8d', // neon rose
  '#ff7a45', // sunset coral
  '#ffd166', // party gold
  '#2ee6a6', // neon mint
  '#00d2d3', // electric teal
  '#38b6ff', // neon sky
  '#6c75ff', // electric indigo
  '#b56cff', // neon violet
  '#ff85c0', // pastel pink
  '#f0f3fa', // crisp white
  '#383d54', // midnight slate
  '#ff9f68', // warm peach
] as const;

export const SKIN_TONES = [
  '#ffe5cc',
  '#f5c89b',
  '#e0a875',
  '#c48450',
  '#995e36',
  '#6b3e24',
] as const;

export const HAIR_COLORS = [
  '#1e1828', // jet espresso
  '#593420', // chestnut
  '#a64626', // copper auburn
  '#e8ba50', // golden blonde
  '#ff5e95', // neon pink
  '#9e6bff', // neon lavender
  '#3cc8ff', // cyber cyan
  '#dde3f0', // platinum silver
] as const;

export const EMOTES = [
  { id: 'party', label: 'Parti' },
  { id: 'heart', label: 'Kalp' },
  { id: 'music', label: 'Müzik' },
  { id: 'dance', label: 'Dans' },
  { id: 'sparkle', label: 'Yıldız' },
] as const;

export type EmoteId = (typeof EMOTES)[number]['id'];
export const EMOTE_IDS: readonly EmoteId[] = EMOTES.map((e) => e.id);

export const INTERACT_KINDS = ['highfive', 'cheers', 'wave'] as const;
export type InteractKind = (typeof INTERACT_KINDS)[number];

// Held items (packed into 3 free bits of binary tick flags: 0..6 = ZERO extra network bytes!)
export const HELD_ITEMS = ['none', 'cocktail', 'soda', 'pizza', 'glowstick', 'leblebi', 'seytan_gulduren'] as const;
export type HeldItem = (typeof HELD_ITEMS)[number];

export const HELD_ITEM_META: Record<Exclude<HeldItem, 'none'>, { icon: string; name: string; useVerb: string; toast: string }> = {
  cocktail: { icon: '🍹', name: 'Neon Kokteyl', useVerb: 'İç', toast: '🍹 Ferahlatıcı! Enerji +100' },
  soda: { icon: '🥤', name: 'Buzlu Soda', useVerb: 'İç', toast: '🥤 Ohh buz gibi!' },
  pizza: { icon: '🍕', name: 'Sıcak Pizza', useVerb: 'Ye', toast: '🍕 Prefinal pizzası gibisi yok!' },
  glowstick: { icon: '✨', name: 'Glowstick', useVerb: 'Salla & Bırak', toast: '✨ Neon parıltısı!' },
  leblebi: { icon: '🥜', name: 'Çorum Leblebisi', useVerb: 'Ye', toast: '🥜 Çıtır Çorum leblebisi! Bir avuç daha mı alsan?' },
  seytan_gulduren: { icon: '🍷', name: 'Şeytan Güldüren', useVerb: 'İç', toast: '🍷 Şeytan Güldüren içtin!' },
};

export interface CharacterStyle {
  bodyType: BodyType;
  outfitStyle: OutfitStyle;
  outfitColor: string;
  skinTone: string;
  hairStyle: HairStyle;
  hairColor: string;
}

export interface PlayerPublic {
  id: number;
  name: string;
  x: number;
  y: number;
  dir: number; // 0:down, 1:up, 2:left, 3:right
  moving: boolean;
  heldItem: number; // index into HELD_ITEMS (0..4)
  style: CharacterStyle;
}

export function pickFrom<T extends string>(list: readonly T[], value: unknown, fallbackIdx = 0): T {
  if (typeof value === 'string' && (list as readonly string[]).includes(value)) {
    return value as T;
  }
  return list[Math.abs(fallbackIdx) % list.length];
}

export function sanitizeStyle(input: Partial<CharacterStyle> | undefined, seed = 0): CharacterStyle {
  return {
    bodyType: pickFrom(BODY_TYPES, input?.bodyType, seed),
    outfitStyle: pickFrom(OUTFIT_STYLES, input?.outfitStyle, seed),
    outfitColor: pickFrom(OUTFIT_COLORS, input?.outfitColor, seed),
    skinTone: pickFrom(SKIN_TONES, input?.skinTone, seed),
    hairStyle: pickFrom(HAIR_STYLES, input?.hairStyle, seed),
    hairColor: pickFrom(HAIR_COLORS, input?.hairColor, seed),
  };
}
