import { useMemo, useRef } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { Html } from './SafeHtml';
import * as THREE from 'three';
import {
  HOME_BOUNDS,
  HOME_DOUBLE_BED,
  HOME_RESERVED_CLEAR_ZONES,
  HOME_STATIC_OBSTACLES,
  HOME_WARDROBE,
} from '../config/homeLayout';
import { getMallItem } from '../config/mallCatalog';
import { canPlaceHomeItem, computePlacedAabb, snapToHomeGrid } from '../domain/homePlacement';
import { getTranslations } from '../i18n/translations';
import { useGameStore } from '../store/useGameStore';
import { useLanguageStore } from '../store/useLanguageStore';
import { ModelSlot } from './assets/ModelSlot';

interface HomeRoomProps {
  active: boolean;
  onTapFloor: (x: number, z: number) => void;
  onSelectBed: (preferredSlot: 'bed_left' | 'bed_right') => void;
  onSelectWardrobe: () => void;
}

function useHomeParquetTexture(): THREE.CanvasTexture {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#e8cba5';
    ctx.fillRect(0, 0, 256, 256);

    const tones = ['#e2c095', '#edd3b0', '#dbb587', '#e9cca4'];
    for (let row = 0; row < 4; row += 1) {
      ctx.fillStyle = tones[row % tones.length];
      ctx.fillRect(0, row * 64, 256, 62);
      ctx.fillStyle = 'rgba(115, 76, 44, 0.14)';
      ctx.fillRect(0, row * 64 + 62, 256, 2);
      const seamX = row % 2 === 0 ? 128 : 64;
      ctx.fillRect(seamX, row * 64, 2, 62);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 14);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
}

export function HomeRoom({ active, onTapFloor, onSelectBed, onSelectWardrobe }: HomeRoomProps) {
  const floorTexture = useHomeParquetTexture();
  const downPosRef = useRef<{ x: number; y: number } | null>(null);

  const placements = useGameStore((s) => s.placements);
  const decorMode = useGameStore((s) => s.decorMode);
  const selectedDecorItemId = useGameStore((s) => s.selectedDecorItemId);
  const selectedPlacementId = useGameStore((s) => s.selectedPlacementId);
  const decorRotation = useGameStore((s) => s.decorRotation);
  const decorPreviewPos = useGameStore((s) => s.decorPreviewPos);
  const setDecorPreviewPos = useGameStore((s) => s.setDecorPreviewPos);
  const setSelectedPlacementId = useGameStore((s) => s.setSelectedPlacementId);
  const setDecorRotation = useGameStore((s) => s.setDecorRotation);
  const isLocalSleeping = useGameStore((s) => s.isLocalSleeping);

  const lang = useLanguageStore((s) => s.lang);
  const t = getTranslations(lang);

  const handleDown = (e: ThreeEvent<PointerEvent>) => {
    if (!active) return;
    downPosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleFloorUp = (e: ThreeEvent<PointerEvent>) => {
    if (!active || !downPosRef.current) return;
    const moved = Math.hypot(e.clientX - downPosRef.current.x, e.clientY - downPosRef.current.y);
    downPosRef.current = null;
    if (moved > 14) return;

    if (decorMode) {
      const gx = snapToHomeGrid(e.point.x);
      const gz = snapToHomeGrid(e.point.z);
      setDecorPreviewPos({ x: gx, z: gz });
      return;
    }

    onTapFloor(e.point.x, e.point.z);
  };

  const handleBedDown = (e: ThreeEvent<PointerEvent>) => {
    if (!active || decorMode) return;
    e.stopPropagation();
    downPosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleBedUp = (e: ThreeEvent<PointerEvent>) => {
    if (!active || decorMode) return;
    e.stopPropagation();
    if (!downPosRef.current) return;
    const moved = Math.hypot(e.clientX - downPosRef.current.x, e.clientY - downPosRef.current.y);
    downPosRef.current = null;
    if (moved > 14) return;
    const preferred: 'bed_left' | 'bed_right' =
      e.point.x >= HOME_DOUBLE_BED.position[0] ? 'bed_right' : 'bed_left';
    onSelectBed(preferred);
  };

  const handleWardrobeDown = (e: ThreeEvent<PointerEvent>) => {
    if (!active || decorMode) return;
    e.stopPropagation();
    downPosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleWardrobeUp = (e: ThreeEvent<PointerEvent>) => {
    if (!active || decorMode) return;
    e.stopPropagation();
    if (!downPosRef.current) return;
    const moved = Math.hypot(e.clientX - downPosRef.current.x, e.clientY - downPosRef.current.y);
    downPosRef.current = null;
    if (moved > 14) return;
    onSelectWardrobe();
  };

  const activeEditingPlacement = selectedPlacementId
    ? placements.find((p) => p.id === selectedPlacementId)
    : undefined;
  const previewItemId = selectedDecorItemId ?? activeEditingPlacement?.itemId ?? null;
  const previewDef = previewItemId ? getMallItem(previewItemId) : undefined;

  const previewValid =
    decorMode && previewItemId && decorPreviewPos
      ? canPlaceHomeItem({
          itemId: previewItemId,
          gridX: decorPreviewPos.x,
          gridZ: decorPreviewPos.z,
          rotationDeg: decorRotation,
          bounds: HOME_BOUNDS,
          staticObstacles: HOME_STATIC_OBSTACLES,
          reservedZones: HOME_RESERVED_CLEAR_ZONES,
          existingPlacements: placements,
          ignorePlacementId: selectedPlacementId,
        })
      : false;

  const previewBox =
    previewItemId && decorPreviewPos
      ? computePlacedAabb(
          'preview',
          previewItemId,
          decorPreviewPos.x,
          decorPreviewPos.z,
          decorRotation,
        )
      : null;

  const [bx, by, bz] = HOME_DOUBLE_BED.position;
  const [bhx, bhy, bhz] = HOME_DOUBLE_BED.hitboxSize;

  return (
    <group>
      {/* Seamless warm parquet floor filling 100% of camera frustum */}
      <mesh
        position={[0, -0.05, 1.5]}
        receiveShadow
        onPointerDown={handleDown}
        onPointerUp={handleFloorUp}
      >
        <boxGeometry args={[24, 0.1, 22]} />
        <meshStandardMaterial map={floorTexture} roughness={0.82} />
      </mesh>

      {/* Cozy woven rug under the couple's double bed */}
      <mesh position={[0, 0.005, -1.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[3.2, 2.75]} />
        <meshStandardMaterial color="#f5ebe0" roughness={0.95} />
      </mesh>

      {/* ==================== TALL ENCLOSING BACK WALL (z = -3.15) ==================== */}
      <mesh position={[0, 3.2, -3.15]} receiveShadow>
        <boxGeometry args={[18, 6.4, 0.2]} />
        <meshStandardMaterial color="#fff8ef" roughness={0.88} />
      </mesh>
      <mesh position={[0, 0.45, -3.03]} receiveShadow>
        <boxGeometry args={[17.8, 0.9, 0.04]} />
        <meshStandardMaterial color="#ecdcc8" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.92, -3.01]}>
        <boxGeometry args={[17.8, 0.07, 0.06]} />
        <meshStandardMaterial color="#b07d4f" roughness={0.68} />
      </mesh>

      {/* ==================== TALL ENCLOSING LEFT & RIGHT WALLS ==================== */}
      <mesh position={[-4.18, 3.2, 1.5]} receiveShadow>
        <boxGeometry args={[0.2, 6.4, 16]} />
        <meshStandardMaterial color="#f9efe2" roughness={0.88} />
      </mesh>
      <mesh position={[-4.06, 0.45, 1.5]} receiveShadow>
        <boxGeometry args={[0.04, 0.9, 15.8]} />
        <meshStandardMaterial color="#ecdcc8" roughness={0.78} />
      </mesh>
      <mesh position={[4.18, 3.2, 1.5]} receiveShadow>
        <boxGeometry args={[0.2, 6.4, 16]} />
        <meshStandardMaterial color="#f9efe2" roughness={0.88} />
      </mesh>
      <mesh position={[4.06, 0.45, 1.5]} receiveShadow>
        <boxGeometry args={[0.04, 0.9, 15.8]} />
        <meshStandardMaterial color="#ecdcc8" roughness={0.78} />
      </mesh>

      {/* Sunlit bedroom window on right wall */}
      <group position={[4.04, 1.72, -0.6]}>
        <mesh>
          <boxGeometry args={[0.07, 1.2, 1.85]} />
          <meshStandardMaterial color="#9c6644" roughness={0.7} />
        </mesh>
        <mesh position={[-0.044, 0, 0]}>
          <boxGeometry args={[0.02, 1.05, 1.68]} />
          <meshStandardMaterial
            color="#cdeeff"
            emissive="#fff6dc"
            emissiveIntensity={0.45}
            roughness={0.2}
          />
        </mesh>
      </group>

      {/* Cozy framed heart art above the double bed headboard */}
      <group position={[0, 1.78, -3.02]}>
        <mesh castShadow>
          <boxGeometry args={[1.05, 0.72, 0.05]} />
          <meshStandardMaterial color="#8c5a34" roughness={0.72} />
        </mesh>
        <mesh position={[0, 0, 0.03]}>
          <boxGeometry args={[0.9, 0.58, 0.02]} />
          <meshStandardMaterial color="#fff1e6" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0, 0.045]}>
          <boxGeometry args={[0.28, 0.28, 0.015]} />
          <meshStandardMaterial color="#e07a5f" roughness={0.65} />
        </mesh>
      </group>

      {/* ==================== COUPLE'S DOUBLE BED (ONLY STARTER FURNITURE) ==================== */}
      <group position={[bx, by, bz]}>
        <ModelSlot assetId="home_double_bed" placeholder={null} />
        <mesh
          position={[0, bhy * 0.5, 0]}
          onPointerDown={handleBedDown}
          onPointerUp={handleBedUp}
        >
          <boxGeometry args={[bhx, bhy, bhz]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
        <Html
          position={[0, 1.72, 0]}
          center
          zIndexRange={[5, 0]}
          wrapperClass="pointer-events-none"
          style={{ pointerEvents: 'none' }}
        >
          <div
            className={`ui-card rounded-full px-2.5 py-0.5 text-[11px] font-extrabold shadow-md whitespace-nowrap ${
              active && !decorMode ? '' : 'hidden'
            }`}
          >
            {isLocalSleeping ? `☀️ ${t.wakeUpBtn}` : `🛏️ ${t.lieInBedBtn}`}
          </div>
        </Html>
      </group>

      {/* ==================== WARDROBE (Right Back Wall) ==================== */}
      <group position={HOME_WARDROBE.position}>
        <ModelSlot assetId="home_wardrobe" placeholder={null} />
        <mesh
          position={[0, HOME_WARDROBE.hitboxSize[1] / 2, 0]}
          onPointerDown={handleWardrobeDown}
          onPointerUp={handleWardrobeUp}
        >
          <boxGeometry args={[...HOME_WARDROBE.hitboxSize]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
        <Html
          position={[0, 2.22, 0]}
          center
          zIndexRange={[5, 0]}
          wrapperClass="pointer-events-none"
          style={{ pointerEvents: 'none' }}
        >
          <div
            className={`ui-card rounded-full px-2.5 py-0.5 text-[11px] font-extrabold shadow-md whitespace-nowrap ${
              active && !decorMode ? '' : 'hidden'
            }`}
          >
            🧥 {t.wardrobeLabel}
          </div>
        </Html>
      </group>

      {/* ==================== DYNAMIC PLACED AVM FURNITURE ==================== */}
      {placements.map((p) => {
        const def = getMallItem(p.itemId);
        if (!def?.assetId) return null;
        const rotY = (p.rotationDeg * Math.PI) / 180;
        const isSelected = decorMode && selectedPlacementId === p.id;
        return (
          <group
            key={p.id}
            position={[p.gridX, 0, p.gridZ]}
            rotation={[0, rotY, 0]}
            onPointerDown={(e) => {
              if (!active || !decorMode) return;
              e.stopPropagation();
              downPosRef.current = { x: e.clientX, y: e.clientY };
            }}
            onPointerUp={(e) => {
              if (!active || !decorMode) return;
              e.stopPropagation();
              if (!downPosRef.current) return;
              const moved = Math.hypot(
                e.clientX - downPosRef.current.x,
                e.clientY - downPosRef.current.y,
              );
              downPosRef.current = null;
              if (moved > 14) return;
              setSelectedPlacementId(p.id);
              setDecorRotation(p.rotationDeg);
              setDecorPreviewPos({ x: p.gridX, z: p.gridZ });
            }}
          >
            <ModelSlot assetId={def.assetId} placeholder={null} />
            {isSelected && (
              <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.42, 0.56, 24]} />
                <meshBasicMaterial color="#0284c7" transparent opacity={0.85} depthWrite={false} />
              </mesh>
            )}
          </group>
        );
      })}

      {/* ==================== PLACEMENT MODE GRID & 3D PREVIEW ==================== */}
      {decorMode && (
        <group>
          <gridHelper args={[8, 16, '#8c5a34', '#d4a373']} position={[0, 0.012, 0]} />
          {decorPreviewPos && previewBox && previewDef?.assetId && (
            <group>
              <mesh
                position={[decorPreviewPos.x, 0.02, decorPreviewPos.z]}
                rotation={[-Math.PI / 2, 0, 0]}
              >
                <planeGeometry
                  args={[previewBox.maxX - previewBox.minX, previewBox.maxZ - previewBox.minZ]}
                />
                <meshBasicMaterial
                  color={previewValid ? '#22c55e' : '#ef4444'}
                  transparent
                  opacity={0.45}
                  depthWrite={false}
                />
              </mesh>
              <group
                position={[decorPreviewPos.x, 0, decorPreviewPos.z]}
                rotation={[0, (decorRotation * Math.PI) / 180, 0]}
              >
                <ModelSlot assetId={previewDef.assetId} placeholder={null} />
              </group>
            </group>
          )}
        </group>
      )}
    </group>
  );
}
