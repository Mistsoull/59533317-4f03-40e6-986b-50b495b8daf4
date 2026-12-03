import { useRef } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import type { DiningVenueId } from '../../config/diningCatalog';
import { MALL_DINING_VENUES } from '../../config/mallLayout';
import { useLanguageStore } from '../../store/useLanguageStore';
import { Html } from '../SafeHtml';
import { ModelSlot } from '../assets/ModelSlot';
import { getStreetSignTexture } from '../assets/streetSignTextures';

interface MallDiningVenueInteractableProps {
  venueId: DiningVenueId;
  active: boolean;
  onSelectVenue: (venueId: DiningVenueId) => void;
}

export function MallDiningVenueInteractable({
  venueId,
  active,
  onSelectVenue,
}: MallDiningVenueInteractableProps) {
  const def = MALL_DINING_VENUES[venueId];
  const lang = useLanguageStore((s) => s.lang);
  const downPosRef = useRef<{ x: number; y: number } | null>(null);

  const [sx, sy, sz] = def.position;
  const [ix, iz] = def.interactionPoint;
  const [hx, hy, hz] = def.hitboxSize;
  const fasciaTex = getStreetSignTexture(def.signId, lang);
  const label = lang === 'de' ? def.labelDe : def.labelTr;

  const handleDown = (e: ThreeEvent<PointerEvent>) => {
    if (!active) return;
    e.stopPropagation();
    downPosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleUp = (e: ThreeEvent<PointerEvent>) => {
    if (!active) return;
    e.stopPropagation();
    if (!downPosRef.current) return;
    const moved = Math.hypot(e.clientX - downPosRef.current.x, e.clientY - downPosRef.current.y);
    downPosRef.current = null;
    if (moved > 14) return;
    onSelectVenue(venueId);
  };

  return (
    <group>
      {/* South-Side Enterable Food & Coffee Storefront */}
      <group position={[sx, sy, sz]} rotation={[0, def.rotationY, 0]}>
        {/* Interior Flooring & Colored Back Wall */}
        <mesh position={[0, 0.015, 0]} receiveShadow>
          <boxGeometry args={[3.8, 0.03, 1.9]} />
          <meshStandardMaterial color={def.floorColor} roughness={0.42} />
        </mesh>
        <mesh position={[0, 1.55, -1.05]} receiveShadow>
          <boxGeometry args={[3.85, 3.1, 0.12]} />
          <meshStandardMaterial color={def.backWallColor} roughness={0.7} />
        </mesh>

        {/* Storefront Header Fascia & Branded CanvasTexture Sign */}
        <mesh position={[0, 2.75, 0.88]} castShadow>
          <boxGeometry args={[3.82, 0.72, 0.18]} />
          <meshStandardMaterial color={def.trimColor} roughness={0.38} />
        </mesh>
        <mesh position={[0, 2.75, 0.98]}>
          <planeGeometry args={[3.55, 0.6]} />
          <meshBasicMaterial map={fasciaTex} />
        </mesh>

        {/* Left & Right Glass Vitrine Display Windows flanking open center entrance */}
        {[-1.25, 1.25].map((wx) => (
          <group key={wx} position={[wx, 0, 0.85]}>
            <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.15, 0.44, 0.28]} />
              <meshStandardMaterial color="#f5f2eb" roughness={0.45} />
            </mesh>
            <mesh position={[0, 1.42, 0]}>
              <boxGeometry args={[1.12, 1.92, 0.04]} />
              <meshStandardMaterial color="#bae6fd" transparent opacity={0.28} roughness={0.08} />
            </mesh>
            <mesh position={[-0.56, 1.42, 0]}>
              <boxGeometry args={[0.05, 1.95, 0.07]} />
              <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.3} />
            </mesh>
            <mesh position={[0.56, 1.42, 0]}>
              <boxGeometry args={[0.05, 1.95, 0.07]} />
              <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.3} />
            </mesh>
          </group>
        ))}

        {/* Window Preview 3D Props */}
        {venueId === 'cafe' && (
          <>
            <group position={[-1.05, 0, -0.15]} scale={0.78}>
              <ModelSlot assetId="mall_pastry_case" placeholder={null} />
            </group>
            <group position={[0.95, 0.44, 0.2]} scale={0.75}>
              <ModelSlot assetId="dining_cake_stand" placeholder={null} />
            </group>
            <group position={[0.0, 0, -0.45]} scale={0.85}>
              <ModelSlot assetId="dining_espresso_machine" placeholder={null} />
            </group>
          </>
        )}

        {venueId === 'kfc' && (
          <>
            <group position={[-0.75, 0, -0.25]} scale={0.68}>
              <ModelSlot assetId="dining_fastfood_counter" placeholder={null} />
            </group>
            <group position={[1.05, 0, -0.3]} scale={0.82}>
              <ModelSlot assetId="dining_soda_machine" placeholder={null} />
            </group>
            <group position={[-1.2, 0.44, 0.5]} scale={0.72}>
              <ModelSlot assetId="dining_kfc_bucket" placeholder={null} />
            </group>
          </>
        )}

        {venueId === 'mcdonalds' && (
          <>
            <group position={[-0.75, 0, -0.25]} scale={0.68}>
              <ModelSlot assetId="dining_fastfood_counter" placeholder={null} />
            </group>
            <group position={[1.05, 0, -0.3]} scale={0.82}>
              <ModelSlot assetId="dining_soda_machine" placeholder={null} />
            </group>
            <group position={[1.2, 0.44, 0.48]} scale={0.72}>
              <ModelSlot assetId="dining_mcd_meal" placeholder={null} />
            </group>
          </>
        )}

        {/* Transparent Clickable Hitbox */}
        <mesh position={[0, hy / 2, 0.1]} onPointerDown={handleDown} onPointerUp={handleUp}>
          <boxGeometry args={[hx, hy, hz]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>

        <Html
          position={[0, 3.28, 0.95]}
          center
          zIndexRange={[5, 0]}
          wrapperClass="pointer-events-none"
          style={{ pointerEvents: 'none' }}
        >
          <div
            className={`ui-card flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold shadow-md whitespace-nowrap ${
              active ? '' : 'hidden'
            }`}
          >
            <span aria-hidden="true">{def.icon}</span>
            <span>{label}</span>
          </div>
        </Html>
      </group>

      {/* Storefront Welcome Mat & Entry Ring */}
      <mesh
        position={[ix, 0.016, iz + 0.35]}
        receiveShadow
        onPointerDown={handleDown}
        onPointerUp={handleUp}
      >
        <boxGeometry args={[1.25, 0.02, 0.65]} />
        <meshStandardMaterial color={def.trimColor} roughness={0.65} />
      </mesh>
      <mesh
        position={[ix, 0.025, iz]}
        rotation={[-Math.PI / 2, 0, 0]}
        onPointerDown={handleDown}
        onPointerUp={handleUp}
      >
        <ringGeometry args={[0.26, 0.38, 24]} />
        <meshBasicMaterial color={def.accentColor} transparent opacity={0.72} depthWrite={false} />
      </mesh>
    </group>
  );
}
