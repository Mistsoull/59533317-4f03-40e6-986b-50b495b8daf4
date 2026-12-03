import type { DiningVenueId } from '../../config/diningCatalog';
import type { CharacterId } from '../../config/characters';
import type { ProfileId } from '../../config/profiles';
import type { RecipeDifficulty, RecipeId } from '../../config/recipes';
import type { RoomId, StationId } from '../../config/kitchenLayout';
import type { CustomerAvatarId, TableId } from '../../config/restaurantLayout';
import type { TshirtId } from '../../config/tshirts';
import type { RotationDeg } from '../../domain/homePlacement';
import type { OrderStatus } from '../../domain/restaurantRules';

export type AnimState = 'Idle' | 'Walk' | 'Interact' | 'Sleep' | 'Sit';
export type BedSlot = 'bed_left' | 'bed_right' | null;

export interface DiningSeatState {
  venueId: DiningVenueId;
  tableIndex: number;
  side: 'left' | 'right';
  itemId: string | null;
}

export interface ProfileRow {
  id: ProfileId;
  displayName: string;
  avatarColor: string;
  characterId: CharacterId;
  tshirtId: TshirtId;
}

export interface StationStateRow {
  id: StationId;
  status: 'idle' | 'in_use' | 'ready';
  activeRecipeId: RecipeId | null;
  stationPayload: Record<string, unknown>;
  lockedBy: ProfileId | null;
  lockExpiresAt: string | null;
}

export interface RecipeProgressRow {
  recipeId: RecipeId;
  inGameCookCount: number;
  irlCookedCount: number;
  irlConfirmedP1: boolean;
  irlConfirmedP2: boolean;
  irlLastCookedAt: string | null;
  irlNote: string | null;
}

export interface RestaurantOrderRow {
  id: string;
  tableId: TableId;
  recipeId: RecipeId;
  difficulty: RecipeDifficulty;
  customerName: string;
  customerAvatar: CustomerAvatarId;
  status: OrderStatus;
  createdAt: string;
  expiresAt: string;
  deliveredAt: string | null;
  servedBy: ProfileId | null;
  rewardCoins: number;
  tipCoins: number;
}

export interface ChatMessageRow {
  id: string;
  senderId: ProfileId;
  senderName: string;
  senderCharacter: CharacterId;
  body: string;
  createdAt: string;
}

export interface HomePlacementRow {
  id: string;
  itemId: string;
  gridX: number;
  gridZ: number;
  rotationDeg: RotationDeg;
  placedBy: ProfileId | null;
}

export interface HomeSnapshot {
  coins: number;
  restaurantOpen: boolean;
  servedOrdersCount: number;
  serviceStreak: number;
  lastOrderSpawnedAt: string | null;
  profiles: Record<ProfileId, ProfileRow>;
  inventory: Record<string, number>;
  stations: Record<StationId, StationStateRow>;
  recipes: Record<RecipeId, RecipeProgressRow>;
  orders: RestaurantOrderRow[];
  chatMessages: ChatMessageRow[];
  ownedItems: Record<string, number>;
  placements: HomePlacementRow[];
}

export interface BroadcastPlayerPayload {
  profileId: ProfileId;
  sessionNonce: string;
  room: RoomId;
  x: number;
  z: number;
  rotY: number;
  anim: AnimState;
  bedSlot?: BedSlot;
  diningSeat?: DiningSeatState | null;
  seq: number;
  ts: number;
}

export interface PresencePayload {
  profileId: ProfileId;
  displayName: string;
  characterId: CharacterId;
  tshirtId?: TshirtId;
  room: RoomId;
  onlineAt: string;
  activeStationId: StationId | null;
  bedSlot?: BedSlot;
  /** Ephemeral initial snapshot so late joiners immediately see stationary partners (never stored in DB) */
  x?: number;
  z?: number;
  rotY?: number;
  anim?: AnimState;
}
