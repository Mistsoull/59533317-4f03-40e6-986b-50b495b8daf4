import type { DiningVenueId } from './diningCatalog';
import { KITCHEN_BOUNDS, type Aabb2D, type RoomBounds, type RoomDoorDef, type RoomId } from './kitchenLayout';
import type { ProfileId } from './profiles';
import type { CashierAvatarId } from '../scene/entities/CashierNpc';

export interface DiningBenchSeatSlot {
  seatPos: readonly [number, number];
  facing: number;
  mealOffset: readonly [number, number, number];
}

export interface DiningTableSeatDef {
  tableIndex: number;
  position: readonly [number, number, number];
  seatPoint: readonly [number, number];
  seatFacing: number;
  tabletopPos: readonly [number, number, number];
  hitboxSize: readonly [number, number, number];
  seats: {
    left: DiningBenchSeatSlot;
    right: DiningBenchSeatSlot;
  };
}

export interface MallDiningInteriorConfig {
  venueId: DiningVenueId;
  roomId: 'mall_cafe' | 'mall_kfc' | 'mall_mcdonalds';
  bounds: RoomBounds;
  obstacles: readonly Aabb2D[];
  spawn: Record<ProfileId, readonly [number, number]>;
  exitDoor: RoomDoorDef;
  counterPosition: readonly [number, number, number];
  counterInteractionPoint: readonly [number, number];
  cashierAvatar: CashierAvatarId;
  cashierPos: readonly [number, number, number];
  greetingTr: string;
  greetingDe: string;
  tables: readonly DiningTableSeatDef[];
  wallColor: string;
  trimColor: string;
  accentColor: string;
  floorTint: string;
}

const SHARED_DINING_OBSTACLES: readonly Aabb2D[] = [
  // Back ordering counter
  { id: 'dining_back_counter', minX: -3.6, maxX: 3.6, minZ: -3.0, maxZ: -1.75 },
  // 3 Dining tables / booths along middle-right floor
  { id: 'dining_table_0', minX: -2.45, maxX: -1.15, minZ: 0.25, maxZ: 1.45 },
  { id: 'dining_table_1', minX: -0.05, maxX: 1.25, minZ: 0.25, maxZ: 1.45 },
  { id: 'dining_table_2', minX: 2.35, maxX: 3.65, minZ: 0.25, maxZ: 1.45 },
];

const SHARED_DINING_EXIT: RoomDoorDef = {
  targetRoom: 'mall',
  label: "AVM'ye Dön",
  icon: '🏬',
  position: [-3.95, 0, 2.05],
  interactionPoint: [-3.05, 2.05],
  facingAngle: -Math.PI / 2,
};

const SHARED_DINING_SPAWN: Record<ProfileId, readonly [number, number]> = {
  p1: [-2.8, 1.95],
  p2: [-2.1, 2.3],
};

const SHARED_TABLES: readonly DiningTableSeatDef[] = [
  {
    tableIndex: 0,
    position: [-1.8, 0, 0.85],
    seatPoint: [-1.8, 1.8],
    seatFacing: Math.PI,
    tabletopPos: [-1.8, 0.78, 0.85],
    hitboxSize: [1.45, 1.2, 1.35],
    seats: {
      left: { seatPos: [-2.12, 1.38], facing: Math.PI, mealOffset: [-0.22, 0.76, 0] },
      right: { seatPos: [-1.48, 1.38], facing: Math.PI, mealOffset: [0.22, 0.76, 0] },
    },
  },
  {
    tableIndex: 1,
    position: [0.6, 0, 0.85],
    seatPoint: [0.6, 1.8],
    seatFacing: Math.PI,
    tabletopPos: [0.6, 0.78, 0.85],
    hitboxSize: [1.45, 1.2, 1.35],
    seats: {
      left: { seatPos: [0.28, 1.38], facing: Math.PI, mealOffset: [-0.22, 0.76, 0] },
      right: { seatPos: [0.92, 1.38], facing: Math.PI, mealOffset: [0.22, 0.76, 0] },
    },
  },
  {
    tableIndex: 2,
    position: [3.0, 0, 0.85],
    seatPoint: [3.0, 1.8],
    seatFacing: Math.PI,
    tabletopPos: [3.0, 0.78, 0.85],
    hitboxSize: [1.45, 1.2, 1.35],
    seats: {
      left: { seatPos: [2.68, 1.38], facing: Math.PI, mealOffset: [-0.22, 0.76, 0] },
      right: { seatPos: [3.32, 1.38], facing: Math.PI, mealOffset: [0.22, 0.76, 0] },
    },
  },
];

export const MALL_DINING_INTERIORS: Record<DiningVenueId, MallDiningInteriorConfig> = {
  cafe: {
    venueId: 'cafe',
    roomId: 'mall_cafe',
    bounds: KITCHEN_BOUNDS,
    obstacles: SHARED_DINING_OBSTACLES,
    spawn: SHARED_DINING_SPAWN,
    exitDoor: SHARED_DINING_EXIT,
    counterPosition: [0, 0, -2.35],
    counterInteractionPoint: [0, -1.25],
    cashierAvatar: 'cust_bunny',
    cashierPos: [0, 0, -2.78],
    greetingTr: 'Hoş geldin! ☕',
    greetingDe: 'Willkommen! ☕',
    tables: SHARED_TABLES,
    wallColor: '#fff7ed',
    trimColor: '#78350f',
    accentColor: '#d97706',
    floorTint: '#f5e6d3',
  },
  kfc: {
    venueId: 'kfc',
    roomId: 'mall_kfc',
    bounds: KITCHEN_BOUNDS,
    obstacles: SHARED_DINING_OBSTACLES,
    spawn: SHARED_DINING_SPAWN,
    exitDoor: SHARED_DINING_EXIT,
    counterPosition: [0, 0, -2.35],
    counterInteractionPoint: [0, -1.25],
    cashierAvatar: 'cust_fox',
    cashierPos: [0, 0, -2.78],
    greetingTr: 'KFC’ye Hoş Geldin! 🍗',
    greetingDe: 'Willkommen bei KFC! 🍗',
    tables: SHARED_TABLES,
    wallColor: '#fff5f5',
    trimColor: '#e4002b',
    accentColor: '#e4002b',
    floorTint: '#f8fafc',
  },
  mcdonalds: {
    venueId: 'mcdonalds',
    roomId: 'mall_mcdonalds',
    bounds: KITCHEN_BOUNDS,
    obstacles: SHARED_DINING_OBSTACLES,
    spawn: SHARED_DINING_SPAWN,
    exitDoor: SHARED_DINING_EXIT,
    counterPosition: [0, 0, -2.35],
    counterInteractionPoint: [0, -1.25],
    cashierAvatar: 'cust_bear',
    cashierPos: [0, 0, -2.78],
    greetingTr: "McDonald's'a Hoş Geldin! 🍔",
    greetingDe: "Willkommen bei McDonald's! 🍔",
    tables: SHARED_TABLES,
    wallColor: '#fffbeb',
    trimColor: '#da291c',
    accentColor: '#ffc72c',
    floorTint: '#fef9c3',
  },
};

export function diningVenueToRoomId(
  venueId: DiningVenueId,
): 'mall_cafe' | 'mall_kfc' | 'mall_mcdonalds' {
  return MALL_DINING_INTERIORS[venueId].roomId;
}

export function roomIdToDiningVenue(roomId: RoomId): DiningVenueId | null {
  switch (roomId) {
    case 'mall_cafe':
      return 'cafe';
    case 'mall_kfc':
      return 'kfc';
    case 'mall_mcdonalds':
      return 'mcdonalds';
    default:
      return null;
  }
}
