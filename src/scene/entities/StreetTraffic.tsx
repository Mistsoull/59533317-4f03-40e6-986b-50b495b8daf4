import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import { ModelSlot } from '../assets/ModelSlot';

interface TrafficCarSpec {
  id: string;
  assetId: 'ext_prop_car_sedan' | 'ext_prop_car_suv';
  laneZ: number;
  dir: 1 | -1;
  speed: number;
  startX: number;
  phase: number;
}

const MIN_X = -32;
const MAX_X = 34;

const TRAFFIC_CARS: readonly TrafficCarSpec[] = [
  { id: 'car_east_1', assetId: 'ext_prop_car_sedan', laneZ: 4.55, dir: 1, speed: 4.4, startX: -12, phase: 0 },
  { id: 'car_east_2', assetId: 'ext_prop_car_suv', laneZ: 4.55, dir: 1, speed: 4.4, startX: 20, phase: 2.1 },
  { id: 'car_west_1', assetId: 'ext_prop_car_suv', laneZ: 2.45, dir: -1, speed: 3.9, startX: 11, phase: 1.0 },
  { id: 'car_west_2', assetId: 'ext_prop_car_sedan', laneZ: 2.45, dir: -1, speed: 3.9, startX: -21, phase: 3.4 },
];

function MovingCar({ spec, active }: { spec: TrafficCarSpec; active: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const xRef = useRef(spec.startX);

  useFrame((state, delta) => {
    if (!active || !groupRef.current) return;
    const dt = Math.min(delta, 0.05);
    let nextX = xRef.current + spec.dir * spec.speed * dt;
    if (spec.dir > 0 && nextX > MAX_X) {
      nextX = MIN_X;
    } else if (spec.dir < 0 && nextX < MIN_X) {
      nextX = MAX_X;
    }
    xRef.current = nextX;
    const bobY = Math.sin(state.clock.elapsedTime * 13 + spec.phase) * 0.008;
    groupRef.current.position.set(nextX, bobY, spec.laneZ);
  });

  return (
    <group
      ref={groupRef}
      position={[spec.startX, 0, spec.laneZ]}
      rotation={[0, spec.dir > 0 ? 0 : Math.PI, 0]}
    >
      <ModelSlot assetId={spec.assetId} placeholder={null} />
    </group>
  );
}

/**
 * Two-way moving vehicles along the outdoor Street boulevard.
 * Updates purely via R3F refs with zero React re-renders or DB writes.
 */
export function StreetTraffic({ active }: { active: boolean }) {
  return (
    <group>
      {TRAFFIC_CARS.map((spec) => (
        <MovingCar key={spec.id} spec={spec} active={active} />
      ))}
    </group>
  );
}
