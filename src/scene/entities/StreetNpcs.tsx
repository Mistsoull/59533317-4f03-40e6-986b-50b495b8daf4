import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import type { AnimState } from '../../services/supabase/types';
import type { AssetId } from '../assets/assetManifest';
import { ModelSlot } from '../assets/ModelSlot';

interface StreetNpcSpec {
  id: string;
  assetId: AssetId;
  minX: number;
  maxX: number;
  z: number;
  speed: number;
  startDir: 1 | -1;
  pauseInterval: number;
}

const STREET_NPCS: readonly StreetNpcSpec[] = [
  { id: 'ped_fox', assetId: 'cust_fox', minX: -14.8, maxX: -7.8, z: -0.25, speed: 1.35, startDir: 1, pauseInterval: 7.5 },
  { id: 'ped_bunny', assetId: 'cust_bunny', minX: -5.2, maxX: 2.8, z: -0.1, speed: 1.25, startDir: -1, pauseInterval: 6.2 },
  { id: 'ped_bear', assetId: 'cust_bear', minX: 2.2, maxX: 9.8, z: 0.02, speed: 1.15, startDir: 1, pauseInterval: 8.0 },
  { id: 'ped_cat', assetId: 'char_cat', minX: 8.2, maxX: 16.5, z: -0.22, speed: 1.4, startDir: -1, pauseInterval: 6.8 },
  { id: 'ped_dog', assetId: 'char_dog', minX: -9.5, maxX: 0.2, z: 1.05, speed: 1.3, startDir: 1, pauseInterval: 9.0 },
];

function lerpAngle(current: number, target: number, factor: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * factor;
}

function StreetPedestrian({ spec, active }: { spec: StreetNpcSpec; active: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const animRef = useRef<AnimState>('Walk');
  const stRef = useRef({
    x: (spec.minX + spec.maxX) * 0.5,
    dir: spec.startDir as number,
    rotY: spec.startDir > 0 ? Math.PI / 2 : -Math.PI / 2,
    pauseLeft: 0,
    walkTimer: 0,
  });

  useFrame((_, delta) => {
    if (!active || !groupRef.current) return;
    const dt = Math.min(delta, 0.05);
    const st = stRef.current;

    if (st.pauseLeft > 0) {
      st.pauseLeft -= dt;
      animRef.current = 'Idle';
      // Gently face toward the street shops while window-shopping
      st.rotY = lerpAngle(st.rotY, Math.PI, Math.min(1, dt * 6));
    } else {
      st.walkTimer += dt;
      st.x += st.dir * spec.speed * dt;
      if (st.x >= spec.maxX) {
        st.x = spec.maxX;
        st.dir = -1;
        st.pauseLeft = 1.4;
      } else if (st.x <= spec.minX) {
        st.x = spec.minX;
        st.dir = 1;
        st.pauseLeft = 1.4;
      } else if (st.walkTimer >= spec.pauseInterval) {
        st.walkTimer = 0;
        st.pauseLeft = 1.6;
      }
      animRef.current = 'Walk';
      const targetRot = st.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      st.rotY = lerpAngle(st.rotY, targetRot, Math.min(1, dt * 10));
    }

    groupRef.current.position.set(st.x, 0, spec.z);
    groupRef.current.rotation.y = st.rotY;
  });

  return (
    <group ref={groupRef} position={[(spec.minX + spec.maxX) * 0.5, 0, spec.z]}>
      <ModelSlot assetId={spec.assetId} animRef={animRef} placeholder={null} />
    </group>
  );
}

/**
 * Strolling neighborhood pedestrians on the outdoor Street sidewalk.
 * Runs purely via R3F refs with zero DB writes or React state updates.
 */
export function StreetNpcs({ active }: { active: boolean }) {
  return (
    <group>
      {STREET_NPCS.map((spec) => (
        <StreetPedestrian key={spec.id} spec={spec} active={active} />
      ))}
    </group>
  );
}
