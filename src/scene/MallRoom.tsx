import { useMemo, useRef } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { ModelSlot } from './assets/ModelSlot';

interface MallRoomProps {
  onTapFloor: (x: number, z: number) => void;
}

function useMallMarbleTexture(): THREE.CanvasTexture {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#fbfaf8';
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = '#efeae2';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillRect(128, 128, 128, 128);

    ctx.strokeStyle = 'rgba(180, 155, 115, 0.22)';
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, 125, 125);
    ctx.strokeRect(129.5, 1.5, 125, 125);
    ctx.strokeRect(1.5, 129.5, 125, 125);
    ctx.strokeRect(129.5, 129.5, 125, 125);

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(22, 18);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
}

export function MallRoom({ onTapFloor }: MallRoomProps) {
  const floorTex = useMallMarbleTexture();
  const downPosRef = useRef<{ x: number; y: number } | null>(null);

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

  return (
    <group>
      {/* Seamless sunlit cream & pearl marble Mall Atrium floor */}
      <mesh
        position={[0, -0.05, 1.5]}
        receiveShadow
        onPointerDown={handleDown}
        onPointerUp={handleUp}
      >
        <boxGeometry args={[30, 0.1, 24]} />
        <meshStandardMaterial map={floorTex} roughness={0.28} metalness={0.08} />
      </mesh>

      {/* Polished brass concourse walkway strip connecting all 3 boutiques */}
      <mesh position={[0, 0.008, -0.45]} receiveShadow>
        <boxGeometry args={[12.8, 0.012, 0.72]} />
        <meshStandardMaterial color="#e6d5b8" roughness={0.32} metalness={0.18} />
      </mesh>
      <mesh position={[0, 0.011, -0.82]}>
        <boxGeometry args={[12.8, 0.01, 0.05]} />
        <meshStandardMaterial color="#d4a373" roughness={0.25} metalness={0.65} />
      </mesh>
      <mesh position={[0, 0.011, -0.08]}>
        <boxGeometry args={[12.8, 0.01, 0.05]} />
        <meshStandardMaterial color="#d4a373" roughness={0.25} metalness={0.65} />
      </mesh>

      {/* ==================== TALL ENCLOSING ATRIUM WALLS ==================== */}
      <mesh position={[0, 3.6, -3.55]} receiveShadow>
        <boxGeometry args={[24, 7.2, 0.25]} />
        <meshStandardMaterial color="#faf8f5" roughness={0.75} />
      </mesh>
      <mesh position={[-6.7, 3.6, 1.5]} receiveShadow>
        <boxGeometry args={[0.25, 7.2, 18]} />
        <meshStandardMaterial color="#f5f2eb" roughness={0.78} />
      </mesh>
      <mesh position={[6.7, 3.6, 1.5]} receiveShadow>
        <boxGeometry args={[0.25, 7.2, 18]} />
        <meshStandardMaterial color="#f5f2eb" roughness={0.78} />
      </mesh>

      {/* ==================== 2ND FLOOR GLASS MEZZANINE BALCONY & SKYLIGHT BEAMS ==================== */}
      <mesh position={[0, 3.35, -2.55]} castShadow receiveShadow>
        <boxGeometry args={[13.6, 0.24, 2.2]} />
        <meshStandardMaterial color="#f1ede6" roughness={0.5} />
      </mesh>
      {/* Glass mezzanine balustrade & brass top rail */}
      <mesh position={[0, 3.88, -1.46]}>
        <boxGeometry args={[13.2, 0.82, 0.04]} />
        <meshStandardMaterial color="#bae6fd" transparent opacity={0.42} roughness={0.12} />
      </mesh>
      <mesh position={[0, 4.3, -1.46]} castShadow>
        <boxGeometry args={[13.3, 0.06, 0.09]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.25} metalness={0.85} />
      </mesh>
      {/* Overhead Skylight Trusses */}
      {[-4.2, 0, 4.2].map((bx) => (
        <mesh key={bx} position={[bx, 5.4, -0.5]} castShadow>
          <boxGeometry args={[0.18, 0.16, 7.5]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.35} metalness={0.6} />
        </mesh>
      ))}

      {/* Boutique Separator Marble Partition Walls (between Florist / Tech / Clothing & side walls) */}
      {[-6.15, -2.1, 2.1, 6.15].map((px) => (
        <group key={px} position={[px, 0, -2.35]}>
          <mesh position={[0, 1.65, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.24, 3.3, 1.95]} />
            <meshStandardMaterial color="#ece7df" roughness={0.55} />
          </mesh>
          {/* Decorative brass vertical trim strip on front pillar */}
          <mesh position={[0, 1.65, 0.99]}>
            <boxGeometry args={[0.08, 3.25, 0.03]} />
            <meshStandardMaterial color="#d4a373" roughness={0.28} metalness={0.75} />
          </mesh>
        </group>
      ))}

      {/* ==================== DECORATIVE EAST ATRIUM ESCALATOR ==================== */}
      <group position={[6.05, 0, 1.8]}>
        <mesh position={[0, 0.85, 0]} rotation={[0.48, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.85, 0.32, 3.1]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.7} />
        </mesh>
        <mesh position={[-0.4, 1.28, 0]} rotation={[0.48, 0, 0]}>
          <boxGeometry args={[0.06, 0.56, 3.1]} />
          <meshStandardMaterial color="#93c5fd" transparent opacity={0.55} roughness={0.1} />
        </mesh>
        <mesh position={[-0.4, 1.56, 0]} rotation={[0.48, 0, 0]}>
          <boxGeometry args={[0.08, 0.06, 3.15]} />
          <meshStandardMaterial color="#1e293b" roughness={0.45} />
        </mesh>
      </group>

      {/* ==================== CENTRAL ATRIUM FOUNTAIN & LOUNGE ISLAND (AABB matches mall_atrium_fountain_lounge) ==================== */}
      <group position={[0, 0, 1.45]}>
        {/* Marble Fountain Pool Basin */}
        <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.55, 0.44, 1.15]} />
          <meshStandardMaterial color="#ede8e0" roughness={0.42} />
        </mesh>
        <mesh position={[0, 0.45, 0]}>
          <boxGeometry args={[2.62, 0.05, 1.22]} />
          <meshStandardMaterial color="#d4a373" roughness={0.35} metalness={0.45} />
        </mesh>
        {/* Shimmering Turquoise Water Surface + Center Fountain Spire */}
        <mesh position={[0, 0.42, 0]}>
          <boxGeometry args={[2.25, 0.05, 0.88]} />
          <meshStandardMaterial color="#38bdf8" roughness={0.1} metalness={0.18} />
        </mesh>
        <mesh position={[0, 0.72, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.24, 0.62, 12]} />
          <meshStandardMaterial color="#f5f2eb" roughness={0.4} />
        </mesh>
        <mesh position={[0, 1.05, 0]}>
          <cylinderGeometry args={[0.38, 0.12, 0.14, 14]} />
          <meshStandardMaterial color="#bae6fd" roughness={0.2} />
        </mesh>
        {/* Indoor atrium trees beside fountain */}
        <group position={[-1.0, 0.46, 0]} scale={0.68}>
          <ModelSlot assetId="item_ficus_tree" placeholder={null} />
        </group>
        <group position={[1.0, 0.46, 0]} scale={0.68}>
          <ModelSlot assetId="item_ficus_tree" placeholder={null} />
        </group>
      </group>

      {/* Mall Atrium Rest Sofas (outside walkway lanes) */}
      <group position={[-2.9, 0, 2.75]} rotation={[0, Math.PI, 0]}>
        <ModelSlot assetId="ext_prop_couch" placeholder={null} />
      </group>
      <group position={[2.9, 0, 2.75]} rotation={[0, Math.PI, 0]}>
        <ModelSlot assetId="ext_prop_couch" placeholder={null} />
      </group>
    </group>
  );
}
