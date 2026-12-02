import type { Aabb2D, RoomBounds, RoomDoorDef, RoomId } from './kitchenLayout';

export const STREET_BOUNDS: RoomBounds = {
  minX: -9.5,
  maxX: 9.5,
  minZ: -2.2,
  maxZ: 3.0,
};

export const STREET_TO_HOME_DOOR: RoomDoorDef = {
  targetRoom: 'home',
  label: 'Evimiz',
  icon: '🏠',
  position: [-6.8, 0, -2.28],
  interactionPoint: [-6.8, -1.42],
  facingAngle: Math.PI,
};

export const STREET_TO_RESTAURANT_DOOR: RoomDoorDef = {
  targetRoom: 'restaurant',
  label: 'Bizim Dükkan',
  icon: '🍽️',
  position: [-1.6, 0, -2.28],
  interactionPoint: [-1.6, -1.42],
  facingAngle: Math.PI,
};

export const STREET_TO_MARKET_DOOR: RoomDoorDef = {
  targetRoom: 'market',
  label: 'Mahalle Marketi',
  icon: '🛒',
  position: [3.5, 0, -2.28],
  interactionPoint: [3.5, -1.42],
  facingAngle: Math.PI,
};

export const STREET_TO_MALL_DOOR: RoomDoorDef = {
  targetRoom: 'mall',
  label: 'AVM',
  icon: '🏬',
  position: [6.8, 0, -2.28],
  interactionPoint: [6.8, -1.42],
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
    x: -9.2,
    width: 2.1,
    wallColor: '#eadbc8',
    awningColor: '#6d597a',
    icon: '📚',
    labelTr: 'Kitapçı',
    labelDe: 'Buchladen',
  },
  {
    id: 'cafe',
    x: -4.2,
    width: 2.2,
    wallColor: '#f3e2cf',
    awningColor: '#bc6c25',
    icon: '☕',
    labelTr: 'Köşe Kafe',
    labelDe: 'Ecken-Café',
  },
  {
    id: 'bakery',
    x: 1.0,
    width: 2.2,
    wallColor: '#fff1db',
    awningColor: '#d97706',
    icon: '🥖',
    labelTr: 'Mahalle Fırını',
    labelDe: 'Bäckerei',
  },
  {
    id: 'pharmacy',
    x: 9.2,
    width: 2.1,
    wallColor: '#e8f5ee',
    awningColor: '#2a9d8f',
    icon: '💊',
    labelTr: 'Eczane',
    labelDe: 'Apotheke',
  },
];

export const STREET_OBSTACLES: readonly Aabb2D[] = [
  { id: 'street_bench_left', minX: -4.65, maxX: -3.45, minZ: 0.15, maxZ: 0.78 },
  { id: 'street_bench_right', minX: 0.45, maxX: 1.65, minZ: 0.15, maxZ: 0.78 },
  { id: 'street_tree_left', minX: -8.35, maxX: -7.65, minZ: 0.15, maxZ: 0.85 },
  { id: 'street_tree_right', minX: 4.95, maxX: 5.65, minZ: 0.15, maxZ: 0.85 },
];

export function getStreetSpawnForSource(fromRoom: RoomId): readonly [number, number] {
  switch (fromRoom) {
    case 'home':
      return [-6.8, -0.95];
    case 'restaurant':
    case 'kitchen':
      return [-1.6, -0.95];
    case 'market':
      return [3.5, -0.95];
    case 'mall':
      return [6.8, -0.95];
    default:
      return [0, -0.95];
  }
}
