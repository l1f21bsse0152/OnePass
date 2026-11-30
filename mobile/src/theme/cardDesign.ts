export type CardSkinId =
  | 'year'
  | 'christmas'
  | 'valentine'
  | 'summer'
  | 'aurora'
  | 'midnight'
  | 'citrus'
  | 'rose'
  | 'carbon';
export type CardAccentId =
  | 'azure'
  | 'mint'
  | 'violet'
  | 'gold'
  | 'coral'
  | 'aqua'
  | 'lavender'
  | 'rose'
  | 'teal';
export type CardPattern =
  | 'diamonds'
  | 'snow'
  | 'hearts'
  | 'waves'
  | 'aurora'
  | 'constellation'
  | 'galaxy'
  | 'sunburst'
  | 'petals'
  | 'circuit'
  | 'carbon-fiber';

export interface CardDesignSelection {
  skinId: CardSkinId;
  accentId: CardAccentId;
}

export const CARD_DESIGN_STORAGE_KEY = 'onepass_card_design';
export const DEFAULT_CARD_DESIGN: CardDesignSelection = {
  skinId: 'year',
  accentId: 'gold',
};

export const cardSkins: {
  id: CardSkinId;
  name: string;
  description: string;
  color: string;
  textColor: string;
  accent: string;
  defaultAccentId: CardAccentId;
  pattern: CardPattern;
}[] = [
  {
    id: 'year',
    name: 'For Year',
    description: 'Annual Member',
    color: '#39277F',
    textColor: '#FFFFFF',
    accent: '#FCD34D',
    defaultAccentId: 'gold',
    pattern: 'diamonds',
  },
  {
    id: 'christmas',
    name: 'Christmas',
    description: 'Holiday Festive',
    color: '#075B47',
    textColor: '#FFFFFF',
    accent: '#A7F3D0',
    defaultAccentId: 'mint',
    pattern: 'snow',
  },
  {
    id: 'valentine',
    name: 'Valentine',
    description: 'Sweet Coral',
    color: '#B92F54',
    textColor: '#FFFFFF',
    accent: '#FFC2D1',
    defaultAccentId: 'coral',
    pattern: 'hearts',
  },
  {
    id: 'summer',
    name: 'Cool Summer',
    description: 'Breeze Ocean',
    color: '#087D9D',
    textColor: '#FFFFFF',
    accent: '#8DE7F5',
    defaultAccentId: 'azure',
    pattern: 'waves',
  },
  {
    id: 'aurora',
    name: 'Aurora',
    description: 'Northern lights',
    color: '#173A72',
    textColor: '#FFFFFF',
    accent: '#7DE7D2',
    defaultAccentId: 'aqua',
    pattern: 'aurora',
  },
  {
    id: 'midnight',
    name: 'Midnight',
    description: 'Starlit navy',
    color: '#151F3C',
    textColor: '#FFFFFF',
    accent: '#C4B5FD',
    defaultAccentId: 'lavender',
    pattern: 'galaxy',
  },
  {
    id: 'citrus',
    name: 'Citrus',
    description: 'Golden hour',
    color: '#A85F16',
    textColor: '#FFFFFF',
    accent: '#FDE68A',
    defaultAccentId: 'gold',
    pattern: 'sunburst',
  },
  {
    id: 'rose',
    name: 'Rose',
    description: 'Petal blush',
    color: '#873A62',
    textColor: '#FFFFFF',
    accent: '#FBCFE8',
    defaultAccentId: 'rose',
    pattern: 'petals',
  },
  {
    id: 'carbon',
    name: 'Carbon Fiber',
    description: 'Woven graphite',
    color: '#171C24',
    textColor: '#FFFFFF',
    accent: '#74E3D0',
    defaultAccentId: 'teal',
    pattern: 'carbon-fiber',
  },
];

export const cardAccents: {
  id: CardAccentId;
  label: string;
  color: string;
}[] = [
  { id: 'azure', label: 'Azure', color: '#0EA5E9' },
  { id: 'mint', label: 'Mint', color: '#10B981' },
  { id: 'violet', label: 'Violet', color: '#818CF8' },
  { id: 'gold', label: 'Gold', color: '#F59E0B' },
  { id: 'coral', label: 'Coral', color: '#FB7185' },
  { id: 'aqua', label: 'Aqua', color: '#67E8D0' },
  { id: 'lavender', label: 'Lavender', color: '#C4B5FD' },
  { id: 'rose', label: 'Rose', color: '#FBCFE8' },
  { id: 'teal', label: 'Teal', color: '#5EEAD4' },
];

export function parseCardDesign(value: string | null): CardDesignSelection {
  if (!value) return DEFAULT_CARD_DESIGN;
  const [skinId, accentId] = value.split(':');
  const legacySkinMap: Record<string, CardSkinId> = {
    aether: 'year',
    obsidian: 'year',
    emerald: 'christmas',
    cyber: 'summer',
    champagne: 'valentine',
    solar: 'valentine',
  };
  const normalizedSkinId = legacySkinMap[skinId] ?? skinId;
  return {
    skinId: cardSkins.some((skin) => skin.id === normalizedSkinId)
      ? (normalizedSkinId as CardSkinId)
      : DEFAULT_CARD_DESIGN.skinId,
    accentId: cardAccents.some((accent) => accent.id === accentId)
      ? (accentId as CardAccentId)
      : DEFAULT_CARD_DESIGN.accentId,
  };
}

export function serializeCardDesign(selection: CardDesignSelection) {
  return `${selection.skinId}:${selection.accentId}`;
}

export function getCardSkin(id: CardSkinId) {
  return cardSkins.find((skin) => skin.id === id) ?? cardSkins[0];
}

export function getCardAccent(id: CardAccentId) {
  return cardAccents.find((accent) => accent.id === id) ?? cardAccents[0];
}

export function createMemberNumber(userId?: string | null) {
  const suffix = userId?.replace(/[^a-z0-9]/gi, '').slice(-8).toUpperCase();
  return suffix ? `OP-${suffix}` : 'OP-MEMBER';
}
