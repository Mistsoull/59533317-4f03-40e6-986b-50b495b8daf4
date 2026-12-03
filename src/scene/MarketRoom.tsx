import { Suspense, useMemo, useRef } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { ModelSlot } from './assets/ModelSlot';

interface MarketRoomProps {
  onTapFloor: (x: number, z: number) => void;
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

function useMarketChalkboardTexture(): THREE.CanvasTexture {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#2d4739';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#c89b6e';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 502, 118);

    ctx.fillStyle = '#fef6e4';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('MAHALLE MARKETİ', 256, 54);

    ctx.fillStyle = '#bde5cc';
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText('TAZE SEBZE • GÜNLÜK SÜT • DOĞAL ÜRÜNLER', 256, 92);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, []);
}

interface FloorHandlers {
  onPointerDown: (e: ThreeEvent<PointerEvent>) => void;
  onPointerUp: (e: ThreeEvent<PointerEvent>) => void;
}

function MarketPbrFloor({ handlers }: { handlers: FloorHandlers }) {
  const base = import.meta.env.BASE_URL;
  const rawMaps = useTexture({
    diff: `${base}textures/wood_floor_diff.jpg`,
    nor: `${base}textures/wood_floor_nor.jpg`,
    rough: `${base}textures/wood_floor_rough.jpg`,
  });

  const maps = useMemo(
    () => ({
      diff: configureTiledTexture(rawMaps.diff.clone(), 9, 8, true),
      nor: configureTiledTexture(rawMaps.nor.clone(), 9, 8, false),
      rough: configureTiledTexture(rawMaps.rough.clone(), 9, 8, false),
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
      <boxGeometry args={[24, 0.1, 22]} />
      <meshStandardMaterial
        map={maps.diff}
        normalMap={maps.nor}
        normalScale={new THREE.Vector2(0.35, 0.35)}
        roughnessMap={maps.rough}
        color="#fff4e4"
        roughness={0.78}
      />
    </mesh>
  );
}

/**
 * Full-screen enclosed 3-walled interior Neighborhood Grocery Shop ("Mahalle Marketi").
 * Upgraded with CC0 wooden shelving, crates, burlap sacks, display table, ripe crops, and
 * Poly Haven sunlit hinoki plank flooring while keeping 100% matching AABB obstacles.
 */
export function MarketRoom({ onTapFloor }: MarketRoomProps) {
  const chalkboardTex = useMarketChalkboardTexture();
  const downPosRef = useRef<{ x: number; y: number } | null>(null);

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

  const floorHandlers: FloorHandlers = {
    onPointerDown: handlePointerDown,
    onPointerUp: handlePointerUp,
  };

  return (
    <group>
      {/* Realistic Poly Haven Natural Wood Plank Floor */}
      <Suspense
        fallback={
          <mesh
            position={[0, -0.05, 1.5]}
            receiveShadow
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
          >
            <boxGeometry args={[24, 0.1, 22]} />
            <meshStandardMaterial color="#ebd2ae" roughness={0.82} />
          </mesh>
        }
      >
        <MarketPbrFloor handlers={floorHandlers} />
      </Suspense>

      {/* Woven warm aisle runner bordering the center produce display */}
      <mesh position={[0, 0.004, 0.35]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[6.2, 4.1]} />
        <meshStandardMaterial color="#faf0de" transparent opacity={0.32} roughness={0.95} />
      </mesh>

      {/* ==================== TALL ENCLOSING BACK WALL (z = -3.15) ==================== */}
      <mesh position={[0, 3.2, -3.15]} receiveShadow>
        <boxGeometry args={[18, 6.4, 0.2]} />
        <meshStandardMaterial color="#fff9ee" roughness={0.88} />
      </mesh>
      <mesh position={[0, 0.62, -3.03]} receiveShadow>
        <boxGeometry args={[17.8, 1.24, 0.04]} />
        <meshStandardMaterial color="#d8f1e2" roughness={0.78} />
      </mesh>
      <mesh position={[0, 1.26, -3.01]}>
        <boxGeometry args={[17.8, 0.08, 0.07]} />
        <meshStandardMaterial color="#b88456" roughness={0.65} />
      </mesh>

      {/* Artisanal Market Chalkboard Sign above back stalls */}
      <mesh position={[0.85, 2.42, -3.02]} castShadow>
        <boxGeometry args={[3.4, 0.82, 0.05]} />
        <meshStandardMaterial map={chalkboardTex} roughness={0.62} />
      </mesh>

      {/* Warm fabric awning overhang framing the back stalls */}
      {Array.from({ length: 12 }).map((_, i) => (
        <mesh key={i} position={[-3.85 + i * 0.72, 3.16, -2.9]} rotation={[0.28, 0, 0]}>
          <boxGeometry args={[0.72, 0.3, 0.14]} />
          <meshStandardMaterial
            color={i % 2 === 0 ? '#40916c' : '#fff8ee'}
            roughness={0.68}
          />
        </mesh>
      ))}

      {/* ==================== TALL ENCLOSING LEFT WALL (x = -4.18) ==================== */}
      <mesh position={[-4.18, 3.2, 1.5]} receiveShadow>
        <boxGeometry args={[0.2, 6.4, 16]} />
        <meshStandardMaterial color="#faf3e6" roughness={0.88} />
      </mesh>
      <mesh position={[-4.06, 0.62, 1.5]} receiveShadow>
        <boxGeometry args={[0.04, 1.24, 15.8]} />
        <meshStandardMaterial color="#d8f1e2" roughness={0.78} />
      </mesh>
      <mesh position={[-4.04, 1.26, 1.5]}>
        <boxGeometry args={[0.07, 0.08, 15.8]} />
        <meshStandardMaterial color="#b88456" roughness={0.65} />
      </mesh>

      {/* Realistic CC0 Shopfront Window on Left Wall */}
      <group position={[-4.04, 1.15, -0.65]}>
        <mesh position={[0.01, 0.67, 0]}>
          <boxGeometry args={[0.02, 1.24, 1.65]} />
          <meshStandardMaterial
            color="#d8f3ff"
            emissive="#fff7dc"
            emissiveIntensity={0.55}
            roughness={0.2}
          />
        </mesh>
        <group rotation={[0, Math.PI / 2, 0]} scale={[1.25, 1.0, 1.0]}>
          <ModelSlot assetId="market_window" placeholder={null} />
        </group>
      </group>

      {/* ==================== TALL ENCLOSING RIGHT WALL (x = +4.28) ==================== */}
      <mesh position={[4.28, 3.2, 1.5]} receiveShadow>
        <boxGeometry args={[0.2, 6.4, 16]} />
        <meshStandardMaterial color="#faf3e6" roughness={0.88} />
      </mesh>
      <mesh position={[4.16, 0.62, 1.5]} receiveShadow>
        <boxGeometry args={[0.04, 1.24, 15.8]} />
        <meshStandardMaterial color="#d8f1e2" roughness={0.78} />
      </mesh>
      <mesh position={[4.14, 1.26, 1.5]}>
        <boxGeometry args={[0.07, 0.08, 15.8]} />
        <meshStandardMaterial color="#b88456" roughness={0.65} />
      </mesh>

      {/* ==================== RIGHT WALL CC0 WOODEN GROCERY SHELVING ==================== */}
      <group position={[3.94, 0, -0.35]} rotation={[0, -Math.PI / 2, 0]}>
        <ModelSlot assetId="market_shelf_large" placeholder={null} />
        <group position={[-0.4, 1.05, 0.0]} scale={1.0}>
          <ModelSlot assetId="food_makarna" placeholder={null} />
        </group>
        <group position={[0.0, 1.05, 0.0]} scale={1.05}>
          <ModelSlot assetId="food_un" placeholder={null} />
        </group>
        <group position={[0.4, 1.05, 0.0]} scale={1.0}>
          <ModelSlot assetId="food_sut" placeholder={null} />
        </group>
        <group position={[-0.38, 1.56, 0.0]} scale={1.1}>
          <ModelSlot assetId="prop_bottle_oil" placeholder={null} />
        </group>
        <group position={[0.04, 1.56, 0.0]} scale={1.0}>
          <ModelSlot assetId="prop_honey" placeholder={null} />
        </group>
        <group position={[0.42, 1.56, 0.0]} scale={1.0}>
          <ModelSlot assetId="prop_cheese" placeholder={null} />
        </group>
      </group>

      <group position={[3.94, 0, 1.15]} rotation={[0, -Math.PI / 2, 0]}>
        <ModelSlot assetId="market_shelf_large" placeholder={null} />
        <group position={[-0.4, 1.05, 0.0]} scale={1.05}>
          <ModelSlot assetId="food_un" placeholder={null} />
        </group>
        <group position={[0.02, 1.05, 0.0]} scale={1.0}>
          <ModelSlot assetId="food_krema" placeholder={null} />
        </group>
        <group position={[0.4, 1.05, 0.0]} scale={0.95}>
          <ModelSlot assetId="prop_bread" placeholder={null} />
        </group>
        <group position={[-0.36, 1.56, 0.0]} scale={1.0}>
          <ModelSlot assetId="prop_apple" placeholder={null} />
        </group>
        <group position={[0.02, 1.56, 0.0]} scale={1.0}>
          <ModelSlot assetId="prop_orange" placeholder={null} />
        </group>
        <group position={[0.38, 1.56, 0.0]} scale={1.0}>
          <ModelSlot assetId="prop_broccoli" placeholder={null} />
        </group>
      </group>

      {/* Natural burlap grain sacks beside the right shelving */}
      <group position={[3.72, 0, 1.98]} rotation={[0, -0.5, 0]} scale={0.6}>
        <ModelSlot assetId="market_sack" placeholder={null} />
      </group>

      {/* Cozy CC0 potted market plant in front-right corner */}
      <group position={[3.75, 0, 2.5]}>
        <ModelSlot assetId="market_plant" placeholder={null} />
      </group>

      {/* ==================== LEFT CHECKOUT COUNTER (AABB: -4..-3, -0.6..1.75) ==================== */}
      <group position={[-3.48, 0, 0.14]} rotation={[0, Math.PI / 2, 0]} scale={[1.64, 1.0, 1.15]}>
        <ModelSlot assetId="market_checkout_cabinet" placeholder={null} />
      </group>
      <group position={[-3.48, 0, 1.04]} rotation={[0, Math.PI / 2, 0]} scale={[1.64, 1.0, 1.15]}>
        <ModelSlot assetId="market_checkout_cabinet" placeholder={null} />
      </group>
      {/* Sleek checkout POS register & fresh produce basket on counter */}
      <group position={[-3.44, 0.9, 0.65]}>
        <mesh position={[0, 0.07, 0.25]} castShadow>
          <boxGeometry args={[0.36, 0.14, 0.42]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.35} />
        </mesh>
        <mesh position={[0.1, 0.22, 0.25]} rotation={[0, 0, -0.3]}>
          <boxGeometry args={[0.04, 0.18, 0.34]} />
          <meshStandardMaterial color="#1e293b" roughness={0.25} />
        </mesh>
        <group position={[0.04, 0.02, -0.42]} scale={1.05}>
          <ModelSlot assetId="food_cilek" placeholder={null} />
        </group>
        <group position={[0.04, 0.02, -0.78]} rotation={[0, Math.PI / 2, 0]} scale={0.95}>
          <ModelSlot assetId="prop_bread" placeholder={null} />
        </group>
      </group>

      {/* ==================== CENTER SEASONAL PRODUCE DISPLAY (AABB: -0.85..0.85, 0.65..1.48) ==================== */}
      <group position={[0, 0, 1.06]}>
        <group scale={[1.05, 1.48, 1.0]}>
          <ModelSlot assetId="market_display_table" placeholder={null} />
        </group>

        {/* Three side-by-side packed wooden harvest crates brimming with fresh produce */}
        <group position={[-0.5, 0.665, 0.01]} rotation={[0.06, 0.04, 0]} scale={0.86}>
          <ModelSlot assetId="crate_tomatoes" placeholder={null} />
        </group>

        <group position={[0.0, 0.665, -0.01]} rotation={[0.06, 0, 0]} scale={0.86}>
          <ModelSlot assetId="crate_apples" placeholder={null} />
        </group>

        <group position={[0.5, 0.665, 0.01]} rotation={[0.06, -0.04, 0]} scale={0.86}>
          <ModelSlot assetId="crate_greens" placeholder={null} />
        </group>
      </group>
    </group>
  );
}
