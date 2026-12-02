import { KITCHEN_BOUNDS, type Aabb2D, type RoomBounds, type RoomDoorDef } from './kitchenLayout';
import type { ProfileId } from './profiles';
import type { BedSlot } from '../services/supabase/types';

export const HOME_BOUNDS: RoomBounds = KITCHEN_BOUNDS;

export interface BedSlotDef {
  slot: Exclude<BedSlot, null>;
  sleepPos: readonly [number, number, number];
  approachPoint: readonly [number, number];
  facingAngle: number;
}

export const HOME_DOUBLE_BED = {
  position: [0, 0, -1.75] as readonly [number, number, number],
  hitboxSize: [2.3, 1.15, 2.2] as readonly [number, number, number],
  obstacle: {
    id: 'home_double_bed',
    minX: -1.15,
    maxX: 1.15,
    minZ: -2.85,
    maxZ: -0.68,
  } satisfies Aabb2D,
  slots: {
    bed_left: {
      slot: 'bed_left',
      sleepPos: [-0.46, 0.44, -1.78],
      approachPoint: [-1.52, -1.65],
      facingAngle: 0,
    },
    bed_right: {
      slot: 'bed_right',
      sleepPos: [0.46, 0.44, -1.78],
      approachPoint: [1.52, -1.65],
      facingAngle: 0,
    },
  } satisfies Record<Exclude<BedSlot, null>, BedSlotDef>,
};

export const HOME_WARDROBE = {
  position: [3.05, 0, -2.5] as readonly [number, number, number],
  hitboxSize: [1.4, 2.1, 0.8] as readonly [number, number, number],
  obstacle: {
    id: 'home_wardrobe',
    minX: 2.35,
    maxX: 3.75,
    minZ: -2.92,
    maxZ: -2.14,
  } satisfies Aabb2D,
  interactionPoint: [3.05, -1.55] as readonly [number, number],
  facingAngle: Math.PI,
};

export const HOME_STATIC_OBSTACLES: readonly Aabb2D[] = [
  HOME_DOUBLE_BED.obstacle,
  HOME_WARDROBE.obstacle,
];

/** Keep bed side entries, wardrobe front, & front door clear when placing AVM furniture */
export const HOME_RESERVED_CLEAR_ZONES: readonly Aabb2D[] = [
  { id: 'bed_left_entry', minX: -1.95, maxX: -1.15, minZ: -2.25, maxZ: -1.05 },
  { id: 'bed_right_entry', minX: 1.15, maxX: 1.95, minZ: -2.25, maxZ: -1.05 },
  { id: 'wardrobe_front_clear', minX: 2.35, maxX: 3.75, minZ: -2.14, maxZ: -1.15 },
  { id: 'home_door_clear', minX: -3.95, maxX: -2.35, minZ: 1.15, maxZ: 2.85 },
];

export const HOME_TO_STREET_DOOR: RoomDoorDef = {
  targetRoom: 'street',
  label: 'Sokağa Çık',
  icon: '🌳',
  position: [-3.95, 0, 2.0],
  interactionPoint: [-3.15, 2.0],
  facingAngle: -Math.PI / 2,
};

export const HOME_SPAWN: Record<ProfileId, readonly [number, number]> = {
  p1: [-1.45, 0.75],
  p2: [1.45, 0.75],
};
