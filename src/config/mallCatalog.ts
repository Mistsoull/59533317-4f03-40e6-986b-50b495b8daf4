import type { AssetId } from '../scene/assets/assetManifest';
import type { TshirtId } from './tshirts';

export type MallShopId = 'florist' | 'tech' | 'clothing';

export interface MallItemDef {
  id: string;
  shopId: MallShopId;
  category: MallShopId | 'tshirt';
  kind: 'furniture' | 'tshirt';
  price: number;
  icon: string;
  assetId?: AssetId;
  tshirtId?: TshirtId;
  /** Footprint [widthX, depthZ] in meters at 0° rotation */
  footprint?: readonly [number, number];
  nameTr: string;
  nameDe: string;
  descTr: string;
  descDe: string;
}

export const MALL_CATALOG: readonly MallItemDef[] = [
  // 1. ÇİÇEKÇİ (Florist)
  {
    id: 'item_monstera',
    shopId: 'florist',
    category: 'florist',
    kind: 'furniture',
    price: 110,
    icon: '🪴',
    assetId: 'item_monstera',
    footprint: [0.7, 0.7],
    nameTr: 'Monstera Deliciosa',
    nameDe: 'Monstera Deliciosa',
    descTr: 'Seramik saksıda büyük yapraklı salon bitkisi.',
    descDe: 'Großblättrige Zimmerpflanze im Keramiktopf.',
  },
  {
    id: 'item_rose_vase',
    shopId: 'florist',
    category: 'florist',
    kind: 'furniture',
    price: 85,
    icon: '🌹',
    assetId: 'item_rose_vase',
    footprint: [0.55, 0.55],
    nameTr: 'Kırmızı Gül Vazosu',
    nameDe: 'Rote Rosenvase',
    descTr: 'Kristal vazoda taze kırmızı gül buketi.',
    descDe: 'Frischer roter Rosenstrauß in einer Kristallvase.',
  },
  {
    id: 'item_ficus_tree',
    shopId: 'florist',
    category: 'florist',
    kind: 'furniture',
    price: 160,
    icon: '🌳',
    assetId: 'item_ficus_tree',
    footprint: [0.85, 0.85],
    nameTr: 'Salon Zeytin Ağacı',
    nameDe: 'Wohnzimmer-Olivenbaum',
    descTr: 'Dokuma hasır sepette büyük dekoratif ağaç.',
    descDe: 'Großer Dekobaum im geflochtenen Korb.',
  },
  {
    id: 'item_orchid',
    shopId: 'florist',
    category: 'florist',
    kind: 'furniture',
    price: 95,
    icon: '🌺',
    assetId: 'item_orchid',
    footprint: [0.55, 0.55],
    nameTr: 'Beyaz Orkide',
    nameDe: 'Weiße Orchidee',
    descTr: 'Porselen saksıda çift dallı zarif orkide.',
    descDe: 'Elegante Doppel-Orchidee im Porzellantopf.',
  },

  // 2. TEKNOLOJİ (Tech)
  {
    id: 'item_smart_tv',
    shopId: 'tech',
    category: 'tech',
    kind: 'furniture',
    price: 320,
    icon: '📺',
    assetId: 'item_smart_tv',
    footprint: [1.8, 0.65],
    nameTr: '55" Smart TV & Ünite',
    nameDe: '55" Smart-TV & Lowboard',
    descTr: 'Ceviz TV sehpası üzerinde geniş sinema ekranı.',
    descDe: 'Großer Kino-TV auf einem Nussbaum-Lowboard.',
  },
  {
    id: 'item_gaming_pc',
    shopId: 'tech',
    category: 'tech',
    kind: 'furniture',
    price: 380,
    icon: '🖥️',
    assetId: 'item_gaming_pc',
    footprint: [1.45, 0.85],
    nameTr: 'Bilgisayar Çalışma Masası',
    nameDe: 'PC- & Gaming-Schreibtisch',
    descTr: 'Geniş monitör, RGB kasa, klavye ve masa düzeni.',
    descDe: 'Breiter Monitor, RGB-PC, Tastatur & Schreibtisch.',
  },
  {
    id: 'item_record_player',
    shopId: 'tech',
    category: 'tech',
    kind: 'furniture',
    price: 210,
    icon: '📻',
    assetId: 'item_record_player',
    footprint: [1.0, 0.6],
    nameTr: 'Retro Pikap & Hoparlör',
    nameDe: 'Retro-Plattenspieler',
    descTr: 'Ahşap konsol üzerinde vinil plak çalar & Hi-Fi.',
    descDe: 'Schallplattenspieler & Hi-Fi auf Holzkonsole.',
  },
  {
    id: 'item_floor_lamp',
    shopId: 'tech',
    category: 'tech',
    kind: 'furniture',
    price: 145,
    icon: '🛋️',
    assetId: 'item_floor_lamp',
    footprint: [0.6, 0.6],
    nameTr: 'Modern Köşe Lambader',
    nameDe: 'Moderne Bogen-Stehlampe',
    descTr: 'Mermer tabanlı, sıcak ışıklı yaylı lambader.',
    descDe: 'Bogenlampe mit Marmorsockel und warmem Licht.',
  },

  // 3. KIYAFET (Clothing: Giyilebilir Tişörtler + Ev Mobilyaları)
  {
    id: 'tshirt_couple_heart',
    shopId: 'clothing',
    category: 'tshirt',
    kind: 'tshirt',
    price: 120,
    icon: '👕',
    tshirtId: 'couple_heart',
    nameTr: 'Kalpli Çift Tişörtü',
    nameDe: 'Pärchen-Herz-Shirt',
    descTr: 'Krem rengi, göğsünde çift kalp baskılı özel tişört.',
    descDe: 'Cremefarbenes Shirt mit Doppelherz-Print.',
  },
  {
    id: 'tshirt_mint_oversize',
    shopId: 'clothing',
    category: 'tshirt',
    kind: 'tshirt',
    price: 100,
    icon: '🧥',
    tshirtId: 'mint_oversize',
    nameTr: 'Pastel Mint Oversize',
    nameDe: 'Pastell-Mint Oversize',
    descTr: 'Rahat kesim, ferah pastel nane yeşili tişört.',
    descDe: 'Locker geschnittenes Shirt in Pastell-Mint.',
  },
  {
    id: 'tshirt_chef_gold',
    shopId: 'clothing',
    category: 'tshirt',
    kind: 'tshirt',
    price: 150,
    icon: '✨',
    tshirtId: 'chef_gold',
    nameTr: 'Altın Şef Tişörtü',
    nameDe: 'Gold-Chef-Shirt',
    descTr: 'Espresso siyahı üzerine altın yıldız şef baskılı tişört.',
    descDe: 'Espresso-schwarzes Shirt mit goldenem Stern-Emblem.',
  },
  {
    id: 'item_clothes_rack',
    shopId: 'clothing',
    category: 'clothing',
    kind: 'furniture',
    price: 190,
    icon: '👗',
    assetId: 'item_clothes_rack',
    footprint: [1.25, 0.6],
    nameTr: 'Ahşap Elbise Askılığı',
    nameDe: 'Holz-Kleiderständer',
    descTr: 'Üzerinde askılı kıyafetlerle açık butik askılık.',
    descDe: 'Offener Kleiderständer mit bunten Kleiderbügeln.',
  },
  {
    id: 'item_full_mirror',
    shopId: 'clothing',
    category: 'clothing',
    kind: 'furniture',
    price: 140,
    icon: '🪞',
    assetId: 'item_full_mirror',
    footprint: [0.65, 0.55],
    nameTr: 'Tam Boy Çerçeveli Ayna',
    nameDe: 'Ganzkörper-Standspiegel',
    descTr: 'Meşe çerçeveli ayaklı boy aynası.',
    descDe: 'Standspiegel im Eichenholzrahmen.',
  },
  {
    id: 'item_dresser',
    shopId: 'clothing',
    category: 'clothing',
    kind: 'furniture',
    price: 220,
    icon: '🗄️',
    assetId: 'item_dresser',
    footprint: [1.2, 0.6],
    nameTr: 'Ahşap Şifonyer',
    nameDe: 'Holz-Kommode',
    descTr: 'Pirinç kulplu 4 çekmeceli sıcak ceviz şifonyer.',
    descDe: 'Nussbaum-Kommode mit 4 Schubladen und Messinggriffen.',
  },
];

export const MALL_ITEMS_MAP: Record<string, MallItemDef> = Object.fromEntries(
  MALL_CATALOG.map((item) => [item.id, item]),
);

export const PLACEABLE_MALL_ITEMS: readonly MallItemDef[] = MALL_CATALOG.filter(
  (item) => item.kind === 'furniture',
);

export function getMallItem(itemId: string): MallItemDef | undefined {
  return MALL_ITEMS_MAP[itemId];
}
