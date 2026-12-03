import { create } from 'zustand';
import { PROFILES, type ProfileId } from '../config/profiles';
import type { RecipeId } from '../config/recipes';
import type { RoomId, StationId } from '../config/kitchenLayout';
import type { DiningVenueId } from '../config/diningCatalog';
import type { MallShopId } from '../config/mallCatalog';
import type { MarketStallId } from '../config/marketLayout';
import { appendChatToastBounded, dedupeChatMessages } from '../domain/chatRules';
import type { RotationDeg } from '../domain/homePlacement';
import type {
  ChatMessageRow,
  DiningSeatState,
  HomePlacementRow,
  HomeSnapshot,
  ProfileRow,
  RecipeProgressRow,
  RestaurantOrderRow,
  StationStateRow,
} from '../services/supabase/types';

export type ActiveOverlay =
  | null
  | 'fridge'
  | 'market_stall'
  | 'mall_shop'
  | 'dining_menu'
  | 'arcade_game'
  | 'wardrobe'
  | 'chat'
  | 'recipe_book'
  | 'cutting_board'
  | 'stove'
  | 'service_pass'
  | 'settings';

export interface ToastItem {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'warn' | 'order' | 'chat';
  actionOverlay?: ActiveOverlay;
}

let toastIdCounter = 0;

function createInitialSnapshot(): HomeSnapshot {
  return {
    coins: 120,
    restaurantOpen: false,
    servedOrdersCount: 0,
    serviceStreak: 0,
    lastOrderSpawnedAt: null,
    profiles: {
      p1: {
        id: 'p1',
        displayName: PROFILES.p1.defaultName,
        avatarColor: PROFILES.p1.avatarColor,
        characterId: PROFILES.p1.defaultCharacter,
        tshirtId: 'white_ugurcan',
      },
      p2: {
        id: 'p2',
        displayName: PROFILES.p2.defaultName,
        avatarColor: PROFILES.p2.avatarColor,
        characterId: PROFILES.p2.defaultCharacter,
        tshirtId: 'white_ugurcan',
      },
    },
    inventory: {
      domates: 2,
      biber: 2,
      yumurta: 3,
      mantar: 1,
      makarna: 1,
      krema: 1,
      cilek: 1,
      un: 1,
      sut: 1,
    },
    stations: {
      fridge: {
        id: 'fridge',
        status: 'idle',
        activeRecipeId: null,
        stationPayload: {},
        lockedBy: null,
        lockExpiresAt: null,
      },
      cutting_board: {
        id: 'cutting_board',
        status: 'idle',
        activeRecipeId: null,
        stationPayload: {},
        lockedBy: null,
        lockExpiresAt: null,
      },
      cutting_board_2: {
        id: 'cutting_board_2',
        status: 'idle',
        activeRecipeId: null,
        stationPayload: {},
        lockedBy: null,
        lockExpiresAt: null,
      },
      stove: {
        id: 'stove',
        status: 'idle',
        activeRecipeId: null,
        stationPayload: {},
        lockedBy: null,
        lockExpiresAt: null,
      },
      stove_2: {
        id: 'stove_2',
        status: 'idle',
        activeRecipeId: null,
        stationPayload: {},
        lockedBy: null,
        lockExpiresAt: null,
      },
    },
    recipes: {
      menemen: {
        recipeId: 'menemen',
        inGameCookCount: 0,
        irlCookedCount: 0,
        irlConfirmedP1: false,
        irlConfirmedP2: false,
        irlLastCookedAt: null,
        irlNote: null,
      },
      mantarli_makarna: {
        recipeId: 'mantarli_makarna',
        inGameCookCount: 0,
        irlCookedCount: 0,
        irlConfirmedP1: false,
        irlConfirmedP2: false,
        irlLastCookedAt: null,
        irlNote: null,
      },
      pankek: {
        recipeId: 'pankek',
        inGameCookCount: 0,
        irlCookedCount: 0,
        irlConfirmedP1: false,
        irlConfirmedP2: false,
        irlLastCookedAt: null,
        irlNote: null,
      },
    },
    orders: [],
    chatMessages: [],
    ownedItems: {},
    placements: [],
  };
}

interface GameState {
  loaded: boolean;
  currentRoom: RoomId;
  activeMarketStall: MarketStallId | 'all';
  activeMallShop: MallShopId;
  activeDiningVenue: DiningVenueId;
  activeDiningMeal: {
    venueId: DiningVenueId;
    itemId: string;
    tableIndex: number;
    side?: 'left' | 'right';
  } | null;
  partnerDiningMeal: DiningSeatState | null;
  activeArcadeGame: 'memory' | 'reflex';
  coins: number;
  restaurantOpen: boolean;
  servedOrdersCount: number;
  serviceStreak: number;
  lastOrderSpawnedAt: string | null;
  clockOffsetMs: number;
  profiles: Record<ProfileId, ProfileRow>;
  inventory: Record<string, number>;
  stations: Record<StationId, StationStateRow>;
  recipes: Record<RecipeId, RecipeProgressRow>;
  orders: RestaurantOrderRow[];
  chatMessages: ChatMessageRow[];
  unreadChatCount: number;
  ownedItems: Record<string, number>;
  placements: HomePlacementRow[];
  decorMode: boolean;
  selectedDecorItemId: string | null;
  selectedPlacementId: string | null;
  decorRotation: RotationDeg;
  decorPreviewPos: { x: number; z: number } | null;
  isLocalSleeping: boolean;
  activeOverlay: ActiveOverlay;
  heldLockStation: StationId | null;
  toasts: ToastItem[];
  setCurrentRoom: (room: RoomId) => void;
  setLocalSleepingUi: (sleeping: boolean) => void;
  openMarketStall: (stall: MarketStallId | 'all') => void;
  openMallShop: (shop: MallShopId) => void;
  openDiningMenu: (venue: DiningVenueId) => void;
  setActiveDiningMeal: (
    meal: { venueId: DiningVenueId; itemId: string; tableIndex: number; side?: 'left' | 'right' } | null,
  ) => void;
  setPartnerDiningMeal: (meal: DiningSeatState | null) => void;
  openArcadeGame: (game: 'memory' | 'reflex') => void;
  applySnapshot: (snapshot: HomeSnapshot) => void;
  setCoins: (coins: number) => void;
  patchRestaurantMeta: (patch: {
    restaurantOpen?: boolean;
    servedOrdersCount?: number;
    serviceStreak?: number;
    lastOrderSpawnedAt?: string | null;
  }) => void;
  setClockOffsetMs: (offsetMs: number) => void;
  patchProfile: (profile: ProfileRow) => void;
  patchInventoryItem: (itemId: string, quantity: number) => void;
  patchStation: (station: StationStateRow) => void;
  patchRecipe: (recipe: RecipeProgressRow) => void;
  upsertOrder: (order: RestaurantOrderRow) => void;
  setOrders: (orders: RestaurantOrderRow[]) => void;
  addChatMessage: (msg: ChatMessageRow, myProfileId?: ProfileId | null) => boolean;
  markChatRead: () => void;
  patchOwnedItem: (itemId: string, quantity: number) => void;
  upsertPlacement: (placement: HomePlacementRow) => void;
  removePlacement: (placementId: string) => void;
  setDecorMode: (enabled: boolean) => void;
  setSelectedDecorItemId: (itemId: string | null) => void;
  setSelectedPlacementId: (placementId: string | null) => void;
  setDecorRotation: (rot: RotationDeg) => void;
  setDecorPreviewPos: (pos: { x: number; z: number } | null) => void;
  setActiveOverlay: (overlay: ActiveOverlay) => void;
  setHeldLockStation: (station: StationId | null) => void;
  pushToast: (
    message: string,
    tone?: ToastItem['tone'],
    actionOverlay?: ActiveOverlay,
  ) => void;
  dismissToast: (id: number) => void;
}

const initial = createInitialSnapshot();

export const useGameStore = create<GameState>((set) => ({
  loaded: false,
  currentRoom: 'home',
  activeMarketStall: 'all',
  activeMallShop: 'florist',
  activeDiningVenue: 'cafe',
  activeDiningMeal: null,
  partnerDiningMeal: null,
  activeArcadeGame: 'memory',
  ...initial,
  clockOffsetMs: 0,
  unreadChatCount: 0,
  decorMode: false,
  selectedDecorItemId: null,
  selectedPlacementId: null,
  decorRotation: 0,
  decorPreviewPos: null,
  isLocalSleeping: false,
  activeOverlay: null,
  heldLockStation: null,
  toasts: [],

  setCurrentRoom: (currentRoom) =>
    set((state) => ({
      currentRoom,
      activeDiningMeal:
        currentRoom === 'mall_cafe' ||
        currentRoom === 'mall_kfc' ||
        currentRoom === 'mall_mcdonalds'
          ? state.activeDiningMeal
          : null,
      ...(currentRoom !== 'home'
        ? {
            isLocalSleeping: false,
            ...(state.decorMode
              ? {
                  decorMode: false,
                  selectedDecorItemId: null,
                  selectedPlacementId: null,
                  decorPreviewPos: null,
                }
              : {}),
          }
        : {}),
    })),

  setLocalSleepingUi: (isLocalSleeping) => set({ isLocalSleeping }),

  openMarketStall: (stall) =>
    set({
      activeMarketStall: stall,
      activeOverlay: 'market_stall',
    }),

  openMallShop: (shop) =>
    set({
      activeMallShop: shop,
      activeOverlay: 'mall_shop',
    }),

  openDiningMenu: (venue) =>
    set({
      activeDiningVenue: venue,
      activeOverlay: 'dining_menu',
    }),

  setActiveDiningMeal: (activeDiningMeal) => set({ activeDiningMeal }),

  setPartnerDiningMeal: (partnerDiningMeal) => set({ partnerDiningMeal }),

  openArcadeGame: (game) =>
    set({
      activeArcadeGame: game,
      activeOverlay: 'arcade_game',
    }),

  applySnapshot: (snapshot) =>
    set({
      loaded: true,
      coins: snapshot.coins,
      restaurantOpen: snapshot.restaurantOpen,
      servedOrdersCount: snapshot.servedOrdersCount,
      serviceStreak: snapshot.serviceStreak,
      lastOrderSpawnedAt: snapshot.lastOrderSpawnedAt,
      profiles: snapshot.profiles,
      inventory: snapshot.inventory,
      stations: snapshot.stations,
      recipes: snapshot.recipes,
      orders: snapshot.orders,
      chatMessages: snapshot.chatMessages,
      ownedItems: snapshot.ownedItems,
      placements: snapshot.placements,
    }),

  setCoins: (coins) => set({ coins }),

  patchRestaurantMeta: (patch) =>
    set((state) => ({
      restaurantOpen: patch.restaurantOpen ?? state.restaurantOpen,
      servedOrdersCount: patch.servedOrdersCount ?? state.servedOrdersCount,
      serviceStreak: patch.serviceStreak ?? state.serviceStreak,
      lastOrderSpawnedAt:
        patch.lastOrderSpawnedAt !== undefined
          ? patch.lastOrderSpawnedAt
          : state.lastOrderSpawnedAt,
    })),

  setClockOffsetMs: (clockOffsetMs) => set({ clockOffsetMs }),

  patchProfile: (profile) =>
    set((state) => ({
      profiles: { ...state.profiles, [profile.id]: profile },
    })),

  patchInventoryItem: (itemId, quantity) =>
    set((state) => ({
      inventory: { ...state.inventory, [itemId]: Math.max(0, quantity) },
    })),

  patchStation: (station) =>
    set((state) => ({
      stations: { ...state.stations, [station.id]: station },
    })),

  patchRecipe: (recipe) =>
    set((state) => ({
      recipes: { ...state.recipes, [recipe.recipeId]: recipe },
    })),

  upsertOrder: (order) =>
    set((state) => {
      if (order.status === 'served' || order.status === 'expired') {
        if (!state.orders.some((o) => o.id === order.id)) return state;
        return { orders: state.orders.filter((o) => o.id !== order.id) };
      }
      const withoutDupes = state.orders.filter(
        (o) => o.id !== order.id && o.tableId !== order.tableId,
      );
      const next = [...withoutDupes, order].sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      );
      return { orders: next };
    }),

  setOrders: (orders) =>
    set(() => {
      const byTable = new Map<string, RestaurantOrderRow>();
      for (const o of orders) {
        if (o.status !== 'waiting' && o.status !== 'delivering') continue;
        byTable.set(o.tableId, o);
      }
      const deduped = Array.from(byTable.values()).sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      );
      return { orders: deduped };
    }),

  addChatMessage: (msg, myProfileId = null) => {
    let inserted = false;
    set((state) => {
      const res = dedupeChatMessages(state.chatMessages, msg);
      if (!res.inserted) return state;
      inserted = true;
      const shouldIncrementUnread =
        state.activeOverlay !== 'chat' &&
        myProfileId !== null &&
        msg.senderId !== myProfileId;
      return {
        chatMessages: res.messages,
        unreadChatCount: shouldIncrementUnread
          ? state.unreadChatCount + 1
          : state.unreadChatCount,
      };
    });
    return inserted;
  },

  markChatRead: () => set({ unreadChatCount: 0 }),

  patchOwnedItem: (itemId, quantity) =>
    set((state) => ({
      ownedItems: { ...state.ownedItems, [itemId]: Math.max(0, quantity) },
    })),

  upsertPlacement: (placement) =>
    set((state) => {
      const filtered = state.placements.filter((p) => p.id !== placement.id);
      return { placements: [...filtered, placement] };
    }),

  removePlacement: (placementId) =>
    set((state) => ({
      placements: state.placements.filter((p) => p.id !== placementId),
      selectedPlacementId:
        state.selectedPlacementId === placementId ? null : state.selectedPlacementId,
    })),

  setDecorMode: (decorMode) =>
    set({
      decorMode,
      selectedDecorItemId: null,
      selectedPlacementId: null,
      decorPreviewPos: null,
    }),

  setSelectedDecorItemId: (selectedDecorItemId) =>
    set({
      selectedDecorItemId,
      selectedPlacementId: null,
      decorPreviewPos: null,
    }),

  setSelectedPlacementId: (selectedPlacementId) =>
    set({
      selectedPlacementId,
      selectedDecorItemId: null,
    }),

  setDecorRotation: (decorRotation) => set({ decorRotation }),

  setDecorPreviewPos: (decorPreviewPos) => set({ decorPreviewPos }),

  setActiveOverlay: (activeOverlay) =>
    set((state) => ({
      activeOverlay,
      unreadChatCount: activeOverlay === 'chat' ? 0 : state.unreadChatCount,
    })),

  setHeldLockStation: (heldLockStation) => set({ heldLockStation }),

  pushToast: (message, tone = 'info', actionOverlay) => {
    toastIdCounter += 1;
    const id = toastIdCounter;
    set((state) => ({
      toasts: appendChatToastBounded(state.toasts, { id, message, tone, actionOverlay }),
    }));
    const durationMs = tone === 'chat' ? 6000 : tone === 'order' ? 5200 : 3200;
    window.setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id),
      }));
    }, durationMs);
  },

  dismissToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
}));
