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
  interactionPoint: readonly [number, number];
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

/** 1st Floor Grand Concourse (23m x 6.6m) */
export const MALL_BOUNDS: RoomBounds = {
  minX: -11.5,
  maxX: 11.5,
  minZ: -3.2,
  maxZ: 3.4,
};

export const MALL_OBSTACLES: readonly Aabb2D[] = [
  {
    id: 'mall_boutique_row',
    minX: -11.4,
    maxX: 11.4,
    minZ: -3.2,
    maxZ: -1.35,
  },
  {
    id: 'mall_atrium_fountain_lounge',
    minX: -1.6,
    maxX: 1.6,
    minZ: 0.75,
    maxZ: 2.25,
  },
  {
    id: 'mall_coffee_kiosk_island',
    minX: -7.1,
    maxX: -4.5,
    minZ: 1.0,
    maxZ: 2.35,
  },
  {
    id: 'mall_east_escalator',
    minX: 9.45,
    maxX: 11.5,
    minZ: 0.35,
    maxZ: 3.1,
  },
];

export const MALL_SHOPS: Record<MallShopId, MallShopStallDef> = {
  florist: {
    id: 'florist',
    icon: '🌸',
    position: [-5.7, 0, -2.2],
    interactionPoint: [-5.7, -0.75],
    facingAngle: Math.PI,
    hitboxSize: [3.6, 3.1, 2.2],
    accentColor: '#2d6a4f',
  },
  tech: {
    id: 'tech',
    icon: '💻',
    position: [-1.9, 0, -2.2],
    interactionPoint: [-1.9, -0.75],
    facingAngle: Math.PI,
    hitboxSize: [3.6, 3.1, 2.2],
    accentColor: '#1d4ed8',
  },
  clothing: {
    id: 'clothing',
    icon: '👕',
    position: [1.9, 0, -2.2],
    interactionPoint: [1.9, -0.75],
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

export const MALL_F1_DECORATIVE_SHOPS: readonly DecorativeMallShopDef[] = [
  {
    id: 'cafe_bakery',
    signId: 'mall_cafe_bakery',
    icon: '🥐',
    labelTr: 'Kafe & Pastane',
    labelDe: 'Café & Konditorei',
    position: [-9.5, 0, -2.2],
    interactionPoint: [-9.5, -0.75],
    floorColor: '#fff7ed',
    backWallColor: '#ffedd5',
    trimColor: '#b45309',
    propAsset: 'mall_pastry_case',
    secondaryPropAsset: 'prop_coffee_machine',
  },
  {
    id: 'jewelry',
    signId: 'mall_jewelry',
    icon: '💎',
    labelTr: 'Saat & Takı',
    labelDe: 'Schmuck & Uhren',
    position: [5.7, 0, -2.2],
    interactionPoint: [5.7, -0.75],
    floorColor: '#eef2ff',
    backWallColor: '#e0e7ff',
    trimColor: '#3730a3',
    propAsset: 'mall_jewelry_display',
    secondaryPropAsset: 'item_floor_lamp',
  },
  {
    id: 'bookshop',
    signId: 'mall_bookshop',
    icon: '📚',
    labelTr: 'Kitap & Kırtasiye',
    labelDe: 'Buchhandlung',
    position: [9.5, 0, -2.2],
    interactionPoint: [9.5, -0.75],
    floorColor: '#fdf4eb',
    backWallColor: '#f5e6d3',
    trimColor: '#7c2d12',
    propAsset: 'mall_bookshelf',
    secondaryPropAsset: 'prop_lounge_chair',
  },
];

export const MALL_TO_STREET_DOOR: RoomDoorDef = {
  targetRoom: 'street',
  label: 'Sokağa Çık',
  icon: '🌳',
  position: [-11.45, 0, 1.8],
  interactionPoint: [-10.35, 1.8],
  facingAngle: -Math.PI / 2,
};

export const MALL_TO_F2_ESCALATOR: MallEscalatorDef = {
  targetRoom: 'mall_f2',
  position: [10.4, 0, 1.7],
  interactionPoint: [8.7, 1.7],
  facingAngle: Math.PI / 2,
};

export const MALL_SPAWN: Record<ProfileId, readonly [number, number]> = {
  p1: [-9.2, 1.5],
  p2: [-9.2, 2.2],
};

/* ============================================================================
 * 2ND FLOOR GALLERY (mall_f2)
 * ============================================================================ */
export const MALL_F2_BOUNDS: RoomBounds = {
  minX: -11.5,
  maxX: 11.5,
  minZ: -3.2,
  maxZ: 2.7,
};

export const MALL_F2_OBSTACLES: readonly Aabb2D[] = [
  {
    id: 'mall_f2_shop_row',
    minX: -11.4,
    maxX: 11.4,
    minZ: -3.2,
    maxZ: -1.35,
  },
  {
    id: 'mall_f2_lounge_west',
    minX: -6.8,
    maxX: -4.6,
    minZ: 0.75,
    maxZ: 1.8,
  },
  {
    id: 'mall_f2_lounge_center',
    minX: -1.2,
    maxX: 1.2,
    minZ: 0.75,
    maxZ: 1.8,
  },
  {
    id: 'mall_f2_east_escalator',
    minX: 9.45,
    maxX: 11.5,
    minZ: 0.25,
    maxZ: 2.65,
  },
];

export const MALL_F2_DECORATIVE_SHOPS: readonly DecorativeMallShopDef[] = [
  {
    id: 'gelato',
    signId: 'mall_gelato',
    icon: '🍨',
    labelTr: 'Gelato & Tatlı',
    labelDe: 'Eisdiele Gelato',
    position: [-9.5, 0, -2.2],
    interactionPoint: [-9.5, -0.75],
    floorColor: '#fff1f2',
    backWallColor: '#ffe4e6',
    trimColor: '#be123c',
    propAsset: 'mall_gelato_case',
  },
  {
    id: 'sports',
    signId: 'mall_sports',
    icon: '👟',
    labelTr: 'Spor & Ayakkabı',
    labelDe: 'Sport & Sneaker',
    position: [-5.7, 0, -2.2],
    interactionPoint: [-5.7, -0.75],
    floorColor: '#f0f9ff',
    backWallColor: '#e0f2fe',
    trimColor: '#0369a1',
    propAsset: 'item_clothes_rack',
    secondaryPropAsset: 'mall_bench',
  },
  {
    id: 'cosmetics',
    signId: 'mall_cosmetics',
    icon: '💄',
    labelTr: 'Kozmetik & Parfüm',
    labelDe: 'Parfümerie',
    position: [-1.9, 0, -2.2],
    interactionPoint: [-1.9, -0.75],
    floorColor: '#faf5ff',
    backWallColor: '#f3e8ff',
    trimColor: '#7e22ce',
    propAsset: 'item_full_mirror',
    secondaryPropAsset: 'mall_jewelry_display',
  },
  {
    id: 'arcade',
    signId: 'mall_arcade',
    icon: '🕹️',
    labelTr: 'Oyun & Arcade',
    labelDe: 'Spielhalle',
    position: [1.9, 0, -2.2],
    interactionPoint: [1.9, -0.75],
    floorColor: '#eff6ff',
    backWallColor: '#dbeafe',
    trimColor: '#1d4ed8',
    propAsset: 'mall_arcade',
    secondaryPropAsset: 'mall_arcade',
  },
  {
    id: 'home_living',
    signId: 'mall_home_living',
    icon: '🛋️',
    labelTr: 'Ev & Yaşam',
    labelDe: 'Wohnen & Deko',
    position: [5.7, 0, -2.2],
    interactionPoint: [5.7, -0.75],
    floorColor: '#f7fee7',
    backWallColor: '#ecfccb',
    trimColor: '#4d7c0f',
    propAsset: 'mall_sofa',
    secondaryPropAsset: 'item_floor_lamp',
  },
  {
    id: 'terrace_cafe',
    signId: 'mall_terrace_cafe',
    icon: '☕',
    labelTr: 'Teras Kafe',
    labelDe: 'Terrassen-Café',
    position: [9.5, 0, -2.2],
    interactionPoint: [9.5, -0.75],
    floorColor: '#f0fdfa',
    backWallColor: '#ccfbf1',
    trimColor: '#0f766e',
    propAsset: 'mall_checkout_counter',
    secondaryPropAsset: 'mall_pastry_case',
  },
];

export const MALL_F2_TO_F1_ESCALATOR: MallEscalatorDef = {
  targetRoom: 'mall',
  position: [10.4, 0, 1.45],
  interactionPoint: [8.7, 1.45],
  facingAngle: Math.PI / 2,
};

export const MALL_F2_SPAWN: Record<ProfileId, readonly [number, number]> = {
  p1: [8.4, 1.2],
  p2: [8.4, 1.9],
};
