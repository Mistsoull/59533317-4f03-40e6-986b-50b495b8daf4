export type TshirtId =
  | 'white_ugurcan'
  | 'plain_black'
  | 'couple_heart'
  | 'mint_oversize'
  | 'chef_gold';

export interface TshirtDef {
  id: TshirtId;
  nameTr: string;
  nameDe: string;
  starter: boolean;
  mallItemId?: string;
  price: number;
  baseColor: string;
  collarColor: string;
  text?: string;
  textColor?: string;
  emblem?: 'heart' | 'pocket' | 'star';
  swatchText: string;
}

export const TSHIRTS: Record<TshirtId, TshirtDef> = {
  white_ugurcan: {
    id: 'white_ugurcan',
    nameTr: 'Beyaz "Uğurcan"',
    nameDe: 'Weiß „Uğurcan“',
    starter: true,
    price: 0,
    baseColor: '#fafaf9',
    collarColor: '#e7e5e4',
    text: 'Uğurcan',
    textColor: '#111111',
    swatchText: 'Uğurcan',
  },
  plain_black: {
    id: 'plain_black',
    nameTr: 'Düz Siyah',
    nameDe: 'Schlicht Schwarz',
    starter: true,
    price: 0,
    baseColor: '#18181b',
    collarColor: '#27272a',
    swatchText: 'Siyah',
  },
  couple_heart: {
    id: 'couple_heart',
    nameTr: 'Kalpli Çift Tişörtü',
    nameDe: 'Pärchen-Herz-Shirt',
    starter: false,
    mallItemId: 'tshirt_couple_heart',
    price: 120,
    baseColor: '#fff5ee',
    collarColor: '#f4a29e',
    emblem: 'heart',
    textColor: '#e63946',
    swatchText: '❤️',
  },
  mint_oversize: {
    id: 'mint_oversize',
    nameTr: 'Pastel Mint Oversize',
    nameDe: 'Pastell-Mint Oversize',
    starter: false,
    mallItemId: 'tshirt_mint_oversize',
    price: 100,
    baseColor: '#a7e8cc',
    collarColor: '#6ec4a3',
    emblem: 'pocket',
    textColor: '#1b4332',
    swatchText: '🌿',
  },
  chef_gold: {
    id: 'chef_gold',
    nameTr: 'Altın Şef Tişörtü',
    nameDe: 'Gold-Chef-Shirt',
    starter: false,
    mallItemId: 'tshirt_chef_gold',
    price: 150,
    baseColor: '#26211e',
    collarColor: '#d4a373',
    emblem: 'star',
    textColor: '#f59e0b',
    swatchText: '⭐',
  },
};

export const TSHIRT_LIST: readonly TshirtDef[] = [
  TSHIRTS.white_ugurcan,
  TSHIRTS.plain_black,
  TSHIRTS.couple_heart,
  TSHIRTS.mint_oversize,
  TSHIRTS.chef_gold,
];

export const STARTER_TSHIRTS: readonly TshirtDef[] = TSHIRT_LIST.filter((t) => t.starter);
export const MALL_TSHIRTS: readonly TshirtDef[] = TSHIRT_LIST.filter((t) => !t.starter);

export function isValidTshirtId(value: unknown): value is TshirtId {
  return (
    value === 'white_ugurcan' ||
    value === 'plain_black' ||
    value === 'couple_heart' ||
    value === 'mint_oversize' ||
    value === 'chef_gold'
  );
}
