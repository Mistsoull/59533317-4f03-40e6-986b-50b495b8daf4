import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { PerspectiveCamera } from '@react-three/drei';
import type * as THREE from 'three';
import type { RoomId } from '../config/kitchenLayout';
import { playerMotionStore } from '../store/playerMotionStore';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Full-screen enclosed interior PerspectiveCamera for indoor rooms
 * and smooth horizontal follow camera for the outdoor Neighborhood Street.
 */
export function IsometricCamera({ room }: { room: RoomId }) {
  const perspRef = useRef<THREE.PerspectiveCamera>(null);
  const streetCamXRef = useRef(0);
  const { size } = useThree();

  const aspect = size.width / Math.max(1, size.height);
  const marketFov = aspect < 1.35 ? 48 : aspect > 1.95 ? 36 : 42;
  const roomFov = aspect < 1.5 ? 50 : aspect > 1.95 ? 40 : 46;
  const streetFov = aspect < 1.5 ? 48 : aspect > 1.95 ? 39 : 44;

  const isShopGallery = room === 'market' || room === 'mall';
  const isStreet = room === 'street';

  const initialX = isStreet ? clamp(playerMotionStore.local.x * 0.78, -5.8, 5.8) : 0;
  const position: [number, number, number] = isStreet
    ? [initialX + 3.1, 7.55, 8.35]
    : isShopGallery
      ? [2.35, 5.0, 6.7]
      : [1.45, 5.35, 7.45];
  const fov = isStreet ? streetFov : isShopGallery ? marketFov : roomFov;

  useEffect(() => {
    if (!perspRef.current) return;
    if (isStreet) {
      const targetX = clamp(playerMotionStore.local.x * 0.78, -5.8, 5.8);
      streetCamXRef.current = targetX;
      perspRef.current.position.set(targetX + 3.1, 7.55, 8.35);
      perspRef.current.lookAt(targetX - 0.3, 0.55, -0.85);
    } else if (isShopGallery) {
      perspRef.current.position.set(2.35, 5.0, 6.7);
      perspRef.current.lookAt(-0.35, 0.92, -1.35);
    } else {
      perspRef.current.position.set(1.45, 5.35, 7.45);
      perspRef.current.lookAt(-0.1, 0.65, -0.65);
    }
    perspRef.current.updateProjectionMatrix();
  }, [room, isStreet, isShopGallery, size.width, size.height]);

  useFrame((_, delta) => {
    if (!isStreet || !perspRef.current) return;
    const targetX = clamp(playerMotionStore.local.x * 0.78, -5.8, 5.8);
    const smooth = 1 - Math.exp(-6 * Math.min(delta, 0.05));
    streetCamXRef.current += (targetX - streetCamXRef.current) * smooth;
    perspRef.current.position.set(streetCamXRef.current + 3.1, 7.55, 8.35);
    perspRef.current.lookAt(streetCamXRef.current - 0.3, 0.55, -0.85);
  });

  return (
    <PerspectiveCamera
      ref={perspRef}
      makeDefault
      position={position}
      fov={fov}
      near={0.1}
      far={60}
    />
  );
}
