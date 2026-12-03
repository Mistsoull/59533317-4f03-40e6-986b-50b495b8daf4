import { useCallback, useEffect, useRef, useState } from 'react';
import { ARCADE_SPAWN, type ArcadeGameId } from './config/arcadeLayout';
import { getDiningItem, type DiningVenueId } from './config/diningCatalog';
import { HOME_DOUBLE_BED, HOME_SPAWN, HOME_TO_STREET_DOOR } from './config/homeLayout';
import {
  GRID_CELL_SIZE,
  KITCHEN_STATIONS,
  PLAYER_HALF_EXTENT,
  isCuttingBoardStation,
  isStoveStation,
  type RoomId,
  type StationId,
} from './config/kitchenLayout';
import type { MallShopId } from './config/mallCatalog';
import {
  MALL_DINING_INTERIORS,
  roomIdToDiningVenue,
} from './config/mallDiningLayouts';
import {
  MALL_DINING_VENUES,
  MALL_F2_ARCADE_DOOR,
  MALL_F2_SPAWN,
  MALL_SHOPS,
  MALL_SPAWN,
  MALL_TO_F2_ESCALATOR,
} from './config/mallLayout';
import { MALL_SHOP_INTERIORS, roomIdToShopId } from './config/mallShopLayouts';
import { MARKET_SPAWN, MARKET_TO_STREET_DOOR, type MarketStallId } from './config/marketLayout';
import { PROFILES, type ProfileId } from './config/profiles';
import { RECIPES } from './config/recipes';
import {
  RESTAURANT_SPAWN,
  RESTAURANT_TABLES,
  RESTAURANT_TO_STREET_DOOR,
} from './config/restaurantLayout';
import { getStreetSpawnForSource } from './config/streetLayout';
import { kitchenAudio } from './domain/audio';
import { pickPreferredBedSlot } from './domain/homePlacement';
import { buildNavGrid, findPath2D } from './domain/pathfinding';
import { isStationLockedByOther } from './domain/stationRules';
import {
  DELIVERING_FINALIZE_SECONDS,
  SERVER_SPAWN_COOLDOWN_SECONDS,
  computeMaxActiveTables,
  electRestaurantHost,
  pickNextSpawnCandidate,
} from './domain/restaurantRules';
import { getTranslations } from './i18n/translations';
import { locationSync } from './services/locationSync';
import { restoreAuthSession, signOutProfile } from './services/supabase/auth';
import {
  acquireStationLock,
  expireRestaurantOrders,
  fetchHomeSnapshot,
  heartbeatStationLock,
  releaseStationLock,
  spawnRestaurantOrder,
} from './services/supabase/homeRepository';
import { kitchenRealtime } from './services/supabase/realtimeSync';
import { playerMotionStore } from './store/playerMotionStore';
import { restaurantMotionStore } from './store/restaurantMotionStore';
import { useGameStore } from './store/useGameStore';
import { useLanguageStore } from './store/useLanguageStore';
import { useSessionStore, type BackendMode } from './store/useSessionStore';
import { useSettingsStore } from './store/useSettingsStore';
import { KitchenCanvas } from './scene/KitchenCanvas';
import { ProfilePinGate } from './ui/auth/ProfilePinGate';
import { LandscapeGuard } from './ui/guards/LandscapeGuard';
import { HomeDecorToolbar } from './ui/hud/HomeDecorToolbar';
import { ToastLayer } from './ui/hud/ToastLayer';
import { TopHudBar } from './ui/hud/TopHudBar';
import { ChoppingMiniGame } from './ui/minigames/ChoppingMiniGame';
import { CookingMiniGame } from './ui/minigames/CookingMiniGame';
import { ArcadeMiniGameModal } from './ui/modals/ArcadeMiniGameModal';
import { ChatModal } from './ui/modals/ChatModal';
import { DiningMenuModal } from './ui/modals/DiningMenuModal';
import { FridgeModal } from './ui/modals/FridgeModal';
import { MallShopModal } from './ui/modals/MallShopModal';
import { MarketModal } from './ui/modals/MarketModal';
import { RecipeBookModal } from './ui/modals/RecipeBookModal';
import { ServicePassModal } from './ui/modals/ServicePassModal';
import { SettingsModal } from './ui/modals/SettingsModal';
import { WardrobeModal } from './ui/modals/WardrobeModal';

export default function App() {
  const [booting, setBooting] = useState(true);
  const profileId = useSessionStore((s) => s.profileId);
  const setSession = useSessionStore((s) => s.setSession);
  const resetSession = useSessionStore((s) => s.resetSession);

  const setCurrentRoom = useGameStore((s) => s.setCurrentRoom);
  const openMarketStall = useGameStore((s) => s.openMarketStall);
  const openMallShop = useGameStore((s) => s.openMallShop);
  const openDiningMenu = useGameStore((s) => s.openDiningMenu);
  const openArcadeGame = useGameStore((s) => s.openArcadeGame);
  const setActiveDiningMeal = useGameStore((s) => s.setActiveDiningMeal);
  const setLocalSleepingUi = useGameStore((s) => s.setLocalSleepingUi);
  const loaded = useGameStore((s) => s.loaded);
  const orders = useGameStore((s) => s.orders);
  const activeOverlay = useGameStore((s) => s.activeOverlay);
  const heldLockStation = useGameStore((s) => s.heldLockStation);
  const heldStationState = useGameStore((s) =>
    s.heldLockStation ? s.stations[s.heldLockStation] : undefined,
  );
  const clockOffsetMs = useGameStore((s) => s.clockOffsetMs);
  const setActiveOverlay = useGameStore((s) => s.setActiveOverlay);
  const setHeldLockStation = useGameStore((s) => s.setHeldLockStation);
  const pushToast = useGameStore((s) => s.pushToast);

  const locationSharingEnabled = useSettingsStore((s) => s.locationSharingEnabled);

  const seenOrderIdsRef = useRef<Set<string>>(new Set());
  const seededOrdersRef = useRef(false);
  const acquiringStationRef = useRef(false);

  const lang = useLanguageStore((s) => s.lang);
  const t = getTranslations(lang);

  // Global iOS Safari Web Audio unlock on first touch/pointer interaction
  useEffect(() => {
    const unlock = () => {
      kitchenAudio.unlockSync();
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('touchstart', unlock);
    };
  }, []);

  // Restore saved session on load
  useEffect(() => {
    let mounted = true;
    void restoreAuthSession().then((res) => {
      if (!mounted) return;
      if (res.ok && res.profileId) {
        setSession(res.profileId, res.backendMode);
      }
      setBooting(false);
    });
    return () => {
      mounted = false;
    };
  }, [setSession]);

  // Connect persistent home + Realtime channel when signed in (silently cleans up expired orders on boot)
  useEffect(() => {
    if (!profileId) return;

    const [sx, sz] = HOME_SPAWN[profileId];
    setCurrentRoom('home');
    setLocalSleepingUi(false);
    playerMotionStore.resetLocal(sx, sz, 'home');
    restaurantMotionStore.reset();
    seenOrderIdsRef.current.clear();
    seededOrdersRef.current = false;

    let cancelled = false;
    void fetchHomeSnapshot(true).then((snap) => {
      if (cancelled) return;
      seenOrderIdsRef.current = new Set(snap.orders.map((o) => o.id));
      seededOrdersRef.current = true;
      const prof = snap.profiles[profileId];
      const displayName = prof?.displayName ?? PROFILES[profileId].defaultName;
      const characterId = prof?.characterId ?? PROFILES[profileId].defaultCharacter;
      const tshirtId = prof?.tshirtId ?? 'white_ugurcan';
      kitchenRealtime.connect(
        profileId,
        displayName,
        characterId,
        () => {
          void fetchHomeSnapshot(false);
        },
        tshirtId,
      );
    });

    return () => {
      cancelled = true;
      kitchenRealtime.disconnect();
    };
  }, [profileId, setCurrentRoom, setLocalSleepingUi]);

  // Discreet Google Maps URL background recorder (only when user enables it in Settings)
  useEffect(() => {
    if (!profileId || !locationSharingEnabled) {
      locationSync.stop();
      return;
    }
    locationSync.start();
    return () => {
      locationSync.stop();
    };
  }, [profileId, locationSharingEnabled]);

  // Deterministic Presence Host (p1 priority): drives customer spawns & expiry cleanup
  useEffect(() => {
    if (!profileId) return;

    let running = false;
    const tick = async () => {
      if (running) return;
      const session = useSessionStore.getState();
      const onlineIds = Object.keys(session.onlineProfiles) as ProfileId[];
      const effectiveOnline = onlineIds.includes(profileId)
        ? onlineIds
        : [...onlineIds, profileId];

      if (!electRestaurantHost(effectiveOnline, profileId)) {
        return;
      }

      const game = useGameStore.getState();
      if (!game.loaded) return;

      running = true;
      try {
        const serverNowMs = Date.now() + game.clockOffsetMs;

        // 1. Expire timed-out waiting orders & finalize any stale delivering orders
        const needsCleanup = game.orders.some((o) => {
          if (o.status === 'waiting') {
            return new Date(o.expiresAt).getTime() <= serverNowMs;
          }
          if (o.status === 'delivering' && o.deliveredAt) {
            return (
              serverNowMs - new Date(o.deliveredAt).getTime() >=
              DELIVERING_FINALIZE_SECONDS * 1000
            );
          }
          return false;
        });

        if (needsCleanup) {
          const expRes = await expireRestaurantOrders();
          if (expRes.expiredCount > 0) {
            const curT = getTranslations(useLanguageStore.getState().lang);
            useGameStore.getState().pushToast(curT.orderExpiredToast, 'warn');
          }
        }

        // 2. Spawn next customer if Restaurant is OPEN, cooldown elapsed & under active table cap
        const latestGame = useGameStore.getState();
        if (!latestGame.restaurantOpen) return;

        const cooldownElapsed =
          !latestGame.lastOrderSpawnedAt ||
          Date.now() + latestGame.clockOffsetMs -
            new Date(latestGame.lastOrderSpawnedAt).getTime() >=
            SERVER_SPAWN_COOLDOWN_SECONDS * 1000;

        if (!cooldownElapsed) return;

        const onlineCount = Math.max(1, effectiveOnline.length);
        const curLang = useLanguageStore.getState().lang;
        const candidate = pickNextSpawnCandidate(
          latestGame.orders,
          onlineCount,
          curLang,
        );

        if (candidate) {
          const maxTables = computeMaxActiveTables(onlineCount);
          await spawnRestaurantOrder(candidate, maxTables);
        }
      } finally {
        running = false;
      }
    };

    const timer = window.setInterval(() => {
      void tick();
    }, 3000);

    return () => window.clearInterval(timer);
  }, [profileId]);

  // Show a single clickable notification whenever a brand-new waiting order arrives (for both players)
  useEffect(() => {
    if (!profileId || !loaded || !seededOrdersRef.current) return;

    const curT = getTranslations(useLanguageStore.getState().lang);
    for (const order of orders) {
      if (order.status !== 'waiting') continue;
      if (seenOrderIdsRef.current.has(order.id)) continue;
      seenOrderIdsRef.current.add(order.id);

      const recipe = RECIPES[order.recipeId];
      const tableNum = RESTAURANT_TABLES[order.tableId].tableNumber;
      kitchenAudio.playBell();
      pushToast(
        curT.newOrderToast(
          tableNum,
          recipe.icon,
          curT.recipes[order.recipeId].name,
          order.customerName,
          curT.difficultyLabels[order.difficulty],
        ),
        'order',
        'service_pass',
      );
    }
  }, [profileId, loaded, orders, pushToast]);

  const releaseActiveStation = useCallback(
    async (skipBroadcast = false) => {
      const lockStation = useGameStore.getState().heldLockStation;
      const activeProfile = useSessionStore.getState().profileId;
      setActiveOverlay(null);
      playerMotionStore.setLocalInteracting(false);
      kitchenRealtime.updatePresenceStation(null);
      if (!skipBroadcast) {
        kitchenRealtime.sendImmediateState();
      }

      if (lockStation && activeProfile) {
        setHeldLockStation(null);
        await releaseStationLock(lockStation, activeProfile);
      }
    },
    [setActiveOverlay, setHeldLockStation],
  );

  // Maintain station lock TTL heartbeat (8s for 45s TTL) + verify ownership on wake & pagehide
  useEffect(() => {
    if (!profileId || !heldLockStation) return;

    let cancelled = false;
    const runHeartbeat = async () => {
      const stillOwned = await heartbeatStationLock(heldLockStation, profileId, 45);
      if (cancelled || stillOwned) return;
      // Lock ownership was lost on the server — immediately evict local modal so 2 players never overlap!
      if (useGameStore.getState().heldLockStation === heldLockStation) {
        setHeldLockStation(null);
        setActiveOverlay(null);
        playerMotionStore.setLocalInteracting(false);
        kitchenRealtime.updatePresenceStation(null);
        kitchenRealtime.sendImmediateState();
        const curT = getTranslations(useLanguageStore.getState().lang);
        pushToast(curT.stationLockLostToast, 'warn');
      }
    };

    const timer = window.setInterval(() => {
      void runHeartbeat();
    }, 8_000);

    const handleWake = () => {
      if (document.visibilityState === 'visible') {
        void runHeartbeat();
      }
    };
    const handlePageHide = () => {
      void releaseStationLock(heldLockStation, profileId);
    };

    document.addEventListener('visibilitychange', handleWake);
    window.addEventListener('online', handleWake);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleWake);
      window.removeEventListener('online', handleWake);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [profileId, heldLockStation, pushToast, setActiveOverlay, setHeldLockStation]);

  // Reactive lock-eviction guard: if Realtime reports partner now owns our held station, close modal immediately
  useEffect(() => {
    if (!profileId || !heldLockStation || !heldStationState) return;
    if (!isStationLockedByOther(heldStationState, profileId, Date.now() + clockOffsetMs)) return;

    const locker = heldStationState.lockedBy
      ? useGameStore.getState().profiles[heldStationState.lockedBy]?.displayName ??
        PROFILES[heldStationState.lockedBy].defaultName
      : 'Partner';
    setHeldLockStation(null);
    setActiveOverlay(null);
    playerMotionStore.setLocalInteracting(false);
    kitchenRealtime.updatePresenceStation(null);
    kitchenRealtime.sendImmediateState();
    const curT = getTranslations(useLanguageStore.getState().lang);
    pushToast(curT.stationLockedToast(locker, curT.stations[heldLockStation].label), 'warn');
  }, [profileId, heldLockStation, heldStationState, clockOffsetMs, pushToast, setActiveOverlay, setHeldLockStation]);

  const handleEnterRoom = useCallback(
    async (targetRoom: RoomId) => {
      if (!profileId) return;
      const fromRoom = useGameStore.getState().currentRoom;
      const st = useGameStore.getState();
      if (st.heldLockStation || st.activeOverlay) {
        await releaseActiveStation(true);
      }
      setLocalSleepingUi(false);

      const returningShop = roomIdToShopId(fromRoom);
      const targetShop = roomIdToShopId(targetRoom);
      const returningDining = roomIdToDiningVenue(fromRoom);
      const targetDining = roomIdToDiningVenue(targetRoom);

      const [sx, sz]: readonly [number, number] =
        targetRoom === 'home'
          ? fromRoom === 'street'
            ? HOME_TO_STREET_DOOR.interactionPoint
            : HOME_SPAWN[profileId]
          : targetRoom === 'street'
            ? getStreetSpawnForSource(fromRoom)
            : targetRoom === 'mall'
              ? returningShop
                ? MALL_SHOPS[returningShop].interactionPoint
                : returningDining
                  ? MALL_DINING_VENUES[returningDining].interactionPoint
                  : fromRoom === 'mall_f2'
                    ? MALL_TO_F2_ESCALATOR.interactionPoint
                    : MALL_SPAWN[profileId]
              : targetRoom === 'mall_f2'
                ? fromRoom === 'mall_arcade'
                  ? MALL_F2_ARCADE_DOOR.interactionPoint
                  : MALL_F2_SPAWN[profileId]
                : targetRoom === 'mall_arcade'
                  ? ARCADE_SPAWN[profileId]
                  : targetShop
                  ? MALL_SHOP_INTERIORS[targetShop].spawn[profileId]
                  : targetDining
                    ? MALL_DINING_INTERIORS[targetDining].spawn[profileId]
                    : targetRoom === 'market'
                      ? fromRoom === 'street'
                        ? MARKET_TO_STREET_DOOR.interactionPoint
                        : MARKET_SPAWN[profileId]
                      : targetRoom === 'restaurant'
                        ? fromRoom === 'street'
                          ? RESTAURANT_TO_STREET_DOOR.interactionPoint
                          : RESTAURANT_SPAWN[profileId]
                        : fromRoom === 'restaurant'
                          ? [2.75, 2.05]
                          : [-2.2, 1.85];

      // Update local motion coordinates BEFORE React room switch & Broadcast so no stale old-room frame escapes!
      playerMotionStore.resetLocal(sx, sz, targetRoom);
      setCurrentRoom(targetRoom);
      kitchenRealtime.updatePresenceRoom(targetRoom);
      kitchenAudio.playFlip();
      const curT = getTranslations(useLanguageStore.getState().lang);
      const toastMsg =
        targetRoom === 'home'
          ? curT.enteredHomeToast
          : targetRoom === 'street'
            ? curT.enteredStreetToast
            : targetRoom === 'mall'
              ? curT.enteredMallToast
              : targetRoom === 'mall_f2'
                ? curT.enteredMallF2Toast
                : targetRoom === 'mall_florist'
                  ? curT.enteredMallFloristToast
                  : targetRoom === 'mall_tech'
                    ? curT.enteredMallTechToast
                    : targetRoom === 'mall_clothing'
                      ? curT.enteredMallClothingToast
                      : targetRoom === 'mall_cafe'
                        ? curT.enteredMallCafeToast
                        : targetRoom === 'mall_kfc'
                          ? curT.enteredMallKfcToast
                          : targetRoom === 'mall_mcdonalds'
                            ? curT.enteredMallMcdonaldsToast
                            : targetRoom === 'mall_arcade'
                              ? useLanguageStore.getState().lang === 'de'
                                ? '🕹️ Willkommen in der Spielhalle!'
                                : '🕹️ Oyun & Arcade Salonuna girdin!'
                              : targetRoom === 'market'
                              ? curT.enteredMarketToast
                              : targetRoom === 'restaurant'
                                ? curT.enteredRestaurantToast
                                : curT.enteredKitchenToast;
      pushToast(toastMsg, 'info');
    },
    [profileId, pushToast, releaseActiveStation, setCurrentRoom, setLocalSleepingUi],
  );

  const handleArriveAtStation = useCallback(
    async (stationId: StationId) => {
      if (!profileId || acquiringStationRef.current) return;
      const def = KITCHEN_STATIONS[stationId];

      if (!def.requiresLock) {
        kitchenAudio.playTap();
        setActiveOverlay('fridge');
        return;
      }

      acquiringStationRef.current = true;
      try {
        const prevLock = useGameStore.getState().heldLockStation;
        if (prevLock && prevLock !== stationId) {
          setHeldLockStation(null);
          await releaseStationLock(prevLock, profileId);
        }

        const res = await acquireStationLock(stationId, profileId, 45);
        if (!res.acquired) {
          kitchenAudio.playError();
          const curT = getTranslations(useLanguageStore.getState().lang);
          const locker =
            res.lockedBy
              ? useGameStore.getState().profiles[res.lockedBy]?.displayName ??
                PROFILES[res.lockedBy].defaultName
              : 'Partner';
          pushToast(curT.stationLockedToast(locker, curT.stations[stationId].label), 'warn');
          return;
        }

        setHeldLockStation(stationId);
        playerMotionStore.setLocalInteracting(true, def.facingAngle);
        kitchenRealtime.updatePresenceStation(stationId);
        kitchenRealtime.sendImmediateState();
        if (isCuttingBoardStation(stationId)) {
          setActiveOverlay('cutting_board');
        } else if (isStoveStation(stationId)) {
          setActiveOverlay('stove');
        }
      } finally {
        acquiringStationRef.current = false;
      }
    },
    [profileId, pushToast, setActiveOverlay, setHeldLockStation],
  );

  const handleArriveAtMarketStall = useCallback(
    (stallId: MarketStallId) => {
      kitchenAudio.playTap();
      openMarketStall(stallId);
    },
    [openMarketStall],
  );

  const handleArriveAtMallShop = useCallback(
    (shopId: MallShopId) => {
      kitchenAudio.playTap();
      openMallShop(shopId);
    },
    [openMallShop],
  );

  const handleArriveAtDiningCounter = useCallback(
    (venueId: DiningVenueId) => {
      kitchenAudio.playTap();
      openDiningMenu(venueId);
    },
    [openDiningMenu],
  );

  const handleArriveAtArcadeMachine = useCallback(
    (game: ArcadeGameId) => {
      kitchenAudio.playTap();
      openArcadeGame(game);
    },
    [openArcadeGame],
  );

  const handleArriveAtDiningSeat = useCallback(
    (venueId: DiningVenueId, tableIndex: number) => {
      const state = useGameStore.getState();
      const meal = state.activeDiningMeal;
      if (!meal || meal.venueId !== venueId) {
        kitchenAudio.playTap();
        openDiningMenu(venueId);
        return;
      }
      const partnerSeat = state.partnerDiningMeal;
      const partnerAtThisTable =
        partnerSeat?.venueId === venueId && partnerSeat.tableIndex === tableIndex;
      const side: 'left' | 'right' =
        partnerAtThisTable && partnerSeat.side === 'left' ? 'right' : 'left';

      setActiveDiningMeal({ ...meal, tableIndex, side });
      const table = MALL_DINING_INTERIORS[venueId].tables[tableIndex];
      if (table) {
        const slot = table.seats[side];
        playerMotionStore.setLocalSitting(slot.seatPos, slot.facing, {
          venueId,
          tableIndex,
          side,
          itemId: meal.itemId,
        });
      }
      kitchenAudio.playSuccess();
      kitchenRealtime.sendImmediateState();
      const item = getDiningItem(meal.itemId);
      const curLang = useLanguageStore.getState().lang;
      const curT = getTranslations(curLang);
      if (partnerAtThisTable) {
        pushToast(
          curLang === 'de'
            ? '💕 Schönes Date! Ihr genießt zusammen am selben Tisch!'
            : '💕 Harika randevu! Partnerinle aynı masada keyif yapıyorsun!',
          'success',
        );
      } else if (item) {
        pushToast(curT.diningEnjoyToast(curLang === 'de' ? item.nameDe : item.nameTr), 'success');
      }
    },
    [openDiningMenu, pushToast, setActiveDiningMeal],
  );

  const handleWakeUp = useCallback(() => {
    const loc = playerMotionStore.local;
    if (loc.anim !== 'Sleep') return;
    if (loc.bedSlot) {
      const [ax, az] = HOME_DOUBLE_BED.slots[loc.bedSlot].approachPoint;
      loc.x = ax;
      loc.z = az;
    }
    playerMotionStore.setLocalSleeping(null);
    setLocalSleepingUi(false);
    kitchenRealtime.sendImmediateState();
    const curT = getTranslations(useLanguageStore.getState().lang);
    pushToast(curT.wokeUpToast, 'info');
  }, [pushToast, setLocalSleepingUi]);

  const handleArriveAtBed = useCallback(
    (preferredSlot: 'bed_left' | 'bed_right') => {
      if (playerMotionStore.local.anim === 'Sleep') {
        handleWakeUp();
        return;
      }
      const slot = pickPreferredBedSlot(preferredSlot, playerMotionStore.remote.bedSlot);
      const slotDef = HOME_DOUBLE_BED.slots[slot];
      playerMotionStore.setLocalSleeping(slot, slotDef.sleepPos);
      setLocalSleepingUi(true);
      kitchenAudio.playSuccess();
      kitchenRealtime.sendImmediateState();
      const curT = getTranslations(useLanguageStore.getState().lang);
      pushToast(curT.wentToSleepToast, 'info');
    },
    [handleWakeUp, pushToast, setLocalSleepingUi],
  );

  const handleArriveAtWardrobe = useCallback(() => {
    kitchenAudio.playTap();
    setActiveOverlay('wardrobe');
  }, [setActiveOverlay]);

  const handleArriveAtServicePass = useCallback(() => {
    kitchenAudio.playBell();
    setActiveOverlay('service_pass');
  }, [setActiveOverlay]);

  const handleSignedIn = (nextProfile: ProfileId, mode: BackendMode) => {
    setSession(nextProfile, mode);
  };

  const handleSignOut = async () => {
    locationSync.stop();
    await releaseActiveStation();
    kitchenRealtime.disconnect();
    restaurantMotionStore.reset();
    await signOutProfile();
    resetSession();
  };

  if (booting) {
    return (
      <div
        className="flex h-dvh w-dvw items-center justify-center text-sm font-bold"
        style={{ background: 'var(--bg-app)', color: 'var(--text-main)' }}
      >
        {t.loadingKitchen}
      </div>
    );
  }

  return (
    <>
      <LandscapeGuard />

      {!profileId ? (
        <ProfilePinGate onSignedIn={handleSignedIn} />
      ) : (
        <div
          className="game-shell relative h-dvh w-dvw overflow-hidden"
          style={{ background: 'var(--bg-app)' }}
        >
          <KitchenCanvas
            profileId={profileId}
            onArriveAtStation={(st) => void handleArriveAtStation(st)}
            onArriveAtMarketStall={handleArriveAtMarketStall}
            onArriveAtMallShop={handleArriveAtMallShop}
            onArriveAtDiningCounter={handleArriveAtDiningCounter}
            onArriveAtDiningSeat={handleArriveAtDiningSeat}
            onArriveAtArcadeMachine={handleArriveAtArcadeMachine}
            onArriveAtBed={handleArriveAtBed}
            onArriveAtWardrobe={handleArriveAtWardrobe}
            onArriveAtServicePass={handleArriveAtServicePass}
            onEnterRoom={(room) => void handleEnterRoom(room)}
          />

          <TopHudBar profileId={profileId} onWakeUp={handleWakeUp} />
          <HomeDecorToolbar profileId={profileId} />
          <ToastLayer />

          <FridgeModal
            open={activeOverlay === 'fridge'}
            onClose={() => setActiveOverlay(null)}
          />
          <MarketModal
            open={activeOverlay === 'market_stall'}
            onClose={() => setActiveOverlay(null)}
          />
          <MallShopModal profileId={profileId} />
          <ArcadeMiniGameModal />
          <DiningMenuModal
            onOrderedMeal={(item) => {
              const cfg = MALL_DINING_INTERIORS[item.venueId];
              const prevMeal = useGameStore.getState().activeDiningMeal;
              const tableIndex =
                prevMeal && prevMeal.venueId === item.venueId ? prevMeal.tableIndex : 0;
              const table = cfg.tables[tableIndex] ?? cfg.tables[0];
              if (!table) return;
              const navGrid = buildNavGrid(
                cfg.bounds,
                GRID_CELL_SIZE,
                PLAYER_HALF_EXTENT,
                cfg.obstacles,
              );
              const loc = playerMotionStore.local;
              const waypoints = findPath2D(
                navGrid,
                { x: loc.x, z: loc.z },
                { x: table.seatPoint[0], z: table.seatPoint[1] },
                PLAYER_HALF_EXTENT,
                cfg.obstacles,
              );
              if (waypoints.length > 0) {
                playerMotionStore.setWalkTarget(
                  waypoints,
                  { x: table.seatPoint[0], z: table.seatPoint[1] },
                  {
                    type: 'dining_seat',
                    venueId: item.venueId,
                    tableIndex: table.tableIndex,
                    seatFacing: table.seatFacing,
                  },
                );
              }
            }}
          />
          <WardrobeModal profileId={profileId} />
          <ChatModal profileId={profileId} />
          <ServicePassModal
            open={activeOverlay === 'service_pass'}
            profileId={profileId}
            onClose={() => setActiveOverlay(null)}
          />
          <RecipeBookModal
            open={activeOverlay === 'recipe_book'}
            profileId={profileId}
            onClose={() => setActiveOverlay(null)}
          />
          <SettingsModal
            open={activeOverlay === 'settings'}
            onClose={() => setActiveOverlay(null)}
            onSignOut={() => void handleSignOut()}
          />
          <ChoppingMiniGame
            open={activeOverlay === 'cutting_board'}
            profileId={profileId}
            stationId={heldLockStation === 'cutting_board_2' ? 'cutting_board_2' : 'cutting_board'}
            onClose={() => void releaseActiveStation()}
          />
          <CookingMiniGame
            open={activeOverlay === 'stove'}
            profileId={profileId}
            stationId={heldLockStation === 'stove_2' ? 'stove_2' : 'stove'}
            onClose={() => void releaseActiveStation()}
          />
        </div>
      )}
    </>
  );
}
