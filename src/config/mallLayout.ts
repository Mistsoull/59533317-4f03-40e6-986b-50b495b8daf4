import type { AssetId } from '../scene/assets/assetManifest';
import type { StreetSignId } from '../scene/assets/streetSignTextures';
import type { Aabb2D, RoomBounds, RoomDoorDef } from './kitchenLayout';
import type { MallShopId } from './mallCatalog';
import type { ProfileId } from './profiles';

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

/** 1st Floor 4-Sided Square Mall Plaza (16m x 16m) */
export const MALL_BOUNDS: RoomBounds = {
  minX: -8.0,
  maxX: 8.0,
  minZ: -8.0,
  maxZ: 8.0,
};

export const MALL_OBSTACLES: readonly Aabb2D[] = [
  // North shop row (3 enterable boutiques)
  { id: 'mall_north_shops', minX: -6.0, maxX: 6.0, minZ: -8.0, maxZ: -6.0 },
  // South shop row (3 decorative shops)
  { id: 'mall_south_shops', minX: -6.0, maxX: 6.0, minZ: 6.0, maxZ: 8.0 },
  // East shop row (2 decorative shops)
  { id: 'mall_east_shops', minX: 6.0, maxX: 8.0, minZ: -6.0, maxZ: 2.2 },
  // West shop row (2 decorative shops)
  { id: 'mall_west_shops', minX: -8.0, maxX: -6.0, minZ: -6.0, maxZ: 2.2 },
  // East-south escalator to 2F
  { id: 'mall_east_escalator', minX: 5.5, maxX: 8.0, minZ: 3.1, maxZ: 5.8 },
  // Center Atrium Fountain Plaza
  { id: 'mall_atrium_fountain', minX: -1.55, maxX: 1.55, minZ: -1.55, maxZ: 1.55 },
  // Southwest Coffee Kiosk Island
  { id: 'mall_coffee_kiosk', minX: -4.2, maxX: -2.1, minZ: 2.3, maxZ: 4.2 },
];

export const MALL_SHOPS: Record<MallShopId, MallShopStallDef> = {
  florist: {
    id: 'florist',
    icon: '🌸',
    position: [-3.8, 0, -7.0],
    interactionPoint: [-3.8, -5.35],
    facingAngle: Math.PI,
    hitboxSize: [3.6, 3.1, 2.2],
    accentColor: '#2d6a4f',
  },
  tech: {
    id: 'tech',
    icon: '💻',
    position: [0.0, 0, -7.0],
    interactionPoint: [0.0, -5.35],
    facingAngle: Math.PI,
    hitboxSize: [3.6, 3.1, 2.2],
    accentColor: '#1d4ed8',
  },
  clothing: {
    id: 'clothing',
    icon: '👕',
    position: [3.8, 0, -7.0],
    interactionPoint: [3.8, -5.35],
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

/** 7 Ground-Floor Decorative Shops lining East, South & West sides facing inward */
export const MALL_F1_DECORATIVE_SHOPS: readonly DecorativeMallShopDef[] = [
  // East side (facing -X)
  {
    id: 'jewelry_f1',
    signId: 'mall_jewelry',
    icon: '💎',
    labelTr: 'Saat & Takı',
    labelDe: 'Schmuck & Uhren',
    position: [7.0, 0, -3.8],
    rotationY: -Math.PI / 2,
    interactionPoint: [5.35, -3.8],
    facingAngle: Math.PI / 2,
    floorColor: '#eef2ff',
    backWallColor: '#e0e7ff',
    trimColor: '#3730a3',
    propAsset: 'mall_jewelry_display',
    secondaryPropAsset: 'item_floor_lamp',
  },
  {
    id: 'bookshop_f1',
    signId: 'mall_bookshop',
    icon: '📚',
    labelTr: 'Kitap & Kırtasiye',
    labelDe: 'Buchhandlung',
    position: [7.0, 0, 0.0],
    rotationY: -Math.PI / 2,
    interactionPoint: [5.35, 0.0],
    facingAngle: Math.PI / 2,
    floorColor: '#fdf4eb',
    backWallColor: '#f5e6d3',
    trimColor: '#7c2d12',
    propAsset: 'mall_bookshelf',
    secondaryPropAsset: 'prop_lounge_chair',
  },
  // South side (facing -Z)
  {
    id: 'cafe_bakery_f1',
    signId: 'mall_cafe_bakery',
    icon: '🥐',
    labelTr: 'Kafe & Pastane',
    labelDe: 'Café & Konditorei',
    position: [-3.8, 0, 7.0],
    rotationY: Math.PI,
    interactionPoint: [-3.8, 5.35],
    facingAngle: 0,
    floorColor: '#fff7ed',
    backWallColor: '#ffedd5',
    trimColor: '#b45309',
    propAsset: 'mall_pastry_case',
    secondaryPropAsset: 'prop_coffee_machine',
  },
  {
    id: 'sports_f1',
    signId: 'mall_sports',
    icon: '👟',
    labelTr: 'Spor & Ayakkabı',
    labelDe: 'Sport & Sneaker',
    position: [0.0, 0, 7.0],
    rotationY: Math.PI,
    interactionPoint: [0.0, 5.35],
    facingAngle: 0,
    floorColor: '#f0f9ff',
    backWallColor: '#e0f2fe',
    trimColor: '#0369a1',
    propAsset: 'item_clothes_rack',
    secondaryPropAsset: 'mall_bench',
  },
  {
    id: 'cosmetics_f1',
    signId: 'mall_cosmetics',
    icon: '💄',
    labelTr: 'Kozmetik & Parfüm',
    labelDe: 'Parfümerie',
    position: [3.8, 0, 7.0],
    rotationY: Math.PI,
    interactionPoint: [3.8, 5.35],
    facingAngle: 0,
    floorColor: '#faf5ff',
    backWallColor: '#f3e8ff',
    trimColor: '#7e22ce',
    propAsset: 'item_full_mirror',
    secondaryPropAsset: 'mall_jewelry_display',
  },
  // West side (facing +X)
  {
    id: 'gelato_f1',
    signId: 'mall_gelato',
    icon: '🍨',
    labelTr: 'Gelato & Tatlı',
    labelDe: 'Eisdiele Gelato',
    position: [-7.0, 0, -3.8],
    rotationY: Math.PI / 2,
    interactionPoint: [-5.35, -3.8],
    facingAngle: -Math.PI / 2,
    floorColor: '#fff1f2',
    backWallColor: '#ffe4e6',
    trimColor: '#be123c',
    propAsset: 'mall_gelato_case',
  },
  {
    id: 'home_living_f1',
    signId: 'mall_home_living',
    icon: '🛋️',
    labelTr: 'Ev & Yaşam',
    labelDe: 'Wohnen & Deko',
    position: [-7.0, 0, 0.0],
    rotationY: Math.PI / 2,
    interactionPoint: [-5.35, 0.0],
    facingAngle: -Math.PI / 2,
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
  position: [-7.95, 0, 4.2],
  interactionPoint: [-6.7, 4.2],
  facingAngle: -Math.PI / 2,
};

export const MALL_TO_F2_ESCALATOR: MallEscalatorDef = {
  targetRoom: 'mall_f2',
  position: [6.75, 0, 4.45],
  interactionPoint: [4.8, 4.45],
  facingAngle: Math.PI / 2,
};

export const MALL_SPAWN: Record<ProfileId, readonly [number, number]> = {
  p1: [-5.4, 4.0],
  p2: [-5.4, 4.8],
};

/* ============================================================================
 * 2ND FLOOR 4-SIDED GALLERY RING (mall_f2)
 * ============================================================================ */
export const MALL_F2_BOUNDS: RoomBounds = {
  minX: -8.0,
  maxX: 8.0,
  minZ: -8.0,
  maxZ: 8.0,
};

export const MALL_F2_OBSTACLES: readonly Aabb2D[] = [
  { id: 'mall_f2_north_shops', minX: -6.0, maxX: 6.0, minZ: -8.0, maxZ: -6.0 },
  { id: 'mall_f2_south_shops', minX: -6.0, maxX: 6.0, minZ: 6.0, maxZ: 8.0 },
  { id: 'mall_f2_east_shops', minX: 6.0, maxX: 8.0, minZ: -6.0, maxZ: 2.2 },
  { id: 'mall_f2_west_shops', minX: -8.0, maxX: -6.0, minZ: -6.0, maxZ: 5.8 },
  // Open Central Atrium Well overlooking 1st-floor fountain below
  { id: 'mall_f2_atrium_well', minX: -3.1, maxX: 3.1, minZ: -3.1, maxZ: 3.1 },
  // East-south escalator back down to 1F
  { id: 'mall_f2_east_escalator', minX: 5.5, maxX: 8.0, minZ: 3.1, maxZ: 5.8 },
];

/** 11 Locked 2nd-Floor Decorative Shops lining all 4 sides of the gallery ring */
export const MALL_F2_DECORATIVE_SHOPS: readonly DecorativeMallShopDef[] = [
  // North side
  {
    id: 'arcade_f2',
    signId: 'mall_arcade',
    icon: '🕹️',
    labelTr: 'Oyun & Arcade',
    labelDe: 'Spielhalle',
    position: [-3.8, 0, -7.0],
    rotationY: 0,
    interactionPoint: [-3.8, -5.35],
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
    position: [0.0, 0, -7.0],
    rotationY: 0,
    interactionPoint: [0.0, -5.35],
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
    position: [3.8, 0, -7.0],
    rotationY: 0,
    interactionPoint: [3.8, -5.35],
    facingAngle: Math.PI,
    floorColor: '#fff1f2',
    backWallColor: '#ffe4e6',
    trimColor: '#be123c',
    propAsset: 'mall_gelato_case',
  },
  // East side
  {
    id: 'jewelry_f2',
    signId: 'mall_jewelry',
    icon: '💎',
    labelTr: 'Saat & Takı',
    labelDe: 'Schmuck & Uhren',
    position: [7.0, 0, -3.8],
    rotationY: -Math.PI / 2,
    interactionPoint: [5.35, -3.8],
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
    position: [7.0, 0, 0.0],
    rotationY: -Math.PI / 2,
    interactionPoint: [5.35, 0.0],
    facingAngle: Math.PI / 2,
    floorColor: '#fdf4eb',
    backWallColor: '#f5e6d3',
    trimColor: '#7c2d12',
    propAsset: 'mall_bookshelf',
    secondaryPropAsset: 'prop_lounge_chair',
  },
  // South side
  {
    id: 'cafe_bakery_f2',
    signId: 'mall_cafe_bakery',
    icon: '🥐',
    labelTr: 'Kafe & Pastane',
    labelDe: 'Café & Konditorei',
    position: [-3.8, 0, 7.0],
    rotationY: Math.PI,
    interactionPoint: [-3.8, 5.35],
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
    position: [0.0, 0, 7.0],
    rotationY: Math.PI,
    interactionPoint: [0.0, 5.35],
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
    position: [3.8, 0, 7.0],
    rotationY: Math.PI,
    interactionPoint: [3.8, 5.35],
    facingAngle: 0,
    floorColor: '#faf5ff',
    backWallColor: '#f3e8ff',
    trimColor: '#7e22ce',
    propAsset: 'item_full_mirror',
    secondaryPropAsset: 'mall_jewelry_display',
  },
  // West side
  {
    id: 'home_living_f2',
    signId: 'mall_home_living',
    icon: '🛋️',
    labelTr: 'Ev & Yaşam',
    labelDe: 'Wohnen & Deko',
    position: [-7.0, 0, -3.8],
    rotationY: Math.PI / 2,
    interactionPoint: [-5.35, -3.8],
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
    position: [-7.0, 0, 0.0],
    rotationY: Math.PI / 2,
    interactionPoint: [-5.35, 0.0],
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
    position: [-7.0, 0, 3.8],
    rotationY: Math.PI / 2,
    interactionPoint: [-5.35, 3.8],
    facingAngle: -Math.PI / 2,
    floorColor: '#eff6ff',
    backWallColor: '#dbeafe',
    trimColor: '#1d4ed8',
    propAsset: 'mall_arcade',
  },
];

export const MALL_F2_TO_F1_ESCALATOR: MallEscalatorDef = {
  targetRoom: 'mall',
  position: [6.75, 0, 4.45],
  interactionPoint: [4.8, 4.45],
  facingAngle: Math.PI / 2,
};

export const MALL_F2_SPAWN: Record<ProfileId, readonly [number, number]> = {
  p1: [4.4, 3.6],
  p2: [4.4, 4.9],
};
