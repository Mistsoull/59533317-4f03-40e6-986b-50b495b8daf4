import { KITCHEN_BOUNDS, type Aabb2D, type RoomBounds, type RoomDoorDef, type RoomId } from './kitchenLayout';
import type { MallShopId } from './mallCatalog';
import type { ProfileId } from './profiles';

export interface MallShopDisplayDef {
  id: string;
  shopId: MallShopId;
  catalogItemId?: string;
  icon: string;
  labelTr: string;
  labelDe: string;
  position: readonly [number, number, number];
  interactionPoint: readonly [number, number];
  facingAngle: number;
  hitboxSize: readonly [number, number, number];
}

export interface MallShopInteriorConfig {
  shopId: MallShopId;
  roomId: 'mall_florist' | 'mall_tech' | 'mall_clothing';
  bounds: RoomBounds;
  obstacles: readonly Aabb2D[];
  spawn: Record<ProfileId, readonly [number, number]>;
  exitDoor: RoomDoorDef;
  displays: readonly MallShopDisplayDef[];
  checkoutCounter: MallShopDisplayDef;
  wallColor: string;
  trimColor: string;
  accentColor: string;
  floorTint: string;
  useTileFloor: boolean;
}

const SHARED_SHOP_OBSTACLES: readonly Aabb2D[] = [
  // Back wall product showcase row
  {
    id: 'shop_back_displays',
    minX: -3.85,
    maxX: 3.85,
    minZ: -3.0,
    maxZ: -1.75,
  },
  // Center feature table / island
  {
    id: 'shop_center_showcase',
    minX: -0.95,
    maxX: 0.95,
    minZ: 0.45,
    maxZ: 1.45,
  },
  // Right-side checkout & wrapping counter
  {
    id: 'shop_checkout_counter',
    minX: 2.85,
    maxX: 4.0,
    minZ: -0.35,
    maxZ: 1.95,
  },
];

const SHARED_SHOP_EXIT_DOOR: RoomDoorDef = {
  targetRoom: 'mall',
  label: "AVM'ye Dön",
  icon: '🏬',
  position: [-3.95, 0, 2.05],
  interactionPoint: [-3.05, 2.05],
  facingAngle: -Math.PI / 2,
};

const SHARED_SHOP_SPAWN: Record<ProfileId, readonly [number, number]> = {
  p1: [-2.45, 1.9],
  p2: [-1.85, 2.2],
};

export const MALL_SHOP_INTERIORS: Record<MallShopId, MallShopInteriorConfig> = {
  florist: {
    shopId: 'florist',
    roomId: 'mall_florist',
    bounds: KITCHEN_BOUNDS,
    obstacles: SHARED_SHOP_OBSTACLES,
    spawn: SHARED_SHOP_SPAWN,
    exitDoor: SHARED_SHOP_EXIT_DOOR,
    wallColor: '#f3faf4',
    trimColor: '#2d6a4f',
    accentColor: '#52b788',
    floorTint: '#f7f1e6',
    useTileFloor: true,
    displays: [
      {
        id: 'disp_monstera',
        shopId: 'florist',
        catalogItemId: 'item_monstera',
        icon: '🪴',
        labelTr: 'Monstera & Saksılar',
        labelDe: 'Monstera & Pflanzen',
        position: [-2.35, 0, -2.35],
        interactionPoint: [-2.35, -1.25],
        facingAngle: Math.PI,
        hitboxSize: [1.5, 1.85, 1.0],
      },
      {
        id: 'disp_ficus',
        shopId: 'florist',
        catalogItemId: 'item_ficus_tree',
        icon: '🌳',
        labelTr: 'Salon Zeytin Ağacı',
        labelDe: 'Wohnzimmer-Olivenbaum',
        position: [0.0, 0, -2.35],
        interactionPoint: [0.0, -1.25],
        facingAngle: Math.PI,
        hitboxSize: [1.5, 2.05, 1.0],
      },
      {
        id: 'disp_orchid',
        shopId: 'florist',
        catalogItemId: 'item_orchid',
        icon: '🌺',
        labelTr: 'Beyaz Orkide',
        labelDe: 'Weiße Orchidee',
        position: [2.25, 0, -2.35],
        interactionPoint: [2.25, -1.25],
        facingAngle: Math.PI,
        hitboxSize: [1.5, 1.65, 1.0],
      },
      {
        id: 'disp_rose_vase',
        shopId: 'florist',
        catalogItemId: 'item_rose_vase',
        icon: '🌹',
        labelTr: 'Gül Buketleri & Vazo',
        labelDe: 'Rosensträuße & Vasen',
        position: [0.0, 0, 0.95],
        interactionPoint: [0.0, 1.95],
        facingAngle: Math.PI,
        hitboxSize: [1.75, 1.45, 1.05],
      },
    ],
    checkoutCounter: {
      id: 'checkout_florist',
      shopId: 'florist',
      icon: '💐',
      labelTr: 'Çiçekçi Kasası',
      labelDe: 'Blumenladen-Kasse',
      position: [3.42, 0, 0.8],
      interactionPoint: [2.35, 0.8],
      facingAngle: Math.PI / 2,
      hitboxSize: [1.1, 1.45, 2.1],
    },
  },
  tech: {
    shopId: 'tech',
    roomId: 'mall_tech',
    bounds: KITCHEN_BOUNDS,
    obstacles: SHARED_SHOP_OBSTACLES,
    spawn: SHARED_SHOP_SPAWN,
    exitDoor: SHARED_SHOP_EXIT_DOOR,
    wallColor: '#eff5fd',
    trimColor: '#1d4ed8',
    accentColor: '#3b82f6',
    floorTint: '#f4eee6',
    useTileFloor: false,
    displays: [
      {
        id: 'disp_smart_tv',
        shopId: 'tech',
        catalogItemId: 'item_smart_tv',
        icon: '📺',
        labelTr: '55" Smart TV',
        labelDe: '55" Smart-TV',
        position: [-2.2, 0, -2.35],
        interactionPoint: [-2.2, -1.25],
        facingAngle: Math.PI,
        hitboxSize: [1.8, 1.65, 1.0],
      },
      {
        id: 'disp_gaming_pc',
        shopId: 'tech',
        catalogItemId: 'item_gaming_pc',
        icon: '🖥️',
        labelTr: 'Bilgisayar Masası',
        labelDe: 'PC-Arbeitsplatz',
        position: [0.25, 0, -2.35],
        interactionPoint: [0.25, -1.25],
        facingAngle: Math.PI,
        hitboxSize: [1.6, 1.65, 1.0],
      },
      {
        id: 'disp_floor_lamp',
        shopId: 'tech',
        catalogItemId: 'item_floor_lamp',
        icon: '🛋️',
        labelTr: 'Köşe Lambader',
        labelDe: 'Bogen-Stehlampe',
        position: [2.55, 0, -2.35],
        interactionPoint: [2.55, -1.25],
        facingAngle: Math.PI,
        hitboxSize: [1.2, 2.0, 1.0],
      },
      {
        id: 'disp_record_player',
        shopId: 'tech',
        catalogItemId: 'item_record_player',
        icon: '📻',
        labelTr: 'Retro Pikap & Ses',
        labelDe: 'Plattenspieler & Hi-Fi',
        position: [0.0, 0, 0.95],
        interactionPoint: [0.0, 1.95],
        facingAngle: Math.PI,
        hitboxSize: [1.65, 1.45, 1.05],
      },
    ],
    checkoutCounter: {
      id: 'checkout_tech',
      shopId: 'tech',
      icon: '💻',
      labelTr: 'Tech Zone Kasası',
      labelDe: 'Tech-Zone-Kasse',
      position: [3.42, 0, 0.8],
      interactionPoint: [2.35, 0.8],
      facingAngle: Math.PI / 2,
      hitboxSize: [1.1, 1.45, 2.1],
    },
  },
  clothing: {
    shopId: 'clothing',
    roomId: 'mall_clothing',
    bounds: KITCHEN_BOUNDS,
    obstacles: SHARED_SHOP_OBSTACLES,
    spawn: SHARED_SHOP_SPAWN,
    exitDoor: SHARED_SHOP_EXIT_DOOR,
    wallColor: '#fdf2f6',
    trimColor: '#be185d',
    accentColor: '#ec4899',
    floorTint: '#f7e5d2',
    useTileFloor: false,
    displays: [
      {
        id: 'disp_clothes_rack',
        shopId: 'clothing',
        catalogItemId: 'item_clothes_rack',
        icon: '👗',
        labelTr: 'Elbise Askılığı',
        labelDe: 'Kleiderständer',
        position: [-2.25, 0, -2.35],
        interactionPoint: [-2.25, -1.25],
        facingAngle: Math.PI,
        hitboxSize: [1.5, 1.75, 1.0],
      },
      {
        id: 'disp_dresser',
        shopId: 'clothing',
        catalogItemId: 'item_dresser',
        icon: '🗄️',
        labelTr: 'Ahşap Şifonyer',
        labelDe: 'Holz-Kommode',
        position: [0.1, 0, -2.35],
        interactionPoint: [0.1, -1.25],
        facingAngle: Math.PI,
        hitboxSize: [1.45, 1.5, 1.0],
      },
      {
        id: 'disp_full_mirror',
        shopId: 'clothing',
        catalogItemId: 'item_full_mirror',
        icon: '🪞',
        labelTr: 'Tam Boy Ayna',
        labelDe: 'Standspiegel',
        position: [2.35, 0, -2.35],
        interactionPoint: [2.35, -1.25],
        facingAngle: Math.PI,
        hitboxSize: [1.2, 1.9, 1.0],
      },
      {
        id: 'disp_tshirts',
        shopId: 'clothing',
        icon: '👕',
        labelTr: '3D Tişört Koleksiyonu',
        labelDe: '3D-Shirt-Kollektion',
        position: [0.0, 0, 0.95],
        interactionPoint: [0.0, 1.95],
        facingAngle: Math.PI,
        hitboxSize: [1.75, 1.5, 1.05],
      },
    ],
    checkoutCounter: {
      id: 'checkout_clothing',
      shopId: 'clothing',
      icon: '🛍️',
      labelTr: 'Butik Kasası',
      labelDe: 'Boutique-Kasse',
      position: [3.42, 0, 0.8],
      interactionPoint: [2.35, 0.8],
      facingAngle: Math.PI / 2,
      hitboxSize: [1.1, 1.45, 2.1],
    },
  },
};

export function shopIdToRoomId(shopId: MallShopId): 'mall_florist' | 'mall_tech' | 'mall_clothing' {
  return MALL_SHOP_INTERIORS[shopId].roomId;
}

export function roomIdToShopId(roomId: RoomId): MallShopId | null {
  switch (roomId) {
    case 'mall_florist':
      return 'florist';
    case 'mall_tech':
      return 'tech';
    case 'mall_clothing':
      return 'clothing';
    default:
      return null;
  }
}
