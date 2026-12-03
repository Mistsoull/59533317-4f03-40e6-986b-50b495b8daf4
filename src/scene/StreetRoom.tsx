import { Suspense, useMemo, useRef } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import type { RoomDoorDef } from '../config/kitchenLayout';
import {
  DECORATIVE_STREET_SHOPS,
  STREET_DOORS,
  type DecorativeShopDef,
} from '../config/streetLayout';
import { getAtmospherePalette, resolveTimeSlot } from '../domain/atmosphere';
import { getTranslations } from '../i18n/translations';
import { useLanguageStore } from '../store/useLanguageStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { useThemeStore } from '../store/useThemeStore';
import { Html } from './SafeHtml';
import { ModelSlot } from './assets/ModelSlot';
import {
  getSidewalkBumpTexture,
  getSidewalkTileTexture,
  getSkyGradientTexture,
  getStreetSignTexture,
  getStripedAwningTexture,
} from './assets/streetSignTextures';
import { StreetTraffic } from './entities/StreetTraffic';

interface StreetRoomProps {
  active: boolean;
  onTapFloor: (x: number, z: number) => void;
  onSelectDoor: (door: RoomDoorDef) => void;
  onTapLockedShop: (shopName: string) => void;
}

const DOOR_ACCENTS: Record<string, { pill: string; ring: string }> = {
  home: { pill: 'bg-rose-600/95', ring: '#e07a5f' },
  restaurant: { pill: 'bg-amber-600/95', ring: '#d97706' },
  market: { pill: 'bg-emerald-600/95', ring: '#40916c' },
  mall: { pill: 'bg-indigo-600/95', ring: '#4f46e5' },
};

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

interface GroundHandlers {
  onPointerDown: (e: ThreeEvent<PointerEvent>) => void;
  onPointerUp: (e: ThreeEvent<PointerEvent>) => void;
}

function StreetPbrSurfaces({
  theme,
  handlers,
}: {
  theme: 'light' | 'dark';
  handlers: GroundHandlers;
}) {
  const base = import.meta.env.BASE_URL;
  const rawMaps = useTexture({
    asphaltDiff: `${base}textures/asphalt_diff.jpg`,
    asphaltNor: `${base}textures/asphalt_nor.jpg`,
    asphaltRough: `${base}textures/asphalt_rough.jpg`,
    grassDiff: `${base}textures/grass_diff.jpg`,
    grassNor: `${base}textures/grass_nor.jpg`,
  });

  const maps = useMemo(
    () => ({
      asphaltDiff: configureTiledTexture(rawMaps.asphaltDiff.clone(), 24, 3, true),
      asphaltNor: configureTiledTexture(rawMaps.asphaltNor.clone(), 24, 3, false),
      asphaltRough: configureTiledTexture(rawMaps.asphaltRough.clone(), 24, 3, false),
      grassDiff: configureTiledTexture(rawMaps.grassDiff.clone(), 22, 8, true),
      grassNor: configureTiledTexture(rawMaps.grassNor.clone(), 22, 8, false),
    }),
    [rawMaps],
  );

  const northSidewalkMap = getSidewalkTileTexture(theme, 48, 4);
  const northSidewalkBump = getSidewalkBumpTexture(48, 4);
  const southSidewalkMap = getSidewalkTileTexture(theme, 48, 1.5);
  const southSidewalkBump = getSidewalkBumpTexture(48, 1.5);

  const grassTint = theme === 'light' ? '#b5e48c' : '#4a6b48';
  const roadTint = theme === 'light' ? '#c8cdd4' : '#585c66';

  return (
    <group>
      {/* Full ground grass lawn under the whole surrounding city */}
      <mesh position={[0, -0.14, 0]} receiveShadow>
        <boxGeometry args={[96, 0.08, 60]} />
        <meshStandardMaterial
          map={maps.grassDiff}
          normalMap={maps.grassNor}
          color={grassTint}
          roughness={0.94}
        />
      </mesh>

      {/* Main Uniform Single-Color Divided-Tile Sidewalk */}
      <mesh position={[0, -0.05, -1.6]} receiveShadow {...handlers}>
        <boxGeometry args={[76, 0.1, 6.2]} />
        <meshStandardMaterial
          map={northSidewalkMap}
          bumpMap={northSidewalkBump}
          bumpScale={0.025}
          color="#ffffff"
          roughness={0.86}
        />
      </mesh>

      {/* Asphalt Boulevard */}
      <mesh position={[0, -0.07, 4.4]} receiveShadow {...handlers}>
        <boxGeometry args={[76, 0.1, 6.0]} />
        <meshStandardMaterial
          map={maps.asphaltDiff}
          normalMap={maps.asphaltNor}
          roughnessMap={maps.asphaltRough}
          color={roadTint}
          roughness={0.88}
        />
      </mesh>

      {/* Opposite South Sidewalk + Park Strip across the street */}
      <mesh position={[0, -0.05, 8.6]} receiveShadow>
        <boxGeometry args={[76, 0.1, 2.4]} />
        <meshStandardMaterial
          map={southSidewalkMap}
          bumpMap={southSidewalkBump}
          bumpScale={0.025}
          color="#ffffff"
          roughness={0.86}
        />
      </mesh>
      <mesh position={[0, -0.06, 13.8]} receiveShadow>
        <boxGeometry args={[76, 0.1, 8.2]} />
        <meshStandardMaterial
          map={maps.grassDiff}
          normalMap={maps.grassNor}
          color={grassTint}
          roughness={0.92}
        />
      </mesh>

      {/* Secondary Parallel Back Avenue + East/West Cross Streets */}
      <mesh position={[0, -0.09, -8.2]} receiveShadow>
        <boxGeometry args={[80, 0.06, 3.6]} />
        <meshStandardMaterial map={maps.asphaltDiff} color={roadTint} roughness={0.9} />
      </mesh>
      <mesh position={[-25.5, -0.08, 0]} receiveShadow>
        <boxGeometry args={[3.8, 0.07, 44]} />
        <meshStandardMaterial map={maps.asphaltDiff} color={roadTint} roughness={0.9} />
      </mesh>
      <mesh position={[27.2, -0.08, 0]} receiveShadow>
        <boxGeometry args={[3.8, 0.07, 44]} />
        <meshStandardMaterial map={maps.asphaltDiff} color={roadTint} roughness={0.9} />
      </mesh>
    </group>
  );
}

function StreetFallbackSurfaces({
  theme,
  handlers,
}: {
  theme: 'light' | 'dark';
  handlers: GroundHandlers;
}) {
  const sidewalkMap = getSidewalkTileTexture(theme, 48, 4);
  const grassColor = theme === 'light' ? '#a7d889' : '#27402b';
  const roadColor = theme === 'light' ? '#b8bec7' : '#4a4e59';
  return (
    <group>
      <mesh position={[0, -0.14, 0]} receiveShadow>
        <boxGeometry args={[96, 0.08, 60]} />
        <meshStandardMaterial color={grassColor} roughness={0.92} />
      </mesh>
      <mesh position={[0, -0.05, -1.6]} receiveShadow {...handlers}>
        <boxGeometry args={[76, 0.1, 6.2]} />
        <meshStandardMaterial map={sidewalkMap} color="#ffffff" roughness={0.88} />
      </mesh>
      <mesh position={[0, -0.07, 4.4]} receiveShadow {...handlers}>
        <boxGeometry args={[76, 0.1, 6.0]} />
        <meshStandardMaterial color={roadColor} roughness={0.92} />
      </mesh>
    </group>
  );
}

function BuildingPlacementAndZ(target: RoomDoorDef['targetRoom']): {
  assetId: 'ext_bldg_home' | 'ext_bldg_restaurant' | 'ext_bldg_market' | 'ext_bldg_mall';
  z: number;
  badgeY: number;
  clickSize: readonly [number, number, number];
} {
  switch (target) {
    case 'home':
      return { assetId: 'ext_bldg_home', z: -4.8, badgeY: 3.65, clickSize: [3.6, 4.1, 4.9] };
    case 'restaurant':
      return { assetId: 'ext_bldg_restaurant', z: -4.35, badgeY: 3.45, clickSize: [4.2, 3.2, 4.1] };
    case 'market':
      return { assetId: 'ext_bldg_market', z: -3.6, badgeY: 3.15, clickSize: [4.0, 3.0, 2.5] };
    default:
      return { assetId: 'ext_bldg_mall', z: -3.75, badgeY: 3.75, clickSize: [6.4, 5.4, 2.6] };
  }
}

function DecorativePlacementZ(shopId: DecorativeShopDef['id']): {
  z: number;
  badgeY: number;
  signId: 'bookstore' | 'cafe' | 'bakery' | 'pharmacy';
} {
  switch (shopId) {
    case 'bookstore':
      return { z: -4.0, badgeY: 4.05, signId: 'bookstore' };
    case 'cafe':
      return { z: -3.85, badgeY: 3.55, signId: 'cafe' };
    case 'bakery':
      return { z: -3.95, badgeY: 3.05, signId: 'bakery' };
    case 'pharmacy':
      return { z: -3.65, badgeY: 2.7, signId: 'pharmacy' };
  }
}

export function StreetRoom({
  active,
  onTapFloor,
  onSelectDoor,
  onTapLockedShop,
}: StreetRoomProps) {
  const theme = useThemeStore((s) => s.theme);
  const atmosphereMode = useSettingsStore((s) => s.atmosphereMode);
  const lang = useLanguageStore((s) => s.lang);
  const t = getTranslations(lang);
  const downPosRef = useRef<{ x: number; y: number } | null>(null);

  const timeSlot = resolveTimeSlot(atmosphereMode, new Date().getHours());
  const atmosphere = getAtmospherePalette(timeSlot, theme);
  const skyTex = getSkyGradientTexture(theme, timeSlot);
  const signs = useMemo(
    () => ({
      mall: getStreetSignTexture('mall', lang),
      pharmacy: getStreetSignTexture('pharmacy', lang),
      pharmacyCross: getStreetSignTexture('pharmacy_cross', lang),
      restaurant: getStreetSignTexture('restaurant', lang),
      market: getStreetSignTexture('market', lang),
      cafe: getStreetSignTexture('cafe', lang),
      bakery: getStreetSignTexture('bakery', lang),
      bookstore: getStreetSignTexture('bookstore', lang),
      home: getStreetSignTexture('home', lang),
    }),
    [lang],
  );

  const cafeAwningTex = getStripedAwningTexture('#7f4f24', '#fff8ee');
  const bistroAwningTex = getStripedAwningTexture('#c1121f', '#fff8ee');
  const bakeryAwningTex = getStripedAwningTexture('#d97706', '#fef3c7');
  const marketAwningTex = getStripedAwningTexture('#2d6a4f', '#f8fafc');
  const bookAwningTex = getStripedAwningTexture('#6b2135', '#f5ebe0');

  const handleDown = (e: ThreeEvent<PointerEvent>) => {
    if (!active) return;
    downPosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleFloorUp = (e: ThreeEvent<PointerEvent>) => {
    if (!active || !downPosRef.current) return;
    const moved = Math.hypot(e.clientX - downPosRef.current.x, e.clientY - downPosRef.current.y);
    downPosRef.current = null;
    if (moved > 14) return;
    onTapFloor(e.point.x, e.point.z);
  };

  const handleShopClick = (shop: DecorativeShopDef, e: ThreeEvent<PointerEvent>) => {
    if (!active) return;
    e.stopPropagation();
    const label = lang === 'de' ? shop.labelDe : shop.labelTr;
    onTapLockedShop(label);
  };

  const groundHandlers: GroundHandlers = {
    onPointerDown: handleDown,
    onPointerUp: handleFloorUp,
  };

  const hedgeColor = theme === 'light' ? '#529b5b' : '#234229';
  const alleyWallColor = theme === 'light' ? '#f5ede2' : '#35302c';

  return (
    <group>
      {/* 360° Atmospheric Sky Horizon Walls (never clips even with 2-finger orbit) */}
      <mesh position={[0, 10.0, -27.5]}>
        <planeGeometry args={[124, 30]} />
        <meshBasicMaterial map={skyTex} />
      </mesh>
      <mesh position={[0, 10.0, 27.5]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[124, 30]} />
        <meshBasicMaterial map={skyTex} />
      </mesh>
      <mesh position={[-46, 10.0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[60, 30]} />
        <meshBasicMaterial map={skyTex} />
      </mesh>
      <mesh position={[46, 10.0, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[60, 30]} />
        <meshBasicMaterial map={skyTex} />
      </mesh>

      {/* Poly Haven 1K PBR Ground Surfaces */}
      <Suspense fallback={<StreetFallbackSurfaces theme={theme} handlers={groundHandlers} />}>
        <StreetPbrSurfaces theme={theme} handlers={groundHandlers} />
      </Suspense>

      {/* Raised Granite Curbstones (north & south sides of boulevard) */}
      <mesh position={[0, 0.03, 1.4]} receiveShadow>
        <boxGeometry args={[76, 0.1, 0.22]} />
        <meshStandardMaterial color="#dfd8ce" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.03, 7.4]} receiveShadow>
        <boxGeometry args={[76, 0.1, 0.22]} />
        <meshStandardMaterial color="#dfd8ce" roughness={0.82} />
      </mesh>

      {/* Continuous Courtyard Fence & Hedge sealing alleys behind buildings */}
      <mesh position={[0, 1.05, -6.15]} receiveShadow>
        <boxGeometry args={[52, 2.1, 0.3]} />
        <meshStandardMaterial color={alleyWallColor} roughness={0.88} />
      </mesh>
      <mesh position={[0, 2.15, -6.15]} castShadow>
        <boxGeometry args={[52, 0.1, 0.38]} />
        <meshStandardMaterial color="#c9936c" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.45, -4.75]} receiveShadow>
        <boxGeometry args={[48, 0.88, 0.32]} />
        <meshStandardMaterial color={hedgeColor} roughness={0.92} />
      </mesh>

      {/* Road Center Dashed Line & Pedestrian Crosswalk (in front of Bizim Dükkan) */}
      {Array.from({ length: 28 }).map((_, idx) => (
        <mesh key={idx} position={[-24 + idx * 1.8, -0.014, 3.5]}>
          <boxGeometry args={[0.92, 0.01, 0.13]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.72} />
        </mesh>
      ))}
      {Array.from({ length: 6 }).map((_, idx) => (
        <mesh key={idx} position={[-2.2, -0.013, 1.85 + idx * 0.56]}>
          <boxGeometry args={[1.45, 0.01, 0.24]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.72} />
        </mesh>
      ))}
      <mesh position={[-3.3, -0.013, 2.55]}>
        <boxGeometry args={[0.14, 0.01, 1.5]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.72} />
      </mesh>

      {/* ==================== 4 ENTERABLE NEIGHBORHOOD LANDMARKS ==================== */}
      {STREET_DOORS.map((door) => {
        const spec = BuildingPlacementAndZ(door.targetRoom);
        const accent = DOOR_ACCENTS[door.targetRoom] ?? DOOR_ACCENTS.home;
        const label = t.doors[door.targetRoom] ?? door.label;
        const [ix, iz] = door.interactionPoint;
        const [bx] = door.position;

        const selectThis = (e: ThreeEvent<PointerEvent>) => {
          if (!active) return;
          e.stopPropagation();
          onSelectDoor(door);
        };

        return (
          <group key={door.targetRoom}>
            {/* Real CC0 Quaternius Building */}
            <group position={[bx, 0, spec.z]} onPointerDown={handleDown} onPointerUp={selectThis}>
              <ModelSlot assetId={spec.assetId} placeholder={null} />
              <mesh position={[0, spec.clickSize[1] / 2, 0]}>
                <boxGeometry args={[...spec.clickSize]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
              </mesh>
            </group>

            {/* Walk-up Welcome Mat & Illuminated Entry Ring */}
            <mesh
              position={[ix, 0.014, iz - 0.35]}
              receiveShadow
              onPointerDown={handleDown}
              onPointerUp={selectThis}
            >
              <boxGeometry args={[1.15, 0.02, 0.72]} />
              <meshStandardMaterial color="#8c5a34" roughness={0.85} />
            </mesh>
            <mesh
              position={[ix, 0.022, iz]}
              rotation={[-Math.PI / 2, 0, 0]}
              onPointerDown={handleDown}
              onPointerUp={selectThis}
            >
              <ringGeometry args={[0.26, 0.37, 24]} />
              <meshBasicMaterial color={accent.ring} transparent opacity={0.72} depthWrite={false} />
            </mesh>

            <Html
              position={[bx, spec.badgeY, -2.15]}
              center
              zIndexRange={[5, 0]}
              wrapperClass="pointer-events-none"
              style={{ pointerEvents: 'none' }}
            >
              <div
                className={`rounded-full border border-white/50 px-2.5 py-0.5 text-[11px] font-extrabold text-white shadow-md whitespace-nowrap ${accent.pill} ${
                  active ? '' : 'hidden'
                }`}
              >
                {door.icon} {label}
              </div>
            </Html>
          </group>
        );
      })}

      {/* ==================== BESPOKE ARCHITECTURAL SIGNS & STOREFRONT PROPS ==================== */}

      {/* 1. EVİMİZ (-10.4): White picket fence, garden path, flowers & plaque */}
      <group position={[-10.4, 0, 0]}>
        {[-1.55, -1.25, 1.25, 1.55].map((fx) => (
          <group key={fx} position={[fx, 0, -2.05]}>
            <mesh position={[0, 0.28, 0]} castShadow>
              <boxGeometry args={[0.22, 0.56, 0.06]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.65} />
            </mesh>
          </group>
        ))}
        <mesh position={[-1.4, 0.36, -2.05]} castShadow>
          <boxGeometry args={[0.7, 0.06, 0.05]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.7} />
        </mesh>
        <mesh position={[1.4, 0.36, -2.05]} castShadow>
          <boxGeometry args={[0.7, 0.06, 0.05]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.7} />
        </mesh>
        <group position={[-1.35, 0, -1.78]}>
          <ModelSlot assetId="ext_prop_flowers" placeholder={null} />
        </group>
        <group position={[1.35, 0, -1.78]}>
          <ModelSlot assetId="ext_prop_flowers" placeholder={null} />
        </group>
        <group position={[1.75, 0, -2.25]}>
          <ModelSlot assetId="ext_prop_bush" placeholder={null} />
        </group>
        {/* Mailbox */}
        <mesh position={[-1.02, 0.45, -1.85]} castShadow>
          <cylinderGeometry args={[0.04, 0.04, 0.9, 8]} />
          <meshStandardMaterial color="#334155" roughness={0.5} />
        </mesh>
        <mesh position={[-1.02, 0.92, -1.82]} castShadow>
          <boxGeometry args={[0.24, 0.2, 0.34]} />
          <meshStandardMaterial color="#e07a5f" roughness={0.45} />
        </mesh>
        <mesh position={[0, 2.35, -2.28]}>
          <boxGeometry args={[1.15, 0.3, 0.05]} />
          <meshBasicMaterial map={signs.home} />
        </mesh>
      </group>

      {/* 2. BİZİM DÜKKAN / 1-STORY BISTRO RESTAURANT (-2.2): Striped bistro awning, fairy bulbs & outdoor dining tables */}
      <group position={[-2.2, 0, 0]}>
        <mesh position={[0, 2.68, -2.28]} castShadow>
          <boxGeometry args={[2.85, 0.68, 0.1]} />
          <meshStandardMaterial color="#7f1d1d" roughness={0.55} />
        </mesh>
        <mesh position={[0, 2.68, -2.22]}>
          <planeGeometry args={[2.72, 0.6]} />
          <meshBasicMaterial map={signs.restaurant} />
        </mesh>
        {/* Classic Red-and-Cream Striped Bistro Awning + Warm Bulb String */}
        <mesh position={[0, 2.02, -2.02]} rotation={[0.28, 0, 0]} castShadow>
          <boxGeometry args={[3.75, 0.09, 0.85]} />
          <meshStandardMaterial map={bistroAwningTex} roughness={0.62} />
        </mesh>
        {[-1.5, -0.9, -0.3, 0.3, 0.9, 1.5].map((bx) => (
          <mesh key={bx} position={[bx, 1.88, -1.62]}>
            <sphereGeometry args={[0.045, 8, 8]} />
            <meshStandardMaterial color="#fef08a" emissive="#fde047" emissiveIntensity={1.1} />
          </mesh>
        ))}
        {/* Two Sidewalk Bistro Dining Tables flanking clear center doorway */}
        {[-1.38, 1.38].map((tx) => (
          <group key={tx} position={[tx, 0, -1.78]}>
            <group scale={0.55}>
              <ModelSlot assetId="ext_prop_table_round" placeholder={null} />
            </group>
            <mesh position={[0, 0.43, 0]}>
              <cylinderGeometry args={[0.32, 0.34, 0.03, 12]} />
              <meshStandardMaterial color="#fff8ee" roughness={0.55} />
            </mesh>
            <mesh position={[0, 0.48, 0]}>
              <cylinderGeometry args={[0.035, 0.04, 0.09, 8]} />
              <meshStandardMaterial color="#fde047" emissive="#facc15" emissiveIntensity={0.9} />
            </mesh>
            <group position={[-0.46, 0, 0.04]} rotation={[0, Math.PI / 2, 0]}>
              <ModelSlot assetId="ext_prop_chair" placeholder={null} />
            </group>
            <group position={[0.46, 0, 0.04]} rotation={[0, -Math.PI / 2, 0]}>
              <ModelSlot assetId="ext_prop_chair" placeholder={null} />
            </group>
          </group>
        ))}
        {/* Outdoor Menu Stand + Flower Planters */}
        <mesh position={[0.68, 0.55, -1.76]} castShadow>
          <cylinderGeometry args={[0.035, 0.055, 1.1, 8]} />
          <meshStandardMaterial color="#2b2d42" roughness={0.4} metalness={0.6} />
        </mesh>
        <mesh position={[0.68, 1.1, -1.73]} rotation={[-0.45, 0, 0]} castShadow>
          <boxGeometry args={[0.42, 0.34, 0.04]} />
          <meshStandardMaterial color="#7f1d1d" roughness={0.65} />
        </mesh>
      </group>

      {/* 3. MAHALLE MARKETİ (5.9): Green striped canopy, grocery fascia & outdoor fruit crates */}
      <group position={[5.9, 0, 0]}>
        <mesh position={[0, 2.28, -2.3]} castShadow>
          <boxGeometry args={[3.15, 0.66, 0.1]} />
          <meshStandardMaterial color="#14532d" roughness={0.6} />
        </mesh>
        <mesh position={[0, 2.28, -2.24]}>
          <planeGeometry args={[3.04, 0.58]} />
          <meshBasicMaterial map={signs.market} />
        </mesh>
        <mesh position={[0, 1.85, -2.18]} rotation={[0.25, 0, 0]} castShadow>
          <boxGeometry args={[3.2, 0.09, 0.62]} />
          <meshStandardMaterial map={marketAwningTex} roughness={0.65} />
        </mesh>
        {/* Two angled outdoor produce crates */}
        {[-1.25, 1.25].map((cx, ci) => (
          <group key={cx} position={[cx, 0, -1.88]}>
            <mesh position={[0, 0.22, 0]} rotation={[0.15, 0, 0]} castShadow>
              <boxGeometry args={[0.78, 0.42, 0.48]} />
              <meshStandardMaterial color="#9c6644" roughness={0.82} />
            </mesh>
            {[
              [-0.2, '#e63946'],
              [0, '#f77f00'],
              [0.2, '#52b788'],
            ].map(([ox, col]) => (
              <mesh key={String(ox)} position={[Number(ox), 0.46, 0.04]} castShadow>
                <sphereGeometry args={[0.095, 8, 8]} />
                <meshStandardMaterial color={ci === 0 ? String(col) : '#fcbf49'} roughness={0.45} />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      {/* 4. BİZİM AVM (11.8): Towering 4-story landmark, glass entrance canopy, illuminated marquee & flags */}
      <group position={[11.8, 0, 0]}>
        {/* Grand Illuminated Marquee Sign */}
        <mesh position={[0, 4.95, -2.35]} castShadow>
          <boxGeometry args={[4.95, 1.22, 0.18]} />
          <meshStandardMaterial color="#0f172a" roughness={0.3} metalness={0.5} />
        </mesh>
        <mesh position={[0, 4.95, -2.25]}>
          <planeGeometry args={[4.8, 1.1]} />
          <meshBasicMaterial map={signs.mall} />
        </mesh>
        {/* Modern Glass & Steel Entrance Canopy Portico */}
        <mesh position={[0, 2.38, -2.02]} castShadow>
          <boxGeometry args={[5.4, 0.1, 1.15]} />
          <meshStandardMaterial color="#334155" roughness={0.3} metalness={0.75} />
        </mesh>
        <mesh position={[0, 2.44, -2.02]}>
          <boxGeometry args={[5.1, 0.03, 0.95]} />
          <meshStandardMaterial color="#7dd3fc" transparent opacity={0.62} roughness={0.12} />
        </mesh>
        {[-2.45, 2.45].map((px) => (
          <group key={px} position={[px, 0, -1.6]}>
            <mesh position={[0, 1.2, 0]} castShadow>
              <cylinderGeometry args={[0.06, 0.07, 2.4, 10]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.25} metalness={0.85} />
            </mesh>
            {/* Concrete luxury planter + flagpole */}
            <mesh position={[px > 0 ? 0.55 : -0.55, 0.25, -0.3]} castShadow>
              <boxGeometry args={[0.58, 0.5, 0.58]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.75} />
            </mesh>
            <mesh position={[px > 0 ? 0.55 : -0.55, 1.65, -0.55]} castShadow>
              <cylinderGeometry args={[0.03, 0.04, 3.3, 8]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.3} metalness={0.8} />
            </mesh>
            <mesh position={[px > 0 ? 0.85 : -0.25, 3.0, -0.55]}>
              <boxGeometry args={[0.58, 0.34, 0.03]} />
              <meshStandardMaterial color={px > 0 ? '#4f46e5' : '#ec4899'} roughness={0.5} />
            </mesh>
          </group>
        ))}
      </group>

      {/* ==================== 4 DISTINCT DECORATIVE SHOPS ==================== */}
      {DECORATIVE_STREET_SHOPS.map((shop) => {
        const spec = DecorativePlacementZ(shop.id);
        const label = lang === 'de' ? shop.labelDe : shop.labelTr;

        return (
          <group key={shop.id} position={[shop.x, 0, 0]} onPointerUp={(e) => handleShopClick(shop, e)}>
            {/* Unique CC0 Building Model */}
            <group position={[0, 0, spec.z]}>
              <ModelSlot assetId={shop.assetId} placeholder={null} />
              <mesh position={[0, 1.6, 0]}>
                <boxGeometry args={[shop.width, 3.2, 2.8]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
              </mesh>
            </group>

            {/* Per-shop architectural signboard */}
            <mesh position={[0, spec.badgeY - 0.52, -2.28]} castShadow>
              <boxGeometry args={[2.15, 0.56, 0.08]} />
              <meshStandardMaterial color="#1f2937" roughness={0.6} />
            </mesh>
            <mesh position={[0, spec.badgeY - 0.52, -2.23]}>
              <planeGeometry args={[2.06, 0.48]} />
              <meshBasicMaterial map={signs[spec.signId]} />
            </mesh>

            {/* Shop-specific sidewalk realism */}
            {shop.id === 'bookstore' && (
              <group>
                <mesh position={[0, 1.85, -2.18]} rotation={[0.26, 0, 0]} castShadow>
                  <boxGeometry args={[2.3, 0.09, 0.58]} />
                  <meshStandardMaterial map={bookAwningTex} roughness={0.65} />
                </mesh>
                {/* Outdoor Book Stand */}
                <mesh position={[0.75, 0.42, -1.92]} castShadow>
                  <boxGeometry args={[0.75, 0.84, 0.36]} />
                  <meshStandardMaterial color="#582f0e" roughness={0.78} />
                </mesh>
                {[-0.22, -0.05, 0.12, 0.25].map((bx, i) => (
                  <mesh key={bx} position={[0.75 + bx, 0.88, -1.9]} castShadow>
                    <boxGeometry args={[0.1, 0.24, 0.18]} />
                    <meshStandardMaterial
                      color={['#e63946', '#457b9d', '#e9c46a', '#2a9d8f'][i]}
                      roughness={0.6}
                    />
                  </mesh>
                ))}
              </group>
            )}

            {shop.id === 'cafe' && (
              <group>
                <mesh position={[0, 1.88, -2.16]} rotation={[0.25, 0, 0]} castShadow>
                  <boxGeometry args={[2.4, 0.09, 0.6]} />
                  <meshStandardMaterial map={cafeAwningTex} roughness={0.65} />
                </mesh>
                {/* Real CC0 Outdoor Cafe Tables, Chairs + Parasol Umbrella + Menu Board */}
                {[-0.68, 0.68].map((tx, ti) => (
                  <group key={tx} position={[tx, 0, -1.2]}>
                    <group scale={0.56}>
                      <ModelSlot assetId="ext_prop_table_round" placeholder={null} />
                    </group>
                    <group position={[-0.44, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
                      <ModelSlot assetId="ext_prop_chair" placeholder={null} />
                    </group>
                    <group position={[0.44, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
                      <ModelSlot assetId="ext_prop_chair" placeholder={null} />
                    </group>
                    {ti === 0 && (
                      <group>
                        <mesh position={[0, 1.35, 0]} castShadow>
                          <cylinderGeometry args={[0.025, 0.025, 1.4, 8]} />
                          <meshStandardMaterial color="#4a2c18" roughness={0.6} />
                        </mesh>
                        <mesh position={[0, 2.02, 0]} castShadow>
                          <coneGeometry args={[0.92, 0.36, 10]} />
                          <meshStandardMaterial map={cafeAwningTex} roughness={0.7} />
                        </mesh>
                      </group>
                    )}
                  </group>
                ))}
                {/* Sidewalk Chalkboard Menu */}
                <mesh position={[1.15, 0.42, -1.78]} rotation={[-0.18, -0.3, 0]} castShadow>
                  <boxGeometry args={[0.42, 0.78, 0.05]} />
                  <meshStandardMaterial color="#1e293b" roughness={0.85} />
                </mesh>
              </group>
            )}

            {shop.id === 'bakery' && (
              <group>
                <mesh position={[0, 1.82, -2.16]} rotation={[0.26, 0, 0]} castShadow>
                  <boxGeometry args={[2.35, 0.09, 0.58]} />
                  <meshStandardMaterial map={bakeryAwningTex} roughness={0.65} />
                </mesh>
                <mesh position={[-0.78, 0.32, -1.9]} castShadow>
                  <cylinderGeometry args={[0.26, 0.22, 0.64, 10]} />
                  <meshStandardMaterial color="#9c6644" roughness={0.8} />
                </mesh>
              </group>
            )}

            {shop.id === 'pharmacy' && (
              <group>
                {/* Projecting Illuminated Red-White Pharmacy Lightbox ("E") */}
                <mesh position={[-1.08, 1.9, -2.05]} castShadow>
                  <boxGeometry args={[0.22, 0.08, 0.42]} />
                  <meshStandardMaterial color="#e2e8f0" roughness={0.4} metalness={0.5} />
                </mesh>
                <mesh position={[-1.08, 1.9, -1.72]} castShadow>
                  <boxGeometry args={[0.1, 0.66, 0.66]} />
                  <meshStandardMaterial color="#dc2626" roughness={0.3} />
                </mesh>
                <mesh position={[-1.025, 1.9, -1.72]} rotation={[0, Math.PI / 2, 0]}>
                  <planeGeometry args={[0.6, 0.6]} />
                  <meshBasicMaterial map={signs.pharmacyCross} />
                </mesh>
                <mesh position={[-1.135, 1.9, -1.72]} rotation={[0, -Math.PI / 2, 0]}>
                  <planeGeometry args={[0.6, 0.6]} />
                  <meshBasicMaterial map={signs.pharmacyCross} />
                </mesh>
              </group>
            )}

            <Html
              position={[0, spec.badgeY, -2.1]}
              center
              zIndexRange={[5, 0]}
              wrapperClass="pointer-events-none"
              style={{ pointerEvents: 'none' }}
            >
              <div
                className={`rounded-full border border-white/40 bg-stone-900/80 px-2.5 py-0.5 text-[10px] font-bold text-stone-100 shadow whitespace-nowrap ${
                  active ? '' : 'hidden'
                }`}
              >
                {shop.icon} {label}
              </div>
            </Html>
          </group>
        );
      })}

      {/* ==================== END-CAP NEIGHBORHOOD BUILDINGS ==================== */}
      {[-18.2, -22.2].map((ex) => (
        <group key={ex} position={[ex, 0, -4.1]}>
          <ModelSlot assetId="ext_bldg_end_house" placeholder={null} />
        </group>
      ))}
      {[20.5, 24.4].map((ex) => (
        <group key={ex} position={[ex, 0, -4.2]}>
          <ModelSlot assetId="ext_bldg_end_apt" placeholder={null} />
        </group>
      ))}

      {/* ==================== REAL CC0 STREETSCAPE PROPS, CARS & TREES ==================== */}
      {/* Curbside Trees in Stone Planters */}
      {[
        { x: -15.6, id: 'ext_prop_tree_common' as const },
        { x: 4.3, id: 'ext_prop_tree_birch' as const },
        { x: 18.8, id: 'ext_prop_tree_common' as const },
      ].map((tr) => (
        <group key={tr.x} position={[tr.x, 0, 0.55]}>
          <mesh position={[0, 0.14, 0]} receiveShadow>
            <boxGeometry args={[0.92, 0.28, 0.92]} />
            <meshStandardMaterial color="#a8a29e" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.27, 0]}>
            <boxGeometry args={[0.74, 0.04, 0.74]} />
            <meshStandardMaterial color="#4a3728" roughness={0.95} />
          </mesh>
          <group position={[0, 0.2, 0]}>
            <ModelSlot assetId={tr.id} placeholder={null} />
          </group>
        </group>
      ))}

      {/* Park Benches */}
      {[-11.8, 0.4, 9.4].map((bx) => (
        <group key={bx} position={[bx, 0, 0.6]}>
          <ModelSlot assetId="ext_prop_bench" placeholder={null} />
        </group>
      ))}

      {/* CC0 Streetlights + Warm Lamp Glow (intensifies automatically in Sunset & Evening!) */}
      {[-12.9, -4.4, 3.5, 13.6].map((lx) => (
        <group key={lx} position={[lx, 0, 1.05]}>
          <ModelSlot assetId="ext_prop_streetlight" placeholder={null} />
          <mesh position={[0, 3.25, 0.24]}>
            <sphereGeometry args={[atmosphere.eveningLampsOn ? 0.19 : 0.14, 8, 8]} />
            <meshStandardMaterial
              color="#fff3b0"
              emissive="#ffd166"
              emissiveIntensity={atmosphere.lampEmissiveIntensity}
            />
          </mesh>
          {atmosphere.eveningLampsOn && (
            <pointLight
              position={[0, 3.1, 0.3]}
              color="#ffd166"
              intensity={2.4}
              distance={7.5}
              decay={2}
            />
          )}
        </group>
      ))}

      {/* Crosswalk Traffic Light */}
      <group position={[-0.45, 0, 1.1]}>
        <ModelSlot assetId="ext_prop_traffic_light" placeholder={null} />
      </group>

      {/* Two-way moving cars along both Boulevard lanes (outside walkable bounds) */}
      <StreetTraffic active={active} />

      {/* ==================== FULL SURROUNDING 3D CITY SKYLINE & SOUTH NEIGHBORHOOD ==================== */}
      {/* North 2nd-Row City Buildings behind Main Street */}
      {[
        { x: -20.5, z: -12.0, id: 'ext_city_block' as const },
        { x: -13.5, z: -12.4, id: 'ext_city_tower_a' as const },
        { x: -6.2, z: -12.2, id: 'ext_city_block' as const },
        { x: 1.5, z: -12.6, id: 'ext_city_tower_b' as const },
        { x: 8.8, z: -12.2, id: 'ext_city_tower_a' as const },
        { x: 16.0, z: -12.0, id: 'ext_city_block' as const },
        { x: 23.0, z: -12.4, id: 'ext_bldg_end_apt' as const },
      ].map((b, i) => (
        <group key={`n2_${i}`} position={[b.x, 0, b.z]}>
          <ModelSlot assetId={b.id} placeholder={null} />
        </group>
      ))}

      {/* North 3rd-Row High-Rise Horizon Skyline */}
      {[
        { x: -17.0, z: -19.5, id: 'ext_city_tower_b' as const },
        { x: -7.5, z: -19.8, id: 'ext_city_tower_a' as const },
        { x: 2.8, z: -19.4, id: 'ext_city_block' as const },
        { x: 12.5, z: -20.0, id: 'ext_city_tower_b' as const },
        { x: 21.5, z: -19.5, id: 'ext_city_tower_a' as const },
      ].map((b, i) => (
        <group key={`n3_${i}`} position={[b.x, 0, b.z]}>
          <ModelSlot assetId={b.id} placeholder={null} />
        </group>
      ))}

      {/* South Sidewalk Park Strip + Neighborhood Blocks Across the Boulevard */}
      {[-14.5, -5.5, 4.5, 13.5, 21.0].map((tx, i) => (
        <group key={`st_${i}`} position={[tx, 0, 8.6]}>
          <ModelSlot
            assetId={i % 2 === 0 ? 'ext_prop_tree_common' : 'ext_prop_tree_birch'}
            placeholder={null}
          />
        </group>
      ))}
      {[-10.0, 0.5, 9.5].map((bx, i) => (
        <group key={`sb_${i}`} position={[bx, 0, 8.4]} rotation={[0, Math.PI, 0]}>
          <ModelSlot assetId="ext_prop_bench" placeholder={null} />
        </group>
      ))}
      {[
        { x: -18.5, z: 13.8, id: 'ext_bldg_end_house' as const },
        { x: -11.5, z: 14.0, id: 'ext_city_block' as const },
        { x: -3.5, z: 14.2, id: 'ext_bldg_end_apt' as const },
        { x: 4.5, z: 13.8, id: 'ext_bldg_end_house' as const },
        { x: 12.5, z: 14.2, id: 'ext_city_tower_a' as const },
        { x: 20.5, z: 14.0, id: 'ext_city_block' as const },
      ].map((b, i) => (
        <group key={`south_${i}`} position={[b.x, 0, b.z]} rotation={[0, Math.PI, 0]}>
          <ModelSlot assetId={b.id} placeholder={null} />
        </group>
      ))}

      {/* Outer West & East City Blocks */}
      <group position={[-30.5, 0, -4.2]}>
        <ModelSlot assetId="ext_city_block" placeholder={null} />
      </group>
      <group position={[-30.5, 0, 12.5]} rotation={[0, Math.PI, 0]}>
        <ModelSlot assetId="ext_city_tower_a" placeholder={null} />
      </group>
      <group position={[32.0, 0, -4.2]}>
        <ModelSlot assetId="ext_city_tower_b" placeholder={null} />
      </group>
      <group position={[32.0, 0, 12.5]} rotation={[0, Math.PI, 0]}>
        <ModelSlot assetId="ext_city_block" placeholder={null} />
      </group>
    </group>
  );
}
