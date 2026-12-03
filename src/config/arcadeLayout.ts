import { KITCHEN_BOUNDS, type Aabb2D, type RoomBounds, type RoomDoorDef } from './kitchenLayout';
import type { ProfileId } from './profiles';
import type { MallNpcRouteSpec } from '../scene/entities/MallNpcs';

export type ArcadeGameId = 'memory' | 'reflex';

export interface ArcadeMachineDef {
  id: ArcadeGameId;
  icon: string;
  labelTr: string;
  labelDe: string;
  position: readonly [number, number, number];
  interactionPoint: readonly [number, number];
  facingAngle: number;
  accentColor: string;
}

export const ARCADE_BOUNDS: RoomBounds = KITCHEN_BOUNDS;

export const ARCADE_OBSTACLES: readonly Aabb2D[] = [
  // Back wall row of Arcade Cabinets
  { id: 'arcade_back_cabinets', minX: -3.6, maxX: 3.6, minZ: -3.0, maxZ: -1.75 },
  // Right-side Token & Prize Counter (centered along right wall for clear camera visibility)
  { id: 'arcade_token_counter', minX: 2.75, maxX: 4.0, minZ: -1.15, maxZ: 0.45 },
];

export const ARCADE_MACHINES: readonly ArcadeMachineDef[] = [
  {
    id: 'memory',
    icon: '🧠',
    labelTr: 'Hafıza Eşleştirme',
    labelDe: 'Memory-Spiel',
    position: [-1.45, 0, -2.35],
    interactionPoint: [-1.45, -1.15],
    facingAngle: Math.PI,
    accentColor: '#7c3aed',
  },
  {
    id: 'reflex',
    icon: '⭐',
    labelTr: 'Yıldız Yakala',
    labelDe: 'Sterne Fangen',
    position: [1.25, 0, -2.35],
    interactionPoint: [1.25, -1.15],
    facingAngle: Math.PI,
    accentColor: '#0284c7',
  },
];

export const ARCADE_EXIT_DOOR: RoomDoorDef = {
  targetRoom: 'mall_f2',
  label: '2. Kata Dön',
  icon: '🏬',
  position: [-3.95, 0, 2.05],
  interactionPoint: [-3.05, 2.05],
  facingAngle: -Math.PI / 2,
};

export const ARCADE_SPAWN: Record<ProfileId, readonly [number, number]> = {
  p1: [-2.45, 1.9],
  p2: [-1.75, 2.25],
};

export const ARCADE_NPC_ROUTES: readonly MallNpcRouteSpec[] = [
  {
    id: 'arcade_npc_1',
    assetId: 'char_cat',
    speed: 1.05,
    waypoints: [
      [-2.8, -0.5],
      [2.1, -0.5],
      [2.1, 1.4],
      [-0.5, 1.4],
      [-0.5, -0.5],
    ],
  },
  {
    id: 'arcade_npc_2',
    assetId: 'cust_bunny',
    speed: 0.98,
    waypoints: [
      [1.8, 2.15],
      [-2.2, 2.15],
      [-2.2, 0.45],
      [1.8, 0.45],
    ],
  },
];
