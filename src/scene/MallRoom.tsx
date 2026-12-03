import { Suspense, useMemo, useRef } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import {
  MALL_F1_DECORATIVE_SHOPS,
  MALL_TO_F2_ESCALATOR,
  type DecorativeMallShopDef,
} from '../config/mallLayout';
import { getTranslations } from '../i18n/translations';
import { useLanguageStore } from '../store/useLanguageStore';
import { Html } from './SafeHtml';
import { ModelSlot } from './assets/ModelSlot';
import { DecorativeMallShop } from './stations/DecorativeMallShop';

interface MallRoomProps {
  active: boolean;
  onTapFloor: (x: number, z: number) => void;
  onTapLockedShop: (shop: DecorativeMallShopDef) => void;
  onSelectEscalatorUp: () => void;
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

function MallMarbleFloor({ handlers }: { handlers: FloorHandlers }) {
  const base = import.meta.env.BASE_URL;
  const rawMaps = useTexture({
    diff: `${base}textures/mall_marble_diff.jpg`,
    nor: `${base}textures/mall_marble_nor.jpg`,
    rough: `${base}textures/mall_marble_rough.jpg`,
  });

  const maps = useMemo(
    () => ({
      diff: configureTiledTexture(rawMaps.diff.clone(), 22, 15, true),
      nor: configureTiledTexture(rawMaps.nor.clone(), 22, 15, false),
      rough: configureTiledTexture(rawMaps.rough.clone(), 22, 15, false),
    }),
    [rawMaps],
  );

  return (
    <mesh
      position={[0, -0.05, 0]}
      receiveShadow
      onPointerDown={handlers.onPointerDown}
      onPointerUp={handlers.onPointerUp}
    >
      <boxGeometry args={[44, 0.1, 30]} />
      <meshStandardMaterial
        map={maps.diff}
        normalMap={maps.nor}
        normalScale={new THREE.Vector2(0.28, 0.28)}
        roughnessMap={maps.rough}
        color="#fffcf7"
        roughness={0.32}
        metalness={0.05}
      />
    </mesh>
  );
}

/**
 * 360° 4-Sided Square Grand Shopping Mall Ground Floor (AVM 1. Kat):
 * - Shops on all 4 sides facing inward toward the sunlit central fountain plaza
 * - Low-profile perimeter walls (3.35m) so 360° camera rotation never clips or blocks view
 * - Poly Haven 1K PBR marble floor + 4-sided brass walkway ring
 * - Realistic CC0 fountain, coffee kiosk, palms, benches, sofa & clickable escalator to 2F
 */
export function MallRoom({
  active,
  onTapFloor,
  onTapLockedShop,
  onSelectEscalatorUp,
}: MallRoomProps) {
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
    onSelectEscalatorUp();
  };

  const floorHandlers: FloorHandlers = {
    onPointerDown: handleDown,
    onPointerUp: handleUp,
  };

  const [ex, ey, ez] = MALL_TO_F2_ESCALATOR.position;
  const [eix, eiz] = MALL_TO_F2_ESCALATOR.interactionPoint;

  return (
    <group>
      {/* Realistic Poly Haven Marble Tile Concourse Floor */}
      <Suspense
        fallback={
          <mesh
            position={[0, -0.05, 0]}
            receiveShadow
            onPointerDown={handleDown}
            onPointerUp={handleUp}
          >
            <boxGeometry args={[44, 0.1, 30]} />
            <meshStandardMaterial color="#f5f2eb" roughness={0.32} />
          </mesh>
        }
      >
        <MallMarbleFloor handlers={floorHandlers} />
      </Suspense>

      {/* Long Grand Brass Concourse Promenade Strips */}
      {[
        [0, -5.2, 29.0, 0.85],
        [0, 5.2, 29.0, 0.85],
        [-13.6, 0, 0.85, 11.2],
        [13.6, 0, 0.85, 11.2],
      ].map(([wx, wz, ww, wd], i) => (
        <mesh key={i} position={[wx, 0.008, wz]} receiveShadow>
          <boxGeometry args={[ww, 0.012, wd]} />
          <meshStandardMaterial color="#e6d5b8" roughness={0.32} metalness={0.22} />
        </mesh>
      ))}

      {/* Low-Profile Outer Perimeter Walls (3.35m height for unobstructed 360° camera orbit) */}
      <mesh position={[0, 1.675, -11.25]} receiveShadow>
        <boxGeometry args={[37.2, 3.35, 0.25]} />
        <meshStandardMaterial color="#faf8f5" roughness={0.75} />
      </mesh>
      <mesh position={[0, 1.675, 11.25]} receiveShadow>
        <boxGeometry args={[37.2, 3.35, 0.25]} />
        <meshStandardMaterial color="#faf8f5" roughness={0.75} />
      </mesh>
      <mesh position={[-18.25, 1.675, 0]} receiveShadow>
        <boxGeometry args={[0.25, 3.35, 23.2]} />
        <meshStandardMaterial color="#f5f2eb" roughness={0.78} />
      </mesh>
      <mesh position={[18.25, 1.675, 0]} receiveShadow>
        <boxGeometry args={[0.25, 3.35, 23.2]} />
        <meshStandardMaterial color="#f5f2eb" roughness={0.78} />
      </mesh>

      {/* Boutique Separator Marble Pillars on North/South & East/West */}
      {[-13.3, -9.5, -5.7, -1.9, 1.9, 5.7, 9.5, 13.3].map((px) => (
        <group key={`ns-${px}`}>
          {[-10.1, 10.1].map((pz) => (
            <mesh key={pz} position={[px, 1.65, pz]} castShadow receiveShadow>
              <boxGeometry args={[0.2, 3.3, 1.95]} />
              <meshStandardMaterial color="#ece7df" roughness={0.55} />
            </mesh>
          ))}
        </group>
      ))}
      {[-7.6, -3.8, 0.0, 3.8].map((pz) => (
        <group key={`ew-${pz}`}>
          {[-17.1, 17.1].map((px) => (
            <mesh key={px} position={[px, 1.65, pz]} castShadow receiveShadow>
              <boxGeometry args={[1.95, 3.3, 0.2]} />
              <meshStandardMaterial color="#ece7df" roughness={0.55} />
            </mesh>
          ))}
        </group>
      ))}

      {/* 14 Locked Ground-Floor Decorative Shops across all 4 sides */}
      {MALL_F1_DECORATIVE_SHOPS.map((shop) => (
        <DecorativeMallShop
          key={shop.id}
          shop={shop}
          active={active}
          onTapLockedShop={onTapLockedShop}
        />
      ))}

      {/* ==================== CENTRAL ATRIUM FOUNTAIN, PROMENADE KIOSK, LOUNGE & PALMS ==================== */}
      <group position={[0, 0, 0]}>
        <ModelSlot assetId="mall_fountain" placeholder={null} />
      </group>
      <group position={[-8.5, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <ModelSlot assetId="mall_coffee_kiosk" placeholder={null} />
      </group>
      <group position={[8.5, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <ModelSlot assetId="mall_sofa" placeholder={null} />
      </group>
      <group position={[5.5, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <ModelSlot assetId="mall_bench" placeholder={null} />
      </group>
      <group position={[-5.5, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <ModelSlot assetId="mall_bench" placeholder={null} />
      </group>
      {/* Gilded Urn Palms framing the fountain, kiosks & long promenade */}
      {[
        [-2.6, -2.6],
        [2.6, -2.6],
        [-2.6, 2.6],
        [2.6, 2.6],
        [-8.5, -2.1],
        [-8.5, 2.1],
        [8.5, -2.1],
        [8.5, 2.1],
        [-14.6, -8.8],
        [14.6, -8.8],
        [14.6, 8.8],
      ].map(([px, pz], idx) => (
        <group key={idx} position={[px, 0, pz]}>
          <ModelSlot assetId="mall_palm" placeholder={null} />
        </group>
      ))}

      {/* ==================== CLICKABLE CC0 ESCALATOR TO 2ND FLOOR ==================== */}
      <group position={[ex, ey, ez]}>
        <group rotation={[0, -Math.PI / 2, 0]}>
          <ModelSlot assetId="mall_escalator" placeholder={null} />
        </group>
        <mesh position={[0, 1.4, 0]} onPointerDown={handleEscDown} onPointerUp={handleEscUp}>
          <boxGeometry args={[2.2, 2.8, 2.2]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
        <mesh
          position={[eix - ex, 0.028, eiz - ez]}
          rotation={[-Math.PI / 2, 0, 0]}
          onPointerDown={handleEscDown}
          onPointerUp={handleEscUp}
        >
          <ringGeometry args={[0.26, 0.38, 24]} />
          <meshBasicMaterial color="#0284c7" transparent opacity={0.75} depthWrite={false} />
        </mesh>
        {active && (
          <Html position={[-0.3, 2.25, 0]} center zIndexRange={[5, 0]}>
            <button
              type="button"
              onClick={onSelectEscalatorUp}
              className="pointer-events-auto whitespace-nowrap rounded-full border border-white/60 bg-sky-600/95 px-3 py-1 text-[11px] font-extrabold text-white shadow-md transition active:scale-95"
            >
              ⬆️ {t.mallEscalatorUp}
            </button>
          </Html>
        )}
      </group>
    </group>
  );
}
