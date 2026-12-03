import { Suspense, useMemo, useRef } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { getDiningItem, type DiningVenueId } from '../config/diningCatalog';
import {
  MALL_DINING_INTERIORS,
  type DiningTableSeatDef,
} from '../config/mallDiningLayouts';
import { getTranslations } from '../i18n/translations';
import { useGameStore } from '../store/useGameStore';
import { useLanguageStore } from '../store/useLanguageStore';
import { Html } from './SafeHtml';
import { ModelSlot } from './assets/ModelSlot';
import { getStreetSignTexture } from './assets/streetSignTextures';
import { CashierNpc } from './entities/CashierNpc';
import { MallDiningInteriorNpcs } from './entities/MallNpcs';

interface MallDiningInteriorRoomProps {
  venueId: DiningVenueId;
  active: boolean;
  onTapFloor: (x: number, z: number) => void;
  onSelectCounter: (venueId: DiningVenueId) => void;
  onSelectSeat: (table: DiningTableSeatDef) => void;
  onExitToMall: () => void;
}

function configureTiledTexture(
  tex: THREE.Texture,
  repeatX: number,
  repeatY: number,
  isColor: boolean,
): THREE.Texture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

interface FloorHandlers {
  onPointerDown: (e: ThreeEvent<PointerEvent>) => void;
  onPointerUp: (e: ThreeEvent<PointerEvent>) => void;
}

function DiningAndAtriumPbrFloors({
  isCafe,
  tint,
  handlers,
}: {
  isCafe: boolean;
  tint: string;
  handlers: FloorHandlers;
}) {
  const base = import.meta.env.BASE_URL;
  const shopPrefix = isCafe ? 'wood_floor' : 'mall_terrazzo';
  const rawMaps = useTexture({
    shopDiff: `${base}textures/${shopPrefix}_diff.jpg`,
    shopNor: `${base}textures/${shopPrefix}_nor.jpg`,
    shopRough: `${base}textures/${shopPrefix}_rough.jpg`,
    marbleDiff: `${base}textures/mall_marble_diff.jpg`,
    marbleNor: `${base}textures/mall_marble_nor.jpg`,
    marbleRough: `${base}textures/mall_marble_rough.jpg`,
  });

  const maps = useMemo(
    () => ({
      shopDiff: configureTiledTexture(rawMaps.shopDiff.clone(), 5, 6, true),
      shopNor: configureTiledTexture(rawMaps.shopNor.clone(), 5, 6, false),
      shopRough: configureTiledTexture(rawMaps.shopRough.clone(), 5, 6, false),
      marbleDiff: configureTiledTexture(rawMaps.marbleDiff.clone(), 6, 9, true),
      marbleNor: configureTiledTexture(rawMaps.marbleNor.clone(), 6, 9, false),
      marbleRough: configureTiledTexture(rawMaps.marbleRough.clone(), 6, 9, false),
    }),
    [rawMaps],
  );

  return (
    <group>
      <mesh
        position={[2.45, -0.05, 1.5]}
        receiveShadow
        onPointerDown={handlers.onPointerDown}
        onPointerUp={handlers.onPointerUp}
      >
        <boxGeometry args={[13.1, 0.1, 22]} />
        <meshStandardMaterial
          map={maps.shopDiff}
          normalMap={maps.shopNor}
          normalScale={new THREE.Vector2(0.32, 0.32)}
          roughnessMap={maps.shopRough}
          color={tint}
          roughness={isCafe ? 0.68 : 0.42}
        />
      </mesh>
      <mesh position={[-9.3, -0.055, 1.5]} receiveShadow>
        <boxGeometry args={[10.4, 0.1, 22]} />
        <meshStandardMaterial
          map={maps.marbleDiff}
          normalMap={maps.marbleNor}
          normalScale={new THREE.Vector2(0.25, 0.25)}
          roughnessMap={maps.marbleRough}
          color="#fdfbf7"
          roughness={0.3}
          metalness={0.05}
        />
      </mesh>
    </group>
  );
}

/**
 * Walkable 3D Dining Venue Interior for Mall Cafe, KFC, and McDonald's:
 * - Panoramic glass storefront looking out into the sunlit Mall Atrium
 * - Stationary Cashier NPC with speech-bubble greeting behind the counter
 * - Interactive order counter + 3 sit-down booths/tables displaying ordered 3D food/coffee
 */
export function MallDiningInteriorRoom({
  venueId,
  active,
  onTapFloor,
  onSelectCounter,
  onSelectSeat,
  onExitToMall,
}: MallDiningInteriorRoomProps) {
  const cfg = MALL_DINING_INTERIORS[venueId];
  const lang = useLanguageStore((s) => s.lang);
  const t = getTranslations(lang);
  const activeDiningMeal = useGameStore((s) => s.activeDiningMeal);
  const partnerDiningMeal = useGameStore((s) => s.partnerDiningMeal);
  const partnerOrderedItem =
    partnerDiningMeal &&
    partnerDiningMeal.venueId === venueId &&
    partnerDiningMeal.itemId
      ? getDiningItem(partnerDiningMeal.itemId)
      : undefined;

  const signId =
    venueId === 'cafe' ? 'mall_cafe_bakery' : venueId === 'kfc' ? 'mall_kfc' : 'mall_mcdonalds';
  const signTex = getStreetSignTexture(signId, lang);

  const downPosRef = useRef<{ x: number; y: number } | null>(null);
  const counterDownRef = useRef<{ x: number; y: number } | null>(null);
  const exitDownRef = useRef<{ x: number; y: number } | null>(null);
  const seatDownRef = useRef<{ x: number; y: number; idx: number } | null>(null);

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    downPosRef.current = { x: e.clientX, y: e.clientY };
  };
  const handlePointerUp = (e: ThreeEvent<PointerEvent>) => {
    if (!downPosRef.current) return;
    const moved = Math.hypot(
      e.clientX - downPosRef.current.x,
      e.clientY - downPosRef.current.y,
    );
    downPosRef.current = null;
    if (moved > 14) return;
    onTapFloor(e.point.x, e.point.z);
  };

  const handleCounterDown = (e: ThreeEvent<PointerEvent>) => {
    if (!active) return;
    e.stopPropagation();
    counterDownRef.current = { x: e.clientX, y: e.clientY };
  };
  const handleCounterUp = (e: ThreeEvent<PointerEvent>) => {
    if (!active) return;
    e.stopPropagation();
    if (!counterDownRef.current) return;
    const moved = Math.hypot(
      e.clientX - counterDownRef.current.x,
      e.clientY - counterDownRef.current.y,
    );
    counterDownRef.current = null;
    if (moved > 14) return;
    onSelectCounter(venueId);
  };

  const handleExitDown = (e: ThreeEvent<PointerEvent>) => {
    if (!active) return;
    e.stopPropagation();
    exitDownRef.current = { x: e.clientX, y: e.clientY };
  };
  const handleExitUp = (e: ThreeEvent<PointerEvent>) => {
    if (!active) return;
    e.stopPropagation();
    if (!exitDownRef.current) return;
    const moved = Math.hypot(
      e.clientX - exitDownRef.current.x,
      e.clientY - exitDownRef.current.y,
    );
    exitDownRef.current = null;
    if (moved > 14) return;
    onExitToMall();
  };

  const floorHandlers: FloorHandlers = {
    onPointerDown: handlePointerDown,
    onPointerUp: handlePointerUp,
  };

  const [ex, ez] = cfg.exitDoor.interactionPoint;
  const venueLabels = t.diningVenues[venueId];
  const orderedItem =
    activeDiningMeal && activeDiningMeal.venueId === venueId
      ? getDiningItem(activeDiningMeal.itemId)
      : undefined;

  return (
    <group>
      <Suspense
        fallback={
          <group>
            <mesh
              position={[2.45, -0.05, 1.5]}
              receiveShadow
              onPointerDown={handlePointerDown}
              onPointerUp={handlePointerUp}
            >
              <boxGeometry args={[13.1, 0.1, 22]} />
              <meshStandardMaterial color={cfg.floorTint} roughness={0.6} />
            </mesh>
            <mesh position={[-9.3, -0.055, 1.5]} receiveShadow>
              <boxGeometry args={[10.4, 0.1, 22]} />
              <meshStandardMaterial color="#f5f2eb" roughness={0.35} />
            </mesh>
          </group>
        }
      >
        <DiningAndAtriumPbrFloors
          isCafe={venueId === 'cafe'}
          tint={cfg.floorTint}
          handlers={floorHandlers}
        />
      </Suspense>

      {/* ==================== BACK & RIGHT WALLS ==================== */}
      <mesh position={[2.4, 3.2, -3.15]} receiveShadow>
        <boxGeometry args={[13.2, 6.4, 0.2]} />
        <meshStandardMaterial color={cfg.wallColor} roughness={0.85} />
      </mesh>
      <mesh position={[2.4, 0.56, -3.03]} receiveShadow>
        <boxGeometry args={[13.0, 1.12, 0.04]} />
        <meshStandardMaterial color={cfg.trimColor} roughness={0.62} />
      </mesh>
      <mesh position={[4.18, 3.2, 1.5]} receiveShadow>
        <boxGeometry args={[0.2, 6.4, 16]} />
        <meshStandardMaterial color={cfg.wallColor} roughness={0.85} />
      </mesh>
      <mesh position={[4.06, 0.56, 1.5]} receiveShadow>
        <boxGeometry args={[0.04, 1.12, 15.8]} />
        <meshStandardMaterial color={cfg.trimColor} roughness={0.62} />
      </mesh>

      {/* ==================== OPEN PANORAMIC GLASS STOREFRONT ON LEFT (x = -4.08) ==================== */}
      <mesh position={[-4.08, 2.88, 0.5]} castShadow>
        <boxGeometry args={[0.2, 0.62, 7.3]} />
        <meshStandardMaterial color={cfg.trimColor} roughness={0.42} />
      </mesh>
      {[-3.05, -1.7, -0.35, 0.95, 2.85].map((mz) => (
        <mesh key={mz} position={[-4.08, 1.32, mz]} castShadow>
          <boxGeometry args={[0.09, 2.64, 0.09]} />
          <meshStandardMaterial color="#334155" metalness={0.78} roughness={0.28} />
        </mesh>
      ))}
      <mesh position={[-4.08, 1.32, -1.05]}>
        <boxGeometry args={[0.03, 2.48, 3.92]} />
        <meshStandardMaterial color="#d8f3ff" transparent opacity={0.18} roughness={0.06} />
      </mesh>
      <mesh position={[-4.08, 0.14, -1.05]} castShadow receiveShadow>
        <boxGeometry args={[0.24, 0.28, 4.02]} />
        <meshStandardMaterial color="#f5f2eb" roughness={0.4} />
      </mesh>

      {/* Open Archway Exit back out to Mall */}
      <group position={[-4.06, 0, ez]}>
        <mesh position={[0.45, 0.012, 0]} receiveShadow onPointerDown={handleExitDown} onPointerUp={handleExitUp}>
          <boxGeometry args={[0.88, 0.02, 1.35]} />
          <meshStandardMaterial color={cfg.trimColor} roughness={0.65} />
        </mesh>
        <mesh position={[0.35, 1.1, 0]} onPointerDown={handleExitDown} onPointerUp={handleExitUp}>
          <boxGeometry args={[1.1, 2.2, 1.85]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
        <mesh
          position={[ex + 4.06, 0.025, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          onPointerDown={handleExitDown}
          onPointerUp={handleExitUp}
        >
          <ringGeometry args={[0.26, 0.38, 24]} />
          <meshBasicMaterial color={cfg.accentColor} transparent opacity={0.78} depthWrite={false} />
        </mesh>
        {active && (
          <Html position={[0.82, 1.38, -0.35]} center zIndexRange={[5, 0]}>
            <button
              type="button"
              onClick={onExitToMall}
              className="pointer-events-auto whitespace-nowrap rounded-full border border-white/60 bg-indigo-600/95 px-3 py-1 text-[11px] font-extrabold text-white shadow-md transition active:scale-95"
            >
              🏬 {t.backToMallDoor}
            </button>
          </Html>
        )}
      </group>

      {/* Outside Mall Atrium visible through the glass */}
      <group>
        <mesh position={[-6.4, 0.008, 0.5]} receiveShadow>
          <boxGeometry args={[1.1, 0.012, 16]} />
          <meshStandardMaterial color="#e6d5b8" roughness={0.3} metalness={0.2} />
        </mesh>
        <group position={[-8.4, 0, -1.2]}>
          <ModelSlot assetId="mall_fountain" placeholder={null} />
        </group>
        <group position={[-5.35, 0, -1.9]}>
          <ModelSlot assetId="mall_palm" placeholder={null} />
        </group>
      </group>

      {/* Authentic Brand Logo / Signboard on Back Wall */}
      <mesh position={[0, 2.52, -3.0]} castShadow>
        <boxGeometry args={[3.95, 0.88, 0.06]} />
        <meshStandardMaterial color={cfg.trimColor} roughness={0.45} />
      </mesh>
      <mesh position={[0, 2.52, -2.965]}>
        <planeGeometry args={[3.7, 0.72]} />
        <meshBasicMaterial map={signTex} />
      </mesh>

      {/* Pendant Ceiling Lamps */}
      {[-2.1, 0, 2.1].map((lx) => (
        <group key={lx} position={[lx, 2.85, -2.15]}>
          <ModelSlot assetId="kitchen_ceiling_lamp" placeholder={null} />
        </group>
      ))}

      {/* ==================== ORDERING COUNTER + STATIONARY CASHIER NPC ==================== */}
      <group position={[0, 0, -2.28]}>
        <ModelSlot
          assetId={venueId === 'cafe' ? 'mall_checkout_counter' : 'dining_fastfood_counter'}
          placeholder={null}
        />
        {venueId === 'cafe' && (
          <>
            <group position={[-0.55, 1.02, 0]}>
              <ModelSlot assetId="dining_espresso_machine" placeholder={null} />
            </group>
            <group position={[0.55, 1.02, 0]}>
              <ModelSlot assetId="dining_cake_stand" placeholder={null} />
            </group>
          </>
        )}
        {venueId === 'kfc' && (
          <>
            <group position={[-0.65, 1.04, 0]}>
              <ModelSlot assetId="dining_kfc_bucket" placeholder={null} />
            </group>
            <group position={[0.65, 1.04, 0]}>
              <ModelSlot assetId="dining_soda_cup" placeholder={null} />
            </group>
          </>
        )}
        {venueId === 'mcdonalds' && (
          <>
            <group position={[-0.65, 1.04, 0]}>
              <ModelSlot assetId="dining_mcd_meal" placeholder={null} />
            </group>
            <group position={[0.65, 1.04, 0]}>
              <ModelSlot assetId="dining_sundae" placeholder={null} />
            </group>
          </>
        )}

        {/* Clickable Counter Hitbox */}
        <mesh position={[0, 1.0, 0.25]} onPointerDown={handleCounterDown} onPointerUp={handleCounterUp}>
          <boxGeometry args={[2.5, 1.8, 1.1]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
        {active && (
          <Html position={[0, 1.9, 0.35]} center zIndexRange={[5, 0]}>
            <button
              type="button"
              onClick={() => onSelectCounter(venueId)}
              className="pointer-events-auto whitespace-nowrap rounded-full border border-white/80 bg-white/95 px-3 py-1 text-[11px] font-extrabold shadow-md transition active:scale-95"
              style={{ color: cfg.trimColor }}
            >
              🧾 {venueLabels.counterLabel}
            </button>
          </Html>
        )}
      </group>

      {/* Accent Props flanking Back Counter */}
      {venueId === 'cafe' ? (
        <group position={[2.35, 0, -2.35]}>
          <ModelSlot assetId="mall_pastry_case" placeholder={null} />
        </group>
      ) : (
        <group position={[2.45, 0, -2.35]}>
          <ModelSlot assetId="dining_soda_machine" placeholder={null} />
        </group>
      )}
      <group position={[-2.55, 0, -2.35]} scale={0.88}>
        <ModelSlot assetId="item_ficus_tree" placeholder={null} />
      </group>

      {/* Stationary Cashier NPC behind counter with Speech-Bubble Cloud */}
      <CashierNpc
        assetId={cfg.cashierAvatar}
        position={cfg.cashierPos}
        rotationY={0}
        greeting={lang === 'de' ? cfg.greetingDe : cfg.greetingTr}
        active={active}
      />

      {/* ==================== 3 SIT-DOWN DINING BOOTHS / TABLES ==================== */}
      {cfg.tables.map((table) => {
        const isMyMealHere =
          Boolean(orderedItem) && activeDiningMeal?.tableIndex === table.tableIndex;
        const mySide: 'left' | 'right' = activeDiningMeal?.side ?? 'left';
        const isPartnerHere =
          Boolean(partnerDiningMeal) &&
          partnerDiningMeal?.venueId === venueId &&
          partnerDiningMeal?.tableIndex === table.tableIndex;
        const partnerSide: 'left' | 'right' = partnerDiningMeal?.side ?? 'right';
        const isCoopDate = isMyMealHere && isPartnerHere;
        return (
          <group key={table.tableIndex} position={[table.position[0], 0, table.position[2]]}>
            <ModelSlot
              assetId={venueId === 'cafe' ? 'dining_velvet_booth' : 'dining_diner_booth'}
              placeholder={null}
            />
            {/* Round marble café table inside velvet booth so drinks/cakes rest cleanly on tabletop */}
            {venueId === 'cafe' && (
              <group position={[0, 0, 0]}>
                <mesh position={[0, 0.36, 0]} castShadow>
                  <cylinderGeometry args={[0.05, 0.09, 0.72, 12]} />
                  <meshStandardMaterial color="#b08968" roughness={0.4} metalness={0.35} />
                </mesh>
                <mesh position={[0, 0.73, 0]} castShadow receiveShadow>
                  <cylinderGeometry args={[0.42, 0.42, 0.05, 18]} />
                  <meshStandardMaterial color="#fff8f0" roughness={0.28} />
                </mesh>
              </group>
            )}
            <mesh
              position={[0, 0.7, 0]}
              onPointerDown={(e) => {
                if (!active) return;
                e.stopPropagation();
                seatDownRef.current = { x: e.clientX, y: e.clientY, idx: table.tableIndex };
              }}
              onPointerUp={(e) => {
                if (!active) return;
                e.stopPropagation();
                if (!seatDownRef.current || seatDownRef.current.idx !== table.tableIndex) return;
                const moved = Math.hypot(
                  e.clientX - seatDownRef.current.x,
                  e.clientY - seatDownRef.current.y,
                );
                seatDownRef.current = null;
                if (moved > 14) return;
                onSelectSeat(table);
              }}
            >
              <boxGeometry args={table.hitboxSize} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>

            {/* Local player's ordered 3D Coffee / Burger / KFC Bucket */}
            {isMyMealHere && orderedItem && (
              <group position={[...table.seats[mySide].mealOffset]} scale={1.14}>
                <ModelSlot assetId={orderedItem.assetId} placeholder={null} />
              </group>
            )}

            {/* Partner's ordered 3D meal side-by-side for Co-op Dining Date! */}
            {isPartnerHere && partnerOrderedItem && (
              <group position={[...table.seats[partnerSide].mealOffset]} scale={1.14}>
                <ModelSlot assetId={partnerOrderedItem.assetId} placeholder={null} />
              </group>
            )}

            {/* Floating Co-op Dining Date Heart Badge when both players sit together */}
            {active && isCoopDate && (
              <Html position={[0, 1.82, 0]} center zIndexRange={[8, 0]}>
                <div className="pointer-events-none animate-bounce whitespace-nowrap rounded-full border border-rose-200 bg-rose-500/95 px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow-md">
                  💕 {lang === 'de' ? 'Zusammen genießen!' : 'Birlikte Keyif!'}
                </div>
              </Html>
            )}

            {active && (
              <Html position={[0, 1.38, 0]} center zIndexRange={[5, 0]}>
                <button
                  type="button"
                  onClick={() => onSelectSeat(table)}
                  className="pointer-events-auto whitespace-nowrap rounded-full border border-white/80 bg-white/95 px-2.5 py-0.5 text-[10px] font-bold shadow-md transition active:scale-95"
                  style={{ color: cfg.trimColor }}
                >
                  {isMyMealHere && orderedItem
                    ? `${orderedItem.icon} ${lang === 'de' ? orderedItem.nameDe : orderedItem.nameTr}`
                    : `🪑 ${venueLabels.sitLabel}`}
                </button>
              </Html>
            )}
          </group>
        );
      })}
      <MallDiningInteriorNpcs venueId={venueId} active={active} />
    </group>
  );
}
