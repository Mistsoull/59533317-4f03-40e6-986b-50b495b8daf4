import { useRef } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import type { DecorativeMallShopDef } from '../../config/mallLayout';
import { useLanguageStore } from '../../store/useLanguageStore';
import { Html } from '../SafeHtml';
import { ModelSlot } from '../assets/ModelSlot';
import { getStreetSignTexture } from '../assets/streetSignTextures';

interface DecorativeMallShopProps {
  shop: DecorativeMallShopDef;
  active: boolean;
  onTapLockedShop: (shop: DecorativeMallShopDef) => void;
}

/**
 * Glass-vitrine Mall storefront with realistic CC0 interior props and fascia signage.
 * Currently locked ("Yakında") — tapping walks near the storefront and displays a toast.
 */
export function DecorativeMallShop({
  shop,
  active,
  onTapLockedShop,
}: DecorativeMallShopProps) {
  const lang = useLanguageStore((s) => s.lang);
  const signTex = getStreetSignTexture(shop.signId, lang);
  const label = lang === 'de' ? shop.labelDe : shop.labelTr;
  const downPosRef = useRef<{ x: number; y: number } | null>(null);

  const [sx, sy, sz] = shop.position;
  const rotY = shop.rotationY ?? 0;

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
    onTapLockedShop(shop);
  };

  return (
    <group position={[sx, sy, sz]} rotation={[0, rotY, 0]}>
      {/* Boutique interior floor & feature back wall */}
      <mesh position={[0, 0.015, 0]} receiveShadow>
        <boxGeometry args={[3.72, 0.03, 1.9]} />
        <meshStandardMaterial color={shop.floorColor} roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.55, -1.05]} receiveShadow>
        <boxGeometry args={[3.78, 3.1, 0.12]} />
        <meshStandardMaterial color={shop.backWallColor} roughness={0.72} />
      </mesh>

      {/* Storefront header fascia & illuminated CanvasTexture sign */}
      <mesh position={[0, 2.75, 0.88]} castShadow>
        <boxGeometry args={[3.76, 0.72, 0.18]} />
        <meshStandardMaterial color={shop.trimColor} roughness={0.4} />
      </mesh>
      <mesh position={[0, 2.75, 0.98]}>
        <planeGeometry args={[3.5, 0.6]} />
        <meshBasicMaterial map={signTex} />
      </mesh>

      {/* Full-width glass vitrine + brushed metal frame */}
      <mesh position={[0, 0.2, 0.85]} castShadow receiveShadow>
        <boxGeometry args={[3.56, 0.4, 0.24]} />
        <meshStandardMaterial color="#f5f2eb" roughness={0.45} />
      </mesh>
      <mesh position={[0, 1.38, 0.85]}>
        <boxGeometry args={[3.52, 1.96, 0.04]} />
        <meshStandardMaterial color="#bae6fd" transparent opacity={0.26} roughness={0.08} />
      </mesh>
      {[-1.76, 0, 1.76].map((mx) => (
        <mesh key={mx} position={[mx, 1.38, 0.85]}>
          <boxGeometry args={[0.06, 2.0, 0.07]} />
          <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.3} />
        </mesh>
      ))}

      {/* Realistic CC0 Interior Props visible behind the glass */}
      <group position={[-0.45, 0.03, -0.15]} scale={0.9}>
        <ModelSlot assetId={shop.propAsset} placeholder={null} />
      </group>
      {shop.secondaryPropAsset && (
        <group position={[0.78, 0.03, -0.2]} scale={0.85}>
          <ModelSlot assetId={shop.secondaryPropAsset} placeholder={null} />
        </group>
      )}

      {/* Warm boutique ceiling strip light */}
      <mesh position={[0, 2.95, 0]}>
        <boxGeometry args={[2.2, 0.06, 0.3]} />
        <meshStandardMaterial color="#fffbeb" emissive="#fef08a" emissiveIntensity={0.45} />
      </mesh>

      {/* Clickable hitbox */}
      <mesh position={[0, 1.55, 0.1]} onPointerDown={handleDown} onPointerUp={handleUp}>
        <boxGeometry args={[3.6, 3.1, 2.1]} />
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
          className={`ui-card flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold opacity-90 shadow-md whitespace-nowrap ${
            active ? '' : 'hidden'
          }`}
        >
          <span aria-hidden="true">🔒</span>
          <span aria-hidden="true">{shop.icon}</span>
          <span>{label}</span>
        </div>
      </Html>
    </group>
  );
}
