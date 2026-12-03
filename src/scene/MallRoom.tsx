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
      diff: configureTiledTexture(rawMaps.diff.clone(), 16, 12, true),
      nor: configureTiledTexture(rawMaps.nor.clone(), 16, 12, false),
      rough: configureTiledTexture(rawMaps.rough.clone(), 16, 12, false),
    }),
    [rawMaps],
  );

  return (
    <mesh
      position={[0, -0.05, 1.5]}
      receiveShadow
      onPointerDown={handlers.onPointerDown}
      onPointerUp={handlers.onPointerUp}
    >
      <boxGeometry args={[36, 0.1, 24]} />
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
 * 2-Story Grand Shopping Mall Ground Floor (AVM 1. Kat):
 * - Poly Haven 1K PBR marble tile concourse + brass walkway trim
 * - 3 Enterable shops (Florist, Tech Zone, Moda Butik) + 3 Locked decorative shops
 * - Realistic CC0 tiered fountain, gilded palm urns, promenade benches, coffee kiosk
 * - Clickable CC0 Escalator ascending to 2nd Floor (mall_f2)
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
            position={[0, -0.05, 1.5]}
            receiveShadow
            onPointerDown={handleDown}
            onPointerUp={handleUp}
          >
            <boxGeometry args={[36, 0.1, 24]} />
            <meshStandardMaterial color="#f5f2eb" roughness={0.32} />
          </mesh>
        }
      >
        <MallMarbleFloor handlers={floorHandlers} />
      </Suspense>

      {/* Polished brass concourse walkway strip connecting all 6 ground-floor shops */}
      <mesh position={[0, 0.008, -0.45]} receiveShadow>
        <boxGeometry args={[22.8, 0.012, 0.72]} />
        <meshStandardMaterial color="#e6d5b8" roughness={0.32} metalness={0.18} />
      </mesh>
      <mesh position={[0, 0.011, -0.82]}>
        <boxGeometry args={[22.8, 0.01, 0.05]} />
        <meshStandardMaterial color="#d4a373" roughness={0.25} metalness={0.65} />
      </mesh>
      <mesh position={[0, 0.011, -0.08]}>
        <boxGeometry args={[22.8, 0.01, 0.05]} />
        <meshStandardMaterial color="#d4a373" roughness={0.25} metalness={0.65} />
      </mesh>

      {/* ==================== TALL ENCLOSING ATRIUM WALLS (23m concourse) ==================== */}
      <mesh position={[0, 3.6, -3.55]} receiveShadow>
        <boxGeometry args={[34, 7.2, 0.25]} />
        <meshStandardMaterial color="#faf8f5" roughness={0.75} />
      </mesh>
      <mesh position={[-11.7, 3.6, 1.5]} receiveShadow>
        <boxGeometry args={[0.25, 7.2, 18]} />
        <meshStandardMaterial color="#f5f2eb" roughness={0.78} />
      </mesh>
      <mesh position={[11.7, 3.6, 1.5]} receiveShadow>
        <boxGeometry args={[0.25, 7.2, 18]} />
        <meshStandardMaterial color="#f5f2eb" roughness={0.78} />
      </mesh>

      {/* ==================== 2ND FLOOR GLASS MEZZANINE BALCONY & SKYLIGHT BEAMS ==================== */}
      <mesh position={[0, 3.35, -2.55]} castShadow receiveShadow>
        <boxGeometry args={[23.4, 0.24, 2.2]} />
        <meshStandardMaterial color="#f1ede6" roughness={0.5} />
      </mesh>
      <mesh position={[0, 3.88, -1.46]}>
        <boxGeometry args={[23.2, 0.82, 0.04]} />
        <meshStandardMaterial color="#bae6fd" transparent opacity={0.42} roughness={0.12} />
      </mesh>
      <mesh position={[0, 4.3, -1.46]} castShadow>
        <boxGeometry args={[23.3, 0.06, 0.09]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.25} metalness={0.85} />
      </mesh>
      {[-9.5, -5.7, -1.9, 1.9, 5.7, 9.5].map((bx) => (
        <mesh key={bx} position={[bx, 5.4, -0.5]} castShadow>
          <boxGeometry args={[0.18, 0.16, 7.5]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.35} metalness={0.6} />
        </mesh>
      ))}

      {/* Boutique Separator Marble Pillars between all 6 Ground-Floor Shops */}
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

      {/* 3 Locked Ground-Floor Decorative Shops */}
      {MALL_F1_DECORATIVE_SHOPS.map((shop) => (
        <DecorativeMallShop
          key={shop.id}
          shop={shop}
          active={active}
          onTapLockedShop={onTapLockedShop}
        />
      ))}

      {/* ==================== REALISTIC CC0 ATRIUM FOUNTAIN, KIOSK, PALMS & LOUNGE ==================== */}
      <group position={[0, 0, 1.48]}>
        <ModelSlot assetId="mall_fountain" placeholder={null} />
      </group>
      <group position={[-5.8, 0, 1.65]} rotation={[0, Math.PI, 0]}>
        <ModelSlot assetId="mall_coffee_kiosk" placeholder={null} />
      </group>
      {/* Gilded Urn Palms flanking central concourse */}
      {[-2.3, 2.3, -8.2, 7.8].map((px) => (
        <group key={px} position={[px, 0, 2.55]}>
          <ModelSlot assetId="mall_palm" placeholder={null} />
        </group>
      ))}
      {/* Promenade Benches & Lounge Sofas */}
      <group position={[-3.3, 0, 2.7]}>
        <ModelSlot assetId="mall_bench" placeholder={null} />
      </group>
      <group position={[4.2, 0, 2.7]} rotation={[0, Math.PI, 0]}>
        <ModelSlot assetId="mall_sofa" placeholder={null} />
      </group>
      <group position={[6.8, 0, 2.7]}>
        <ModelSlot assetId="mall_bench" placeholder={null} />
      </group>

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
