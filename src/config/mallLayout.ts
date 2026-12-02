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

export const MALL_BOUNDS: RoomBounds = {
  minX: -6.5,
  maxX: 6.5,
  minZ: -3.2,
  maxZ: 3.4,
};

export const MALL_OBSTACLES: readonly Aabb2D[] = [
  {
    id: 'mall_boutique_row',
    minX: -6.4,
    maxX: 6.4,
    minZ: -3.2,
    maxZ: -1.35,
  },
  {
    id: 'mall_atrium_fountain_lounge',
    minX: -1.45,
    maxX: 1.45,
    minZ: 0.75,
    maxZ: 2.15,
  },
  {
    id: 'mall_east_escalator',
    minX: 5.55,
    maxX: 6.5,
    minZ: 0.25,
    maxZ: 3.25,
  },
];

export const MALL_SHOPS: Record<MallShopId, MallShopStallDef> = {
  florist: {
    id: 'florist',
    icon: '🌸',
    position: [-4.2, 0, -2.2],
    interactionPoint: [-4.2, -0.75],
    facingAngle: Math.PI,
    hitboxSize: [3.6, 3.1, 2.2],
    accentColor: '#2d6a4f',
  },
  tech: {
    id: 'tech',
    icon: '💻',
    position: [0.0, 0, -2.2],
    interactionPoint: [0.0, -0.75],
    facingAngle: Math.PI,
    hitboxSize: [3.6, 3.1, 2.2],
    accentColor: '#1d4ed8',
  },
  clothing: {
    id: 'clothing',
    icon: '👕',
    position: [4.2, 0, -2.2],
    interactionPoint: [4.2, -0.75],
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

export const MALL_TO_STREET_DOOR: RoomDoorDef = {
  targetRoom: 'street',
  label: 'Sokağa Çık',
  icon: '🌳',
  position: [-6.45, 0, 1.8],
  interactionPoint: [-5.5, 1.8],
  facingAngle: -Math.PI / 2,
};

export const MALL_SPAWN: Record<ProfileId, readonly [number, number]> = {
  p1: [-4.4, 1.4],
  p2: [-4.4, 2.1],
};
