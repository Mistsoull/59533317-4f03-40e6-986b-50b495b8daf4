import { Suspense, useMemo, useRef } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { ModelSlot } from './assets/ModelSlot';

interface KitchenRoomProps {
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

function useSubwayTileTexture(): THREE.CanvasTexture {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#e7efe9';
    ctx.fillRect(0, 0, 256, 128);

    const tileW = 64;
    const tileH = 32;
    const tones = ['#dfeee6', '#e6f2ec', '#d8ebe1', '#ebf5ef'];

    for (let row = 0; row < 4; row += 1) {
      const offset = row % 2 === 1 ? tileW / 2 : 0;
      for (let col = -1; col <= 4; col += 1) {
        const x = col * tileW + offset;
        const y = row * tileH;
        ctx.fillStyle = tones[(row * 3 + col + 4) % tones.length];
        ctx.fillRect(x + 2, y + 2, tileW - 4, tileH - 4);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.fillRect(x + 3, y + 3, tileW - 6, 3);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6.5, 1.35);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, []);
}

interface FloorHandlers {
  onPointerDown: (e: ThreeEvent<PointerEvent>) => void;
  onPointerUp: (e: ThreeEvent<PointerEvent>) => void;
}

function KitchenPbrFloor({ handlers }: { handlers: FloorHandlers }) {
  const base = import.meta.env.BASE_URL;
  const rawMaps = useTexture({
    diff: `${base}textures/kitchen_tile_diff.jpg`,
    nor: `${base}textures/kitchen_tile_nor.jpg`,
    rough: `${base}textures/kitchen_tile_rough.jpg`,
  });

  const maps = useMemo(
    () => ({
      diff: configureTiledTexture(rawMaps.diff.clone(), 11, 10, true),
      nor: configureTiledTexture(rawMaps.nor.clone(), 11, 10, false),
      rough: configureTiledTexture(rawMaps.rough.clone(), 11, 10, false),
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
        normalScale={new THREE.Vector2(0.38, 0.38)}
        roughnessMap={maps.rough}
        color="#fff6ea"
        roughness={0.76}
      />
    </mesh>
  );
}

/**
 * Full-screen enclosed 3-walled interior Kitchen ("Bizim Mutfak").
 * Upgraded with CC0 cabinetry, oven/sink units, range hood, and Poly Haven ceramic tile floor
 * while keeping bright cozy daylight aesthetics and 100% matching AABB obstacles.
 */
export function KitchenRoom({ onTapFloor }: KitchenRoomProps) {
  const subwayTileTex = useSubwayTileTexture();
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
      {/* Realistic Poly Haven Ceramic Tile Floor (instant warm fallback during texture load) */}
      <Suspense
        fallback={
          <mesh
            position={[0, -0.05, 1.5]}
            receiveShadow
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
          >
            <boxGeometry args={[24, 0.1, 22]} />
            <meshStandardMaterial color="#f5ebdc" roughness={0.8} />
          </mesh>
        }
      >
        <KitchenPbrFloor handlers={floorHandlers} />
      </Suspense>

      {/* ==================== TALL ENCLOSING BACK WALL (z = -3.15) ==================== */}
      <mesh position={[0, 3.2, -3.15]} receiveShadow>
        <boxGeometry args={[18, 6.4, 0.2]} />
        <meshStandardMaterial color="#fff9f1" roughness={0.88} />
      </mesh>
      {/* Glazed ceramic subway tile backsplash along back wall */}
      <mesh position={[-0.25, 1.24, -3.03]} receiveShadow>
        <boxGeometry args={[7.7, 0.86, 0.04]} />
        <meshStandardMaterial map={subwayTileTex} roughness={0.38} metalness={0.04} />
      </mesh>
      {/* Warm oak upper picture rail */}
      <mesh position={[0, 2.58, -3.02]}>
        <boxGeometry args={[17.8, 0.08, 0.06]} />
        <meshStandardMaterial color="#c28e5c" roughness={0.62} />
      </mesh>

      {/* ==================== TALL ENCLOSING LEFT WALL (x = -4.18) ==================== */}
      <mesh position={[-4.18, 3.2, 1.5]} receiveShadow>
        <boxGeometry args={[0.2, 6.4, 16]} />
        <meshStandardMaterial color="#fbf3e7" roughness={0.88} />
      </mesh>
      <mesh position={[-4.06, 0.45, 1.5]} receiveShadow>
        <boxGeometry args={[0.04, 0.9, 15.8]} />
        <meshStandardMaterial color="#efe3d2" roughness={0.78} />
      </mesh>
      <mesh position={[-4.04, 2.58, 1.5]}>
        <boxGeometry args={[0.06, 0.08, 15.8]} />
        <meshStandardMaterial color="#c28e5c" roughness={0.62} />
      </mesh>

      {/* ==================== TALL ENCLOSING RIGHT WALL (x = +4.18) ==================== */}
      <mesh position={[4.18, 3.2, 1.5]} receiveShadow>
        <boxGeometry args={[0.2, 6.4, 16]} />
        <meshStandardMaterial color="#fbf3e7" roughness={0.88} />
      </mesh>
      <mesh position={[4.06, 0.45, 1.5]} receiveShadow>
        <boxGeometry args={[0.04, 0.9, 15.8]} />
        <meshStandardMaterial color="#efe3d2" roughness={0.78} />
      </mesh>
      <mesh position={[4.04, 2.58, 1.5]}>
        <boxGeometry args={[0.06, 0.08, 15.8]} />
        <meshStandardMaterial color="#c28e5c" roughness={0.62} />
      </mesh>

      {/* Kitchen-to-Restaurant Pass-Through Window on Right Wall above Service Pass */}
      <group position={[4.05, 1.62, 0.38]}>
        <mesh>
          <boxGeometry args={[0.08, 0.96, 1.38]} />
          <meshStandardMaterial color="#9c6b42" roughness={0.68} />
        </mesh>
        <mesh position={[-0.048, 0, 0]}>
          <boxGeometry args={[0.02, 0.8, 1.22]} />
          <meshStandardMaterial
            color="#ffe9c7"
            emissive="#ffd28a"
            emissiveIntensity={0.44}
            roughness={0.32}
          />
        </mesh>
      </group>

      {/* Realistic CC0 Window on Left Wall + sunlit daylight backdrop */}
      <group position={[-4.04, 1.15, -0.55]}>
        <mesh position={[0.01, 0.62, 0]}>
          <boxGeometry args={[0.02, 1.14, 1.3]} />
          <meshStandardMaterial
            color="#d8f3ff"
            emissive="#fff7dc"
            emissiveIntensity={0.55}
            roughness={0.2}
          />
        </mesh>
        <group rotation={[0, Math.PI / 2, 0]} scale={[1.15, 1.0, 1.0]}>
          <ModelSlot assetId="kitchen_window" placeholder={null} />
        </group>
      </group>

      {/* ==================== UPPER BACK WALL CC0 CABINETRY, SHELF & RANGE HOOD ==================== */}
      <group position={[-2.25, 1.8, -2.8]} scale={[1.65, 1.0, 1.0]}>
        <ModelSlot assetId="kitchen_wall_cabinet_wide" placeholder={null} />
      </group>

      {/* Floating CC0 Wooden Wall Shelf stocked with Kenney Pantry & Plates */}
      <group position={[-0.86, 1.88, -2.84]}>
        <ModelSlot assetId="kitchen_wall_shelf" placeholder={null} />
        <group position={[-0.45, 0.08, 0.04]} scale={0.85}>
          <ModelSlot assetId="food_sut" placeholder={null} />
        </group>
        <group position={[-0.18, 0.08, 0.04]} scale={0.9}>
          <ModelSlot assetId="prop_bottle_oil" placeholder={null} />
        </group>
        <group position={[0.08, 0.08, 0.04]} scale={0.85}>
          <ModelSlot assetId="prop_honey" placeholder={null} />
        </group>
        <group position={[0.4, 0.08, 0.04]}>
          <ModelSlot assetId="kitchen_plate_stack" placeholder={null} />
        </group>
      </group>

      {/* Modern Stainless/Warm Brushed Range Hood over Stove 1 & Stove 2 */}
      <group position={[1.26, 2.08, -2.58]}>
        <mesh position={[0, 0.42, -0.18]} castShadow>
          <boxGeometry args={[0.44, 0.72, 0.34]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.35} metalness={0.55} />
        </mesh>
        <mesh position={[0, 0.04, 0]} castShadow>
          <boxGeometry args={[1.92, 0.14, 0.72]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.32} metalness={0.6} />
        </mesh>
        <mesh position={[0, -0.035, 0.06]}>
          <boxGeometry args={[1.65, 0.02, 0.44]} />
          <meshStandardMaterial
            color="#fff6dc"
            emissive="#ffe4a3"
            emissiveIntensity={0.45}
            roughness={0.3}
          />
        </mesh>
      </group>

      <group position={[2.56, 1.8, -2.8]} scale={[1.45, 1.0, 1.0]}>
        <ModelSlot assetId="kitchen_wall_cabinet" placeholder={null} />
      </group>

      {/* ==================== SEAMLESS BACK COUNTER LINE (bridges all 5 stations) ==================== */}
      {/* Left Corner Counter (-4.0 .. -2.89) */}
      <mesh position={[-3.45, 0.45, -2.42]} castShadow receiveShadow>
        <boxGeometry args={[1.12, 0.9, 0.88]} />
        <meshStandardMaterial color="#e7d5be" roughness={0.72} />
      </mesh>
      <mesh position={[-3.45, 0.92, -2.42]} castShadow receiveShadow>
        <boxGeometry args={[1.14, 0.06, 0.94]} />
        <meshStandardMaterial color="#faf4ea" roughness={0.42} />
      </mesh>
      <group position={[-3.72, 0.95, -2.5]} scale={0.58}>
        <ModelSlot assetId="item_rose_vase" placeholder={null} />
      </group>
      <group position={[-3.25, 0.95, -2.4]} rotation={[0, 0.15, 0]}>
        <ModelSlot assetId="prop_coffee_machine" placeholder={null} />
      </group>

      {/* Cookware on Stoves 1 & 2 */}
      <group position={[0.48, 0.96, -2.35]} rotation={[0, 0.35, 0]} scale={0.9}>
        <ModelSlot assetId="prop_frying_pan" placeholder={null} />
      </group>
      <group position={[1.92, 0.96, -2.38]} rotation={[0, -0.2, 0]} scale={0.95}>
        <ModelSlot assetId="prop_pot_stew" placeholder={null} />
      </group>

      {/* Filler Counter between Cutting Board 2 (-0.90) and Stove 1 (0.60) */}
      <mesh position={[-0.08, 0.45, -2.42]} castShadow receiveShadow>
        <boxGeometry args={[0.56, 0.9, 0.88]} />
        <meshStandardMaterial color="#e7d5be" roughness={0.72} />
      </mesh>
      <mesh position={[-0.08, 0.92, -2.42]} castShadow receiveShadow>
        <boxGeometry args={[0.58, 0.06, 0.94]} />
        <meshStandardMaterial color="#faf4ea" roughness={0.42} />
      </mesh>
      <group position={[-0.16, 0.95, -2.36]} scale={0.95}>
        <ModelSlot assetId="food_yumurta" placeholder={null} />
      </group>
      <group position={[-0.02, 0.95, -2.42]} scale={0.95}>
        <ModelSlot assetId="food_yumurta" placeholder={null} />
      </group>
      <group position={[0.08, 0.95, -2.34]} scale={0.9}>
        <ModelSlot assetId="prop_bottle_oil" placeholder={null} />
      </group>

      {/* Filler Counter between Stove 1 (0.60) and Stove 2 (1.92) */}
      <mesh position={[1.26, 0.45, -2.42]} castShadow receiveShadow>
        <boxGeometry args={[0.58, 0.9, 0.88]} />
        <meshStandardMaterial color="#e7d5be" roughness={0.72} />
      </mesh>
      <mesh position={[1.26, 0.92, -2.42]} castShadow receiveShadow>
        <boxGeometry args={[0.6, 0.06, 0.94]} />
        <meshStandardMaterial color="#faf4ea" roughness={0.42} />
      </mesh>
      <group position={[1.26, 0.95, -2.38]}>
        <ModelSlot assetId="kitchen_plate_stack" placeholder={null} />
      </group>

      {/* Filler Counter between Stove 2 (1.92) and Freestanding Fridge (3.28) */}
      <mesh position={[2.6, 0.45, -2.42]} castShadow receiveShadow>
        <boxGeometry args={[0.62, 0.9, 0.88]} />
        <meshStandardMaterial color="#e7d5be" roughness={0.72} />
      </mesh>
      <mesh position={[2.6, 0.92, -2.42]} castShadow receiveShadow>
        <boxGeometry args={[0.64, 0.06, 0.94]} />
        <meshStandardMaterial color="#faf4ea" roughness={0.42} />
      </mesh>
      <group position={[2.56, 0.95, -2.4]} scale={0.95}>
        <ModelSlot assetId="food_krema" placeholder={null} />
      </group>
      <group position={[2.72, 0.95, -2.42]} scale={0.9}>
        <ModelSlot assetId="food_sut" placeholder={null} />
      </group>

      {/* ==================== LEFT WALL CC0 COUNTER LINEUP (AABB: -4..-2.95, -1.9..0.95) ==================== */}
      <group position={[-3.48, 0, -1.56]} rotation={[0, Math.PI / 2, 0]} scale={[1.6, 1.0, 1.15]}>
        <ModelSlot assetId="kitchen_counter_drawers" placeholder={null} />
      </group>
      <group position={[-3.42, 0.91, -1.55]} rotation={[0, Math.PI / 2, 0]}>
        <ModelSlot assetId="prop_blender" placeholder={null} />
      </group>
      <group position={[-3.48, 0, -0.5]} rotation={[0, Math.PI / 2, 0]} scale={[1.55, 1.0, 1.1]}>
        <ModelSlot assetId="kitchen_sink_cabinet" placeholder={null} />
      </group>
      <group position={[-3.48, 0, 0.54]} rotation={[0, Math.PI / 2, 0]} scale={[1.6, 1.0, 1.15]}>
        <ModelSlot assetId="kitchen_counter_drawers" placeholder={null} />
      </group>
      <group position={[-3.38, 0.91, 0.54]}>
        <ModelSlot assetId="kitchen_plate_stack" placeholder={null} />
      </group>
      <group position={[-3.42, 0.91, 0.18]} rotation={[0, Math.PI / 2, 0]} scale={0.9}>
        <ModelSlot assetId="prop_bread" placeholder={null} />
      </group>
      <group position={[-3.66, 0, 1.15]}>
        <ModelSlot assetId="kitchen_trashcan" placeholder={null} />
      </group>

      {/* ==================== CENTER BUTCHER-BLOCK ISLAND + STOOLS (AABB: -0.8..0.8, 0.55..1.45) ==================== */}
      <group position={[0, 0, 1.0]}>
        <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.46, 0.84, 0.76]} />
          <meshStandardMaterial color="#e7d5be" roughness={0.72} />
        </mesh>
        <mesh position={[0, 0.87, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.56, 0.08, 0.86]} />
          <meshStandardMaterial color="#d4a373" roughness={0.55} />
        </mesh>
        {/* Ceramic fruit/veg bowl filled with Kenney CC0 fresh fruits */}
        <mesh position={[-0.14, 0.94, 0]} castShadow>
          <cylinderGeometry args={[0.26, 0.17, 0.09, 18]} />
          <meshStandardMaterial color="#e07a5f" roughness={0.42} />
        </mesh>
        <group position={[-0.22, 0.94, 0.05]} scale={0.78}>
          <ModelSlot assetId="prop_apple" placeholder={null} />
        </group>
        <group position={[-0.06, 0.94, 0.05]} scale={0.78}>
          <ModelSlot assetId="prop_orange" placeholder={null} />
        </group>
        <group position={[-0.14, 0.96, -0.06]} rotation={[0, 0.6, 0]} scale={0.72}>
          <ModelSlot assetId="prop_banana" placeholder={null} />
        </group>
        <group position={[-0.15, 0.95, 0.02]} scale={0.7}>
          <ModelSlot assetId="food_cilek" placeholder={null} />
        </group>
        <group position={[0.42, 0.91, 0.02]}>
          <ModelSlot assetId="kitchen_plate_stack" placeholder={null} />
        </group>

        {/* Two stools tucked neatly at the front island edge */}
        <group position={[-0.36, 0, 0.34]}>
          <ModelSlot assetId="kitchen_stool" placeholder={null} />
        </group>
        <group position={[0.36, 0, 0.34]}>
          <ModelSlot assetId="kitchen_stool" placeholder={null} />
        </group>
      </group>

      {/* Cozy pendant lamps overhead */}
      <group position={[-1.5, 3.16, -0.1]}>
        <ModelSlot assetId="kitchen_ceiling_lamp" placeholder={null} />
      </group>
      <group position={[1.5, 3.16, -0.1]}>
        <ModelSlot assetId="kitchen_ceiling_lamp" placeholder={null} />
      </group>
    </group>
  );
}
