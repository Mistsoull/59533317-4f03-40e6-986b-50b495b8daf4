import { Suspense, useMemo, useRef } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import {
  ARCADE_EXIT_DOOR,
  ARCADE_MACHINES,
  ARCADE_NPC_ROUTES,
  type ArcadeGameId,
  type ArcadeMachineDef,
} from '../config/arcadeLayout';
import { useLanguageStore } from '../store/useLanguageStore';
import { Html } from './SafeHtml';
import { ModelSlot } from './assets/ModelSlot';
import { getStreetSignTexture } from './assets/streetSignTextures';
import { CashierNpc } from './entities/CashierNpc';
import { MallCustomNpcs } from './entities/MallNpcs';

interface MallArcadeInteriorRoomProps {
  active: boolean;
  onTapFloor: (x: number, z: number) => void;
  onSelectMachine: (machine: ArcadeMachineDef) => void;
  onExitToMallF2: () => void;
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

function ArcadeFloors({ handlers }: { handlers: FloorHandlers }) {
  const base = import.meta.env.BASE_URL;
  const rawMaps = useTexture({
    terrazzoDiff: `${base}textures/mall_terrazzo_diff.jpg`,
    terrazzoNor: `${base}textures/mall_terrazzo_nor.jpg`,
    terrazzoRough: `${base}textures/mall_terrazzo_rough.jpg`,
  });

  const maps = useMemo(
    () => ({
      shopDiff: configureTiledTexture(rawMaps.terrazzoDiff.clone(), 5, 6, true),
      shopNor: configureTiledTexture(rawMaps.terrazzoNor.clone(), 5, 6, false),
      shopRough: configureTiledTexture(rawMaps.terrazzoRough.clone(), 5, 6, false),
      mallDiff: configureTiledTexture(rawMaps.terrazzoDiff.clone(), 6, 9, true),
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
          normalScale={new THREE.Vector2(0.3, 0.3)}
          roughnessMap={maps.shopRough}
          color="#e0e7ff"
          roughness={0.38}
        />
      </mesh>
      <mesh position={[-9.3, -0.055, 1.5]} receiveShadow>
        <boxGeometry args={[10.4, 0.1, 22]} />
        <meshStandardMaterial map={maps.mallDiff} color="#f5efe6" roughness={0.36} />
      </mesh>
    </group>
  );
}

/**
 * Enterable 2nd-Floor Mall Arcade Interior (`mall_arcade`):
 * - Open panoramic left glass storefront overlooking the Mall 2nd Floor gallery
 * - Stationary Cashier NPC behind the token/prize counter with greeting bubble
 * - 2 playable CC0 arcade cabinets (Memory Match & Star Reflex) + 2 wandering NPCs
 */
export function MallArcadeInteriorRoom({
  active,
  onTapFloor,
  onSelectMachine,
  onExitToMallF2,
}: MallArcadeInteriorRoomProps) {
  const lang = useLanguageStore((s) => s.lang);
  const signTex = getStreetSignTexture('mall_arcade', lang);

  const downPosRef = useRef<{ x: number; y: number } | null>(null);
  const machineDownRef = useRef<{ x: number; y: number; id: ArcadeGameId } | null>(null);
  const exitDownRef = useRef<{ x: number; y: number } | null>(null);

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    downPosRef.current = { x: e.clientX, y: e.clientY };
  };
  const handlePointerUp = (e: ThreeEvent<PointerEvent>) => {
    if (!downPosRef.current) return;
    const moved = Math.hypot(e.clientX - downPosRef.current.x, e.clientY - downPosRef.current.y);
    downPosRef.current = null;
    if (moved > 14) return;
    onTapFloor(e.point.x, e.point.z);
  };

  const floorHandlers: FloorHandlers = {
    onPointerDown: handlePointerDown,
    onPointerUp: handlePointerUp,
  };

  return (
    <group>
      <Suspense
        fallback={
          <mesh
            position={[2.45, -0.05, 1.5]}
            receiveShadow
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
          >
            <boxGeometry args={[13.1, 0.1, 22]} />
            <meshStandardMaterial color="#e0e7ff" roughness={0.4} />
          </mesh>
        }
      >
        <ArcadeFloors handlers={floorHandlers} />
      </Suspense>

      {/* Back Wall & Right Wall */}
      <mesh position={[2.45, 2.35, -3.12]} receiveShadow>
        <boxGeometry args={[13.2, 4.7, 0.24]} />
        <meshStandardMaterial color="#eef2ff" roughness={0.78} />
      </mesh>
      <mesh position={[4.12, 2.35, 1.5]} receiveShadow>
        <boxGeometry args={[0.24, 4.7, 16.0]} />
        <meshStandardMaterial color="#e0e7ff" roughness={0.78} />
      </mesh>

      {/* Neon Accent Trim Strip along Back & Right Walls */}
      <mesh position={[0.05, 3.12, -2.98]}>
        <boxGeometry args={[8.1, 0.1, 0.05]} />
        <meshStandardMaterial color="#6366f1" emissive="#4f46e5" emissiveIntensity={0.65} />
      </mesh>
      <mesh position={[3.98, 3.12, 0.2]}>
        <boxGeometry args={[0.05, 0.1, 6.4]} />
        <meshStandardMaterial color="#0ea5e9" emissive="#0284c7" emissiveIntensity={0.65} />
      </mesh>

      {/* Branded Arcade Header Sign on Back Wall */}
      <group position={[0.0, 2.25, -2.98]}>
        <mesh castShadow>
          <boxGeometry args={[3.4, 0.78, 0.08]} />
          <meshStandardMaterial color="#1e1b4b" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0, 0.048]}>
          <planeGeometry args={[3.18, 0.62]} />
          <meshBasicMaterial map={signTex} />
        </mesh>
      </group>

      {/* Panoramic Open Glass Storefront on Left Wall looking out to Mall 2F */}
      <group position={[-4.06, 0, 0]}>
        <mesh position={[0, 1.5, -2.98]} castShadow>
          <boxGeometry args={[0.16, 3.0, 0.16]} />
          <meshStandardMaterial color="#312e81" roughness={0.35} metalness={0.5} />
        </mesh>
        <mesh position={[0, 1.5, 0.92]} castShadow>
          <boxGeometry args={[0.16, 3.0, 0.16]} />
          <meshStandardMaterial color="#312e81" roughness={0.35} metalness={0.5} />
        </mesh>
        <mesh position={[0, 1.5, 3.02]} castShadow>
          <boxGeometry args={[0.16, 3.0, 0.16]} />
          <meshStandardMaterial color="#312e81" roughness={0.35} metalness={0.5} />
        </mesh>
        <mesh position={[0, 3.16, 0.05]} castShadow>
          <boxGeometry args={[0.24, 0.42, 6.3]} />
          <meshStandardMaterial color="#1d4ed8" roughness={0.38} />
        </mesh>
        {/* Display window glass pane */}
        <mesh position={[0, 1.55, -1.03]}>
          <boxGeometry args={[0.04, 2.5, 3.74]} />
          <meshStandardMaterial color="#bae6fd" transparent opacity={0.22} roughness={0.08} />
        </mesh>
        {/* Walk-out threshold to Mall 2F */}
        <mesh
          position={[0.16, 0.015, 2.02]}
          receiveShadow
          onPointerDown={(e) => {
            if (!active) return;
            e.stopPropagation();
            exitDownRef.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerUp={(e) => {
            if (!active) return;
            e.stopPropagation();
            if (!exitDownRef.current) return;
            const moved = Math.hypot(
              e.clientX - exitDownRef.current.x,
              e.clientY - exitDownRef.current.y,
            );
            exitDownRef.current = null;
            if (moved > 14) return;
            onExitToMallF2();
          }}
        >
          <boxGeometry args={[0.92, 0.02, 1.88]} />
          <meshStandardMaterial color="#1d4ed8" roughness={0.65} />
        </mesh>
        {active && (
          <Html position={[0.28, 1.85, 2.02]} center zIndexRange={[5, 0]}>
            <button
              type="button"
              onClick={onExitToMallF2}
              className="pointer-events-auto whitespace-nowrap rounded-full border border-white/70 bg-indigo-600/95 px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow-md transition active:scale-95"
            >
              🏬 {lang === 'de' ? 'Zurück zur 2. Etage' : ARCADE_EXIT_DOOR.label}
            </button>
          </Html>
        )}
      </group>

      {/* Exterior Mall 2F Palms visible through the panoramic glass */}
      <group position={[-6.4, 0, -1.8]}>
        <ModelSlot assetId="mall_palm" placeholder={null} />
      </group>
      <group position={[-6.4, 0, 2.2]}>
        <ModelSlot assetId="mall_bench" placeholder={null} />
      </group>

      {/* Decorative Extra Arcade Cabinets along Left & Right Back Corners */}
      <group position={[-3.05, 0, -2.35]}>
        <ModelSlot assetId="mall_arcade" placeholder={null} />
      </group>
      <group position={[2.85, 0, -2.35]}>
        <ModelSlot assetId="mall_arcade" placeholder={null} />
      </group>

      {/* 2 Playable Arcade Machines (Memory Match & Star Reflex) */}
      {ARCADE_MACHINES.map((m) => (
        <group key={m.id} position={[m.position[0], 0, m.position[2]]}>
          <group scale={1.12}>
            <ModelSlot assetId="mall_arcade" placeholder={null} />
          </group>
          <mesh
            position={[0, 1.0, 0.1]}
            onPointerDown={(e) => {
              if (!active) return;
              e.stopPropagation();
              machineDownRef.current = { x: e.clientX, y: e.clientY, id: m.id };
            }}
            onPointerUp={(e) => {
              if (!active) return;
              e.stopPropagation();
              if (!machineDownRef.current || machineDownRef.current.id !== m.id) return;
              const moved = Math.hypot(
                e.clientX - machineDownRef.current.x,
                e.clientY - machineDownRef.current.y,
              );
              machineDownRef.current = null;
              if (moved > 14) return;
              onSelectMachine(m);
            }}
          >
            <boxGeometry args={[1.25, 2.1, 1.25]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {active && (
            <Html position={[0, 2.1, 0.2]} center zIndexRange={[6, 0]}>
              <button
                type="button"
                onClick={() => onSelectMachine(m)}
                className="pointer-events-auto whitespace-nowrap rounded-full border border-white/80 px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow-md transition active:scale-95"
                style={{ backgroundColor: m.accentColor }}
              >
                {m.icon} {lang === 'de' ? m.labelDe : m.labelTr}
              </button>
            </Html>
          )}
        </group>
      ))}

      {/* Right-Side Token & Prize Counter + Stationary Cashier NPC (clearly framed by interior camera) */}
      <group position={[3.12, 0, -0.35]} rotation={[0, -Math.PI / 2, 0]}>
        <ModelSlot assetId="mall_checkout_counter" placeholder={null} />
      </group>
      <CashierNpc
        assetId="cust_fox"
        position={[3.62, 0, -0.35]}
        rotationY={-Math.PI / 2}
        greeting={
          lang === 'de' ? 'Willkommen in der Spielhalle! 🕹️' : 'Oyun Salonuna Hoş Geldin! 🕹️'
        }
        active={active}
      />

      {/* 2 Wandering Arcade NPCs */}
      <MallCustomNpcs routes={ARCADE_NPC_ROUTES} active={active} />
    </group>
  );
}
