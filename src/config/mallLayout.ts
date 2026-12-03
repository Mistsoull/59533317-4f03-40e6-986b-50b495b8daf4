import type { AssetId } from '../scene/assets/assetManifest';
import type { StreetSignId } from '../scene/assets/streetSignTextures';
import type { DiningVenueId } from './diningCatalog';
import type { Aabb2D, RoomBounds, RoomDoorDef } from './kitchenLayout';
import type { MallShopId } from './mallCatalog';
import type { ProfileId } from './profiles';

export interface MallDiningVenueDef {
  id: DiningVenueId;
  signId: StreetSignId;
  icon: string;
  labelTr: string;
  labelDe: string;
  position: readonly [number, number, number];
  rotationY: number;
  interactionPoint: readonly [number, number];
  facingAngle: number;
  hitboxSize: readonly [number, number, number];
  floorColor: string;
  backWallColor: string;
  trimColor: string;
  accentColor: string;
  propAsset: AssetId;
  secondaryPropAsset?: AssetId;
}

export interface MallShopStallDef {
  id: MallShopId;
  icon: string;
  position: readonly [number, number, number];
  interactionPoint: readonly [number, number];
  facingAngle: number;
  hitboxSize: readonly [number, number, number];
  accentColor: string;
}

export interface DecorativeMallShopDef {
  id: string;
  signId: StreetSignId;
  icon: string;
  labelTr: string;
  labelDe: string;
  position: readonly [number, number, number];
  rotationY?: number;
  interactionPoint: readonly [number, number];
  facingAngle: number;
  floorColor: string;
  backWallColor: string;
  trimColor: string;
  propAsset: AssetId;
  secondaryPropAsset?: AssetId;
}

export interface MallEscalatorDef {
  targetRoom: 'mall' | 'mall_f2';
  position: readonly [number, number, number];
  interactionPoint: readonly [number, number];
  facingAngle: number;
}

/** 1st Floor Grand 4-Sided Shopping Mall Plaza (36m x 22m) */
export const MALL_BOUNDS: RoomBounds = {
  minX: -18.0,
  maxX: 18.0,
  minZ: -11.0,
  maxZ: 11.0,
};

export const MALL_OBSTACLES: readonly Aabb2D[] = [
  // North shop row (7 shops: 4 decorative + 3 enterable boutiques)
  { id: 'mall_north_shops', minX: -13.4, maxX: 13.4, minZ: -11.0, maxZ: -9.0 },
  // South shop row (7 shops: 4 decorative + 3 enterable dining venues)
  { id: 'mall_south_shops', minX: -13.4, maxX: 13.4, minZ: 9.0, maxZ: 11.0 },
  // West shop row (3 decorative shops; leaves SW open for street entrance)
  { id: 'mall_west_shops', minX: -18.0, maxX: -16.0, minZ: -7.7, maxZ: 3.9 },
  // East shop row (3 decorative shops; leaves SE open for escalator)
  { id: 'mall_east_shops', minX: 16.0, maxX: 18.0, minZ: -7.7, maxZ: 3.9 },
  // East-south escalator to 2F
  { id: 'mall_east_escalator', minX: 15.2, maxX: 18.0, minZ: 5.2, maxZ: 8.0 },
  // Center Atrium Fountain Plaza
  { id: 'mall_atrium_fountain', minX: -1.65, maxX: 1.65, minZ: -1.65, maxZ: 1.65 },
  // West Promenade Coffee Kiosk Island
  { id: 'mall_west_kiosk', minX: -9.8, maxX: -7.2, minZ: -1.35, maxZ: 1.35 },
  // East Promenade Seating Lounge Island
  { id: 'mall_east_lounge', minX: 7.2, maxX: 9.8, minZ: -1.35, maxZ: 1.35 },
];

export const MALL_SHOPS: Record<MallShopId, MallShopStallDef> = {
  florist: {
    id: 'florist',
    icon: '🌸',
    position: [-3.8, 0, -10.0],
    interactionPoint: [-3.8, -8.35],
    facingAngle: Math.PI,
    hitboxSize: [3.6, 3.1, 2.2],
    accentColor: '#2d6a4f',
  },
  tech: {
    id: 'tech',
    icon: '💻',
    position: [0.0, 0, -10.0],
    interactionPoint: [0.0, -8.35],
    facingAngle: Math.PI,
    hitboxSize: [3.6, 3.1, 2.2],
    accentColor: '#1d4ed8',
  },
  clothing: {
    id: 'clothing',
    icon: '👕',
    position: [3.8, 0, -10.0],
    interactionPoint: [3.8, -8.35],
    facingAngle: Math.PI,
    hitboxSize: [3.6, 3.1, 2.2],
    accentColor: '#be185d',
  },
};

export const MALL_SHOP_LIST: readonly MallShopStallDef[] = [
  MALL_SHOPS.florist,
  MALL_SHOPS.tech,
  MALL_SHOPS.clothing,
];

/** 3 Enterable South-Side Food & Coffee Venues (Cafe, KFC, McDonald's) */
export const MALL_DINING_VENUES: Record<DiningVenueId, MallDiningVenueDef> = {
  cafe: {
    id: 'cafe',
    signId: 'mall_cafe_bakery',
    icon: '☕',
    labelTr: 'AVM Kafe',
    labelDe: 'Mall-Café',
    position: [-3.8, 0, 10.0],
    rotationY: Math.PI,
    interactionPoint: [-3.8, 8.35],
    facingAngle: 0,
    hitboxSize: [3.6, 3.1, 2.2],
    floorColor: '#fff7ed',
    backWallColor: '#ffedd5',
    trimColor: '#78350f',
    accentColor: '#d97706',
    propAsset: 'mall_pastry_case',
    secondaryPropAsset: 'dining_espresso_machine',
  },
  kfc: {
    id: 'kfc',
    signId: 'mall_kfc',
    icon: '🍗',
    labelTr: 'KFC',
    labelDe: 'KFC',
    position: [0.0, 0, 10.0],
    rotationY: Math.PI,
    interactionPoint: [0.0, 8.35],
    facingAngle: 0,
    hitboxSize: [3.6, 3.1, 2.2],
    floorColor: '#fff5f5',
    backWallColor: '#fee2e2',
    trimColor: '#e4002b',
    accentColor: '#e4002b',
    propAsset: 'dining_fastfood_counter',
    secondaryPropAsset: 'dining_soda_machine',
  },
  mcdonalds: {
    id: 'mcdonalds',
    signId: 'mall_mcdonalds',
    icon: '🍔',
    labelTr: "McDonald's",
    labelDe: "McDonald's",
    position: [3.8, 0, 10.0],
    rotationY: Math.PI,
    interactionPoint: [3.8, 8.35],
    facingAngle: 0,
    hitboxSize: [3.6, 3.1, 2.2],
    floorColor: '#fffbeb',
    backWallColor: '#fef3c7',
    trimColor: '#da291c',
    accentColor: '#ffc72c',
    propAsset: 'dining_fastfood_counter',
    secondaryPropAsset: 'dining_mcd_meal',
  },
};

export const MALL_DINING_VENUE_LIST: readonly MallDiningVenueDef[] = [
  MALL_DINING_VENUES.cafe,
  MALL_DINING_VENUES.kfc,
  MALL_DINING_VENUES.mcdonalds,
];

/** 14 Ground-Floor Decorative Locked Shops lining all 4 sides of the 36m x 22m concourse */
export const MALL_F1_DECORATIVE_SHOPS: readonly DecorativeMallShopDef[] = [
  // North side (flanking Florist, Tech, Clothing)
  {
    id: 'bookshop_f1',
    signId: 'mall_bookshop',
    icon: '📚',
    labelTr: 'Kitap & Kırtasiye',
    labelDe: 'Buchhandlung',
    position: [-11.4, 0, -10.0],
    rotationY: 0,
    interactionPoint: [-11.4, -8.35],
    facingAngle: Math.PI,
    floorColor: '#fdf4eb',
    backWallColor: '#f5e6d3',
    trimColor: '#7c2d12',
    propAsset: 'mall_bookshelf',
    secondaryPropAsset: 'prop_lounge_chair',
  },
  {
    id: 'jewelry_f1',
    signId: 'mall_jewelry',
    icon: '💎',
    labelTr: 'Saat & Takı',
    labelDe: 'Schmuck & Uhren',
    position: [-7.6, 0, -10.0],
    rotationY: 0,
    interactionPoint: [-7.6, -8.35],
    facingAngle: Math.PI,
    floorColor: '#eef2ff',
    backWallColor: '#e0e7ff',
    trimColor: '#3730a3',
    propAsset: 'mall_jewelry_display',
    secondaryPropAsset: 'item_floor_lamp',
  },
  {
    id: 'cosmetics_f1',
    signId: 'mall_cosmetics',
    icon: '💄',
    labelTr: 'Kozmetik & Parfüm',
    labelDe: 'Parfümerie',
    position: [7.6, 0, -10.0],
    rotationY: 0,
    interactionPoint: [7.6, -8.35],
    facingAngle: Math.PI,
    floorColor: '#faf5ff',
    backWallColor: '#f3e8ff',
    trimColor: '#7e22ce',
    propAsset: 'item_full_mirror',
    secondaryPropAsset: 'mall_jewelry_display',
  },
  {
    id: 'sports_f1',
    signId: 'mall_sports',
    icon: '👟',
    labelTr: 'Spor & Ayakkabı',
    labelDe: 'Sport & Sneaker',
    position: [11.4, 0, -10.0],
    rotationY: 0,
    interactionPoint: [11.4, -8.35],
    facingAngle: Math.PI,
    floorColor: '#f0f9ff',
    backWallColor: '#e0f2fe',
    trimColor: '#0369a1',
    propAsset: 'item_clothes_rack',
    secondaryPropAsset: 'mall_bench',
  },
  // South side (flanking Cafe, KFC, McDonald's)
  {
    id: 'gelato_f1',
    signId: 'mall_gelato',
    icon: '🍨',
    labelTr: 'Gelato & Tatlı',
    labelDe: 'Eisdiele Gelato',
    position: [-11.4, 0, 10.0],
    rotationY: Math.PI,
    interactionPoint: [-11.4, 8.35],
    facingAngle: 0,
    floorColor: '#fff1f2',
    backWallColor: '#ffe4e6',
    trimColor: '#be123c',
    propAsset: 'mall_gelato_case',
  },
  {
    id: 'cafe_bakery_f1',
    signId: 'mall_cafe_bakery',
    icon: '🥐',
    labelTr: 'Kafe & Pastane',
    labelDe: 'Café & Konditorei',
    position: [-7.6, 0, 10.0],
    rotationY: Math.PI,
    interactionPoint: [-7.6, 8.35],
    facingAngle: 0,
    floorColor: '#fff7ed',
    backWallColor: '#ffedd5',
    trimColor: '#b45309',
    propAsset: 'mall_pastry_case',
    secondaryPropAsset: 'prop_coffee_machine',
  },
  {
    id: 'terrace_cafe_f1',
    signId: 'mall_terrace_cafe',
    icon: '☕',
    labelTr: 'Teras Kafe',
    labelDe: 'Terrassen-Café',
    position: [7.6, 0, 10.0],
    rotationY: Math.PI,
    interactionPoint: [7.6, 8.35],
    facingAngle: 0,
    floorColor: '#f0fdfa',
    backWallColor: '#ccfbf1',
    trimColor: '#0f766e',
    propAsset: 'mall_checkout_counter',
    secondaryPropAsset: 'mall_pastry_case',
  },
  {
    id: 'arcade_f1',
    signId: 'mall_arcade',
    icon: '🕹️',
    labelTr: 'Oyun & Arcade',
    labelDe: 'Spielhalle',
    position: [11.4, 0, 10.0],
    rotationY: Math.PI,
    interactionPoint: [11.4, 8.35],
    facingAngle: 0,
    floorColor: '#eff6ff',
    backWallColor: '#dbeafe',
    trimColor: '#1d4ed8',
    propAsset: 'mall_arcade',
    secondaryPropAsset: 'mall_arcade',
  },
  // West side (facing +X)
  {
    id: 'home_living_f1',
    signId: 'mall_home_living',
    icon: '🛋️',
    labelTr: 'Ev & Yaşam',
    labelDe: 'Wohnen & Deko',
    position: [-17.0, 0, -5.7],
    rotationY: Math.PI / 2,
    interactionPoint: [-15.35, -5.7],
    facingAngle: -Math.PI / 2,
    floorColor: '#f7fee7',
    backWallColor: '#ecfccb',
    trimColor: '#4d7c0f',
    propAsset: 'mall_sofa',
    secondaryPropAsset: 'item_floor_lamp',
  },
  {
    id: 'bookshop_w1',
    signId: 'mall_bookshop',
    icon: '📚',
    labelTr: 'Kitap & Kırtasiye',
    labelDe: 'Buchhandlung',
    position: [-17.0, 0, -1.9],
    rotationY: Math.PI / 2,
    interactionPoint: [-15.35, -1.9],
    facingAngle: -Math.PI / 2,
    floorColor: '#fdf4eb',
    backWallColor: '#f5e6d3',
    trimColor: '#7c2d12',
    propAsset: 'mall_bookshelf',
    secondaryPropAsset: 'prop_lounge_chair',
  },
  {
    id: 'cosmetics_w1',
    signId: 'mall_cosmetics',
    icon: '💄',
    labelTr: 'Kozmetik & Parfüm',
    labelDe: 'Parfümerie',
    position: [-17.0, 0, 1.9],
    rotationY: Math.PI / 2,
    interactionPoint: [-15.35, 1.9],
    facingAngle: -Math.PI / 2,
    floorColor: '#faf5ff',
    backWallColor: '#f3e8ff',
    trimColor: '#7e22ce',
    propAsset: 'item_full_mirror',
    secondaryPropAsset: 'mall_jewelry_display',
  },
  // East side (facing -X)
  {
    id: 'sports_e1',
    signId: 'mall_sports',
    icon: '👟',
    labelTr: 'Spor & Ayakkabı',
    labelDe: 'Sport & Sneaker',
    position: [17.0, 0, -5.7],
    rotationY: -Math.PI / 2,
    interactionPoint: [15.35, -5.7],
    facingAngle: Math.PI / 2,
    floorColor: '#f0f9ff',
    backWallColor: '#e0f2fe',
    trimColor: '#0369a1',
    propAsset: 'item_clothes_rack',
    secondaryPropAsset: 'mall_bench',
  },
  {
    id: 'jewelry_e1',
    signId: 'mall_jewelry',
    icon: '💎',
    labelTr: 'Saat & Takı',
    labelDe: 'Schmuck & Uhren',
    position: [17.0, 0, -1.9],
    rotationY: -Math.PI / 2,
    interactionPoint: [15.35, -1.9],
    facingAngle: Math.PI / 2,
    floorColor: '#eef2ff',
    backWallColor: '#e0e7ff',
    trimColor: '#3730a3',
    propAsset: 'mall_jewelry_display',
    secondaryPropAsset: 'item_floor_lamp',
  },
  {
    id: 'home_living_e1',
    signId: 'mall_home_living',
    icon: '🛋️',
    labelTr: 'Ev & Yaşam',
    labelDe: 'Wohnen & Deko',
    position: [17.0, 0, 1.9],
    rotationY: -Math.PI / 2,
    interactionPoint: [15.35, 1.9],
    facingAngle: Math.PI / 2,
    floorColor: '#f7fee7',
    backWallColor: '#ecfccb',
    trimColor: '#4d7c0f',
    propAsset: 'mall_sofa',
    secondaryPropAsset: 'item_floor_lamp',
  },
];

export const MALL_TO_STREET_DOOR: RoomDoorDef = {
  targetRoom: 'street',
  label: 'Sokağa Çık',
  icon: '🌳',
  position: [-17.95, 0, 6.5],
  interactionPoint: [-16.6, 6.5],
  facingAngle: -Math.PI / 2,
};

export const MALL_TO_F2_ESCALATOR: MallEscalatorDef = {
  targetRoom: 'mall_f2',
  position: [16.5, 0, 6.6],
  interactionPoint: [14.3, 6.6],
  facingAngle: Math.PI / 2,
};

export const MALL_SPAWN: Record<ProfileId, readonly [number, number]> = {
  p1: [-14.8, 6.2],
  p2: [-14.8, 7.0],
};

/* ============================================================================
 * 2ND FLOOR GRAND GALLERY RING (mall_f2 — 36m x 22m)
 * ============================================================================ */
export const MALL_F2_BOUNDS: RoomBounds = {
  minX: -18.0,
  maxX: 18.0,
  minZ: -11.0,
  maxZ: 11.0,
};

export const MALL_F2_OBSTACLES: readonly Aabb2D[] = [
  { id: 'mall_f2_north_shops', minX: -13.4, maxX: 13.4, minZ: -11.0, maxZ: -9.0 },
  { id: 'mall_f2_south_shops', minX: -13.4, maxX: 13.4, minZ: 9.0, maxZ: 11.0 },
  { id: 'mall_f2_east_shops', minX: 16.0, maxX: 18.0, minZ: -7.7, maxZ: 3.9 },
  { id: 'mall_f2_west_shops', minX: -18.0, maxX: -16.0, minZ: -7.7, maxZ: 7.7 },
  // Long Grand Central Atrium Well overlooking 1st-floor fountain, kiosk & lounge below
  { id: 'mall_f2_atrium_well', minX: -10.5, maxX: 10.5, minZ: -3.2, maxZ: 3.2 },
  // East-south escalator back down to 1F
  { id: 'mall_f2_east_escalator', minX: 15.2, maxX: 18.0, minZ: 5.2, maxZ: 8.0 },
];

/** 21 Locked 2nd-Floor Decorative Shops lining all 4 sides of the 36m x 22m gallery ring */
export const MALL_F2_DECORATIVE_SHOPS: readonly DecorativeMallShopDef[] = [
  // North side (7 shops: x = -11.4 .. +11.4)
  {
    id: 'bookshop_n2',
    signId: 'mall_bookshop',
    icon: '📚',
    labelTr: 'Kitap & Kırtasiye',
    labelDe: 'Buchhandlung',
    position: [-11.4, 0, -10.0],
    rotationY: 0,
    interactionPoint: [-11.4, -8.35],
    facingAngle: Math.PI,
    floorColor: '#fdf4eb',
    backWallColor: '#f5e6d3',
    trimColor: '#7c2d12',
    propAsset: 'mall_bookshelf',
    secondaryPropAsset: 'prop_lounge_chair',
  },
  {
    id: 'jewelry_n2',
    signId: 'mall_jewelry',
    icon: '💎',
    labelTr: 'Saat & Takı',
    labelDe: 'Schmuck & Uhren',
    position: [-7.6, 0, -10.0],
    rotationY: 0,
    interactionPoint: [-7.6, -8.35],
    facingAngle: Math.PI,
    floorColor: '#eef2ff',
    backWallColor: '#e0e7ff',
    trimColor: '#3730a3',
    propAsset: 'mall_jewelry_display',
    secondaryPropAsset: 'item_floor_lamp',
  },
  {
    id: 'arcade_f2',
    signId: 'mall_arcade',
    icon: '🕹️',
    labelTr: 'Oyun & Arcade',
    labelDe: 'Spielhalle',
    position: [-3.8, 0, -10.0],
    rotationY: 0,
    interactionPoint: [-3.8, -8.35],
    facingAngle: Math.PI,
    floorColor: '#eff6ff',
    backWallColor: '#dbeafe',
    trimColor: '#1d4ed8',
    propAsset: 'mall_arcade',
    secondaryPropAsset: 'mall_arcade',
  },
  {
    id: 'terrace_cafe_f2',
    signId: 'mall_terrace_cafe',
    icon: '☕',
    labelTr: 'Teras Kafe',
    labelDe: 'Terrassen-Café',
    position: [0.0, 0, -10.0],
    rotationY: 0,
    interactionPoint: [0.0, -8.35],
    facingAngle: Math.PI,
    floorColor: '#f0fdfa',
    backWallColor: '#ccfbf1',
    trimColor: '#0f766e',
    propAsset: 'mall_checkout_counter',
    secondaryPropAsset: 'mall_pastry_case',
  },
  {
    id: 'gelato_f2',
    signId: 'mall_gelato',
    icon: '🍨',
    labelTr: 'Gelato & Tatlı',
    labelDe: 'Eisdiele Gelato',
    position: [3.8, 0, -10.0],
    rotationY: 0,
    interactionPoint: [3.8, -8.35],
    facingAngle: Math.PI,
    floorColor: '#fff1f2',
    backWallColor: '#ffe4e6',
    trimColor: '#be123c',
    propAsset: 'mall_gelato_case',
  },
  {
    id: 'cosmetics_n2',
    signId: 'mall_cosmetics',
    icon: '💄',
    labelTr: 'Kozmetik & Parfüm',
    labelDe: 'Parfümerie',
    position: [7.6, 0, -10.0],
    rotationY: 0,
    interactionPoint: [7.6, -8.35],
    facingAngle: Math.PI,
    floorColor: '#faf5ff',
    backWallColor: '#f3e8ff',
    trimColor: '#7e22ce',
    propAsset: 'item_full_mirror',
    secondaryPropAsset: 'mall_jewelry_display',
  },
  {
    id: 'sports_n2',
    signId: 'mall_sports',
    icon: '👟',
    labelTr: 'Spor & Ayakkabı',
    labelDe: 'Sport & Sneaker',
    position: [11.4, 0, -10.0],
    rotationY: 0,
    interactionPoint: [11.4, -8.35],
    facingAngle: Math.PI,
    floorColor: '#f0f9ff',
    backWallColor: '#e0f2fe',
    trimColor: '#0369a1',
    propAsset: 'item_clothes_rack',
    secondaryPropAsset: 'mall_bench',
  },
  // South side (7 shops: x = -11.4 .. +11.4)
  {
    id: 'home_living_s2',
    signId: 'mall_home_living',
    icon: '🛋️',
    labelTr: 'Ev & Yaşam',
    labelDe: 'Wohnen & Deko',
    position: [-11.4, 0, 10.0],
    rotationY: Math.PI,
    interactionPoint: [-11.4, 8.35],
    facingAngle: 0,
    floorColor: '#f7fee7',
    backWallColor: '#ecfccb',
    trimColor: '#4d7c0f',
    propAsset: 'mall_sofa',
    secondaryPropAsset: 'item_floor_lamp',
  },
  {
    id: 'jewelry_s2',
    signId: 'mall_jewelry',
    icon: '💎',
    labelTr: 'Saat & Takı',
    labelDe: 'Schmuck & Uhren',
    position: [-7.6, 0, 10.0],
    rotationY: Math.PI,
    interactionPoint: [-7.6, 8.35],
    facingAngle: 0,
    floorColor: '#eef2ff',
    backWallColor: '#e0e7ff',
    trimColor: '#3730a3',
    propAsset: 'mall_jewelry_display',
    secondaryPropAsset: 'item_floor_lamp',
  },
  {
    id: 'cafe_bakery_f2',
    signId: 'mall_cafe_bakery',
    icon: '🥐',
    labelTr: 'Kafe & Pastane',
    labelDe: 'Café & Konditorei',
    position: [-3.8, 0, 10.0],
    rotationY: Math.PI,
    interactionPoint: [-3.8, 8.35],
    facingAngle: 0,
    floorColor: '#fff7ed',
    backWallColor: '#ffedd5',
    trimColor: '#b45309',
    propAsset: 'mall_pastry_case',
    secondaryPropAsset: 'prop_coffee_machine',
  },
  {
    id: 'sports_f2',
    signId: 'mall_sports',
    icon: '👟',
    labelTr: 'Spor & Ayakkabı',
    labelDe: 'Sport & Sneaker',
    position: [0.0, 0, 10.0],
    rotationY: Math.PI,
    interactionPoint: [0.0, 8.35],
    facingAngle: 0,
    floorColor: '#f0f9ff',
    backWallColor: '#e0f2fe',
    trimColor: '#0369a1',
    propAsset: 'item_clothes_rack',
    secondaryPropAsset: 'mall_bench',
  },
  {
    id: 'cosmetics_f2',
    signId: 'mall_cosmetics',
    icon: '💄',
    labelTr: 'Kozmetik & Parfüm',
    labelDe: 'Parfümerie',
    position: [3.8, 0, 10.0],
    rotationY: Math.PI,
    interactionPoint: [3.8, 8.35],
    facingAngle: 0,
    floorColor: '#faf5ff',
    backWallColor: '#f3e8ff',
    trimColor: '#7e22ce',
    propAsset: 'item_full_mirror',
    secondaryPropAsset: 'mall_jewelry_display',
  },
  {
    id: 'bookshop_s2',
    signId: 'mall_bookshop',
    icon: '📚',
    labelTr: 'Kitap & Kırtasiye',
    labelDe: 'Buchhandlung',
    position: [7.6, 0, 10.0],
    rotationY: Math.PI,
    interactionPoint: [7.6, 8.35],
    facingAngle: 0,
    floorColor: '#fdf4eb',
    backWallColor: '#f5e6d3',
    trimColor: '#7c2d12',
    propAsset: 'mall_bookshelf',
    secondaryPropAsset: 'prop_lounge_chair',
  },
  {
    id: 'arcade_s2',
    signId: 'mall_arcade',
    icon: '🕹️',
    labelTr: 'Oyun & Arcade',
    labelDe: 'Spielhalle',
    position: [11.4, 0, 10.0],
    rotationY: Math.PI,
    interactionPoint: [11.4, 8.35],
    facingAngle: 0,
    floorColor: '#eff6ff',
    backWallColor: '#dbeafe',
    trimColor: '#1d4ed8',
    propAsset: 'mall_arcade',
    secondaryPropAsset: 'mall_arcade',
  },
  // East side (3 shops: z = -5.7, -1.9, +1.9)
  {
    id: 'jewelry_f2',
    signId: 'mall_jewelry',
    icon: '💎',
    labelTr: 'Saat & Takı',
    labelDe: 'Schmuck & Uhren',
    position: [17.0, 0, -5.7],
    rotationY: -Math.PI / 2,
    interactionPoint: [15.35, -5.7],
    facingAngle: Math.PI / 2,
    floorColor: '#eef2ff',
    backWallColor: '#e0e7ff',
    trimColor: '#3730a3',
    propAsset: 'mall_jewelry_display',
    secondaryPropAsset: 'item_floor_lamp',
  },
  {
    id: 'bookshop_f2',
    signId: 'mall_bookshop',
    icon: '📚',
    labelTr: 'Kitap & Kırtasiye',
    labelDe: 'Buchhandlung',
    position: [17.0, 0, -1.9],
    rotationY: -Math.PI / 2,
    interactionPoint: [15.35, -1.9],
    facingAngle: Math.PI / 2,
    floorColor: '#fdf4eb',
    backWallColor: '#f5e6d3',
    trimColor: '#7c2d12',
    propAsset: 'mall_bookshelf',
    secondaryPropAsset: 'prop_lounge_chair',
  },
  {
    id: 'gelato_e2',
    signId: 'mall_gelato',
    icon: '🍨',
    labelTr: 'Gelato & Tatlı',
    labelDe: 'Eisdiele Gelato',
    position: [17.0, 0, 1.9],
    rotationY: -Math.PI / 2,
    interactionPoint: [15.35, 1.9],
    facingAngle: Math.PI / 2,
    floorColor: '#fff1f2',
    backWallColor: '#ffe4e6',
    trimColor: '#be123c',
    propAsset: 'mall_gelato_case',
  },
  // West side (4 shops: z = -5.7, -1.9, +1.9, +5.7)
  {
    id: 'home_living_f2',
    signId: 'mall_home_living',
    icon: '🛋️',
    labelTr: 'Ev & Yaşam',
    labelDe: 'Wohnen & Deko',
    position: [-17.0, 0, -5.7],
    rotationY: Math.PI / 2,
    interactionPoint: [-15.35, -5.7],
    facingAngle: -Math.PI / 2,
    floorColor: '#f7fee7',
    backWallColor: '#ecfccb',
    trimColor: '#4d7c0f',
    propAsset: 'mall_sofa',
    secondaryPropAsset: 'item_floor_lamp',
  },
  {
    id: 'terrace_cafe_w2',
    signId: 'mall_terrace_cafe',
    icon: '☕',
    labelTr: 'Teras Kafe',
    labelDe: 'Terrassen-Café',
    position: [-17.0, 0, -1.9],
    rotationY: Math.PI / 2,
    interactionPoint: [-15.35, -1.9],
    facingAngle: -Math.PI / 2,
    floorColor: '#f0fdfa',
    backWallColor: '#ccfbf1',
    trimColor: '#0f766e',
    propAsset: 'mall_checkout_counter',
  },
  {
    id: 'arcade_w2',
    signId: 'mall_arcade',
    icon: '🕹️',
    labelTr: 'Oyun & Arcade',
    labelDe: 'Spielhalle',
    position: [-17.0, 0, 1.9],
    rotationY: Math.PI / 2,
    interactionPoint: [-15.35, 1.9],
    facingAngle: -Math.PI / 2,
    floorColor: '#eff6ff',
    backWallColor: '#dbeafe',
    trimColor: '#1d4ed8',
    propAsset: 'mall_arcade',
  },
  {
    id: 'cosmetics_w2',
    signId: 'mall_cosmetics',
    icon: '💄',
    labelTr: 'Kozmetik & Parfüm',
    labelDe: 'Parfümerie',
    position: [-17.0, 0, 5.7],
    rotationY: Math.PI / 2,
    interactionPoint: [-15.35, 5.7],
    facingAngle: -Math.PI / 2,
    floorColor: '#faf5ff',
    backWallColor: '#f3e8ff',
    trimColor: '#7e22ce',
    propAsset: 'item_full_mirror',
  },
];

export const MALL_F2_TO_F1_ESCALATOR: MallEscalatorDef = {
  targetRoom: 'mall',
  position: [16.5, 0, 6.6],
  interactionPoint: [14.3, 6.6],
  facingAngle: Math.PI / 2,
};

export const MALL_F2_SPAWN: Record<ProfileId, readonly [number, number]> = {
  p1: [13.8, 5.8],
  p2: [13.8, 7.2],
};
