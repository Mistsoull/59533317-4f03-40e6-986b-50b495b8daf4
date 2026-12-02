import type { AssetId } from '../scene/assets/assetManifest';
import type { Aabb2D, RoomBounds, RoomDoorDef, RoomId } from './kitchenLayout';

export const STREET_BOUNDS: RoomBounds = {
  minX: -16.5,
  maxX: 18.0,
  minZ: -2.2,
  maxZ: 1.15,
};

export const STREET_TO_HOME_DOOR: RoomDoorDef = {
  targetRoom: 'home',
  label: 'Evimiz',
  icon: '🏠',
  position: [-10.4, 0, -2.28],
  interactionPoint: [-10.4, -1.35],
  facingAngle: Math.PI,
};

export const STREET_TO_RESTAURANT_DOOR: RoomDoorDef = {
  targetRoom: 'restaurant',
  label: 'Bizim Dükkan',
  icon: '🍽️',
  position: [-2.2, 0, -2.28],
  interactionPoint: [-2.2, -1.35],
  facingAngle: Math.PI,
};

export const STREET_TO_MARKET_DOOR: RoomDoorDef = {
  targetRoom: 'market',
  label: 'Mahalle Marketi',
  icon: '🛒',
  position: [5.9, 0, -2.28],
  interactionPoint: [5.9, -1.35],
  facingAngle: Math.PI,
};

export const STREET_TO_MALL_DOOR: RoomDoorDef = {
  targetRoom: 'mall',
  label: 'AVM',
  icon: '🏬',
  position: [11.8, 0, -2.28],
  interactionPoint: [11.8, -1.35],
  facingAngle: Math.PI,
};

export const STREET_DOORS: readonly RoomDoorDef[] = [
  STREET_TO_HOME_DOOR,
  STREET_TO_RESTAURANT_DOOR,
  STREET_TO_MARKET_DOOR,
  STREET_TO_MALL_DOOR,
];

export interface DecorativeShopDef {
  id: 'cafe' | 'bakery' | 'bookstore' | 'pharmacy';
  assetId: AssetId;
  x: number;
  width: number;
  wallColor: string;
  awningColor: string;
  icon: string;
  labelTr: string;
  labelDe: string;
}

export const DECORATIVE_STREET_SHOPS: readonly DecorativeShopDef[] = [
  {
    id: 'bookstore',
    assetId: 'ext_bldg_bookstore',
    x: -14.2,
    width: 2.7,
    wallColor: '#eadbc8',
    awningColor: '#6d597a',
    icon: '📚',
    labelTr: 'Kitapçı',
    labelDe: 'Buchladen',
  },
  {
    id: 'cafe',
    assetId: 'ext_bldg_cafe',
    x: -6.4,
    width: 2.8,
    wallColor: '#f3e2cf',
    awningColor: '#bc6c25',
    icon: '☕',
    labelTr: 'Köşe Kafe',
    labelDe: 'Ecken-Café',
  },
  {
    id: 'bakery',
    assetId: 'ext_bldg_bakery',
    x: 1.9,
    width: 2.7,
    wallColor: '#fff1db',
    awningColor: '#d97706',
    icon: '🥖',
    labelTr: 'Mahalle Fırını',
    labelDe: 'Bäckerei',
  },
  {
    id: 'pharmacy',
    assetId: 'ext_bldg_pharmacy',
    x: 16.9,
    width: 2.4,
    wallColor: '#e8f5ee',
    awningColor: '#2a9d8f',
    icon: '💊',
    labelTr: 'Eczane',
    labelDe: 'Apotheke',
  },
];

export const STREET_OBSTACLES: readonly Aabb2D[] = [
  { id: 'street_cafe_tables', minX: -7.5, maxX: -5.3, minZ: -1.65, maxZ: -0.75 },
  { id: 'street_bench_west', minX: -12.6, maxX: -11.0, minZ: 0.25, maxZ: 0.95 },
  { id: 'street_bench_center', minX: -0.4, maxX: 1.2, minZ: 0.25, maxZ: 0.95 },
  { id: 'street_bench_mall', minX: 8.6, maxX: 10.2, minZ: 0.25, maxZ: 0.95 },
  { id: 'street_tree_left', minX: -16.0, maxX: -15.2, minZ: 0.2, maxZ: 0.9 },
  { id: 'street_tree_mid', minX: 3.9, maxX: 4.7, minZ: 0.2, maxZ: 0.9 },
  { id: 'street_tree_right', minX: 18.4, maxX: 19.2, minZ: 0.2, maxZ: 0.9 },
];

export function getStreetSpawnForSource(fromRoom: RoomId): readonly [number, number] {
  switch (fromRoom) {
    case 'home':
      return [-10.4, -0.95];
    case 'restaurant':
    case 'kitchen':
      return [-2.2, -0.95];
    case 'market':
      return [5.9, -0.95];
    case 'mall':
      return [11.8, -0.95];
    default:
      return [0, -0.95];
  }
}
