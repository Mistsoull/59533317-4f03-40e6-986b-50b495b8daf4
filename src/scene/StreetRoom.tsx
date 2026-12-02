import { useMemo, useRef } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { Html } from './SafeHtml';
import * as THREE from 'three';
import {
  DECORATIVE_STREET_SHOPS,
  STREET_DOORS,
  type DecorativeShopDef,
} from '../config/streetLayout';
import { useLanguageStore } from '../store/useLanguageStore';
import { useThemeStore } from '../store/useThemeStore';

interface StreetRoomProps {
  active: boolean;
  onTapFloor: (x: number, z: number) => void;
  onTapLockedShop: (shopName: string) => void;
}

function useAsphaltTexture(): THREE.CanvasTexture {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#4a4e59';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let i = 0; i < 60; i += 1) {
      ctx.fillRect((i * 43) % 256, (i * 71) % 256, 3, 3);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(36, 4);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
}

const BUILDING_STYLE_BY_TARGET: Record<
  string,
  { wall: string; roof: string; trim: string; width: number }
> = {
  home: { wall: '#fff5e4', roof: '#e07a5f', trim: '#9c6644', width: 2.35 },
  restaurant: { wall: '#f8e6d0', roof: '#d97706', trim: '#8c5a34', width: 2.4 },
  market: { wall: '#effaf3', roof: '#40916c', trim: '#52b788', width: 2.35 },
  mall: { wall: '#eef2ff', roof: '#4f46e5', trim: '#c7d2fe', width: 2.5 },
};

export function StreetRoom({ active, onTapFloor, onTapLockedShop }: StreetRoomProps) {
  const asphaltTex = useAsphaltTexture();
  const theme = useThemeStore((s) => s.theme);
  const lang = useLanguageStore((s) => s.lang);
  const downPosRef = useRef<{ x: number; y: number } | null>(null);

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

  const skyColor = theme === 'light' ? '#bfe3ff' : '#18223a';
  const sidewalkColor = theme === 'light' ? '#e7dcc8' : '#3a3532';
  const grassColor = theme === 'light' ? '#7eb77f' : '#27402b';
  const alleyWallColor = theme === 'light' ? '#dfd3c3' : '#35302c';

  return (
    <group>
      {/* Distant sky & horizon wall so viewport is 100% enclosed */}
      <mesh position={[0, 6.0, -6.2]}>
        <boxGeometry args={[72, 16, 0.3]} />
        <meshBasicMaterial color={skyColor} />
      </mesh>
      <mesh position={[-32, 5.5, 1.5]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[32, 14, 0.3]} />
        <meshBasicMaterial color={skyColor} />
      </mesh>
      <mesh position={[32, 5.5, 1.5]} rotation={[0, -Math.PI / 2, 0]}>
        <boxGeometry args={[32, 14, 0.3]} />
        <meshBasicMaterial color={skyColor} />
      </mesh>

      {/* Full outdoor ground base underneath entire street block so diagonal edges never reveal sky */}
      <mesh position={[0, -0.12, 1.5]} receiveShadow>
        <boxGeometry args={[68, 0.08, 30]} />
        <meshStandardMaterial color={grassColor} roughness={0.92} />
      </mesh>

      {/* Main Neighborhood Sidewalk (walkable north side) */}
      <mesh
        position={[0, -0.05, -0.8]}
        receiveShadow
        onPointerDown={handleDown}
        onPointerUp={handleFloorUp}
      >
        <boxGeometry args={[60, 0.1, 5.2]} />
        <meshStandardMaterial color={sidewalkColor} roughness={0.88} />
      </mesh>

      {/* Curb dividing sidewalk and street */}
      <mesh position={[0, 0.02, 1.38]} receiveShadow>
        <boxGeometry args={[60, 0.08, 0.16]} />
        <meshStandardMaterial color="#cbbba4" roughness={0.85} />
      </mesh>

      {/* Neighborhood Asphalt Boulevard (walkable crosswalk/road edge) */}
      <mesh
        position={[0, -0.07, 4.4]}
        receiveShadow
        onPointerDown={handleDown}
        onPointerUp={handleFloorUp}
      >
        <boxGeometry args={[60, 0.1, 6.2]} />
        <meshStandardMaterial map={asphaltTex} roughness={0.92} />
      </mesh>

      {/* Southern park/grass strip on far side of road */}
      <mesh position={[0, -0.08, 9.2]} receiveShadow>
        <boxGeometry args={[60, 0.1, 4.8]} />
        <meshStandardMaterial color={grassColor} roughness={0.9} />
      </mesh>

      {/* Continuous warm courtyard backdrop wall sealing all narrow alleys between buildings */}
      <mesh position={[0, 1.45, -4.1]} receiveShadow>
        <boxGeometry args={[42, 2.9, 0.35]} />
        <meshStandardMaterial color={alleyWallColor} roughness={0.88} />
      </mesh>
      <mesh position={[0, 2.95, -4.1]} castShadow>
        <boxGeometry args={[42, 0.12, 0.44]} />
        <meshStandardMaterial color="#b07d56" roughness={0.75} />
      </mesh>

      {/* Dashed Road Center Line & Zebra Crosswalk */}
      {Array.from({ length: 25 }).map((_, idx) => (
        <mesh key={idx} position={[-21.6 + idx * 1.8, -0.015, 2.55]}>
          <boxGeometry args={[0.9, 0.01, 0.12]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.7} />
        </mesh>
      ))}
      {Array.from({ length: 5 }).map((_, idx) => (
        <mesh key={idx} position={[-1.6, -0.014, 1.65 + idx * 0.36]}>
          <boxGeometry args={[1.15, 0.01, 0.18]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.7} />
        </mesh>
      ))}

      {/* ==================== 4 ENTERABLE BUILDINGS BEHIND DOORS ==================== */}
      {STREET_DOORS.map((door) => {
        const style = BUILDING_STYLE_BY_TARGET[door.targetRoom] ?? BUILDING_STYLE_BY_TARGET.home;
        const [dx] = door.position;
        return (
          <group key={door.targetRoom} position={[dx, 0, -3.55]}>
            <mesh position={[0, 1.75, 0]} castShadow receiveShadow>
              <boxGeometry args={[style.width, 3.5, 2.4]} />
              <meshStandardMaterial color={style.wall} roughness={0.82} />
            </mesh>
            {/* Roof / Cornice */}
            <mesh position={[0, 3.65, 0.05]} castShadow>
              <boxGeometry args={[style.width + 0.18, 0.34, 2.65]} />
              <meshStandardMaterial color={style.roof} roughness={0.65} />
            </mesh>
            {/* Storefront awning */}
            <mesh position={[0, 2.28, 1.38]} rotation={[0.25, 0, 0]} castShadow>
              <boxGeometry args={[style.width - 0.16, 0.14, 0.56]} />
              <meshStandardMaterial color={style.roof} roughness={0.62} />
            </mesh>
            {/* Glowing upstairs windows */}
            <mesh position={[-0.55, 2.85, 1.21]}>
              <boxGeometry args={[0.52, 0.56, 0.04]} />
              <meshStandardMaterial
                color="#d8f3ff"
                emissive="#ffe8a3"
                emissiveIntensity={theme === 'dark' ? 0.85 : 0.4}
                roughness={0.25}
              />
            </mesh>
            <mesh position={[0.55, 2.85, 1.21]}>
              <boxGeometry args={[0.52, 0.56, 0.04]} />
              <meshStandardMaterial
                color="#d8f3ff"
                emissive="#ffe8a3"
                emissiveIntensity={theme === 'dark' ? 0.85 : 0.4}
                roughness={0.25}
              />
            </mesh>
          </group>
        );
      })}

      {/* ==================== 4 DECORATIVE NON-ENTERABLE SHOPS ==================== */}
      {DECORATIVE_STREET_SHOPS.map((shop) => {
        const label = lang === 'de' ? shop.labelDe : shop.labelTr;
        return (
          <group
            key={shop.id}
            position={[shop.x, 0, -3.55]}
            onPointerUp={(e) => handleShopClick(shop, e)}
          >
            <mesh position={[0, 1.68, 0]} castShadow receiveShadow>
              <boxGeometry args={[shop.width, 3.36, 2.3]} />
              <meshStandardMaterial color={shop.wallColor} roughness={0.85} />
            </mesh>
            <mesh position={[0, 3.5, 0.04]} castShadow>
              <boxGeometry args={[shop.width + 0.14, 0.28, 2.5]} />
              <meshStandardMaterial color={shop.awningColor} roughness={0.68} />
            </mesh>
            {/* Shop awning */}
            <mesh position={[0, 2.15, 1.32]} rotation={[0.26, 0, 0]} castShadow>
              <boxGeometry args={[shop.width - 0.18, 0.14, 0.52]} />
              <meshStandardMaterial color={shop.awningColor} roughness={0.62} />
            </mesh>
            {/* Wide closed display window + locked door */}
            <mesh position={[-0.32, 1.05, 1.16]}>
              <boxGeometry args={[0.92, 1.2, 0.04]} />
              <meshStandardMaterial
                color="#cce7f5"
                emissive="#ffdf9e"
                emissiveIntensity={theme === 'dark' ? 0.65 : 0.28}
                roughness={0.25}
              />
            </mesh>
            <mesh position={[0.56, 0.92, 1.16]} castShadow>
              <boxGeometry args={[0.58, 1.76, 0.06]} />
              <meshStandardMaterial color="#6c584c" roughness={0.72} />
            </mesh>

            <Html
              position={[0, 2.52, 1.26]}
              center
              zIndexRange={[5, 0]}
              wrapperClass="pointer-events-none"
              style={{ pointerEvents: 'none' }}
            >
              <div
                className={`rounded-full border border-white/30 bg-stone-800/80 px-2.5 py-0.5 text-[10px] font-bold text-stone-100 shadow whitespace-nowrap ${
                  active ? '' : 'hidden'
                }`}
              >
                {shop.icon} {label}
              </div>
            </Html>
          </group>
        );
      })}

      {/* ==================== END-CAP TOWNHOUSE FACADES ==================== */}
      {[
        { x: -11.7, wall: '#f2e4d8', roof: '#8d99ae' },
        { x: -14.3, wall: '#e6eed6', roof: '#52796f' },
        { x: 12.1, wall: '#f5ebe0', roof: '#b56576' },
        { x: 14.6, wall: '#e8eef5', roof: '#5c6b73' },
      ].map((cap) => (
        <group key={cap.x} position={[cap.x, 0, -3.55]}>
          <mesh position={[0, 1.68, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.3, 3.36, 2.3]} />
            <meshStandardMaterial color={cap.wall} roughness={0.85} />
          </mesh>
          <mesh position={[0, 3.5, 0.04]} castShadow>
            <boxGeometry args={[2.45, 0.28, 2.5]} />
            <meshStandardMaterial color={cap.roof} roughness={0.68} />
          </mesh>
          <mesh position={[-0.5, 2.65, 1.17]}>
            <boxGeometry args={[0.5, 0.56, 0.04]} />
            <meshStandardMaterial color="#cce7f5" roughness={0.3} />
          </mesh>
          <mesh position={[0.5, 2.65, 1.17]}>
            <boxGeometry args={[0.5, 0.56, 0.04]} />
            <meshStandardMaterial color="#cce7f5" roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.92, 1.16]}>
            <boxGeometry args={[0.62, 1.76, 0.05]} />
            <meshStandardMaterial color="#7f5539" roughness={0.75} />
          </mesh>
        </group>
      ))}

      {/* ==================== PARK BENCHES, TREES & STREETLAMPS ==================== */}
      {[-4.05, 1.05].map((bx, i) => (
        <group key={i} position={[bx, 0, 0.46]}>
          <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.05, 0.08, 0.42]} />
            <meshStandardMaterial color="#9c6644" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.54, -0.17]} castShadow>
            <boxGeometry args={[1.05, 0.32, 0.07]} />
            <meshStandardMaterial color="#9c6644" roughness={0.75} />
          </mesh>
          <mesh position={[-0.44, 0.14, 0]}>
            <boxGeometry args={[0.08, 0.28, 0.4]} />
            <meshStandardMaterial color="#3c3f46" roughness={0.5} />
          </mesh>
          <mesh position={[0.44, 0.14, 0]}>
            <boxGeometry args={[0.08, 0.28, 0.4]} />
            <meshStandardMaterial color="#3c3f46" roughness={0.5} />
          </mesh>
        </group>
      ))}

      {[-8.0, 5.3].map((tx, i) => (
        <group key={i} position={[tx, 0, 0.5]}>
          <mesh position={[0, 0.65, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.16, 1.3, 8]} />
            <meshStandardMaterial color="#7f4f24" roughness={0.85} />
          </mesh>
          <mesh position={[0, 1.55, 0]} castShadow>
            <dodecahedronGeometry args={[0.58, 0]} />
            <meshStandardMaterial color="#40916c" roughness={0.78} />
          </mesh>
          <mesh position={[0.18, 1.85, -0.1]} castShadow>
            <dodecahedronGeometry args={[0.4, 0]} />
            <meshStandardMaterial color="#52b788" roughness={0.78} />
          </mesh>
        </group>
      ))}

      {[-5.5, -0.3, 4.6, 8.2].map((lx, i) => (
        <group key={i} position={[lx, 0, -1.95]}>
          <mesh position={[0, 1.45, 0]} castShadow>
            <cylinderGeometry args={[0.045, 0.07, 2.9, 8]} />
            <meshStandardMaterial color="#2b2d42" roughness={0.4} metalness={0.6} />
          </mesh>
          <mesh position={[0, 2.95, 0.12]}>
            <sphereGeometry args={[0.14, 10, 10]} />
            <meshStandardMaterial
              color="#fff3b0"
              emissive="#ffd166"
              emissiveIntensity={theme === 'dark' ? 1.2 : 0.45}
              roughness={0.2}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
