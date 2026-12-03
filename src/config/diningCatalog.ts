import type { AssetId } from '../scene/assets/assetManifest';

export type DiningVenueId = 'cafe' | 'kfc' | 'mcdonalds';

export interface DiningMenuItemDef {
  id: string;
  venueId: DiningVenueId;
  price: number;
  icon: string;
  assetId: AssetId;
  kind: 'drink' | 'food';
  nameTr: string;
  nameDe: string;
  descTr: string;
  descDe: string;
}

export const DINING_CATALOG: readonly DiningMenuItemDef[] = [
  // 1. AVM KAFE (Cafe)
  {
    id: 'cafe_latte',
    venueId: 'cafe',
    price: 25,
    icon: '☕',
    assetId: 'dining_coffee_cup',
    kind: 'drink',
    nameTr: 'Iced Latte',
    nameDe: 'Iced Latte',
    descTr: 'Taze kavrulmuş espresso ve soğuk sütlü latte.',
    descDe: 'Frischer Espresso mit kalter Milch.',
  },
  {
    id: 'cafe_cappuccino',
    venueId: 'cafe',
    price: 24,
    icon: '🫖',
    assetId: 'dining_coffee_cup',
    kind: 'drink',
    nameTr: 'Köpüklü Cappuccino',
    nameDe: 'Cappuccino',
    descTr: 'İpeksi süt köpüklü sıcak İtalyan kahvesi.',
    descDe: 'Heißer Kaffee mit cremigem Milchschaum.',
  },
  {
    id: 'cafe_croissant',
    venueId: 'cafe',
    price: 30,
    icon: '🥐',
    assetId: 'dining_croissant',
    kind: 'food',
    nameTr: 'Tereyağlı Kruvasan',
    nameDe: 'Butter-Croissant',
    descTr: 'Fırından yeni çıkmış çıtır Fransız kruvasanı.',
    descDe: 'Knuspriges französisches Butter-Croissant.',
  },
  {
    id: 'cafe_cake',
    venueId: 'cafe',
    price: 40,
    icon: '🍰',
    assetId: 'dining_layer_cake',
    kind: 'food',
    nameTr: 'Çikolatalı Pasta',
    nameDe: 'Schokoladentorte',
    descTr: 'Kat kat ganajlı özel pastane dilimi.',
    descDe: 'Schicht-Schokoladentorte mit Ganache.',
  },
  {
    id: 'cafe_donut',
    venueId: 'cafe',
    price: 20,
    icon: '🍩',
    assetId: 'dining_donut',
    kind: 'food',
    nameTr: 'Çilekli Donut',
    nameDe: 'Erdbeer-Donut',
    descTr: 'Renkli şekerlemeli yumuşacık donut.',
    descDe: 'Weicher Donut mit süßer Glasur.',
  },

  // 2. KFC
  {
    id: 'kfc_bucket',
    venueId: 'kfc',
    price: 65,
    icon: '🍗',
    assetId: 'dining_kfc_bucket',
    kind: 'food',
    nameTr: 'Çıtır Tavuk Kovası',
    nameDe: 'Crispy Chicken Bucket',
    descTr: '11 baharatlı efsane KFC çıtır tavuk kovası.',
    descDe: 'Legendärer KFC Bucket mit 11 Gewürzen.',
  },
  {
    id: 'kfc_zinger',
    venueId: 'kfc',
    price: 50,
    icon: '🍔',
    assetId: 'dining_burger',
    kind: 'food',
    nameTr: 'Zinger Burger',
    nameDe: 'Zinger Burger',
    descTr: 'Acılı çıtır tavuk filetolu taze burger.',
    descDe: 'Knusprig-scharfer Hähnchen-Burger.',
  },
  {
    id: 'kfc_fries',
    venueId: 'kfc',
    price: 25,
    icon: '🍟',
    assetId: 'dining_fries',
    kind: 'food',
    nameTr: 'Kovada Çıtır Patates',
    nameDe: 'Knusprige Pommes',
    descTr: 'Altın sarısı sıcak baharatlı patates kızartması.',
    descDe: 'Goldbraune knusprige Pommes frites.',
  },
  {
    id: 'kfc_cola',
    venueId: 'kfc',
    price: 18,
    icon: '🥤',
    assetId: 'dining_soda_cup',
    kind: 'drink',
    nameTr: 'Buzlu Büyük Kola',
    nameDe: 'Große Cola mit Eis',
    descTr: 'Serinletici buzlu gazlı içecek.',
    descDe: 'Erfrischendes Softgetränk mit Eis.',
  },

  // 3. McDONALD'S
  {
    id: 'mcd_bigmac_menu',
    venueId: 'mcdonalds',
    price: 60,
    icon: '🍔',
    assetId: 'dining_mcd_meal',
    kind: 'food',
    nameTr: 'Big Mac Menü',
    nameDe: 'Big Mac Menü',
    descTr: 'İki katlı burger, büyük boy patates ve buzlu içecek.',
    descDe: 'Doppel-Burger, große Pommes & Softdrink.',
  },
  {
    id: 'mcd_double_cheese',
    venueId: 'mcdonalds',
    price: 45,
    icon: '🧀',
    assetId: 'dining_burger',
    kind: 'food',
    nameTr: 'Double Cheeseburger',
    nameDe: 'Double Cheeseburger',
    descTr: 'Eritilmiş cheddar peynirli klasik çift köfteli burger.',
    descDe: 'Klassiker mit doppelt Käse und Rindfleisch.',
  },
  {
    id: 'mcd_fries',
    venueId: 'mcdonalds',
    price: 25,
    icon: '🍟',
    assetId: 'dining_fries',
    kind: 'food',
    nameTr: 'Altın Patates Kızartması',
    nameDe: 'Goldene Pommes',
    descTr: 'Meşhur ince kesim çıtır patates.',
    descDe: 'Berühmte knusprige Pommes frites.',
  },
  {
    id: 'mcd_mcflurry',
    venueId: 'mcdonalds',
    price: 30,
    icon: '🍨',
    assetId: 'dining_sundae',
    kind: 'food',
    nameTr: 'McFlurry Sundae',
    nameDe: 'McFlurry Sundae',
    descTr: 'Çikolata soslu kremalı vanilyalı dondurma.',
    descDe: 'Cremiges Vanilleeis mit Schokosoße.',
  },
];

export function getDiningItem(itemId: string): DiningMenuItemDef | undefined {
  return DINING_CATALOG.find((d) => d.id === itemId);
}
