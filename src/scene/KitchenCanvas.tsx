import { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import {
  HOME_BOUNDS,
  HOME_DOUBLE_BED,
  HOME_STATIC_OBSTACLES,
  HOME_TO_STREET_DOOR,
  HOME_WARDROBE,
} from '../config/homeLayout';
import {
  GRID_CELL_SIZE,
  KITCHEN_BOUNDS,
  KITCHEN_OBSTACLES,
  KITCHEN_SERVICE_PASS,
  KITCHEN_STATIONS,
  KITCHEN_TO_RESTAURANT_DOOR,
  PLAYER_HALF_EXTENT,
  type RoomId,
  type StationId,
} from '../config/kitchenLayout';
import {
  ARCADE_BOUNDS,
  ARCADE_EXIT_DOOR,
  ARCADE_OBSTACLES,
  type ArcadeGameId,
} from '../config/arcadeLayout';
import type { DiningVenueId } from '../config/diningCatalog';
import {
  diningVenueToRoomId,
  MALL_DINING_INTERIORS,
  roomIdToDiningVenue,
  type DiningTableSeatDef,
} from '../config/mallDiningLayouts';
import type { MallShopId } from '../config/mallCatalog';
import {
  MALL_BOUNDS,
  MALL_DINING_VENUE_LIST,
  MALL_DINING_VENUES,
  MALL_F2_ARCADE_DOOR,
  MALL_F2_BOUNDS,
  MALL_F2_OBSTACLES,
  MALL_F2_TO_F1_ESCALATOR,
  MALL_OBSTACLES,
  MALL_SHOP_LIST,
  MALL_SHOPS,
  MALL_TO_F2_ESCALATOR,
  MALL_TO_STREET_DOOR,
} from '../config/mallLayout';
import {
  MALL_SHOP_INTERIORS,
  roomIdToShopId,
  shopIdToRoomId,
} from '../config/mallShopLayouts';
import {
  MARKET_BOUNDS,
  MARKET_OBSTACLES,
  MARKET_STALLS,
  MARKET_STALL_LIST,
  MARKET_TO_STREET_DOOR,
  type MarketStallId,
} from '../config/marketLayout';
import type { ProfileId } from '../config/profiles';
import {
  RESTAURANT_BOUNDS,
  RESTAURANT_OBSTACLES,
  RESTAURANT_SERVICE_PASS,
  RESTAURANT_TABLE_LIST,
  RESTAURANT_TO_KITCHEN_DOOR,
  RESTAURANT_TO_STREET_DOOR,
} from '../config/restaurantLayout';
import {
  STREET_BOUNDS,
  STREET_OBSTACLES,
} from '../config/streetLayout';
import { getAtmospherePalette, resolveTimeSlot } from '../domain/atmosphere';
import { kitchenAudio } from '../domain/audio';
import {
  buildHomeNavObstacles,
  pickPreferredBedSlot,
} from '../domain/homePlacement';
import { buildNavGrid, findPath2D } from '../domain/pathfinding';
import { isStationLockedByOther } from '../domain/stationRules';
import { getTranslations } from '../i18n/translations';
import { playerMotionStore, type PendingDestination } from '../store/playerMotionStore';
import { useGameStore } from '../store/useGameStore';
import { useLanguageStore } from '../store/useLanguageStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { useThemeStore } from '../store/useThemeStore';
import { HomeRoom } from './HomeRoom';
import { IsometricCamera } from './IsometricCamera';
import { KitchenRoom } from './KitchenRoom';
import { MallArcadeInteriorRoom } from './MallArcadeInteriorRoom';
import { MallDiningInteriorRoom } from './MallDiningInteriorRoom';
import { MallFloor2Room } from './MallFloor2Room';
import { MallRoom } from './MallRoom';
import { MallShopInteriorRoom } from './MallShopInteriorRoom';
import { MarketRoom } from './MarketRoom';
import { RestaurantRoom } from './RestaurantRoom';
import { RoomDoor } from './RoomDoor';
import { StreetRoom } from './StreetRoom';
import { TargetMarker } from './TargetMarker';
import { ModelSlot } from './assets/ModelSlot';
import {
  CuttingBoardPlaceholder,
  FridgePlaceholder,
  StovePlaceholder,
} from './assets/placeholders/StationPlaceholders';
import { LocalPlayer } from './entities/LocalPlayer';
import { MallFloor1Npcs, MallFloor2Npcs } from './entities/MallNpcs';
import { RemotePlayer } from './entities/RemotePlayer';
import { RestaurantGuests } from './entities/RestaurantGuests';
import { StreetNpcs } from './entities/StreetNpcs';
import { WaiterNpc } from './entities/WaiterNpc';
import { MallDiningVenueInteractable } from './stations/MallDiningVenueInteractable';
import { MallShopInteractable } from './stations/MallShopInteractable';
import { MarketStallInteractable } from './stations/MarketStallInteractable';
import { RestaurantTableInteractable } from './stations/RestaurantTableInteractable';
import { ServicePassInteractable } from './stations/ServicePassInteractable';
import { StationInteractable } from './stations/StationInteractable';

interface KitchenCanvasProps {
  profileId: ProfileId;
  onArriveAtStation: (stationId: StationId) => void;
  onArriveAtMarketStall: (stallId: MarketStallId) => void;
  onArriveAtMallShop: (shopId: MallShopId) => void;
  onArriveAtDiningCounter: (venueId: DiningVenueId) => void;
  onArriveAtDiningSeat: (venueId: DiningVenueId, tableIndex: number) => void;
  onArriveAtArcadeMachine: (game: ArcadeGameId) => void;
  onArriveAtBed: (slot: 'bed_left' | 'bed_right') => void;
  onArriveAtWardrobe: () => void;
  onArriveAtServicePass: () => void;
  onEnterRoom: (targetRoom: RoomId) => void;
}

export function KitchenCanvas({
  profileId,
  onArriveAtStation,
  onArriveAtMarketStall,
  onArriveAtMallShop,
  onArriveAtDiningCounter,
  onArriveAtDiningSeat,
  onArriveAtArcadeMachine,
  onArriveAtBed,
  onArriveAtWardrobe,
  onArriveAtServicePass,
  onEnterRoom,
}: KitchenCanvasProps) {
  const currentRoom = useGameStore((s) => s.currentRoom);
  const activeOverlay = useGameStore((s) => s.activeOverlay);
  const placements = useGameStore((s) => s.placements);
  const stoveStatus = useGameStore((s) => s.stations.stove.status);
  const stoveLocked = useGameStore((s) => Boolean(s.stations.stove.lockedBy));
  const stove2Status = useGameStore((s) => s.stations.stove_2.status);
  const stove2Locked = useGameStore((s) => Boolean(s.stations.stove_2.lockedBy));
  const pushToast = useGameStore((s) => s.pushToast);
  const theme = useThemeStore((s) => s.theme);
  const atmosphereMode = useSettingsStore((s) => s.atmosphereMode);
  const lang = useLanguageStore((s) => s.lang);
  const t = getTranslations(lang);

  const homeObstacles = useMemo(
    () => buildHomeNavObstacles(HOME_STATIC_OBSTACLES, placements),
    [placements],
  );

  const homeNavGrid = useMemo(
    () =>
      buildNavGrid(
        HOME_BOUNDS,
        GRID_CELL_SIZE,
        PLAYER_HALF_EXTENT,
        homeObstacles,
      ),
    [homeObstacles],
  );

  const streetNavGrid = useMemo(
    () =>
      buildNavGrid(
        STREET_BOUNDS,
        GRID_CELL_SIZE,
        PLAYER_HALF_EXTENT,
        STREET_OBSTACLES,
      ),
    [],
  );

  const mallNavGrid = useMemo(
    () =>
      buildNavGrid(
        MALL_BOUNDS,
        0.5,
        PLAYER_HALF_EXTENT,
        MALL_OBSTACLES,
      ),
    [],
  );

  const mallF2NavGrid = useMemo(
    () =>
      buildNavGrid(
        MALL_F2_BOUNDS,
        0.5,
        PLAYER_HALF_EXTENT,
        MALL_F2_OBSTACLES,
      ),
    [],
  );

  const mallFloristNavGrid = useMemo(
    () =>
      buildNavGrid(
        MALL_SHOP_INTERIORS.florist.bounds,
        GRID_CELL_SIZE,
        PLAYER_HALF_EXTENT,
        MALL_SHOP_INTERIORS.florist.obstacles,
      ),
    [],
  );

  const mallTechNavGrid = useMemo(
    () =>
      buildNavGrid(
        MALL_SHOP_INTERIORS.tech.bounds,
        GRID_CELL_SIZE,
        PLAYER_HALF_EXTENT,
        MALL_SHOP_INTERIORS.tech.obstacles,
      ),
    [],
  );

  const mallClothingNavGrid = useMemo(
    () =>
      buildNavGrid(
        MALL_SHOP_INTERIORS.clothing.bounds,
        GRID_CELL_SIZE,
        PLAYER_HALF_EXTENT,
        MALL_SHOP_INTERIORS.clothing.obstacles,
      ),
    [],
  );

  const mallCafeNavGrid = useMemo(
    () =>
      buildNavGrid(
        MALL_DINING_INTERIORS.cafe.bounds,
        GRID_CELL_SIZE,
        PLAYER_HALF_EXTENT,
        MALL_DINING_INTERIORS.cafe.obstacles,
      ),
    [],
  );

  const mallKfcNavGrid = useMemo(
    () =>
      buildNavGrid(
        MALL_DINING_INTERIORS.kfc.bounds,
        GRID_CELL_SIZE,
        PLAYER_HALF_EXTENT,
        MALL_DINING_INTERIORS.kfc.obstacles,
      ),
    [],
  );

  const mallMcdonaldsNavGrid = useMemo(
    () =>
      buildNavGrid(
        MALL_DINING_INTERIORS.mcdonalds.bounds,
        GRID_CELL_SIZE,
        PLAYER_HALF_EXTENT,
        MALL_DINING_INTERIORS.mcdonalds.obstacles,
      ),
    [],
  );

  const mallArcadeNavGrid = useMemo(
    () =>
      buildNavGrid(
        ARCADE_BOUNDS,
        GRID_CELL_SIZE,
        PLAYER_HALF_EXTENT,
        ARCADE_OBSTACLES,
      ),
    [],
  );

  const kitchenNavGrid = useMemo(
    () =>
      buildNavGrid(
        KITCHEN_BOUNDS,
        GRID_CELL_SIZE,
        PLAYER_HALF_EXTENT,
        KITCHEN_OBSTACLES,
      ),
    [],
  );

  const marketNavGrid = useMemo(
    () =>
      buildNavGrid(
        MARKET_BOUNDS,
        GRID_CELL_SIZE,
        PLAYER_HALF_EXTENT,
        MARKET_OBSTACLES,
      ),
    [],
  );

  const restaurantNavGrid = useMemo(
    () =>
      buildNavGrid(
        RESTAURANT_BOUNDS,
        GRID_CELL_SIZE,
        PLAYER_HALF_EXTENT,
        RESTAURANT_OBSTACLES,
      ),
    [],
  );

  const activeShopId = roomIdToShopId(currentRoom);
  const activeDiningId = roomIdToDiningVenue(currentRoom);

  const activeNavGrid =
    currentRoom === 'home'
      ? homeNavGrid
      : currentRoom === 'street'
        ? streetNavGrid
        : currentRoom === 'mall'
          ? mallNavGrid
          : currentRoom === 'mall_f2'
            ? mallF2NavGrid
            : currentRoom === 'mall_florist'
              ? mallFloristNavGrid
              : currentRoom === 'mall_tech'
                ? mallTechNavGrid
                : currentRoom === 'mall_clothing'
                  ? mallClothingNavGrid
                  : currentRoom === 'mall_cafe'
                    ? mallCafeNavGrid
                    : currentRoom === 'mall_kfc'
                      ? mallKfcNavGrid
                      : currentRoom === 'mall_mcdonalds'
                        ? mallMcdonaldsNavGrid
                        : currentRoom === 'mall_arcade'
                          ? mallArcadeNavGrid
                          : currentRoom === 'kitchen'
                          ? kitchenNavGrid
                          : currentRoom === 'market'
                            ? marketNavGrid
                            : restaurantNavGrid;

  const activeObstacles =
    currentRoom === 'home'
      ? homeObstacles
      : currentRoom === 'street'
        ? STREET_OBSTACLES
        : currentRoom === 'mall'
          ? MALL_OBSTACLES
          : currentRoom === 'mall_f2'
            ? MALL_F2_OBSTACLES
            : activeShopId
              ? MALL_SHOP_INTERIORS[activeShopId].obstacles
              : activeDiningId
                ? MALL_DINING_INTERIORS[activeDiningId].obstacles
                : currentRoom === 'mall_arcade'
                  ? ARCADE_OBSTACLES
                  : currentRoom === 'kitchen'
                  ? KITCHEN_OBSTACLES
                  : currentRoom === 'market'
                    ? MARKET_OBSTACLES
                    : RESTAURANT_OBSTACLES;

  const activeBounds =
    currentRoom === 'home'
      ? HOME_BOUNDS
      : currentRoom === 'street'
        ? STREET_BOUNDS
        : currentRoom === 'mall'
          ? MALL_BOUNDS
          : currentRoom === 'mall_f2'
            ? MALL_F2_BOUNDS
            : activeShopId
              ? MALL_SHOP_INTERIORS[activeShopId].bounds
              : activeDiningId
                ? MALL_DINING_INTERIORS[activeDiningId].bounds
                : currentRoom === 'mall_arcade'
                  ? ARCADE_BOUNDS
                  : currentRoom === 'kitchen'
                  ? KITCHEN_BOUNDS
                  : currentRoom === 'market'
                    ? MARKET_BOUNDS
                    : RESTAURANT_BOUNDS;

  const wakeLocalFromBed = () => {
    const loc = playerMotionStore.local;
    if (loc.anim !== 'Sleep') return;
    if (loc.bedSlot) {
      const [ax, az] = HOME_DOUBLE_BED.slots[loc.bedSlot].approachPoint;
      loc.x = ax;
      loc.z = az;
    }
    playerMotionStore.setLocalSleeping(null);
    useGameStore.getState().setLocalSleepingUi(false);
  };

  const walkTo = (
    gx: number,
    gz: number,
    pendingDest: PendingDestination,
    facingAngle?: number,
  ) => {
    if (activeOverlay !== null) return;
    kitchenAudio.unlockSync();
    kitchenAudio.playTap();

    const loc = playerMotionStore.local;
    if (loc.anim === 'Sleep') {
      wakeLocalFromBed();
    } else if (loc.anim === 'Sit') {
      const seat = loc.diningSeat;
      if (seat) {
        const table = MALL_DINING_INTERIORS[seat.venueId].tables[seat.tableIndex];
        if (table) {
          loc.x = table.seatPoint[0];
          loc.z = table.seatPoint[1];
        }
      }
      playerMotionStore.setLocalSitting(null);
    }
    if (pendingDest && Math.hypot(loc.x - gx, loc.z - gz) < 0.42) {
      if (facingAngle !== undefined) loc.facingGoal = facingAngle;
      handleArriveDestination(pendingDest);
      return;
    }

    const waypoints = findPath2D(
      activeNavGrid,
      { x: loc.x, z: loc.z },
      { x: gx, z: gz },
      PLAYER_HALF_EXTENT,
      activeObstacles,
    );
    if (waypoints.length > 0) {
      const markerPt = pendingDest ? { x: gx, z: gz } : waypoints[waypoints.length - 1];
      playerMotionStore.setWalkTarget(waypoints, markerPt, pendingDest);
    }
  };

  const handleArriveDestination = (dest: NonNullable<PendingDestination>) => {
    if (dest.type === 'station') {
      onArriveAtStation(dest.stationId);
    } else if (dest.type === 'market_stall') {
      onArriveAtMarketStall(dest.stallId);
    } else if (dest.type === 'mall_shop') {
      onArriveAtMallShop(dest.shopId);
    } else if (dest.type === 'dining_counter') {
      onArriveAtDiningCounter(dest.venueId);
    } else if (dest.type === 'dining_seat') {
      onArriveAtDiningSeat(dest.venueId, dest.tableIndex);
    } else if (dest.type === 'arcade_machine') {
      onArriveAtArcadeMachine(dest.game);
    } else if (dest.type === 'home_bed') {
      onArriveAtBed(dest.slot);
    } else if (dest.type === 'home_wardrobe') {
      onArriveAtWardrobe();
    } else if (dest.type === 'service_pass') {
      onArriveAtServicePass();
    } else if (dest.type === 'door') {
      onEnterRoom(dest.targetRoom);
    }
  };

  const handleTapBed = (preferredSlot: 'bed_left' | 'bed_right' = 'bed_left') => {
    if (playerMotionStore.local.anim === 'Sleep') {
      kitchenAudio.playTap();
      onArriveAtBed(preferredSlot);
      return;
    }
    const partnerSlot = playerMotionStore.remote.bedSlot;
    const slotKey = pickPreferredBedSlot(preferredSlot, partnerSlot);
    const [ax, az] = HOME_DOUBLE_BED.slots[slotKey].approachPoint;
    walkTo(
      ax,
      az,
      { type: 'home_bed', slot: slotKey },
      HOME_DOUBLE_BED.slots[slotKey].facingAngle,
    );
  };

  const timeSlot = resolveTimeSlot(atmosphereMode, new Date().getHours());
  const atmosphere = getAtmospherePalette(timeSlot, theme);
  const isOutdoor = currentRoom === 'street';

  const bgHex = isOutdoor
    ? atmosphere.bgStreet
    : theme === 'light'
      ? currentRoom === 'market'
        ? '#e8f4ec'
        : currentRoom === 'mall' || currentRoom === 'mall_f2'
          ? '#f5f7fa'
          : '#f7efe3'
      : '#1e1b18';

  const hemiIntensity =
    isOutdoor || currentRoom === 'mall' || currentRoom === 'mall_f2'
      ? atmosphere.hemiIntensityOutdoor
      : atmosphere.hemiIntensityIndoor;
  const sunIntensity = isOutdoor
    ? atmosphere.sunIntensityOutdoor
    : atmosphere.sunIntensityIndoor;

  return (
    <Canvas
      dpr={[1, 2]}
      shadows
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        alpha: false,
      }}
      style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none' }}
    >
      <color attach="background" args={[bgHex]} />
      <IsometricCamera room={currentRoom} />

      <hemisphereLight
        args={[
          atmosphere.hemiSky,
          atmosphere.hemiGround,
          hemiIntensity,
        ]}
      />
      <directionalLight
        position={[
          atmosphere.sunPosition[0],
          atmosphere.sunPosition[1],
          atmosphere.sunPosition[2],
        ]}
        intensity={sunIntensity}
        color={atmosphere.sunColor}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={34}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[-6, 6, -4]} intensity={0.4} color="#d6ecff" />
      <directionalLight
        position={[0, 7, 14]}
        intensity={theme === 'light' && currentRoom === 'street' ? 0.8 : 0.25}
        color="#fffaf0"
      />

      <TargetMarker />

      {/* 1. COUPLE'S HOME */}
      <group visible={currentRoom === 'home'}>
        <HomeRoom
          active={currentRoom === 'home'}
          onTapFloor={(x, z) => {
            if (currentRoom === 'home') walkTo(x, z, null);
          }}
          onSelectBed={handleTapBed}
          onSelectWardrobe={() =>
            walkTo(
              HOME_WARDROBE.interactionPoint[0],
              HOME_WARDROBE.interactionPoint[1],
              { type: 'home_wardrobe' },
              HOME_WARDROBE.facingAngle,
            )
          }
        />
        <RoomDoor
          door={HOME_TO_STREET_DOOR}
          accentColor="#0284c7"
          wall="left"
          active={currentRoom === 'home'}
          onSelectDoor={() =>
            walkTo(
              HOME_TO_STREET_DOOR.interactionPoint[0],
              HOME_TO_STREET_DOOR.interactionPoint[1],
              { type: 'door', targetRoom: 'street' },
              HOME_TO_STREET_DOOR.facingAngle,
            )
          }
        />
      </group>

      {/* 2. NEIGHBORHOOD STREET */}
      <group visible={currentRoom === 'street'}>
        <StreetRoom
          active={currentRoom === 'street'}
          onTapFloor={(x, z) => {
            if (currentRoom === 'street') walkTo(x, z, null);
          }}
          onSelectDoor={(door) =>
            walkTo(
              door.interactionPoint[0],
              door.interactionPoint[1],
              { type: 'door', targetRoom: door.targetRoom },
              door.facingAngle,
            )
          }
          onTapLockedShop={(shopName) => {
            kitchenAudio.playTap();
            pushToast(t.decorativeShopClosedToast(shopName), 'info');
          }}
        />
        <StreetNpcs active={currentRoom === 'street'} />
      </group>

      {/* 3. SHOPPING MALL (AVM 1. KAT) */}
      <group visible={currentRoom === 'mall'}>
        <MallRoom
          active={currentRoom === 'mall'}
          onTapFloor={(x, z) => {
            if (currentRoom === 'mall') walkTo(x, z, null);
          }}
          onTapLockedShop={(shop) => {
            walkTo(shop.interactionPoint[0], shop.interactionPoint[1], null, shop.facingAngle);
            const label = lang === 'de' ? shop.labelDe : shop.labelTr;
            pushToast(t.mallShopSoonToast(label), 'info');
          }}
          onSelectEscalatorUp={() =>
            walkTo(
              MALL_TO_F2_ESCALATOR.interactionPoint[0],
              MALL_TO_F2_ESCALATOR.interactionPoint[1],
              { type: 'door', targetRoom: 'mall_f2' },
              MALL_TO_F2_ESCALATOR.facingAngle,
            )
          }
        />
        {MALL_SHOP_LIST.map((shop) => (
          <MallShopInteractable
            key={shop.id}
            shopId={shop.id}
            active={currentRoom === 'mall'}
            onSelectShop={(id) => {
              const d = MALL_SHOPS[id];
              walkTo(
                d.interactionPoint[0],
                d.interactionPoint[1],
                { type: 'door', targetRoom: shopIdToRoomId(id) },
                d.facingAngle,
              );
            }}
          />
        ))}
        {MALL_DINING_VENUE_LIST.map((venue) => (
          <MallDiningVenueInteractable
            key={venue.id}
            venueId={venue.id}
            active={currentRoom === 'mall'}
            onSelectVenue={(id) => {
              const d = MALL_DINING_VENUES[id];
              walkTo(
                d.interactionPoint[0],
                d.interactionPoint[1],
                { type: 'door', targetRoom: diningVenueToRoomId(id) },
                d.facingAngle,
              );
            }}
          />
        ))}
        <RoomDoor
          door={MALL_TO_STREET_DOOR}
          accentColor="#0284c7"
          wall="left"
          active={currentRoom === 'mall'}
          onSelectDoor={() =>
            walkTo(
              MALL_TO_STREET_DOOR.interactionPoint[0],
              MALL_TO_STREET_DOOR.interactionPoint[1],
              { type: 'door', targetRoom: 'street' },
              MALL_TO_STREET_DOOR.facingAngle,
            )
          }
        />
        <MallFloor1Npcs active={currentRoom === 'mall'} />
      </group>

      {/* 3A. SHOPPING MALL 2ND FLOOR (AVM 2. KAT) */}
      <group visible={currentRoom === 'mall_f2'}>
        <MallFloor2Room
          active={currentRoom === 'mall_f2'}
          onTapFloor={(x, z) => {
            if (currentRoom === 'mall_f2') walkTo(x, z, null);
          }}
          onTapLockedShop={(shop) => {
            walkTo(shop.interactionPoint[0], shop.interactionPoint[1], null, shop.facingAngle);
            const label = lang === 'de' ? shop.labelDe : shop.labelTr;
            pushToast(t.mallShopSoonToast(label), 'info');
          }}
          onSelectArcade={() =>
            walkTo(
              MALL_F2_ARCADE_DOOR.interactionPoint[0],
              MALL_F2_ARCADE_DOOR.interactionPoint[1],
              { type: 'door', targetRoom: 'mall_arcade' },
              MALL_F2_ARCADE_DOOR.facingAngle,
            )
          }
          onSelectEscalatorDown={() =>
            walkTo(
              MALL_F2_TO_F1_ESCALATOR.interactionPoint[0],
              MALL_F2_TO_F1_ESCALATOR.interactionPoint[1],
              { type: 'door', targetRoom: 'mall' },
              MALL_F2_TO_F1_ESCALATOR.facingAngle,
            )
          }
        />
        <MallFloor2Npcs active={currentRoom === 'mall_f2'} />
      </group>

      {/* 3B. ENTERABLE 3D MALL SHOP INTERIORS (Open glass looking out into Mall Atrium) */}
      {(['florist', 'tech', 'clothing'] as const).map((shopId) => {
        const cfg = MALL_SHOP_INTERIORS[shopId];
        const isCurrentShop = currentRoom === cfg.roomId;
        return (
          <group key={cfg.roomId} visible={isCurrentShop}>
            <MallShopInteriorRoom
              shopId={shopId}
              active={isCurrentShop}
              onTapFloor={(x, z) => {
                if (isCurrentShop) walkTo(x, z, null);
              }}
              onSelectDisplay={(display) =>
                walkTo(
                  display.interactionPoint[0],
                  display.interactionPoint[1],
                  { type: 'mall_shop', shopId: display.shopId, facingAngle: display.facingAngle },
                  display.facingAngle,
                )
              }
              onExitToMall={() =>
                walkTo(
                  cfg.exitDoor.interactionPoint[0],
                  cfg.exitDoor.interactionPoint[1],
                  { type: 'door', targetRoom: 'mall' },
                  cfg.exitDoor.facingAngle,
                )
              }
            />
          </group>
        );
      })}

      {/* 3C. ENTERABLE 3D MALL DINING INTERIORS (Cafe, KFC, McDonald's) */}
      {(['cafe', 'kfc', 'mcdonalds'] as const).map((venueId) => {
        const cfg = MALL_DINING_INTERIORS[venueId];
        const isCurrentVenue = currentRoom === cfg.roomId;
        return (
          <group key={cfg.roomId} visible={isCurrentVenue}>
            <MallDiningInteriorRoom
              venueId={venueId}
              active={isCurrentVenue}
              onTapFloor={(x, z) => {
                if (isCurrentVenue) walkTo(x, z, null);
              }}
              onSelectCounter={(id) =>
                walkTo(
                  cfg.counterInteractionPoint[0],
                  cfg.counterInteractionPoint[1],
                  { type: 'dining_counter', venueId: id },
                  Math.PI,
                )
              }
              onSelectSeat={(table: DiningTableSeatDef) =>
                walkTo(
                  table.seatPoint[0],
                  table.seatPoint[1],
                  {
                    type: 'dining_seat',
                    venueId,
                    tableIndex: table.tableIndex,
                    seatFacing: table.seatFacing,
                  },
                  table.seatFacing,
                )
              }
              onExitToMall={() =>
                walkTo(
                  cfg.exitDoor.interactionPoint[0],
                  cfg.exitDoor.interactionPoint[1],
                  { type: 'door', targetRoom: 'mall' },
                  cfg.exitDoor.facingAngle,
                )
              }
            />
          </group>
        );
      })}

      {/* 3D. ENTERABLE 2ND-FLOOR MALL ARCADE (Playable Mini-Games!) */}
      <group visible={currentRoom === 'mall_arcade'}>
        <MallArcadeInteriorRoom
          active={currentRoom === 'mall_arcade'}
          onTapFloor={(x, z) => {
            if (currentRoom === 'mall_arcade') walkTo(x, z, null);
          }}
          onSelectMachine={(m) =>
            walkTo(
              m.interactionPoint[0],
              m.interactionPoint[1],
              { type: 'arcade_machine', game: m.id },
              m.facingAngle,
            )
          }
          onExitToMallF2={() =>
            walkTo(
              ARCADE_EXIT_DOOR.interactionPoint[0],
              ARCADE_EXIT_DOOR.interactionPoint[1],
              { type: 'door', targetRoom: 'mall_f2' },
              ARCADE_EXIT_DOOR.facingAngle,
            )
          }
        />
      </group>

      {/* 4. KITCHEN (linked internally to Restaurant) */}
      <group visible={currentRoom === 'kitchen'}>
        <KitchenRoom
          onTapFloor={(x, z) => {
            if (currentRoom === 'kitchen') walkTo(x, z, null);
          }}
        />

        {(['cutting_board', 'cutting_board_2'] as const).map((cbId) => (
          <StationInteractable
            key={cbId}
            stationId={cbId}
            myProfileId={profileId}
            active={currentRoom === 'kitchen'}
            onSelectStation={(id) => {
              const state = useGameStore.getState();
              const st = state.stations[id];
              const serverNow = Date.now() + state.clockOffsetMs;
              if (isStationLockedByOther(st, profileId, serverNow)) {
                kitchenAudio.playError();
                const locker = st.lockedBy
                  ? state.profiles[st.lockedBy]?.displayName ?? st.lockedBy
                  : 'Partner';
                pushToast(t.stationLockedToast(locker, t.stations[id].label), 'warn');
                return;
              }
              const d = KITCHEN_STATIONS[id];
              walkTo(d.interactionPoint[0], d.interactionPoint[1], { type: 'station', stationId: id }, d.facingAngle);
            }}
          >
            <ModelSlot assetId="station_cutting_board" placeholder={<CuttingBoardPlaceholder />} />
          </StationInteractable>
        ))}

        {(['stove', 'stove_2'] as const).map((stId) => {
          const isActiveStove =
            stId === 'stove'
              ? stoveLocked || stoveStatus === 'ready'
              : stove2Locked || stove2Status === 'ready';
          return (
            <StationInteractable
              key={stId}
              stationId={stId}
              myProfileId={profileId}
              active={currentRoom === 'kitchen'}
              onSelectStation={(id) => {
                const state = useGameStore.getState();
                const st = state.stations[id];
                const serverNow = Date.now() + state.clockOffsetMs;
                if (isStationLockedByOther(st, profileId, serverNow)) {
                  kitchenAudio.playError();
                  const locker = st.lockedBy
                    ? state.profiles[st.lockedBy]?.displayName ?? st.lockedBy
                    : 'Partner';
                  pushToast(t.stationLockedToast(locker, t.stations[id].label), 'warn');
                  return;
                }
                const d = KITCHEN_STATIONS[id];
                walkTo(d.interactionPoint[0], d.interactionPoint[1], { type: 'station', stationId: id }, d.facingAngle);
              }}
            >
              <group scale={[1.32, 0.98, 1.08]}>
                <ModelSlot
                  assetId="station_stove"
                  placeholder={<StovePlaceholder isActive={isActiveStove} />}
                />
              </group>
            </StationInteractable>
          );
        })}

        <StationInteractable
          stationId="fridge"
          myProfileId={profileId}
          active={currentRoom === 'kitchen'}
          onSelectStation={(id) => {
            const d = KITCHEN_STATIONS[id];
            walkTo(d.interactionPoint[0], d.interactionPoint[1], { type: 'station', stationId: id }, d.facingAngle);
          }}
        >
          <ModelSlot assetId="station_fridge" placeholder={<FridgePlaceholder />} />
        </StationInteractable>

        <ServicePassInteractable
          position={KITCHEN_SERVICE_PASS.position}
          interactionPoint={KITCHEN_SERVICE_PASS.interactionPoint}
          active={currentRoom === 'kitchen'}
          onSelectPass={() =>
            walkTo(
              KITCHEN_SERVICE_PASS.interactionPoint[0],
              KITCHEN_SERVICE_PASS.interactionPoint[1],
              { type: 'service_pass' },
              KITCHEN_SERVICE_PASS.facingAngle,
            )
          }
        />

        <RoomDoor
          door={KITCHEN_TO_RESTAURANT_DOOR}
          accentColor="#d97706"
          wall="right"
          active={currentRoom === 'kitchen'}
          onSelectDoor={() =>
            walkTo(
              KITCHEN_TO_RESTAURANT_DOOR.interactionPoint[0],
              KITCHEN_TO_RESTAURANT_DOOR.interactionPoint[1],
              { type: 'door', targetRoom: 'restaurant' },
              KITCHEN_TO_RESTAURANT_DOOR.facingAngle,
            )
          }
        />
      </group>

      {/* 5. MARKET */}
      <group visible={currentRoom === 'market'}>
        <MarketRoom
          onTapFloor={(x, z) => {
            if (currentRoom === 'market') walkTo(x, z, null);
          }}
        />

        {MARKET_STALL_LIST.map((stall) => (
          <MarketStallInteractable
            key={stall.id}
            stallId={stall.id}
            active={currentRoom === 'market'}
            onSelectStall={(id) => {
              const d = MARKET_STALLS[id];
              walkTo(
                d.interactionPoint[0],
                d.interactionPoint[1],
                { type: 'market_stall', stallId: id },
                d.facingAngle,
              );
            }}
          />
        ))}

        <RoomDoor
          door={MARKET_TO_STREET_DOOR}
          accentColor="#0284c7"
          wall="left"
          active={currentRoom === 'market'}
          onSelectDoor={() =>
            walkTo(
              MARKET_TO_STREET_DOOR.interactionPoint[0],
              MARKET_TO_STREET_DOOR.interactionPoint[1],
              { type: 'door', targetRoom: 'street' },
              MARKET_TO_STREET_DOOR.facingAngle,
            )
          }
        />
      </group>

      {/* 6. RESTAURANT (BİZİM DÜKKAN) */}
      <group visible={currentRoom === 'restaurant'}>
        <RestaurantRoom
          active={currentRoom === 'restaurant'}
          onTapFloor={(x, z) => {
            if (currentRoom === 'restaurant') walkTo(x, z, null);
          }}
        />

        {RESTAURANT_TABLE_LIST.map((table) => (
          <RestaurantTableInteractable
            key={table.id}
            table={table}
            active={currentRoom === 'restaurant'}
          />
        ))}

        <ServicePassInteractable
          position={RESTAURANT_SERVICE_PASS.position}
          interactionPoint={RESTAURANT_SERVICE_PASS.interactionPoint}
          active={currentRoom === 'restaurant'}
          onSelectPass={() =>
            walkTo(
              RESTAURANT_SERVICE_PASS.interactionPoint[0],
              RESTAURANT_SERVICE_PASS.interactionPoint[1],
              { type: 'service_pass' },
              RESTAURANT_SERVICE_PASS.facingAngle,
            )
          }
        />

        <WaiterNpc navGrid={restaurantNavGrid} active={currentRoom === 'restaurant'} />
        <RestaurantGuests navGrid={restaurantNavGrid} active={currentRoom === 'restaurant'} />

        <RoomDoor
          door={RESTAURANT_TO_KITCHEN_DOOR}
          accentColor="#e07a5f"
          wall="left"
          active={currentRoom === 'restaurant'}
          onSelectDoor={() =>
            walkTo(
              RESTAURANT_TO_KITCHEN_DOOR.interactionPoint[0],
              RESTAURANT_TO_KITCHEN_DOOR.interactionPoint[1],
              { type: 'door', targetRoom: 'kitchen' },
              RESTAURANT_TO_KITCHEN_DOOR.facingAngle,
            )
          }
        />

        <RoomDoor
          door={RESTAURANT_TO_STREET_DOOR}
          accentColor="#0284c7"
          wall="back"
          active={currentRoom === 'restaurant'}
          onSelectDoor={() =>
            walkTo(
              RESTAURANT_TO_STREET_DOOR.interactionPoint[0],
              RESTAURANT_TO_STREET_DOOR.interactionPoint[1],
              { type: 'door', targetRoom: 'street' },
              RESTAURANT_TO_STREET_DOOR.facingAngle,
            )
          }
        />
      </group>

      <LocalPlayer
        profileId={profileId}
        room={currentRoom}
        bounds={activeBounds}
        obstacles={activeObstacles}
        onArriveDestination={handleArriveDestination}
      />
      <RemotePlayer myProfileId={profileId} room={currentRoom} />
    </Canvas>
  );
}
