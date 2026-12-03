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
  venueId,
  tint,
  handlers,
}: {
  venueId: DiningVenueId;
  tint: string;
  handlers: FloorHandlers;
}) {
  const base = import.meta.env.BASE_URL;
  const shopPrefix = venueId === 'cafe' ? 'wood_floor' : 'mall_terrazzo';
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
          roughness={venueId === 'cafe' ? 0.68 : venueId === 'kfc' ? 0.52 : 0.36}
        />
      </mesh>
      <mesh position={[-9.3, -0.055, 1.5]} receiveShadow>
        <boxGeometry args={[10.4, 0.1, 22]} />
        <meshStandardMaterial
          map={maps.marbleDiff}
          normalMap={maps.marbleNor}
          normalScale={new THREE.Vector2(0.22, 0.22)}
          roughnessMap={maps.marbleRough}
          color="#f7f4ee"
          roughness={0.35}
        />
      </mesh>
    </group>
  );
}

/** Renders bespoke seating furniture per table style so Cafe, KFC & McDonald's look completely distinct */
function DiningTableFurniture({ table }: { table: DiningTableSeatDef }) {
  switch (table.style) {
    case 'cafe_velvet_booth':
      return (
        <group>
          <ModelSlot assetId="dining_velvet_booth" placeholder={null} />
          {/* Round white-marble café table inside velvet booth */}
          <mesh position={[0, 0.36, 0]} castShadow>
            <cylinderGeometry args={[0.05, 0.09, 0.72, 12]} />
            <meshStandardMaterial color="#b08968" roughness={0.38} metalness={0.38} />
          </mesh>
          <mesh position={[0, 0.73, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.42, 0.42, 0.05, 18]} />
            <meshStandardMaterial color="#fff9f2" roughness={0.25} />
          </mesh>
        </group>
      );

    case 'cafe_marble_bistro':
      return (
        <group>
          {/* Brass pedestal + round honed marble bistro tabletop */}
          <mesh position={[0, 0.36, 0]} castShadow>
            <cylinderGeometry args={[0.045, 0.14, 0.72, 12]} />
            <meshStandardMaterial color="#c9a25e" roughness={0.32} metalness={0.62} />
          </mesh>
          <mesh position={[0, 0.73, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.46, 0.46, 0.05, 20]} />
            <meshStandardMaterial color="#faf6f0" roughness={0.22} />
          </mesh>
          <group position={[-0.36, 0, 0.44]} rotation={[0, Math.PI, 0]}>
            <ModelSlot assetId="restaurant_chair" placeholder={null} />
          </group>
          <group position={[0.36, 0, 0.44]} rotation={[0, Math.PI, 0]}>
            <ModelSlot assetId="restaurant_chair" placeholder={null} />
          </group>
        </group>
      );

    case 'cafe_sofa_lounge':
      return (
        <group>
          <group position={[0, 0.005, 0.15]} scale={1.15}>
            <ModelSlot assetId="prop_rug_round" placeholder={null} />
          </group>
          <group position={[0, 0, -0.25]}>
            <ModelSlot assetId="mall_sofa" placeholder={null} />
          </group>
          {/* Low warm-oak coffee table */}
          <mesh position={[0, 0.54, 0.25]} castShadow receiveShadow>
            <boxGeometry args={[1.05, 0.06, 0.56]} />
            <meshStandardMaterial color="#b08968" roughness={0.55} />
          </mesh>
          {[
            [-0.44, 0.26, 0.04],
            [0.44, 0.26, 0.04],
            [-0.44, 0.26, 0.46],
            [0.44, 0.26, 0.46],
          ].map(([lx, ly, lz], i) => (
            <mesh key={i} position={[lx, ly, lz]} castShadow>
              <cylinderGeometry args={[0.025, 0.02, 0.52, 8]} />
              <meshStandardMaterial color="#3f2e21" roughness={0.5} />
            </mesh>
          ))}
        </group>
      );

    case 'kfc_diner_booth':
      return <ModelSlot assetId="dining_diner_booth" placeholder={null} />;

    case 'kfc_communal_high':
      return (
        <group>
          {/* Industrial Oak High Communal Table with Matte Black Steel A-Frame Legs */}
          <mesh position={[0, 0.82, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.48, 0.08, 0.72]} />
            <meshStandardMaterial color="#c68b59" roughness={0.58} />
          </mesh>
          {[-0.62, 0.62].map((lx) => (
            <group key={lx} position={[lx, 0, 0]}>
              <mesh position={[0, 0.4, -0.26]} castShadow>
                <boxGeometry args={[0.06, 0.8, 0.06]} />
                <meshStandardMaterial color="#18181b" roughness={0.4} metalness={0.6} />
              </mesh>
              <mesh position={[0, 0.4, 0.26]} castShadow>
                <boxGeometry args={[0.06, 0.8, 0.06]} />
                <meshStandardMaterial color="#18181b" roughness={0.4} metalness={0.6} />
              </mesh>
              <mesh position={[0, 0.24, 0]}>
                <boxGeometry args={[0.05, 0.05, 0.52]} />
                <meshStandardMaterial color="#18181b" roughness={0.4} metalness={0.6} />
              </mesh>
            </group>
          ))}
          {/* 4 Industrial Bar Stools */}
          {[
            [-0.42, 0.46],
            [0.42, 0.46],
            [-0.42, -0.46],
            [0.42, -0.46],
          ].map(([sx, sz], i) => (
            <group key={i} position={[sx, 0, sz]}>
              <ModelSlot assetId="dining_bar_stool" placeholder={null} />
            </group>
          ))}
        </group>
      );

    case 'kfc_brick_bistro':
      return (
        <group>
          {/* Matte-black steel & oak 2-seater nook against the brick wall */}
          <mesh position={[0.12, 0.73, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.68, 0.06, 1.05]} />
            <meshStandardMaterial color="#b07d4f" roughness={0.55} />
          </mesh>
          <mesh position={[0.12, 0.36, 0]} castShadow>
            <boxGeometry args={[0.08, 0.72, 0.65]} />
            <meshStandardMaterial color="#18181b" roughness={0.4} metalness={0.65} />
          </mesh>
          <group position={[-0.36, 0, -0.28]} rotation={[0, Math.PI / 2, 0]}>
            <ModelSlot assetId="restaurant_chair" placeholder={null} />
          </group>
          <group position={[-0.36, 0, 0.28]} rotation={[0, Math.PI / 2, 0]}>
            <ModelSlot assetId="restaurant_chair" placeholder={null} />
          </group>
        </group>
      );

    case 'mcd_modern_bistro':
      return (
        <group>
          {/* Modern EOTF Birchwood & Mustard-Accent Bistro Table */}
          <mesh position={[0, 0.73, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.96, 0.06, 0.74]} />
            <meshStandardMaterial color="#ecd2a8" roughness={0.42} />
          </mesh>
          <mesh position={[0, 0.73, 0]}>
            <boxGeometry args={[0.98, 0.025, 0.76]} />
            <meshStandardMaterial color="#ffc72c" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.36, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.16, 0.72, 12]} />
            <meshStandardMaterial color="#27272a" roughness={0.35} metalness={0.55} />
          </mesh>
          <group position={[-0.32, 0, 0.44]} rotation={[0, Math.PI, 0]}>
            <ModelSlot assetId="restaurant_chair" placeholder={null} />
          </group>
          <group position={[0.32, 0, 0.44]} rotation={[0, Math.PI, 0]}>
            <ModelSlot assetId="restaurant_chair" placeholder={null} />
          </group>
        </group>
      );

    case 'mcd_family_booth':
      return <ModelSlot assetId="dining_diner_booth" placeholder={null} />;

    case 'mcd_charging_bar':
      return (
        <group>
          {/* Sleek EOTF Birchwood High Charging Bar along Golden Arches Wall */}
          <mesh position={[0.16, 0.84, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.56, 0.07, 1.32]} />
            <meshStandardMaterial color="#eed5ab" roughness={0.4} />
          </mesh>
          {/* Glowing wireless/USB charging discs */}
          {[-0.32, 0.32].map((cz, i) => (
            <mesh key={i} position={[0.16, 0.88, cz]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.07, 16]} />
              <meshStandardMaterial
                color="#ffc72c"
                emissive="#f59e0b"
                emissiveIntensity={0.65}
              />
            </mesh>
          ))}
          {[-0.55, 0.55].map((lz) => (
            <mesh key={lz} position={[0.16, 0.42, lz]} castShadow>
              <boxGeometry args={[0.06, 0.84, 0.06]} />
              <meshStandardMaterial color="#18181b" roughness={0.35} metalness={0.6} />
            </mesh>
          ))}
          <group position={[-0.34, 0, -0.32]}>
            <ModelSlot assetId="dining_bar_stool" placeholder={null} />
          </group>
          <group position={[-0.34, 0, 0.32]}>
            <ModelSlot assetId="dining_bar_stool" placeholder={null} />
          </group>
        </group>
      );
  }
}

/**
 * Walkable 3D Dining Venue Interior with 3 COMPLETELY DISTINCT real-world designs:
 * - `cafe`: Modern Artisan Biophilic Coffeehouse (oak slats, living green wall, right L-bar, marble bistro + velvet lounge)
 * - `kfc`: Modern Industrial-Chic Heritage KFC (concrete floor, red/white heritage stripes, textured brick wall, high communal oak table)
 * - `mcdonalds`: Modern EOTF McDonald's (freestanding digital self-order kiosks, birch acoustic wall, backlit 3D Golden Arches feature wall, charging bar)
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

  const venueLabels = t.diningVenues[venueId];
  const orderedItem =
    activeDiningMeal && activeDiningMeal.venueId === venueId
      ? getDiningItem(activeDiningMeal.itemId)
      : undefined;

  return (
    <group>
      {/* Distinct Floor Material per Venue */}
      <Suspense
        fallback={
          <mesh
            position={[2.45, -0.05, 1.5]}
            receiveShadow
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
          >
            <boxGeometry args={[13.1, 0.1, 22]} />
            <meshStandardMaterial color={cfg.floorTint} roughness={0.48} />
          </mesh>
        }
      >
        <DiningAndAtriumPbrFloors
          venueId={venueId}
          tint={cfg.floorTint}
          handlers={floorHandlers}
        />
      </Suspense>

      {/* Base Back Wall & Right Wall */}
      <mesh position={[2.45, 2.35, -3.12]} receiveShadow>
        <boxGeometry args={[13.2, 4.7, 0.24]} />
        <meshStandardMaterial color={cfg.wallColor} roughness={0.82} />
      </mesh>
      <mesh position={[4.12, 2.35, 1.5]} receiveShadow>
        <boxGeometry args={[0.24, 4.7, 16.0]} />
        <meshStandardMaterial color={cfg.wallColor} roughness={0.82} />
      </mesh>

      {/* =====================================================================
       * VENUE-SPECIFIC ARCHITECTURE, WALLS, COUNTERS, KIOSKS & LIGHTING
       * ===================================================================== */}

      {/* 1. AVM KAFE: Biophilic Living Green Wall, Vertical Oak Slats & Right-Corner Artisan Espresso Bar */}
      {venueId === 'cafe' && (
        <group>
          {/* Vertical Oak Acoustic Slat Paneling on Back Wall */}
          {Array.from({ length: 14 }, (_, i) => -0.1 + i * 0.28).map((sx, idx) => (
            <mesh key={idx} position={[sx, 1.85, -2.96]} castShadow>
              <boxGeometry args={[0.1, 3.5, 0.06]} />
              <meshStandardMaterial color="#b08968" roughness={0.62} />
            </mesh>
          ))}

          {/* Biophilic Living Green Moss & Botanical Wall behind Back-Left Velvet Lounge */}
          <group position={[-2.25, 1.85, -2.95]}>
            <mesh castShadow>
              <boxGeometry args={[2.95, 2.3, 0.08]} />
              <meshStandardMaterial color="#3a5a40" roughness={0.9} />
            </mesh>
            {[-1.0, -0.35, 0.35, 1.0].map((gx, i) => (
              <mesh key={i} position={[gx, (i % 2 === 0 ? 0.35 : -0.35), 0.06]}>
                <boxGeometry args={[0.58, 0.65, 0.06]} />
                <meshStandardMaterial
                  color={i % 2 === 0 ? '#588157' : '#4a7c59'}
                  roughness={0.88}
                />
              </mesh>
            ))}
          </group>

          {/* Backlit Floating Wooden Coffee-Bag Shelves on Right Wall */}
          {[1.45, 2.05].map((sy, idx) => (
            <group key={idx} position={[3.94, sy, 0.7]}>
              <mesh castShadow>
                <boxGeometry args={[0.24, 0.05, 2.1]} />
                <meshStandardMaterial color="#8d5b36" roughness={0.58} />
              </mesh>
              <mesh position={[0.06, 0.08, 0]}>
                <boxGeometry args={[0.02, 0.06, 1.95]} />
                <meshStandardMaterial
                  color="#fde68a"
                  emissive="#f59e0b"
                  emissiveIntensity={0.7}
                />
              </mesh>
            </group>
          ))}

          {/* Minimal Warm Wood Café Sign */}
          <group position={[1.85, 2.55, -2.92]}>
            <mesh castShadow>
              <boxGeometry args={[2.75, 0.66, 0.08]} />
              <meshStandardMaterial color="#5c3d28" roughness={0.45} />
            </mesh>
            <mesh position={[0, 0, 0.048]}>
              <planeGeometry args={[2.55, 0.52]} />
              <meshBasicMaterial map={signTex} />
            </mesh>
          </group>

          {/* Warm 2700K Hanging Café Pendant Lamps */}
          {[
            [-2.4, 2.65, -2.0],
            [-1.6, 2.65, 0.85],
            [1.5, 2.65, 1.0],
            [2.4, 2.65, -2.05],
          ].map(([lx, ly, lz], i) => (
            <group key={i} position={[lx, ly, lz]}>
              <ModelSlot assetId="kitchen_ceiling_lamp" placeholder={null} />
            </group>
          ))}

          {/* Lush Biophilic Indoor Plants */}
          <group position={[-3.55, 0, -2.55]} scale={0.95}>
            <ModelSlot assetId="item_ficus_tree" placeholder={null} />
          </group>
          <group position={[3.55, 0, 2.1]} scale={0.92}>
            <ModelSlot assetId="item_monstera" placeholder={null} />
          </group>
          <group position={[0.05, 0, -2.55]} scale={0.8}>
            <ModelSlot assetId="prop_potted_plant" placeholder={null} />
          </group>

          {/* Right/Back-Right Artisan Wood-Slat & Marble Espresso Bar */}
          <group position={[2.45, 0, -2.05]}>
            {/* Wood-slatted bar base */}
            <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.65, 0.96, 1.45]} />
              <meshStandardMaterial color="#8d5b36" roughness={0.62} />
            </mesh>
            {/* Honed marble countertop */}
            <mesh position={[0, 0.98, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.76, 0.06, 1.56]} />
              <meshStandardMaterial color="#faf6f0" roughness={0.25} />
            </mesh>
            <group position={[-0.25, 1.01, -0.25]} scale={0.85}>
              <ModelSlot assetId="dining_espresso_machine" placeholder={null} />
            </group>
            <group position={[-0.28, 1.01, 0.35]} scale={0.78}>
              <ModelSlot assetId="dining_cake_stand" placeholder={null} />
            </group>
            <group position={[0.32, 1.01, 0.15]} scale={0.82}>
              <ModelSlot assetId="dining_croissant" placeholder={null} />
            </group>
          </group>
          <group position={[1.85, 0, -0.55]} rotation={[0, -Math.PI / 2, 0]} scale={0.72}>
            <ModelSlot assetId="mall_pastry_case" placeholder={null} />
          </group>
        </group>
      )}

      {/* 2. KFC: Modern Industrial-Chic Heritage (Red/White Stripes + Textured Brick Wall + Matte Black Steel) */}
      {venueId === 'kfc' && (
        <group>
          {/* Iconic KFC Red & White Vertical Heritage Stripes on Back Wall */}
          {[-3.2, -2.4, -1.6, 1.6, 2.4, 3.2].map((sx, idx) => (
            <mesh key={idx} position={[sx, 1.85, -2.97]}>
              <boxGeometry args={[0.42, 3.6, 0.04]} />
              <meshStandardMaterial
                color={idx % 2 === 0 ? '#e4002b' : '#ffffff'}
                roughness={0.45}
              />
            </mesh>
          ))}

          {/* Textured Warm Industrial Brick Feature Wall on Right Wall */}
          <mesh position={[3.97, 1.85, 0.35]} receiveShadow>
            <boxGeometry args={[0.06, 3.6, 6.2]} />
            <meshStandardMaterial color="#9a3412" roughness={0.88} />
          </mesh>
          {Array.from({ length: 10 }, (_, row) => 0.35 + row * 0.32).map((by, rIdx) => (
            <mesh key={rIdx} position={[3.93, by, 0.35]}>
              <boxGeometry args={[0.02, 0.03, 6.1]} />
              <meshStandardMaterial color="#d6c7b8" roughness={0.95} />
            </mesh>
          ))}

          {/* Matte-Black Steel Industrial Structural Beams */}
          <mesh position={[0.05, 3.2, -2.92]}>
            <boxGeometry args={[8.1, 0.14, 0.14]} />
            <meshStandardMaterial color="#18181b" roughness={0.38} metalness={0.68} />
          </mesh>
          <mesh position={[3.92, 3.2, 0.2]}>
            <boxGeometry args={[0.14, 0.14, 6.4]} />
            <meshStandardMaterial color="#18181b" roughness={0.38} metalness={0.68} />
          </mesh>

          {/* Heritage KFC Logo & Slimline Digital Menu Boards */}
          <group position={[-0.9, 2.38, -2.94]}>
            <mesh castShadow>
              <boxGeometry args={[3.4, 0.78, 0.08]} />
              <meshStandardMaterial color="#e4002b" roughness={0.35} />
            </mesh>
            <mesh position={[0, 0, 0.048]}>
              <planeGeometry args={[3.16, 0.64]} />
              <meshBasicMaterial map={signTex} />
            </mesh>
          </group>
          {/* Matte-black slimline digital menu panels flanking KFC logo */}
          {[-2.85, 1.15].map((mx, i) => (
            <group key={i} position={[mx, 2.12, -2.94]}>
              <mesh castShadow>
                <boxGeometry args={[0.92, 0.62, 0.05]} />
                <meshStandardMaterial color="#18181b" roughness={0.25} />
              </mesh>
              <mesh position={[0, 0, 0.03]}>
                <planeGeometry args={[0.82, 0.52]} />
                <meshStandardMaterial
                  color="#27272a"
                  emissive="#ef4444"
                  emissiveIntensity={0.32}
                />
              </mesh>
            </group>
          ))}

          {/* Industrial Matte-Black Cage Pendant Domes over Communal Table & Counter */}
          {[
            [-1.85, 2.7, 0.85],
            [1.0, 2.7, 0.82],
            [-0.9, 2.7, -2.2],
          ].map(([lx, ly, lz], i) => (
            <group key={i} position={[lx, ly, lz]}>
              <mesh position={[0, 0.35, 0]}>
                <cylinderGeometry args={[0.015, 0.015, 0.7, 6]} />
                <meshStandardMaterial color="#18181b" metalness={0.7} />
              </mesh>
              <mesh>
                <coneGeometry args={[0.26, 0.2, 12, 1, true]} />
                <meshStandardMaterial color="#18181b" roughness={0.35} metalness={0.65} side={THREE.DoubleSide} />
              </mesh>
              <mesh position={[0, -0.04, 0]}>
                <sphereGeometry args={[0.07, 8, 8]} />
                <meshStandardMaterial color="#fef3c7" emissive="#fbbf24" emissiveIntensity={1.1} />
              </mesh>
            </group>
          ))}

          {/* Back-Left KFC Order & Pickup Counter */}
          <group position={[-0.9, 0, -2.35]}>
            <ModelSlot assetId="dining_fastfood_counter" placeholder={null} />
            <group position={[-1.55, 0, -0.1]} scale={0.92}>
              <ModelSlot assetId="dining_soda_machine" placeholder={null} />
            </group>
            <group position={[1.35, 0.96, 0.08]} scale={1.15}>
              <ModelSlot assetId="dining_kfc_bucket" placeholder={null} />
            </group>
          </group>
        </group>
      )}

      {/* 3. McDONALD'S: "Experience of the Future" (EOTF Digital Self-Order Kiosks + Sculpted Golden Arches Wall) */}
      {venueId === 'mcdonalds' && (
        <group>
          {/* Warm Birch Acoustic Wall Paneling on Back Wall */}
          {Array.from({ length: 16 }, (_, i) => -3.5 + i * 0.45).map((sx, idx) => (
            <mesh key={idx} position={[sx, 1.85, -2.97]}>
              <boxGeometry args={[0.22, 3.55, 0.04]} />
              <meshStandardMaterial color="#ead3ae" roughness={0.65} />
            </mesh>
          ))}

          {/* Signature Red & Golden Arches (M) Sculpted Feature Wall on Right Wall */}
          <group position={[3.96, 1.95, 0.15]} rotation={[0, -Math.PI / 2, 0]}>
            <mesh castShadow>
              <boxGeometry args={[4.6, 2.75, 0.07]} />
              <meshStandardMaterial color="#da291c" roughness={0.38} />
            </mesh>
            {/* Sculpted glowing Golden Arches M */}
            <mesh position={[-0.42, 0.05, 0.06]} rotation={[0, 0, 0]}>
              <torusGeometry args={[0.42, 0.09, 10, 20, Math.PI]} />
              <meshStandardMaterial
                color="#ffc72c"
                emissive="#f59e0b"
                emissiveIntensity={0.55}
                roughness={0.28}
              />
            </mesh>
            <mesh position={[0.42, 0.05, 0.06]} rotation={[0, 0, 0]}>
              <torusGeometry args={[0.42, 0.09, 10, 20, Math.PI]} />
              <meshStandardMaterial
                color="#ffc72c"
                emissive="#f59e0b"
                emissiveIntensity={0.55}
                roughness={0.28}
              />
            </mesh>
            {/* Arch legs */}
            {[-0.84, 0, 0.84].map((ax, i) => (
              <mesh key={i} position={[ax, -0.36, 0.06]}>
                <boxGeometry args={[0.17, 0.84, 0.12]} />
                <meshStandardMaterial
                  color="#ffc72c"
                  emissive="#f59e0b"
                  emissiveIntensity={0.55}
                  roughness={0.28}
                />
              </mesh>
            ))}
          </group>

          {/* Back Split Order & Pickup Sign + Digital Order Tracker Screen */}
          <group position={[0.8, 2.38, -2.93]}>
            <mesh castShadow>
              <boxGeometry args={[3.4, 0.78, 0.08]} />
              <meshStandardMaterial color="#da291c" roughness={0.35} />
            </mesh>
            <mesh position={[0, 0, 0.048]}>
              <planeGeometry args={[3.16, 0.64]} />
              <meshBasicMaterial map={signTex} />
            </mesh>
          </group>
          {/* Glowing Pickup Status Screen ("#104 HAZIR") */}
          <group position={[-1.45, 2.2, -2.93]}>
            <mesh castShadow>
              <boxGeometry args={[1.05, 0.66, 0.06]} />
              <meshStandardMaterial color="#18181b" roughness={0.25} />
            </mesh>
            <mesh position={[0, 0, 0.036]}>
              <planeGeometry args={[0.92, 0.54]} />
              <meshStandardMaterial
                color="#0f172a"
                emissive="#22c55e"
                emissiveIntensity={0.42}
              />
            </mesh>
          </group>

          {/* 2 Freestanding Matte-Black EOTF Digital Self-Order Touch Kiosks (Clickable!) */}
          {[-2.75, -2.05].map((kx, idx) => (
            <group key={idx} position={[kx, 0, -0.85]}>
              {/* Matte black pedestal */}
              <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.42, 0.84, 0.32]} />
                <meshStandardMaterial color="#18181b" roughness={0.35} metalness={0.45} />
              </mesh>
              {/* Tall touchscreen monolith */}
              <mesh position={[0, 1.24, 0]} castShadow>
                <boxGeometry args={[0.5, 0.96, 0.12]} />
                <meshStandardMaterial color="#09090b" roughness={0.22} metalness={0.5} />
              </mesh>
              {/* Glowing McDonald's touchscreen UI */}
              <mesh position={[0, 1.26, 0.068]}>
                <planeGeometry args={[0.42, 0.76]} />
                <meshStandardMaterial
                  color="#fef3c7"
                  emissive="#fbbf24"
                  emissiveIntensity={0.52}
                />
              </mesh>
              {/* Yellow top accent bar */}
              <mesh position={[0, 1.74, 0]}>
                <boxGeometry args={[0.52, 0.05, 0.14]} />
                <meshStandardMaterial color="#ffc72c" emissive="#f59e0b" emissiveIntensity={0.4} />
              </mesh>
              {/* Clickable hitbox opening DiningMenuModal */}
              <mesh
                position={[0, 0.95, 0]}
                onPointerDown={handleCounterDown}
                onPointerUp={handleCounterUp}
              >
                <boxGeometry args={[0.62, 1.9, 0.55]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
              </mesh>
            </group>
          ))}
          {active && (
            <Html position={[-2.4, 2.08, -0.85]} center zIndexRange={[6, 0]}>
              <button
                type="button"
                onClick={() => onSelectCounter(venueId)}
                className="pointer-events-auto whitespace-nowrap rounded-full border border-amber-200 bg-zinc-900/95 px-2.5 py-0.5 text-[10px] font-extrabold text-[#ffc72c] shadow-md transition active:scale-95"
              >
                📱 {lang === 'de' ? 'Self-Order Kiosk' : 'Dijital Kiosk'}
              </button>
            </Html>
          )}

          {/* Back-Right Split Pickup Counter */}
          <group position={[0.8, 0, -2.35]}>
            <ModelSlot assetId="dining_fastfood_counter" placeholder={null} />
            <group position={[1.55, 0, -0.1]} scale={0.92}>
              <ModelSlot assetId="dining_soda_machine" placeholder={null} />
            </group>
            <group position={[-1.35, 0.96, 0.08]} scale={1.12}>
              <ModelSlot assetId="dining_mcd_meal" placeholder={null} />
            </group>
          </group>
        </group>
      )}

      {/* ==================== PANORAMIC GLASS STOREFRONT ON LEFT WALL (LOOKS OUT INTO MALL) ==================== */}
      <group position={[-4.06, 0, 0]}>
        <mesh position={[0, 1.5, -2.98]} castShadow>
          <boxGeometry args={[0.16, 3.0, 0.16]} />
          <meshStandardMaterial color="#334155" roughness={0.35} metalness={0.65} />
        </mesh>
        <mesh position={[0, 1.5, 0.92]} castShadow>
          <boxGeometry args={[0.16, 3.0, 0.16]} />
          <meshStandardMaterial color="#334155" roughness={0.35} metalness={0.65} />
        </mesh>
        <mesh position={[0, 1.5, 3.02]} castShadow>
          <boxGeometry args={[0.16, 3.0, 0.16]} />
          <meshStandardMaterial color="#334155" roughness={0.35} metalness={0.65} />
        </mesh>
        <mesh position={[0, 3.16, 0.05]} castShadow>
          <boxGeometry args={[0.24, 0.42, 6.3]} />
          <meshStandardMaterial color={cfg.trimColor} roughness={0.4} />
        </mesh>
        <mesh position={[0, 1.55, -1.03]}>
          <boxGeometry args={[0.04, 2.5, 3.74]} />
          <meshStandardMaterial color="#bae6fd" transparent opacity={0.22} roughness={0.08} />
        </mesh>
        <mesh
          position={[0.16, 0.015, 2.02]}
          receiveShadow
          onPointerDown={handleExitDown}
          onPointerUp={handleExitUp}
        >
          <boxGeometry args={[0.92, 0.02, 1.88]} />
          <meshStandardMaterial color={cfg.trimColor} roughness={0.65} />
        </mesh>
        {active && (
          <Html position={[0.28, 1.85, 2.02]} center zIndexRange={[5, 0]}>
            <button
              type="button"
              onClick={onExitToMall}
              className="pointer-events-auto whitespace-nowrap rounded-full border border-white/70 bg-slate-900/90 px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow-md transition active:scale-95"
            >
              🏬 {lang === 'de' ? 'Zurück zur Mall' : cfg.exitDoor.label}
            </button>
          </Html>
        )}
      </group>

      {/* Exterior Mall Palms visible through the left glass window */}
      <group position={[-6.4, 0, -1.8]}>
        <ModelSlot assetId="mall_palm" placeholder={null} />
      </group>
      <group position={[-6.4, 0, 2.2]}>
        <ModelSlot assetId="mall_bench" placeholder={null} />
      </group>

      {/* ==================== CLICKABLE ORDER COUNTER HITBOX + CASHIER NPC ==================== */}
      <group position={[cfg.counterPosition[0], 0, cfg.counterPosition[2]]}>
        <mesh position={[0, 0.9, 0]} onPointerDown={handleCounterDown} onPointerUp={handleCounterUp}>
          <boxGeometry args={[2.8, 1.8, 1.55]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
        {active && (
          <Html position={[0, 1.72, 0.3]} center zIndexRange={[6, 0]}>
            <button
              type="button"
              onClick={() => onSelectCounter(venueId)}
              className="pointer-events-auto whitespace-nowrap rounded-full border border-white/80 px-3 py-1 text-[11px] font-extrabold text-white shadow-md transition active:scale-95"
              style={{ backgroundColor: cfg.trimColor }}
            >
              🧾 {venueLabels.counterLabel}
            </button>
          </Html>
        )}
      </group>

      <CashierNpc
        assetId={cfg.cashierAvatar}
        position={cfg.cashierPos}
        rotationY={cfg.cashierRotY}
        greeting={lang === 'de' ? cfg.greetingDe : cfg.greetingTr}
        active={active}
      />

      {/* ==================== 3 DISTINCT SIT-DOWN SEATING ZONES ==================== */}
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
            <DiningTableFurniture table={table} />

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
              <group position={[...table.seats[mySide].mealOffset]} scale={1.12}>
                <ModelSlot assetId={orderedItem.assetId} placeholder={null} />
              </group>
            )}

            {/* Partner's ordered 3D meal side-by-side for Co-op Dining Date! */}
            {isPartnerHere && partnerOrderedItem && (
              <group position={[...table.seats[partnerSide].mealOffset]} scale={1.12}>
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
