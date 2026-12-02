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

    ctx.fillStyle = '#f6f4f0';
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = '#eae6df';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillRect(128, 128, 128, 128);

    ctx.strokeStyle = 'rgba(130, 125, 118, 0.14)';
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, 125, 125);
    ctx.strokeRect(129.5, 1.5, 125, 125);
    ctx.strokeRect(1.5, 129.5, 125, 125);
    ctx.strokeRect(129.5, 129.5, 125, 125);

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 14);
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
      {/* Seamless bright marble tile Mall floor */}
      <mesh
        position={[0, -0.05, 1.5]}
        receiveShadow
        onPointerDown={handleDown}
        onPointerUp={handleUp}
      >
        <boxGeometry args={[24, 0.1, 22]} />
        <meshStandardMaterial map={floorTex} roughness={0.35} metalness={0.05} />
      </mesh>

      {/* ==================== TALL ENCLOSING BACK WALL ==================== */}
      <mesh position={[0, 3.2, -3.15]} receiveShadow>
        <boxGeometry args={[18, 6.4, 0.2]} />
        <meshStandardMaterial color="#f8f7f4" roughness={0.82} />
      </mesh>
      <mesh position={[0, 2.5, -3.02]}>
        <boxGeometry args={[17.8, 0.12, 0.06]} />
        <meshStandardMaterial color="#d4a373" roughness={0.35} metalness={0.55} />
      </mesh>

      {/* ==================== LEFT & RIGHT WALLS ==================== */}
      <mesh position={[-4.18, 3.2, 1.5]} receiveShadow>
        <boxGeometry args={[0.2, 6.4, 16]} />
        <meshStandardMaterial color="#f2efe9" roughness={0.82} />
      </mesh>
      <mesh position={[4.28, 3.2, 1.5]} receiveShadow>
        <boxGeometry args={[0.2, 6.4, 16]} />
        <meshStandardMaterial color="#f2efe9" roughness={0.82} />
      </mesh>

      {/* Right showcase display shelves inside Mall */}
      <group position={[3.95, 0, 0.55]}>
        <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.48, 0.84, 2.4]} />
          <meshStandardMaterial color="#b07d4f" roughness={0.68} />
        </mesh>
        <group position={[0, 0.86, -0.65]} scale={0.62}>
          <ModelSlot assetId="item_orchid" placeholder={null} />
        </group>
        <group position={[0, 0.86, 0.55]} scale={0.58}>
          <ModelSlot assetId="item_floor_lamp" placeholder={null} />
        </group>
      </group>

      {/* Center Mall Atrium Planter & Rest Bench (AABB matches mall_atrium_planter) */}
      <group position={[0, 0, 1.08]}>
        <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.72, 0.44, 0.78]} />
          <meshStandardMaterial color="#e6ded3" roughness={0.65} />
        </mesh>
        <mesh position={[0, 0.46, 0]} castShadow>
          <boxGeometry args={[1.78, 0.06, 0.84]} />
          <meshStandardMaterial color="#b07d4f" roughness={0.62} />
        </mesh>
        <group position={[-0.45, 0.49, 0]} scale={0.65}>
          <ModelSlot assetId="item_ficus_tree" placeholder={null} />
        </group>
        <group position={[0.45, 0.49, 0]} scale={0.62}>
          <ModelSlot assetId="item_rose_vase" placeholder={null} />
        </group>
      </group>
    </group>
  );
}
