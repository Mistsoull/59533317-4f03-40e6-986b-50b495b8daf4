import { Suspense, useMemo, useRef } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import {
  MALL_F2_ARCADE_DOOR,
  MALL_F2_DECORATIVE_SHOPS,
  MALL_F2_TO_F1_ESCALATOR,
  type DecorativeMallShopDef,
} from '../config/mallLayout';
import { getTranslations } from '../i18n/translations';
import { useLanguageStore } from '../store/useLanguageStore';
import { Html } from './SafeHtml';
import { ModelSlot } from './assets/ModelSlot';
import { getStreetSignTexture } from './assets/streetSignTextures';
import { DecorativeMallShop } from './stations/DecorativeMallShop';

interface MallFloor2RoomProps {
  active: boolean;
  onTapFloor: (x: number, z: number) => void;
  onTapLockedShop: (shop: DecorativeMallShopDef) => void;
  onSelectArcade: () => void;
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
      diff: configureTiledTexture(rawMaps.diff.clone(), 16, 6, true),
      nor: configureTiledTexture(rawMaps.nor.clone(), 16, 6, false),
      rough: configureTiledTexture(rawMaps.rough.clone(), 16, 6, false),
    }),
    [rawMaps],
  );

  // 4 deck strips framing the central 21m x 6.4m open atrium well (x in [-10.5, 10.5], z in [-3.2, 3.2])
  const deckStrips: Array<[number, number, number, number]> = [
    [0, -7.8, 39.0, 9.2],
    [0, 7.8, 39.0, 9.2],
    [-15.0, 0, 9.0, 6.4],
    [15.0, 0, 9.0, 6.4],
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
  onSelectArcade,
  onSelectEscalatorDown,
}: MallFloor2RoomProps) {
  const lang = useLanguageStore((s) => s.lang);
  const t = getTranslations(lang);
  const downPosRef = useRef<{ x: number; y: number } | null>(null);
  const escDownRef = useRef<{ x: number; y: number } | null>(null);
  const arcadeDownRef = useRef<{ x: number; y: number } | null>(null);
  const arcadeSignTex = getStreetSignTexture('mall_arcade', lang);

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
              [0, -7.8, 39.0, 9.2],
              [0, 7.8, 39.0, 9.2],
              [-15.0, 0, 9.0, 6.4],
              [15.0, 0, 9.0, 6.4],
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

      {/* 4-Sided Glass Atrium Balustrades framing the 21m x 6.4m open well */}
      {[
        [0, -3.22, 21.08, 0.05],
        [0, 3.22, 21.08, 0.05],
        [-10.52, 0, 0.05, 6.48],
        [10.52, 0, 0.05, 6.48],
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
          <boxGeometry args={[38, 0.1, 24]} />
          <meshStandardMaterial color="#efeae2" roughness={0.35} />
        </mesh>
        <group position={[0, 0, 0]}>
          <ModelSlot assetId="mall_fountain" placeholder={null} />
        </group>
        <group position={[-8.5, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <ModelSlot assetId="mall_coffee_kiosk" placeholder={null} />
        </group>
        <group position={[8.5, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <ModelSlot assetId="mall_sofa" placeholder={null} />
        </group>
        {[
          [-2.6, -2.6],
          [2.6, -2.6],
          [-2.6, 2.6],
          [2.6, 2.6],
          [-8.5, -2.1],
          [8.5, 2.1],
        ].map(([px, pz], idx) => (
          <group key={idx} position={[px, 0, pz]}>
            <ModelSlot assetId="mall_palm" placeholder={null} />
          </group>
        ))}
      </group>

      {/* Long Brass Gallery Walkway Strips */}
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

      {/* Boutique Separator Marble Pillars on All 4 Sides */}
      {[-13.3, -9.5, -5.7, -1.9, 1.9, 5.7, 9.5, 13.3].map((px) => (
        <group key={`f2ns-${px}`}>
          {[-10.1, 10.1].map((pz) => (
            <mesh key={pz} position={[px, 1.65, pz]} castShadow receiveShadow>
              <boxGeometry args={[0.2, 3.3, 1.95]} />
              <meshStandardMaterial color="#ece7df" roughness={0.55} />
            </mesh>
          ))}
        </group>
      ))}
      {[-7.6, -3.8, 0.0, 3.8, 7.6].map((pz) => (
        <group key={`f2ew-${pz}`}>
          {[-17.1, 17.1].map((px) => (
            <mesh key={px} position={[px, 1.65, pz]} castShadow receiveShadow>
              <boxGeometry args={[1.95, 3.3, 0.2]} />
              <meshStandardMaterial color="#ece7df" roughness={0.55} />
            </mesh>
          ))}
        </group>
      ))}

      {/* 20 Locked 2nd-Floor Decorative Shops across ALL 4 SIDES */}
      {MALL_F2_DECORATIVE_SHOPS.map((shop) => (
        <DecorativeMallShop
          key={shop.id}
          shop={shop}
          active={active}
          onTapLockedShop={onTapLockedShop}
        />
      ))}

      {/* ==================== ENTERABLE 2ND-FLOOR ARCADE STOREFRONT ([-3.8, 0, -10.0]) ==================== */}
      <group position={[MALL_F2_ARCADE_DOOR.position[0], 0, MALL_F2_ARCADE_DOOR.position[2]]}>
        <mesh position={[0, 0.015, 0]} receiveShadow>
          <boxGeometry args={[3.8, 0.03, 1.9]} />
          <meshStandardMaterial color="#e0e7ff" roughness={0.38} />
        </mesh>
        <mesh position={[0, 1.55, -1.05]} receiveShadow>
          <boxGeometry args={[3.85, 3.1, 0.12]} />
          <meshStandardMaterial color="#dbeafe" roughness={0.7} />
        </mesh>
        <mesh position={[0, 2.75, 0.88]} castShadow>
          <boxGeometry args={[3.82, 0.72, 0.18]} />
          <meshStandardMaterial color="#1d4ed8" roughness={0.35} />
        </mesh>
        <mesh position={[0, 2.75, 0.98]}>
          <planeGeometry args={[3.55, 0.6]} />
          <meshBasicMaterial map={arcadeSignTex} />
        </mesh>
        <group position={[-1.05, 0, -0.25]} scale={0.95}>
          <ModelSlot assetId="mall_arcade" placeholder={null} />
        </group>
        <group position={[1.05, 0, -0.25]} scale={0.95}>
          <ModelSlot assetId="mall_arcade" placeholder={null} />
        </group>
        {/* Welcome mat + clickable hitbox */}
        <mesh
          position={[0, 0.018, 1.3]}
          receiveShadow
          onPointerDown={(e) => {
            if (!active) return;
            e.stopPropagation();
            arcadeDownRef.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerUp={(e) => {
            if (!active) return;
            e.stopPropagation();
            if (!arcadeDownRef.current) return;
            const moved = Math.hypot(
              e.clientX - arcadeDownRef.current.x,
              e.clientY - arcadeDownRef.current.y,
            );
            arcadeDownRef.current = null;
            if (moved > 14) return;
            onSelectArcade();
          }}
        >
          <boxGeometry args={[1.35, 0.02, 0.65]} />
          <meshStandardMaterial color="#4f46e5" roughness={0.6} />
        </mesh>
        <mesh
          position={[0, 1.55, 0.1]}
          onPointerDown={(e) => {
            if (!active) return;
            e.stopPropagation();
            arcadeDownRef.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerUp={(e) => {
            if (!active) return;
            e.stopPropagation();
            if (!arcadeDownRef.current) return;
            const moved = Math.hypot(
              e.clientX - arcadeDownRef.current.x,
              e.clientY - arcadeDownRef.current.y,
            );
            arcadeDownRef.current = null;
            if (moved > 14) return;
            onSelectArcade();
          }}
        >
          <boxGeometry args={[3.6, 3.1, 2.2]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
        {active && (
          <Html position={[0, 3.3, 0.95]} center zIndexRange={[6, 0]}>
            <button
              type="button"
              onClick={onSelectArcade}
              className="pointer-events-auto whitespace-nowrap rounded-full border border-white/80 bg-indigo-600/95 px-2.5 py-0.5 text-[11px] font-extrabold text-white shadow-md transition active:scale-95"
            >
              🕹️ {lang === 'de' ? 'Spielhalle (Offen!)' : 'Oyun & Arcade (Açık!)'}
            </button>
          </Html>
        )}
      </group>

      {/* Gallery Corner Palms framing the open atrium */}
      {[
        [-11.2, -3.9],
        [11.2, -3.9],
        [-11.2, 3.9],
        [11.2, 3.9],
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
