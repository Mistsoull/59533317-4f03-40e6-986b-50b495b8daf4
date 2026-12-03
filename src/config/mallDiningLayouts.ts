import type { DiningVenueId } from './diningCatalog';
import { KITCHEN_BOUNDS, type Aabb2D, type RoomBounds, type RoomDoorDef, type RoomId } from './kitchenLayout';
import type { ProfileId } from './profiles';
import type { CashierAvatarId } from '../scene/entities/CashierNpc';

export interface DiningBenchSeatSlot {
  seatPos: readonly [number, number];
  facing: number;
  mealOffset: readonly [number, number, number];
}

export type DiningTableStyle =
  | 'cafe_velvet_booth'
  | 'cafe_marble_bistro'
  | 'cafe_sofa_lounge'
  | 'kfc_diner_booth'
  | 'kfc_communal_high'
  | 'kfc_brick_bistro'
  | 'mcd_modern_bistro'
  | 'mcd_family_booth'
  | 'mcd_charging_bar';

export interface DiningTableSeatDef {
  tableIndex: number;
  style: DiningTableStyle;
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
  cashierRotY: number;
  greetingTr: string;
  greetingDe: string;
  tables: readonly DiningTableSeatDef[];
  wallColor: string;
  trimColor: string;
  accentColor: string;
  floorTint: string;
}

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

/* ============================================================================
 * 1. AVM KAFE — Modern Artisan Biophilic Coffeehouse (L-Bar + Lounge + Bistro)
 * ============================================================================ */
const CAFE_OBSTACLES: readonly Aabb2D[] = [
  { id: 'cafe_espresso_bar', minX: 1.5, maxX: 4.0, minZ: -3.0, maxZ: -1.1 },
  { id: 'cafe_lounge_booth', minX: -3.2, maxX: -1.6, minZ: -2.6, maxZ: -1.4 },
  { id: 'cafe_bistro_table', minX: -2.2, maxX: -1.0, minZ: 0.35, maxZ: 1.35 },
  { id: 'cafe_sofa_table', minX: 0.7, maxX: 2.3, minZ: 0.45, maxZ: 1.55 },
];

const CAFE_TABLES: readonly DiningTableSeatDef[] = [
  {
    tableIndex: 0,
    style: 'cafe_velvet_booth',
    position: [-2.4, 0, -2.0],
    seatPoint: [-2.4, -0.95],
    seatFacing: Math.PI,
    tabletopPos: [-2.4, 0.76, -2.0],
    hitboxSize: [1.55, 1.2, 1.3],
    seats: {
      left: { seatPos: [-2.72, -1.48], facing: Math.PI, mealOffset: [-0.18, 0.76, 0] },
      right: { seatPos: [-2.08, -1.48], facing: Math.PI, mealOffset: [0.18, 0.76, 0] },
    },
  },
  {
    tableIndex: 1,
    style: 'cafe_marble_bistro',
    position: [-1.6, 0, 0.85],
    seatPoint: [-1.6, 1.85],
    seatFacing: Math.PI,
    tabletopPos: [-1.6, 0.76, 0.85],
    hitboxSize: [1.3, 1.15, 1.2],
    seats: {
      left: { seatPos: [-1.92, 1.35], facing: Math.PI, mealOffset: [-0.18, 0.76, 0] },
      right: { seatPos: [-1.28, 1.35], facing: Math.PI, mealOffset: [0.18, 0.76, 0] },
    },
  },
  {
    tableIndex: 2,
    style: 'cafe_sofa_lounge',
    position: [1.5, 0, 1.0],
    seatPoint: [1.5, 2.0],
    seatFacing: Math.PI,
    tabletopPos: [1.5, 0.62, 1.0],
    hitboxSize: [1.65, 1.15, 1.25],
    seats: {
      left: { seatPos: [1.15, 1.52], facing: Math.PI, mealOffset: [-0.22, 0.62, 0] },
      right: { seatPos: [1.85, 1.52], facing: Math.PI, mealOffset: [0.22, 0.62, 0] },
    },
  },
];

/* ============================================================================
 * 2. KFC — Modern Industrial-Chic Heritage (Concrete + Brick + Communal High Table)
 * ============================================================================ */
const KFC_OBSTACLES: readonly Aabb2D[] = [
  { id: 'kfc_order_counter', minX: -3.4, maxX: 1.6, minZ: -3.0, maxZ: -1.75 },
  { id: 'kfc_diner_booth', minX: -2.5, maxX: -1.2, minZ: 0.25, maxZ: 1.45 },
  { id: 'kfc_communal_table', minX: 0.2, maxX: 1.8, minZ: 0.25, maxZ: 1.4 },
  { id: 'kfc_brick_nook', minX: 2.75, maxX: 4.0, minZ: -1.65, maxZ: -0.35 },
];

const KFC_TABLES: readonly DiningTableSeatDef[] = [
  {
    tableIndex: 0,
    style: 'kfc_diner_booth',
    position: [-1.85, 0, 0.85],
    seatPoint: [-1.85, 1.9],
    seatFacing: Math.PI,
    tabletopPos: [-1.85, 0.78, 0.85],
    hitboxSize: [1.45, 1.2, 1.35],
    seats: {
      left: { seatPos: [-2.17, 1.38], facing: Math.PI, mealOffset: [-0.22, 0.76, 0] },
      right: { seatPos: [-1.53, 1.38], facing: Math.PI, mealOffset: [0.22, 0.76, 0] },
    },
  },
  {
    tableIndex: 1,
    style: 'kfc_communal_high',
    position: [1.0, 0, 0.82],
    seatPoint: [1.0, 1.88],
    seatFacing: Math.PI,
    tabletopPos: [1.0, 0.86, 0.82],
    hitboxSize: [1.7, 1.25, 1.25],
    seats: {
      left: { seatPos: [0.62, 1.36], facing: Math.PI, mealOffset: [-0.26, 0.86, 0] },
      right: { seatPos: [1.38, 1.36], facing: Math.PI, mealOffset: [0.26, 0.86, 0] },
    },
  },
  {
    tableIndex: 2,
    style: 'kfc_brick_bistro',
    position: [3.35, 0, -1.0],
    seatPoint: [2.25, -1.0],
    seatFacing: Math.PI / 2,
    tabletopPos: [3.35, 0.76, -1.0],
    hitboxSize: [1.2, 1.15, 1.35],
    seats: {
      left: { seatPos: [2.82, -1.32], facing: Math.PI / 2, mealOffset: [0, 0.76, -0.2] },
      right: { seatPos: [2.82, -0.68], facing: Math.PI / 2, mealOffset: [0, 0.76, 0.2] },
    },
  },
];

/* ============================================================================
 * 3. McDONALD'S — "Experience of the Future" (EOTF Kiosks + Golden Arches Wall)
 * ============================================================================ */
const MCDONALDS_OBSTACLES: readonly Aabb2D[] = [
  { id: 'mcd_pickup_counter', minX: -1.8, maxX: 3.4, minZ: -3.0, maxZ: -1.75 },
  { id: 'mcd_digital_kiosks', minX: -3.1, maxX: -1.7, minZ: -1.25, maxZ: -0.45 },
  { id: 'mcd_modern_bistro', minX: -1.35, maxX: -0.15, minZ: 0.55, maxZ: 1.55 },
  { id: 'mcd_family_booth', minX: 1.25, maxX: 2.55, minZ: 0.5, maxZ: 1.65 },
  { id: 'mcd_charging_bar', minX: 2.95, maxX: 4.0, minZ: -1.25, maxZ: 0.15 },
];

const MCDONALDS_TABLES: readonly DiningTableSeatDef[] = [
  {
    tableIndex: 0,
    style: 'mcd_modern_bistro',
    position: [-0.75, 0, 1.05],
    seatPoint: [-0.75, 2.02],
    seatFacing: Math.PI,
    tabletopPos: [-0.75, 0.76, 1.05],
    hitboxSize: [1.3, 1.15, 1.15],
    seats: {
      left: { seatPos: [-1.07, 1.55], facing: Math.PI, mealOffset: [-0.2, 0.76, 0] },
      right: { seatPos: [-0.43, 1.55], facing: Math.PI, mealOffset: [0.2, 0.76, 0] },
    },
  },
  {
    tableIndex: 1,
    style: 'mcd_family_booth',
    position: [1.9, 0, 1.08],
    seatPoint: [1.9, 2.12],
    seatFacing: Math.PI,
    tabletopPos: [1.9, 0.78, 1.08],
    hitboxSize: [1.45, 1.2, 1.35],
    seats: {
      left: { seatPos: [1.58, 1.6], facing: Math.PI, mealOffset: [-0.22, 0.76, 0] },
      right: { seatPos: [2.22, 1.6], facing: Math.PI, mealOffset: [0.22, 0.76, 0] },
    },
  },
  {
    tableIndex: 2,
    style: 'mcd_charging_bar',
    position: [3.45, 0, -0.55],
    seatPoint: [2.45, -0.55],
    seatFacing: Math.PI / 2,
    tabletopPos: [3.45, 0.88, -0.55],
    hitboxSize: [1.1, 1.2, 1.45],
    seats: {
      left: { seatPos: [2.95, -0.88], facing: Math.PI / 2, mealOffset: [0, 0.88, -0.22] },
      right: { seatPos: [2.95, -0.22], facing: Math.PI / 2, mealOffset: [0, 0.88, 0.22] },
    },
  },
];

export const MALL_DINING_INTERIORS: Record<DiningVenueId, MallDiningInteriorConfig> = {
  cafe: {
    venueId: 'cafe',
    roomId: 'mall_cafe',
    bounds: KITCHEN_BOUNDS,
    obstacles: CAFE_OBSTACLES,
    spawn: SHARED_DINING_SPAWN,
    exitDoor: SHARED_DINING_EXIT,
    counterPosition: [2.5, 0, -2.05],
    counterInteractionPoint: [0.85, -1.6],
    cashierAvatar: 'cust_bunny',
    cashierPos: [3.35, 0, -2.05],
    cashierRotY: -Math.PI / 2,
    greetingTr: 'Hoş geldin! ☕',
    greetingDe: 'Willkommen! ☕',
    tables: CAFE_TABLES,
    wallColor: '#faf3e8',
    trimColor: '#6f4e37',
    accentColor: '#3a5a40',
    floorTint: '#ebd8bf',
  },
  kfc: {
    venueId: 'kfc',
    roomId: 'mall_kfc',
    bounds: KITCHEN_BOUNDS,
    obstacles: KFC_OBSTACLES,
    spawn: SHARED_DINING_SPAWN,
    exitDoor: SHARED_DINING_EXIT,
    counterPosition: [-0.9, 0, -2.35],
    counterInteractionPoint: [-0.9, -1.25],
    cashierAvatar: 'cust_fox',
    cashierPos: [-0.9, 0, -2.75],
    cashierRotY: 0,
    greetingTr: 'KFC’ye Hoş Geldin! 🍗',
    greetingDe: 'Willkommen bei KFC! 🍗',
    tables: KFC_TABLES,
    wallColor: '#f4f4f5',
    trimColor: '#e4002b',
    accentColor: '#18181b',
    floorTint: '#e4e4e7',
  },
  mcdonalds: {
    venueId: 'mcdonalds',
    roomId: 'mall_mcdonalds',
    bounds: KITCHEN_BOUNDS,
    obstacles: MCDONALDS_OBSTACLES,
    spawn: SHARED_DINING_SPAWN,
    exitDoor: SHARED_DINING_EXIT,
    counterPosition: [0.8, 0, -2.35],
    counterInteractionPoint: [0.8, -1.25],
    cashierAvatar: 'cust_bear',
    cashierPos: [0.8, 0, -2.75],
    cashierRotY: 0,
    greetingTr: "McDonald's'a Hoş Geldin! 🍔",
    greetingDe: "Willkommen bei McDonald's! 🍔",
    tables: MCDONALDS_TABLES,
    wallColor: '#f8f5ef',
    trimColor: '#da291c',
    accentColor: '#ffc72c',
    floorTint: '#f5efe2',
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
