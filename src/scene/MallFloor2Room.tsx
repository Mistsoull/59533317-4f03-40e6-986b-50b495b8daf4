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

function MallF2TerrazzoRing({ handlers }: { handlers: FloorHandlers }) {
  const base = import.meta.env.BASE_URL;
  const rawMaps = useTexture({
    diff: `${base}textures/mall_terrazzo_diff.jpg`,
    nor: `${base}textures/mall_terrazzo_nor.jpg`,
    rough: `${base}textures/mall_terrazzo_rough.jpg`,
  });

  const maps = useMemo(
    () => ({
      diff: configureTiledTexture(rawMaps.diff.clone(), 8, 4, true),
      nor: configureTiledTexture(rawMaps.nor.clone(), 8, 4, false),
      rough: configureTiledTexture(rawMaps.rough.clone(), 8, 4, false),
    }),
    [rawMaps],
  );

  // 4 deck strips framing the central 6.2m x 6.2m open atrium well
  const deckStrips: Array<[number, number, number, number]> = [
    [0, -6.3, 19.0, 6.4],
    [0, 6.3, 19.0, 6.4],
    [-6.3, 0, 6.4, 6.2],
    [6.3, 0, 6.4, 6.2],
  ];

  return (
    <group>
      {deckStrips.map(([dx, dz, dw, dd], idx) => (
        <mesh
          key={idx}
          position={[dx, -0.05, dz]}
          receiveShadow
          onPointerDown={handlers.onPointerDown}
          onPointerUp={handlers.onPointerUp}
        >
          <boxGeometry args={[dw, 0.1, dd]} />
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
      ))}
    </group>
  );
}

/**
 * 360° 4-Sided Walkable 2nd Floor Mall Gallery Ring (AVM 2. Kat):
 * - Poly Haven 1K PBR terrazzo balcony ring surrounding a central open atrium well
 * - 4-sided crystal glass balustrades looking down onto the 1st-floor fountain & palms below
 * - 11 Decorative shops lining all 4 sides + clickable East Escalator back to 1F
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
      {/* 4-Sided Terrazzo Gallery Ring */}
      <Suspense
        fallback={
          <group>
            {[
              [0, -6.3, 19.0, 6.4],
              [0, 6.3, 19.0, 6.4],
              [-6.3, 0, 6.4, 6.2],
              [6.3, 0, 6.4, 6.2],
            ].map(([dx, dz, dw, dd], idx) => (
              <mesh
                key={idx}
                position={[dx, -0.05, dz]}
                receiveShadow
                onPointerDown={handleDown}
                onPointerUp={handleUp}
              >
                <boxGeometry args={[dw, 0.1, dd]} />
                <meshStandardMaterial color="#f5efe6" roughness={0.35} />
              </mesh>
            ))}
          </group>
        }
      >
        <MallF2TerrazzoRing handlers={floorHandlers} />
      </Suspense>

      {/* 4-Sided Glass Atrium Balustrades framing the open well */}
      {[
        [0, -3.12, 6.28, 0.05],
        [0, 3.12, 6.28, 0.05],
        [-3.12, 0, 0.05, 6.28],
        [3.12, 0, 0.05, 6.28],
      ].map(([rx, rz, rw, rd], idx) => (
        <group key={idx}>
          <mesh position={[rx, 0.48, rz]}>
            <boxGeometry args={[rw, 0.92, rd]} />
            <meshStandardMaterial color="#bae6fd" transparent opacity={0.34} roughness={0.08} />
          </mesh>
          <mesh position={[rx, 0.96, rz]} castShadow>
            <boxGeometry args={[rw + 0.04, 0.07, rd + 0.04]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.25} metalness={0.85} />
          </mesh>
        </group>
      ))}

      {/* Sunlit 1st-Floor Atrium Visible Below through the Central Well (y = -3.4) */}
      <group position={[0, -3.4, 0]}>
        <mesh position={[0, -0.05, 0]} receiveShadow>
          <boxGeometry args={[18, 0.1, 18]} />
          <meshStandardMaterial color="#efeae2" roughness={0.35} />
        </mesh>
        <group position={[0, 0, 0]}>
          <ModelSlot assetId="mall_fountain" placeholder={null} />
        </group>
        {[
          [-2.2, -2.2],
          [2.2, -2.2],
          [-2.2, 2.2],
          [2.2, 2.2],
        ].map(([px, pz], idx) => (
          <group key={idx} position={[px, 0, pz]}>
            <ModelSlot assetId="mall_palm" placeholder={null} />
          </group>
        ))}
      </group>

      {/* 4-Sided Brass Walkway Ring */}
      {[
        [0, -4.65, 10.2, 0.72],
        [0, 4.65, 10.2, 0.72],
        [-4.65, 0, 0.72, 10.0],
        [4.65, 0, 0.72, 10.0],
      ].map(([wx, wz, ww, wd], i) => (
        <mesh key={i} position={[wx, 0.008, wz]} receiveShadow>
          <boxGeometry args={[ww, 0.012, wd]} />
          <meshStandardMaterial color="#e6d5b8" roughness={0.32} metalness={0.22} />
        </mesh>
      ))}

      {/* Low-Profile Outer Perimeter Walls (3.35m height for unobstructed 360° camera orbit) */}
      <mesh position={[0, 1.675, -8.25]} receiveShadow>
        <boxGeometry args={[17.2, 3.35, 0.25]} />
        <meshStandardMaterial color="#faf8f5" roughness={0.75} />
      </mesh>
      <mesh position={[0, 1.675, 8.25]} receiveShadow>
        <boxGeometry args={[17.2, 3.35, 0.25]} />
        <meshStandardMaterial color="#faf8f5" roughness={0.75} />
      </mesh>
      <mesh position={[-8.25, 1.675, 0]} receiveShadow>
        <boxGeometry args={[0.25, 3.35, 17.2]} />
        <meshStandardMaterial color="#f5f2eb" roughness={0.78} />
      </mesh>
      <mesh position={[8.25, 1.675, 0]} receiveShadow>
        <boxGeometry args={[0.25, 3.35, 17.2]} />
        <meshStandardMaterial color="#f5f2eb" roughness={0.78} />
      </mesh>

      {/* Boutique Separator Marble Pillars on All 4 Sides */}
      {[-5.7, -1.9, 1.9, 5.7].map((px) => (
        <group key={`f2ns-${px}`}>
          {[-7.1, 7.1].map((pz) => (
            <mesh key={pz} position={[px, 1.65, pz]} castShadow receiveShadow>
              <boxGeometry args={[0.2, 3.3, 1.95]} />
              <meshStandardMaterial color="#ece7df" roughness={0.55} />
            </mesh>
          ))}
        </group>
      ))}
      {[-5.7, -1.9, 1.9, 5.7].map((pz) => (
        <group key={`f2ew-${pz}`}>
          {[-7.1, 7.1].map((px) => (
            <mesh key={px} position={[px, 1.65, pz]} castShadow receiveShadow>
              <boxGeometry args={[1.95, 3.3, 0.2]} />
              <meshStandardMaterial color="#ece7df" roughness={0.55} />
            </mesh>
          ))}
        </group>
      ))}

      {/* 11 Locked 2nd-Floor Decorative Shops across ALL 4 SIDES */}
      {MALL_F2_DECORATIVE_SHOPS.map((shop) => (
        <DecorativeMallShop
          key={shop.id}
          shop={shop}
          active={active}
          onTapLockedShop={onTapLockedShop}
        />
      ))}

      {/* Gallery Corner Palms framing the open atrium */}
      {[
        [-3.65, -3.65],
        [3.65, -3.65],
        [-3.65, 3.65],
        [3.65, 3.65],
      ].map(([px, pz], idx) => (
        <group key={idx} position={[px, 0, pz]}>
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
