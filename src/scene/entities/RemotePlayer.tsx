import { useLayoutEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '../SafeHtml';
import type * as THREE from 'three';
import { CHARACTERS } from '../../config/characters';
import { HOME_DOUBLE_BED } from '../../config/homeLayout';
import type { RoomId } from '../../config/kitchenLayout';
import { PROFILES, type ProfileId } from '../../config/profiles';
import type { AnimState } from '../../services/supabase/types';
import { playerMotionStore } from '../../store/playerMotionStore';
import { useGameStore } from '../../store/useGameStore';
import { useSessionStore } from '../../store/useSessionStore';
import type { AssetId } from '../assets/assetManifest';
import { ModelSlot } from '../assets/ModelSlot';
import { ChefPlaceholder } from '../assets/placeholders/ChefPlaceholder';

function lerpAngle(current: number, target: number, factor: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * factor;
}

/**
 * Renders the remote partner interpolated at 60 FPS from ~15 Hz Broadcast packets
 * (and immediately seeded from Presence so late joiners ALWAYS see already-connected partners!).
 */
export function RemotePlayer({
  myProfileId,
  room,
}: {
  myProfileId: ProfileId;
  room: RoomId;
}) {
  const partnerId: ProfileId = myProfileId === 'p1' ? 'p2' : 'p1';
  const partnerPresence = useSessionStore((s) => s.onlineProfiles[partnerId]);
  const partnerProfile = useGameStore((s) => s.profiles[partnerId]);

  const isOnline = Boolean(partnerPresence);
  const partnerRoom = partnerPresence?.room ?? playerMotionStore.remote.room ?? 'home';
  const inSameRoom = isOnline && partnerRoom === room;

  const displayName =
    partnerProfile?.displayName ??
    partnerPresence?.displayName ??
    PROFILES[partnerId].defaultName;
  const characterId =
    partnerProfile?.characterId ??
    partnerPresence?.characterId ??
    PROFILES[partnerId].defaultCharacter;
  const tshirtId =
    partnerProfile?.tshirtId ??
    partnerPresence?.tshirtId ??
    'white_ugurcan';
  const charDef = CHARACTERS[characterId] ?? CHARACTERS.dudu;
  const assetId = `char_${charDef.id}` as AssetId;

  const groupRef = useRef<THREE.Group>(null);
  const animRef = useRef<AnimState>('Idle');
  const sleepBadgeRef = useRef<HTMLSpanElement>(null);
  const inSameRoomRef = useRef(inSameRoom);
  inSameRoomRef.current = inSameRoom;

  // Set initial position once on mount; useFrame exclusively owns position/rotation afterward
  // so React re-renders never snap the partner back to y=0 or stale coordinates.
  useLayoutEffect(() => {
    const group = groupRef.current;
    if (!group) return;
    const rem = playerMotionStore.remote;
    const initX =
      rem.initialized && Number.isFinite(rem.x) ? rem.x : PROFILES[partnerId].spawnPosition[0];
    const initZ =
      rem.initialized && Number.isFinite(rem.z) ? rem.z : PROFILES[partnerId].spawnPosition[1];
    group.position.set(initX, 0, initZ);
    group.visible = inSameRoomRef.current;
  }, [partnerId]);

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group) return;

    if (!inSameRoomRef.current) {
      group.visible = false;
      return;
    }

    const rem = playerMotionStore.remote;
    group.visible = true;

    if (!rem.initialized) {
      const [sx, sz] = PROFILES[partnerId].spawnPosition;
      group.position.set(sx, 0, sz);
      group.rotation.y = 0;
      animRef.current = 'Idle';
      return;
    }

    const dt = Math.min(delta, 0.05);
    const smooth = 1 - Math.exp(-12 * dt);

    if (
      !Number.isFinite(rem.x) ||
      !Number.isFinite(rem.z) ||
      !Number.isFinite(rem.targetX) ||
      !Number.isFinite(rem.targetZ)
    ) {
      return;
    }

    rem.x += (rem.targetX - rem.x) * smooth;
    rem.z += (rem.targetZ - rem.z) * smooth;
    rem.rotY = lerpAngle(
      Number.isFinite(rem.rotY) ? rem.rotY : 0,
      Number.isFinite(rem.targetRotY) ? rem.targetRotY : 0,
      smooth,
    );
    animRef.current = rem.anim;

    const isSleeping = rem.anim === 'Sleep' && rem.bedSlot !== null && room === 'home';
    const yPos = isSleeping && rem.bedSlot ? HOME_DOUBLE_BED.slots[rem.bedSlot].sleepPos[1] - 0.14 : 0;

    group.position.set(rem.x, yPos, rem.z);
    group.rotation.y = rem.rotY;

    if (sleepBadgeRef.current) {
      if (isSleeping) {
        const bothSleeping = playerMotionStore.local.anim === 'Sleep';
        sleepBadgeRef.current.textContent = bothSleeping ? '💤❤️' : '💤';
        sleepBadgeRef.current.className = 'ml-1 animate-pulse';
      } else {
        sleepBadgeRef.current.className = 'hidden';
      }
    }
  });

  return (
    <group ref={groupRef} visible={inSameRoom}>
      <ModelSlot
        key={assetId}
        assetId={assetId}
        tshirtId={tshirtId}
        animRef={animRef}
        placeholder={<ChefPlaceholder color={charDef.accentColor} animRef={animRef} />}
      />
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.32, 18]} />
        <meshBasicMaterial color={charDef.accentColor} transparent opacity={0.32} depthWrite={false} />
      </mesh>
      <Html
        position={[0, 1.56, 0]}
        center
        zIndexRange={[5, 0]}
        wrapperClass="pointer-events-none"
        style={{ pointerEvents: 'none' }}
      >
        <div
          className={
            inSameRoom
              ? 'rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-tight text-white shadow-md whitespace-nowrap border border-white/40'
              : 'hidden'
          }
          style={{ backgroundColor: `${charDef.accentColor}eb` }}
        >
          {charDef.emoji} {displayName}
          <span ref={sleepBadgeRef} className="hidden">
            💤
          </span>
        </div>
      </Html>
    </group>
  );
}
