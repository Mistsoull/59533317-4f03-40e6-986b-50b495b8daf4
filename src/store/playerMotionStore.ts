import type { DiningVenueId } from '../config/diningCatalog';
import type { RoomId, StationId } from '../config/kitchenLayout';
import type { MallShopId } from '../config/mallCatalog';
import type { MarketStallId } from '../config/marketLayout';
import type { ProfileId } from '../config/profiles';
import type { Vec2 } from '../domain/collision2d';
import type { AnimState, BedSlot, DiningSeatState } from '../services/supabase/types';

export type PendingDestination =
  | null
  | { type: 'station'; stationId: StationId }
  | { type: 'market_stall'; stallId: MarketStallId }
  | { type: 'mall_shop'; shopId: MallShopId; facingAngle?: number }
  | { type: 'dining_counter'; venueId: DiningVenueId }
  | { type: 'dining_seat'; venueId: DiningVenueId; tableIndex: number; seatFacing: number }
  | { type: 'arcade_machine'; game: 'memory' | 'reflex' }
  | { type: 'home_bed'; slot: 'bed_left' | 'bed_right' }
  | { type: 'home_wardrobe' }
  | { type: 'service_pass' }
  | { type: 'door'; targetRoom: RoomId };

export interface LocalMotionState {
  room: RoomId;
  x: number;
  z: number;
  rotY: number;
  anim: AnimState;
  bedSlot: BedSlot;
  diningSeat: DiningSeatState | null;
  waypoints: Vec2[];
  pendingDest: PendingDestination;
  facingGoal: number | null;
  targetMarker: { x: number; z: number; id: number } | null;
  stepTimer: number;
  isInteracting: boolean;
}

export interface RemoteMotionState {
  profileId: ProfileId | null;
  sessionNonce: string | null;
  room: RoomId;
  active: boolean;
  initialized: boolean;
  x: number;
  z: number;
  rotY: number;
  targetX: number;
  targetZ: number;
  targetRotY: number;
  anim: AnimState;
  bedSlot: BedSlot;
  diningSeat: DiningSeatState | null;
  lastSeq: number;
  lastPacketAt: number;
}

let markerSeq = 0;

/**
 * Non-React mutable transient store updated at 60 FPS inside R3F useFrame.
 * Prevents frame-by-frame React state updates and keeps player movement silky-smooth.
 */
export const playerMotionStore: {
  local: LocalMotionState;
  remote: RemoteMotionState;
  resetLocal: (x: number, z: number, room?: RoomId) => void;
  setWalkTarget: (
    waypoints: Vec2[],
    marker: Vec2 | null,
    pendingDest: PendingDestination,
  ) => void;
  setLocalInteracting: (interacting: boolean, facingAngle?: number) => void;
  setLocalSleeping: (slot: BedSlot, sleepPos?: readonly [number, number, number]) => void;
  setLocalSitting: (
    seatPos: readonly [number, number] | null,
    facingAngle?: number,
    diningSeat?: DiningSeatState | null,
  ) => void;
  applyRemotePacket: (
    profileId: ProfileId,
    sessionNonce: string,
    room: RoomId,
    x: number,
    z: number,
    rotY: number,
    anim: AnimState,
    seq: number,
    bedSlot?: BedSlot,
    diningSeat?: DiningSeatState | null,
  ) => void;
  seedRemoteFromPresence: (
    profileId: ProfileId,
    room: RoomId,
    x?: number,
    z?: number,
    rotY?: number,
    anim?: AnimState,
    bedSlot?: BedSlot,
  ) => void;
  setRemoteActive: (active: boolean, profileId?: ProfileId | null, room?: RoomId) => void;
} = {
  local: {
    room: 'home',
    x: -1.45,
    z: 0.75,
    rotY: 0,
    anim: 'Idle',
    bedSlot: null,
    diningSeat: null,
    waypoints: [],
    pendingDest: null,
    facingGoal: null,
    targetMarker: null,
    stepTimer: 0,
    isInteracting: false,
  },
  remote: {
    profileId: null,
    sessionNonce: null,
    room: 'home',
    active: false,
    initialized: false,
    x: 1.45,
    z: 0.75,
    rotY: 0,
    targetX: 1.45,
    targetZ: 0.75,
    targetRotY: 0,
    anim: 'Idle',
    bedSlot: null,
    diningSeat: null,
    lastSeq: -1,
    lastPacketAt: 0,
  },

  resetLocal(x, z, room = 'home') {
    this.local.room = room;
    this.local.x = x;
    this.local.z = z;
    this.local.rotY = 0;
    this.local.anim = 'Idle';
    this.local.bedSlot = null;
    this.local.diningSeat = null;
    this.local.waypoints = [];
    this.local.pendingDest = null;
    this.local.facingGoal = null;
    this.local.targetMarker = null;
    this.local.isInteracting = false;
  },

  setWalkTarget(waypoints, marker, pendingDest) {
    this.local.bedSlot = null;
    this.local.diningSeat = null;
    if (this.local.anim === 'Sleep' || this.local.anim === 'Sit') {
      this.local.anim = 'Idle';
    }
    this.local.waypoints = waypoints;
    this.local.pendingDest = pendingDest;
    this.local.isInteracting = false;
    this.local.facingGoal = null;
    if (marker) {
      markerSeq += 1;
      this.local.targetMarker = { x: marker.x, z: marker.z, id: markerSeq };
    }
  },

  setLocalInteracting(interacting, facingAngle) {
    this.local.bedSlot = null;
    this.local.isInteracting = interacting;
    if (interacting) {
      this.local.waypoints = [];
      this.local.pendingDest = null;
      this.local.anim = 'Interact';
      if (facingAngle !== undefined) {
        this.local.facingGoal = facingAngle;
      }
    } else if (this.local.waypoints.length === 0) {
      this.local.anim = 'Idle';
    }
  },

  setLocalSleeping(slot, sleepPos) {
    if (slot && sleepPos) {
      this.local.bedSlot = slot;
      this.local.waypoints = [];
      this.local.pendingDest = null;
      this.local.isInteracting = false;
      this.local.facingGoal = 0;
      this.local.x = sleepPos[0];
      this.local.z = sleepPos[2];
      this.local.rotY = 0;
      this.local.anim = 'Sleep';
    } else {
      this.local.bedSlot = null;
      if (this.local.anim === 'Sleep') {
        this.local.anim = 'Idle';
      }
    }
  },

  setLocalSitting(seatPos, facingAngle = Math.PI, diningSeat = null) {
    if (seatPos) {
      this.local.bedSlot = null;
      this.local.diningSeat = diningSeat;
      this.local.waypoints = [];
      this.local.pendingDest = null;
      this.local.isInteracting = false;
      this.local.x = seatPos[0];
      this.local.z = seatPos[1];
      this.local.rotY = facingAngle;
      this.local.facingGoal = facingAngle;
      this.local.anim = 'Sit';
    } else {
      this.local.diningSeat = null;
      if (this.local.anim === 'Sit') {
        this.local.anim = 'Idle';
      }
    }
  },

  applyRemotePacket(
    profileId,
    sessionNonce,
    room,
    x,
    z,
    rotY,
    anim,
    seq,
    bedSlot = null,
    diningSeat = null,
  ) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) {
      return;
    }
    const safeRotY = Number.isFinite(rotY) ? rotY : 0;

    const sameSession =
      this.remote.profileId === profileId &&
      this.remote.sessionNonce === sessionNonce;

    // Only drop out-of-order packets within the same connection session
    if (sameSession && seq < this.remote.lastSeq) {
      return;
    }

    const roomChanged = this.remote.room !== room;
    this.remote.profileId = profileId;
    this.remote.sessionNonce = sessionNonce;
    this.remote.room = room;
    this.remote.active = true;
    this.remote.lastSeq = seq;
    this.remote.lastPacketAt = performance.now();
    this.remote.targetX = x;
    this.remote.targetZ = z;
    this.remote.targetRotY = safeRotY;
    this.remote.anim = anim;
    this.remote.bedSlot = bedSlot ?? null;
    this.remote.diningSeat = diningSeat ?? null;

    if (!this.remote.initialized || !sameSession || roomChanged) {
      this.remote.x = x;
      this.remote.z = z;
      this.remote.rotY = safeRotY;
      this.remote.initialized = true;
    }
  },

  seedRemoteFromPresence(profileId, room, x, z, rotY, anim, bedSlot = null) {
    this.remote.profileId = profileId;
    this.remote.active = true;
    const roomChanged = this.remote.room !== room;
    this.remote.room = room;

    if (
      (!this.remote.initialized || roomChanged) &&
      typeof x === 'number' &&
      typeof z === 'number' &&
      Number.isFinite(x) &&
      Number.isFinite(z)
    ) {
      const safeRotY = typeof rotY === 'number' && Number.isFinite(rotY) ? rotY : 0;
      this.remote.x = x;
      this.remote.z = z;
      this.remote.targetX = x;
      this.remote.targetZ = z;
      this.remote.rotY = safeRotY;
      this.remote.targetRotY = safeRotY;
      this.remote.anim = anim ?? 'Idle';
      this.remote.bedSlot = bedSlot ?? null;
      this.remote.initialized = true;
    }
  },

  setRemoteActive(active, profileId, room) {
    this.remote.active = active;
    if (profileId !== undefined) {
      this.remote.profileId = profileId;
    }
    if (room !== undefined) {
      this.remote.room = room;
    }
    if (!active) {
      this.remote.initialized = false;
      this.remote.sessionNonce = null;
      this.remote.lastSeq = -1;
      this.remote.anim = 'Idle';
      this.remote.bedSlot = null;
    }
  },
};
