import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';
import type { RoomId } from '../config/kitchenLayout';
import { playerMotionStore } from '../store/playerMotionStore';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

const TMP_BASE_POS = new THREE.Vector3();
const TMP_TARGET = new THREE.Vector3();
const TMP_OFFSET = new THREE.Vector3();
const TMP_SPH = new THREE.Spherical();

/**
 * Full-screen interior PerspectiveCamera + Street/Mall elevated diagonal camera.
 * Supports smooth 2-finger touch orbit/tilt/zoom (and desktop right-drag fallback)
 * while keeping 1-finger taps exclusively for Tap-to-Move.
 */
export function IsometricCamera({ room }: { room: RoomId }) {
  const perspRef = useRef<THREE.PerspectiveCamera>(null);
  const streetCamXRef = useRef(0);
  const { size, gl } = useThree();

  // Mutable camera angle offsets (zero React re-renders per frame)
  const orbitRef = useRef({
    yaw: 0,
    pitch: 0,
    zoom: 1,
    targetYaw: 0,
    targetPitch: 0,
    targetZoom: 1,
  });

  const aspect = size.width / Math.max(1, size.height);
  const marketFov = aspect < 1.35 ? 48 : aspect > 1.95 ? 36 : 42;
  const mallFov = aspect < 1.35 ? 50 : aspect > 1.95 ? 38 : 44;
  const roomFov = aspect < 1.5 ? 50 : aspect > 1.95 ? 40 : 46;
  const streetFov = aspect < 1.5 ? 48 : aspect > 1.95 ? 40 : 45;

  const isShopGallery =
    room === 'market' ||
    room === 'mall_florist' ||
    room === 'mall_tech' ||
    room === 'mall_clothing';
  const isMall = room === 'mall' || room === 'mall_f2';
  const isStreet = room === 'street';

  const initialX = isStreet
    ? clamp(playerMotionStore.local.x * 0.88, -11.5, 13.5)
    : isMall
      ? clamp(playerMotionStore.local.x * 0.82, -7.2, 7.2)
      : 0;
  const position: [number, number, number] = isStreet
    ? [initialX + 3.4, 7.8, 9.2]
    : isMall
      ? [initialX + 0.8, 6.2, 9.2]
      : isShopGallery
        ? [2.35, 5.0, 6.7]
        : [1.45, 5.35, 7.45];
  const fov = isStreet ? streetFov : isMall ? mallFov : isShopGallery ? marketFov : roomFov;

  // Reset camera orbit cleanly when switching rooms
  useEffect(() => {
    orbitRef.current.targetYaw = 0;
    orbitRef.current.targetPitch = 0;
    orbitRef.current.targetZoom = 1;
    if (isStreet) {
      streetCamXRef.current = clamp(playerMotionStore.local.x * 0.88, -11.5, 13.5);
    } else if (isMall) {
      streetCamXRef.current = clamp(playerMotionStore.local.x * 0.82, -7.2, 7.2);
    }
  }, [room, isStreet, isMall]);

  // Attach 2-finger touch + desktop right-drag/wheel listeners directly to WebGL canvas
  useEffect(() => {
    const dom = gl.domElement;
    const maxYaw = room === 'street' ? 0.95 : room === 'mall' ? 0.55 : 0.42;

    let twoFingerActive = false;
    let prevMidX = 0;
    let prevMidY = 0;
    let prevDist = 0;

    let rightDragging = false;
    let prevMouseX = 0;
    let prevMouseY = 0;

    const getTouchMetrics = (touches: TouchList) => {
      const a = touches[0];
      const b = touches[1];
      return {
        midX: (a.clientX + b.clientX) * 0.5,
        midY: (a.clientY + b.clientY) * 0.5,
        dist: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
      };
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        twoFingerActive = true;
        const m = getTouchMetrics(e.touches);
        prevMidX = m.midX;
        prevMidY = m.midY;
        prevDist = Math.max(20, m.dist);
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!twoFingerActive || e.touches.length !== 2) return;
      e.preventDefault();
      const m = getTouchMetrics(e.touches);
      const dx = m.midX - prevMidX;
      const dy = m.midY - prevMidY;
      prevMidX = m.midX;
      prevMidY = m.midY;

      const orb = orbitRef.current;
      orb.targetYaw = clamp(orb.targetYaw - dx * 0.0055, -maxYaw, maxYaw);
      orb.targetPitch = clamp(orb.targetPitch + dy * 0.0038, -0.22, 0.34);

      if (m.dist > 20 && prevDist > 20) {
        const ratio = prevDist / m.dist;
        orb.targetZoom = clamp(orb.targetZoom * ratio, 0.76, 1.32);
      }
      prevDist = Math.max(20, m.dist);
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) {
        twoFingerActive = false;
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      if (e.button === 2) {
        rightDragging = true;
        prevMouseX = e.clientX;
        prevMouseY = e.clientY;
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!rightDragging) return;
      const dx = e.clientX - prevMouseX;
      const dy = e.clientY - prevMouseY;
      prevMouseX = e.clientX;
      prevMouseY = e.clientY;
      const orb = orbitRef.current;
      orb.targetYaw = clamp(orb.targetYaw - dx * 0.006, -maxYaw, maxYaw);
      orb.targetPitch = clamp(orb.targetPitch + dy * 0.004, -0.22, 0.34);
    };

    const onMouseUp = () => {
      rightDragging = false;
    };

    const onWheel = (e: WheelEvent) => {
      const orb = orbitRef.current;
      orb.targetZoom = clamp(orb.targetZoom + e.deltaY * 0.0005, 0.78, 1.3);
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    dom.addEventListener('touchstart', onTouchStart, { passive: true });
    dom.addEventListener('touchmove', onTouchMove, { passive: false });
    dom.addEventListener('touchend', onTouchEnd, { passive: true });
    dom.addEventListener('touchcancel', onTouchEnd, { passive: true });
    dom.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    dom.addEventListener('wheel', onWheel, { passive: true });
    dom.addEventListener('contextmenu', onContextMenu);

    return () => {
      dom.removeEventListener('touchstart', onTouchStart);
      dom.removeEventListener('touchmove', onTouchMove);
      dom.removeEventListener('touchend', onTouchEnd);
      dom.removeEventListener('touchcancel', onTouchEnd);
      dom.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('contextmenu', onContextMenu);
    };
  }, [gl, room]);

  useFrame((_, delta) => {
    const cam = perspRef.current;
    if (!cam) return;
    const dt = Math.min(delta, 0.05);
    const smooth = 1 - Math.exp(-8 * dt);

    const orb = orbitRef.current;
    orb.yaw += (orb.targetYaw - orb.yaw) * smooth;
    orb.pitch += (orb.targetPitch - orb.pitch) * smooth;
    orb.zoom += (orb.targetZoom - orb.zoom) * smooth;

    if (isStreet) {
      const targetX = clamp(playerMotionStore.local.x * 0.88, -11.5, 13.5);
      streetCamXRef.current += (targetX - streetCamXRef.current) * smooth;
      TMP_BASE_POS.set(streetCamXRef.current + 3.4, 7.8, 9.2);
      TMP_TARGET.set(streetCamXRef.current - 0.3, 1.15, -1.6);
    } else if (isMall) {
      const targetX = clamp(playerMotionStore.local.x * 0.82, -7.2, 7.2);
      streetCamXRef.current += (targetX - streetCamXRef.current) * smooth;
      TMP_BASE_POS.set(streetCamXRef.current + 0.8, 6.2, 9.2);
      TMP_TARGET.set(streetCamXRef.current, 1.35, -1.35);
    } else if (isShopGallery) {
      TMP_BASE_POS.set(2.35, 5.0, 6.7);
      TMP_TARGET.set(-0.35, 0.92, -1.35);
    } else {
      TMP_BASE_POS.set(1.45, 5.35, 7.45);
      TMP_TARGET.set(-0.1, 0.65, -0.65);
    }

    TMP_OFFSET.copy(TMP_BASE_POS).sub(TMP_TARGET);
    TMP_SPH.setFromVector3(TMP_OFFSET);
    TMP_SPH.theta += orb.yaw;
    TMP_SPH.phi = clamp(TMP_SPH.phi - orb.pitch, 0.35, 1.35);
    TMP_SPH.radius = clamp(TMP_SPH.radius * orb.zoom, 4.5, 18.0);
    TMP_OFFSET.setFromSpherical(TMP_SPH);

    cam.position.copy(TMP_TARGET).add(TMP_OFFSET);
    cam.lookAt(TMP_TARGET);
    cam.updateProjectionMatrix();
  });

  return (
    <PerspectiveCamera
      ref={perspRef}
      makeDefault
      position={position}
      fov={fov}
      near={0.1}
      far={110}
    />
  );
}
