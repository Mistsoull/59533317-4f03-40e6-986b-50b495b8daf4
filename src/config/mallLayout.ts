import { KITCHEN_BOUNDS, type Aabb2D, type RoomDoorDef } from './kitchenLayout';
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

export const MALL_BOUNDS = KITCHEN_BOUNDS;

export const MALL_OBSTACLES: readonly Aabb2D[] = [
  {
    id: 'mall_back_shops',
    minX: -2.4,
    maxX: 4.0,
    minZ: -3.0,
    maxZ: -1.78,
  },
  {
    id: 'mall_atrium_planter',
    minX: -0.9,
    maxX: 0.9,
    minZ: 0.65,
    maxZ: 1.5,
  },
];

export const MALL_SHOPS: Record<MallShopId, MallShopStallDef> = {
  florist: {
    id: 'florist',
    icon: '🌸',
    position: [-1.25, 0, -2.35],
    interactionPoint: [-1.25, -1.25],
    facingAngle: Math.PI,
    hitboxSize: [2.15, 2.05, 1.1],
    accentColor: '#40916c',
  },
  tech: {
    id: 'tech',
    icon: '💻',
    position: [1.02, 0, -2.35],
    interactionPoint: [1.02, -1.25],
    facingAngle: Math.PI,
    hitboxSize: [1.62, 2.05, 1.05],
    accentColor: '#3b82f6',
  },
  clothing: {
    id: 'clothing',
    icon: '👕',
    position: [2.98, 0, -2.35],
    interactionPoint: [2.98, -1.25],
    facingAngle: Math.PI,
    hitboxSize: [1.45, 2.0, 0.95],
    accentColor: '#e07a5f',
  },
};

export const MALL_SHOP_LIST: readonly MallShopStallDef[] = [
  MALL_SHOPS.florist,
  MALL_SHOPS.tech,
  MALL_SHOPS.clothing,
];

export const MALL_TO_STREET_DOOR: RoomDoorDef = {
  targetRoom: 'street',
  label: 'Sokağa Çık',
  icon: '🌳',
  position: [-3.28, 0, -3.02],
  interactionPoint: [-3.22, -2.0],
  facingAngle: Math.PI,
};

export const MALL_SPAWN: Record<ProfileId, readonly [number, number]> = {
  p1: [-2.45, -0.85],
  p2: [-1.85, -0.5],
};
