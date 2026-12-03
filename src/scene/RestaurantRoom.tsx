import { Suspense, useMemo, useRef } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { RESTAURANT_STREET_ENTRANCE } from '../config/restaurantLayout';
import { useGameStore } from '../store/useGameStore';
import { useLanguageStore } from '../store/useLanguageStore';
import { ModelSlot } from './assets/ModelSlot';
import { CashierNpc } from './entities/CashierNpc';

interface RestaurantRoomProps {
  active: boolean;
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

function useBistroMenuTexture(): THREE.CanvasTexture {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#25352d';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#c89b6e';
    ctx.lineWidth = 12;
    ctx.strokeRect(6, 6, 500, 244);

    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('BİZİM DÜKKAN • MENÜ', 256, 54);

    ctx.strokeStyle = 'rgba(254, 243, 199, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(56, 72);
    ctx.lineTo(456, 72);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.fillStyle = '#fde68a';
    ctx.fillText('🍳  Sıcak Menemen', 52, 114);
    ctx.fillText('🥞  Çilekli Pankek', 52, 154);
    ctx.fillText('🍝  Kremalı Mantarlı Makarna', 52, 194);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#a7f3d0';
    ctx.fillText('65 Coin', 460, 114);
    ctx.fillText('95 Coin', 460, 154);
    ctx.fillText('120 Coin', 460, 194);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#d1fae5';
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText('TAZE GÜNLÜK SERVİS • HOŞ GELDİNİZ', 256, 232);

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

function RestaurantPbrFloor({ handlers }: { handlers: FloorHandlers }) {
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
        color="#ffecd8"
        roughness={0.76}
      />
    </mesh>
  );
}

/**
 * Full-screen enclosed 3-walled interior Bistro Dining Room ("Bizim Dükkan / Restoran Salonu").
 * Upgraded with Poly Haven 1K PBR oak parquet flooring, CC0 bistro espresso bar & stools,
 * sunlit arched windows, warm pendant lamps, and lush olive/monstera potted plants.
 */
export function RestaurantRoom({ active, onTapFloor }: RestaurantRoomProps) {
  const menuTex = useBistroMenuTexture();
  const restaurantOpen = useGameStore((s) => s.restaurantOpen);
  const lang = useLanguageStore((s) => s.lang);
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

  const [ex, ey, ez] = RESTAURANT_STREET_ENTRANCE.doorPosition;

  return (
    <group>
      {/* Realistic Poly Haven Oak Hardwood Floor */}
      <Suspense
        fallback={
          <mesh
            position={[0, -0.05, 1.5]}
            receiveShadow
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
          >
            <boxGeometry args={[24, 0.1, 22]} />
            <meshStandardMaterial color="#e7c9a6" roughness={0.8} />
          </mesh>
        }
      >
        <RestaurantPbrFloor handlers={floorHandlers} />
      </Suspense>

      {/* Cozy woven dining area rug accent */}
      <mesh position={[-0.35, 0.004, 0.4]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[5.8, 3.8]} />
        <meshStandardMaterial color="#fbf2e4" transparent opacity={0.28} roughness={0.95} />
      </mesh>

      {/* ==================== TALL ENCLOSING BACK WALL (z = -3.15) ==================== */}
      <mesh position={[0, 3.2, -3.15]} receiveShadow>
        <boxGeometry args={[18, 6.4, 0.2]} />
        <meshStandardMaterial color="#fff8ee" roughness={0.88} />
      </mesh>
      <mesh position={[0, 0.52, -3.03]} receiveShadow>
        <boxGeometry args={[17.8, 1.04, 0.04]} />
        <meshStandardMaterial color="#d9ae82" roughness={0.76} />
      </mesh>
      <mesh position={[0, 1.06, -3.01]}>
        <boxGeometry args={[17.8, 0.07, 0.07]} />
        <meshStandardMaterial color="#9c6644" roughness={0.65} />
      </mesh>

      {/* ==================== TALL ENCLOSING LEFT WALL (x = -4.18) ==================== */}
      <mesh position={[-4.18, 3.2, 1.5]} receiveShadow>
        <boxGeometry args={[0.2, 6.4, 16]} />
        <meshStandardMaterial color="#fbf1e4" roughness={0.88} />
      </mesh>
      <mesh position={[-4.06, 0.52, 1.5]} receiveShadow>
        <boxGeometry args={[0.04, 1.04, 15.8]} />
        <meshStandardMaterial color="#d9ae82" roughness={0.76} />
      </mesh>
      <mesh position={[-4.04, 1.06, 1.5]}>
        <boxGeometry args={[0.07, 0.07, 15.8]} />
        <meshStandardMaterial color="#9c6644" roughness={0.65} />
      </mesh>

      {/* ==================== TALL ENCLOSING RIGHT WALL (x = +4.18) ==================== */}
      <mesh position={[4.18, 3.2, 1.5]} receiveShadow>
        <boxGeometry args={[0.2, 6.4, 16]} />
        <meshStandardMaterial color="#fbf1e4" roughness={0.88} />
      </mesh>
      <mesh position={[4.06, 0.52, 1.5]} receiveShadow>
        <boxGeometry args={[0.04, 1.04, 15.8]} />
        <meshStandardMaterial color="#d9ae82" roughness={0.76} />
      </mesh>
      <mesh position={[4.04, 1.06, 1.5]}>
        <boxGeometry args={[0.07, 0.07, 15.8]} />
        <meshStandardMaterial color="#9c6644" roughness={0.65} />
      </mesh>

      {/* ==================== REALISTIC CC0 BISTRO ESPRESSO & SERVICE BAR (AABB: -4..-2.85, -3..-1.75) ==================== */}
      <group position={[-3.38, 0, -2.35]} rotation={[0, Math.PI / 2, 0]}>
        <ModelSlot assetId="restaurant_bar_counter" placeholder={null} />
      </group>
      <group position={[-3.38, 0, -1.6]} rotation={[0, Math.PI / 2, 0]}>
        <ModelSlot assetId="restaurant_stool" placeholder={null} />
      </group>

      {/* Cozy Bistro Menu Chalkboard on Back Wall */}
      <group position={[-0.35, 2.02, -3.0]}>
        <mesh castShadow>
          <boxGeometry args={[2.68, 1.3, 0.05]} />
          <meshStandardMaterial color="#8c5a34" roughness={0.68} />
        </mesh>
        <mesh position={[0, 0, 0.028]}>
          <planeGeometry args={[2.5, 1.15]} />
          <meshStandardMaterial map={menuTex} roughness={0.55} />
        </mesh>
      </group>

      {/* Sunlit Bistro Windows on Back & Right Walls */}
      <group position={[1.45, 1.25, -3.03]}>
        <mesh position={[0, 0.62, 0.01]}>
          <boxGeometry args={[1.05, 1.12, 0.02]} />
          <meshStandardMaterial color="#dff4ff" emissive="#fff7dc" emissiveIntensity={0.55} roughness={0.2} />
        </mesh>
        <group scale={[0.92, 0.95, 1]}>
          <ModelSlot assetId="kitchen_window" placeholder={null} />
        </group>
      </group>

      <group position={[4.04, 1.25, 0.25]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, 0.62, 0.01]}>
          <boxGeometry args={[1.4, 1.12, 0.02]} />
          <meshStandardMaterial color="#dff4ff" emissive="#fff7dc" emissiveIntensity={0.55} roughness={0.2} />
        </mesh>
        <group scale={[1.15, 0.95, 1]}>
          <ModelSlot assetId="kitchen_window" placeholder={null} />
        </group>
      </group>

      {/* Decorative Kitchen Pass Window on Left Wall above Service Bar */}
      <group position={[-4.04, 1.56, -2.35]}>
        <mesh>
          <boxGeometry args={[0.08, 0.92, 1.55]} />
          <meshStandardMaterial color="#8c5a34" roughness={0.68} />
        </mesh>
        <mesh position={[0.048, 0, 0]}>
          <boxGeometry args={[0.02, 0.76, 1.38]} />
          <meshStandardMaterial
            color="#fff1d6"
            emissive="#ffdca8"
            emissiveIntensity={0.48}
            roughness={0.35}
          />
        </mesh>
      </group>

      {/* Warm Bistro Pendant Ceiling Lamps hanging above the 3 tables */}
      {[
        [-2.15, 2.75, -0.35],
        [1.15, 2.75, -0.35],
        [0.35, 2.75, 1.75],
      ].map(([lx, ly, lz], idx) => (
        <group key={idx} position={[lx, ly, lz]}>
          <ModelSlot assetId="kitchen_ceiling_lamp" placeholder={null} />
        </group>
      ))}

      {/* Street Entrance Door on Back-Right Wall where Customer NPCs enter & exit */}
      <group position={[ex, ey, ez]}>
        <mesh position={[0, 1.05, 0.04]} castShadow receiveShadow>
          <boxGeometry args={[1.26, 2.1, 0.12]} />
          <meshStandardMaterial color="#7f4f24" roughness={0.72} />
        </mesh>
        <mesh position={[0, 1.0, 0.095]} castShadow>
          <boxGeometry args={[1.06, 1.96, 0.05]} />
          <meshStandardMaterial color="#3d5a80" roughness={0.55} />
        </mesh>
        <mesh position={[0, 1.34, 0.13]}>
          <boxGeometry args={[0.76, 0.85, 0.02]} />
          <meshStandardMaterial
            color="#cdeeff"
            emissive="#fff6dc"
            emissiveIntensity={0.45}
            roughness={0.2}
          />
        </mesh>
        {/* Glowing OPEN / CLOSED door sign */}
        <mesh position={[0, 1.32, 0.15]}>
          <boxGeometry args={[0.46, 0.2, 0.02]} />
          <meshStandardMaterial
            color={restaurantOpen ? '#22c55e' : '#ef4444'}
            emissive={restaurantOpen ? '#16a34a' : '#dc2626'}
            emissiveIntensity={0.65}
            roughness={0.35}
          />
        </mesh>
        {/* Entrance rug */}
        <mesh position={[0, 0.015, 0.56]} receiveShadow>
          <boxGeometry args={[1.15, 0.024, 0.64]} />
          <meshStandardMaterial color="#b56576" roughness={0.9} />
        </mesh>
      </group>

      {/* ==================== BISTRO CHECKOUT COUNTER & STATIONARY CASHIER NPC ==================== */}
      <group position={[3.22, 0, 1.55]} rotation={[0, -Math.PI / 2, 0]}>
        <ModelSlot assetId="mall_checkout_counter" placeholder={null} />
      </group>
      <group position={[3.22, 1.02, 1.55]}>
        <mesh position={[0, 0.07, 0]} castShadow>
          <boxGeometry args={[0.34, 0.14, 0.38]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.35} />
        </mesh>
        <mesh position={[-0.08, 0.21, 0]} rotation={[0, 0, 0.3]}>
          <boxGeometry args={[0.04, 0.18, 0.3]} />
          <meshStandardMaterial color="#1e293b" roughness={0.25} />
        </mesh>
      </group>
      <CashierNpc
        assetId="cust_bunny"
        position={[3.72, 0, 1.55]}
        rotationY={-Math.PI / 2}
        greeting={lang === 'de' ? 'Willkommen! 🍽️' : 'Hoş geldin! 🍽️'}
        active={active}
      />

      {/* Lush CC0 Olive Tree & Monstera Plants framing the dining corners (clear of all paths) */}
      <group position={[-3.68, 0, 0.55]} scale={0.95}>
        <ModelSlot assetId="item_monstera" placeholder={null} />
      </group>
      <group position={[3.68, 0, -2.55]} scale={0.92}>
        <ModelSlot assetId="prop_potted_plant" placeholder={null} />
      </group>
      <group position={[-3.68, 0, 2.55]} scale={0.9}>
        <ModelSlot assetId="item_ficus_tree" placeholder={null} />
      </group>
    </group>
  );
}
