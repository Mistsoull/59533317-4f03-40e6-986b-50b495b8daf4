import { Suspense, useMemo, useRef } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import {
  MALL_F2_DECORATIVE_SHOPS,
  MALL_F2_TO_F1_ESCALATOR,
  type DecorativeMallShopDef,
} from '../config/mallLayout';
import { getTranslations } from '../i18n/translations';
import { useLanguageStore } from '../store/useLanguageStore';
import { Html } from './SafeHtml';
import { ModelSlot } from './assets/ModelSlot';
import { DecorativeMallShop } from './stations/DecorativeMallShop';

interface MallFloor2RoomProps {
  active: boolean;
  onTapFloor: (x: number, z: number) => void;
  onTapLockedShop: (shop: DecorativeMallShopDef) => void;
  onSelectEscalatorDown: () => void;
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

function MallF2TerrazzoFloor({ handlers }: { handlers: FloorHandlers }) {
  const base = import.meta.env.BASE_URL;
  const rawMaps = useTexture({
    diff: `${base}textures/mall_terrazzo_diff.jpg`,
    nor: `${base}textures/mall_terrazzo_nor.jpg`,
    rough: `${base}textures/mall_terrazzo_rough.jpg`,
  });

  const maps = useMemo(
    () => ({
      diff: configureTiledTexture(rawMaps.diff.clone(), 14, 7, true),
      nor: configureTiledTexture(rawMaps.nor.clone(), 14, 7, false),
      rough: configureTiledTexture(rawMaps.rough.clone(), 14, 7, false),
    }),
    [rawMaps],
  );

  return (
    <mesh
      position={[0, -0.05, -0.35]}
      receiveShadow
      onPointerDown={handlers.onPointerDown}
      onPointerUp={handlers.onPointerUp}
    >
      <boxGeometry args={[28, 0.1, 6.4]} />
      <meshStandardMaterial
        map={maps.diff}
        normalMap={maps.nor}
        normalScale={new THREE.Vector2(0.28, 0.28)}
        roughnessMap={maps.rough}
        color="#fffcf7"
        roughness={0.35}
        metalness={0.04}
      />
    </mesh>
  );
}

/**
 * Walkable 2nd Floor Mall Gallery (AVM 2. Kat):
 * - Poly Haven 1K PBR terrazzo tile gallery floor
 * - Glass atrium balustrade overlooking the 1st-floor marble atrium & fountain below
 * - 6 Locked decorative 2nd-floor shops with realistic CC0 props
 * - Clickable CC0 Escalator descending back to 1st Floor
 */
export function MallFloor2Room({
  active,
  onTapFloor,
  onTapLockedShop,
  onSelectEscalatorDown,
}: MallFloor2RoomProps) {
  const lang = useLanguageStore((s) => s.lang);
  const t = getTranslations(lang);
  const downPosRef = useRef<{ x: number; y: number } | null>(null);
  const escDownRef = useRef<{ x: number; y: number } | null>(null);

  const handleDown = (e: ThreeEvent<PointerEvent>) => {
    downPosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleUp = (e: ThreeEvent<PointerEvent>) => {
    if (!downPosRef.current) return;
    const moved = Math.hypot(e.clientX - downPosRef.current.x, e.clientY - downPosRef.current.y);
    downPosRef.current = null;
    if (moved > 14) return;
    onTapFloor(e.point.x, e.point.z);
  };

  const handleEscDown = (e: ThreeEvent<PointerEvent>) => {
    if (!active) return;
    e.stopPropagation();
    escDownRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleEscUp = (e: ThreeEvent<PointerEvent>) => {
    if (!active) return;
    e.stopPropagation();
    if (!escDownRef.current) return;
    const moved = Math.hypot(e.clientX - escDownRef.current.x, e.clientY - escDownRef.current.y);
    escDownRef.current = null;
    if (moved > 14) return;
    onSelectEscalatorDown();
  };

  const floorHandlers: FloorHandlers = {
    onPointerDown: handleDown,
    onPointerUp: handleUp,
  };

  const [ex, ey, ez] = MALL_F2_TO_F1_ESCALATOR.position;
  const [eix, eiz] = MALL_F2_TO_F1_ESCALATOR.interactionPoint;

  return (
    <group>
      {/* 2nd Floor PBR Terrazzo Gallery Deck */}
      <Suspense
        fallback={
          <mesh
            position={[0, -0.05, -0.35]}
            receiveShadow
            onPointerDown={handleDown}
            onPointerUp={handleUp}
          >
            <boxGeometry args={[28, 0.1, 6.4]} />
            <meshStandardMaterial color="#f5efe6" roughness={0.35} />
          </mesh>
        }
      >
        <MallF2TerrazzoFloor handlers={floorHandlers} />
      </Suspense>

      {/* Glass Atrium Balustrade along front edge (z = 2.82) overlooking 1st floor below */}
      <mesh position={[0, 0.48, 2.82]}>
        <boxGeometry args={[24.0, 0.92, 0.05]} />
        <meshStandardMaterial color="#bae6fd" transparent opacity={0.34} roughness={0.08} />
      </mesh>
      <mesh position={[0, 0.96, 2.82]} castShadow>
        <boxGeometry args={[24.1, 0.07, 0.1]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.25} metalness={0.85} />
      </mesh>

      {/* Sunlit 1st-Floor Atrium Void visible below the balcony (y = -3.4) */}
      <group position={[0, -3.4, 0]}>
        <mesh position={[0, -0.05, 5.2]} receiveShadow>
          <boxGeometry args={[36, 0.1, 16]} />
          <meshStandardMaterial color="#efeae2" roughness={0.35} />
        </mesh>
        <group position={[0, 0, 5.2]}>
          <ModelSlot assetId="mall_fountain" placeholder={null} />
        </group>
        <group position={[-4.5, 0, 4.8]}>
          <ModelSlot assetId="mall_palm" placeholder={null} />
        </group>
        <group position={[4.5, 0, 4.8]}>
          <ModelSlot assetId="mall_palm" placeholder={null} />
        </group>
      </group>

      {/* Brass gallery walkway strip */}
      <mesh position={[0, 0.008, -0.45]} receiveShadow>
        <boxGeometry args={[22.8, 0.012, 0.72]} />
        <meshStandardMaterial color="#e6d5b8" roughness={0.32} metalness={0.18} />
      </mesh>

      {/* Enclosing Walls */}
      <mesh position={[0, 3.4, -3.55]} receiveShadow>
        <boxGeometry args={[34, 6.8, 0.25]} />
        <meshStandardMaterial color="#faf8f5" roughness={0.75} />
      </mesh>
      <mesh position={[-11.7, 3.4, 1.5]} receiveShadow>
        <boxGeometry args={[0.25, 6.8, 18]} />
        <meshStandardMaterial color="#f5f2eb" roughness={0.78} />
      </mesh>
      <mesh position={[11.7, 3.4, 1.5]} receiveShadow>
        <boxGeometry args={[0.25, 6.8, 18]} />
        <meshStandardMaterial color="#f5f2eb" roughness={0.78} />
      </mesh>

      {/* Boutique Separator Marble Pillars between all 6 2nd-Floor Shops */}
      {[-11.4, -7.6, -3.8, 0.0, 3.8, 7.6, 11.4].map((px) => (
        <group key={px} position={[px, 0, -2.35]}>
          <mesh position={[0, 1.65, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.2, 3.3, 1.95]} />
            <meshStandardMaterial color="#ece7df" roughness={0.55} />
          </mesh>
          <mesh position={[0, 1.65, 0.99]}>
            <boxGeometry args={[0.07, 3.25, 0.03]} />
            <meshStandardMaterial color="#d4a373" roughness={0.28} metalness={0.75} />
          </mesh>
        </group>
      ))}

      {/* 6 Locked 2nd-Floor Decorative Shops */}
      {MALL_F2_DECORATIVE_SHOPS.map((shop) => (
        <DecorativeMallShop
          key={shop.id}
          shop={shop}
          active={active}
          onTapLockedShop={onTapLockedShop}
        />
      ))}

      {/* Gallery Seating & Planters (matching mall_f2_lounge_west & mall_f2_lounge_center AABBs) */}
      <group position={[-5.7, 0, 1.25]}>
        <ModelSlot assetId="mall_bench" placeholder={null} />
      </group>
      <group position={[0.0, 0, 1.25]} rotation={[0, Math.PI, 0]}>
        <ModelSlot assetId="mall_sofa" placeholder={null} />
      </group>
      {[-3.2, 3.2].map((px) => (
        <group key={px} position={[px, 0, 2.25]}>
          <ModelSlot assetId="mall_palm" placeholder={null} />
        </group>
      ))}

      {/* ==================== CLICKABLE CC0 ESCALATOR DOWN TO 1ST FLOOR ==================== */}
      <group position={[ex, ey, ez]}>
        <group rotation={[0, Math.PI / 2, 0]} scale={[1, 0.72, 0.85]}>
          <ModelSlot assetId="mall_escalator" placeholder={null} />
        </group>
        <mesh position={[0, 1.1, 0]} onPointerDown={handleEscDown} onPointerUp={handleEscUp}>
          <boxGeometry args={[2.2, 2.2, 2.2]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
        <mesh
          position={[eix - ex, 0.028, eiz - ez]}
          rotation={[-Math.PI / 2, 0, 0]}
          onPointerDown={handleEscDown}
          onPointerUp={handleEscUp}
        >
          <ringGeometry args={[0.26, 0.38, 24]} />
          <meshBasicMaterial color="#4f46e5" transparent opacity={0.75} depthWrite={false} />
        </mesh>
        {active && (
          <Html position={[-0.3, 1.95, 0]} center zIndexRange={[5, 0]}>
            <button
              type="button"
              onClick={onSelectEscalatorDown}
              className="pointer-events-auto whitespace-nowrap rounded-full border border-white/60 bg-indigo-600/95 px-3 py-1 text-[11px] font-extrabold text-white shadow-md transition active:scale-95"
            >
              ⬇️ {t.mallEscalatorDown}
            </button>
          </Html>
        )}
      </group>
    </group>
  );
}
