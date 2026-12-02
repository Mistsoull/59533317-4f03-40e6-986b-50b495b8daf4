import { useRef } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import type { MallShopId } from '../../config/mallCatalog';
import { MALL_SHOPS } from '../../config/mallLayout';
import { getTranslations } from '../../i18n/translations';
import { useLanguageStore } from '../../store/useLanguageStore';
import { Html } from '../SafeHtml';
import { ModelSlot } from '../assets/ModelSlot';
import { getStreetSignTexture } from '../assets/streetSignTextures';

interface MallShopInteractableProps {
  shopId: MallShopId;
  active: boolean;
  onSelectShop: (shopId: MallShopId) => void;
}

const INTERIOR_THEME: Record<
  MallShopId,
  { floor: string; backWall: string; trim: string; signId: 'mall_florist' | 'mall_tech' | 'mall_clothing' }
> = {
  florist: {
    floor: '#edf6ef',
    backWall: '#dff0e3',
    trim: '#2d6a4f',
    signId: 'mall_florist',
  },
  tech: {
    floor: '#e8eef8',
    backWall: '#dbeafe',
    trim: '#1d4ed8',
    signId: 'mall_tech',
  },
  clothing: {
    floor: '#fdf2f6',
    backWall: '#fce7f3',
    trim: '#be185d',
    signId: 'mall_clothing',
  },
};

export function MallShopInteractable({
  shopId,
  active,
  onSelectShop,
}: MallShopInteractableProps) {
  const def = MALL_SHOPS[shopId];
  const lang = useLanguageStore((s) => s.lang);
  const t = getTranslations(lang);
  const shopText = t.mallShops[shopId];
  const downPosRef = useRef<{ x: number; y: number } | null>(null);

  const [sx, sy, sz] = def.position;
  const [ix, iz] = def.interactionPoint;
  const [hx, hy, hz] = def.hitboxSize;
  const theme = INTERIOR_THEME[shopId];
  const fasciaTex = getStreetSignTexture(theme.signId, lang);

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
    onSelectShop(shopId);
  };

  return (
    <group>
      {/* Real Enclosed Boutique Interior Room */}
      <group position={[sx, sy, sz]}>
        {/* Boutique Interior Flooring & Colored Feature Back Wall */}
        <mesh position={[0, 0.015, 0]} receiveShadow>
          <boxGeometry args={[3.8, 0.03, 1.9]} />
          <meshStandardMaterial color={theme.floor} roughness={0.4} />
        </mesh>
        <mesh position={[0, 1.55, -1.05]} receiveShadow>
          <boxGeometry args={[3.85, 3.1, 0.12]} />
          <meshStandardMaterial color={theme.backWall} roughness={0.72} />
        </mesh>

        {/* Boutique Storefront Header Fascia & Illuminated CanvasTexture Sign */}
        <mesh position={[0, 2.75, 0.88]} castShadow>
          <boxGeometry args={[3.82, 0.72, 0.18]} />
          <meshStandardMaterial color={theme.trim} roughness={0.4} />
        </mesh>
        <mesh position={[0, 2.75, 0.98]}>
          <planeGeometry args={[3.55, 0.6]} />
          <meshBasicMaterial map={fasciaTex} />
        </mesh>

        {/* Left & Right Glass Vitrine Display Windows flanking open center entrance */}
        {[-1.25, 1.25].map((wx) => (
          <group key={wx} position={[wx, 0, 0.85]}>
            {/* Marble display sill */}
            <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.15, 0.44, 0.28]} />
              <meshStandardMaterial color="#f5f2eb" roughness={0.45} />
            </mesh>
            {/* Glass vitrine pane */}
            <mesh position={[0, 1.42, 0]}>
              <boxGeometry args={[1.12, 1.92, 0.04]} />
              <meshStandardMaterial color="#bae6fd" transparent opacity={0.28} roughness={0.08} />
            </mesh>
            {/* Metal frame */}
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

        {/* Interior Boutique Counters & Full-Size Real 3D Merchandise */}
        {shopId === 'florist' && (
          <>
            <group position={[-1.25, 0, 0.1]} scale={0.9}>
              <ModelSlot assetId="item_monstera" placeholder={null} />
            </group>
            <group position={[0.0, 0, -0.45]} scale={0.95}>
              <ModelSlot assetId="item_ficus_tree" placeholder={null} />
            </group>
            <mesh position={[1.15, 0.38, -0.1]} castShadow receiveShadow>
              <boxGeometry args={[0.95, 0.76, 0.68]} />
              <meshStandardMaterial color="#f5ebe0" roughness={0.6} />
            </mesh>
            <group position={[0.92, 0.76, -0.1]} scale={0.85}>
              <ModelSlot assetId="item_rose_vase" placeholder={null} />
            </group>
            <group position={[1.38, 0.76, -0.1]} scale={0.85}>
              <ModelSlot assetId="item_orchid" placeholder={null} />
            </group>
          </>
        )}

        {shopId === 'tech' && (
          <>
            <group position={[-1.05, 0, -0.25]} scale={0.68}>
              <ModelSlot assetId="item_smart_tv" placeholder={null} />
            </group>
            <group position={[0.35, 0, -0.3]} scale={0.72}>
              <ModelSlot assetId="item_gaming_pc" placeholder={null} />
            </group>
            <group position={[1.38, 0, 0.05]} scale={0.88}>
              <ModelSlot assetId="item_floor_lamp" placeholder={null} />
            </group>
          </>
        )}

        {shopId === 'clothing' && (
          <>
            <group position={[-1.12, 0, -0.1]} scale={0.85}>
              <ModelSlot assetId="item_clothes_rack" placeholder={null} />
            </group>
            <group position={[0.08, 0, -0.45]} scale={0.92}>
              <ModelSlot assetId="item_dresser" placeholder={null} />
            </group>
            <group position={[1.25, 0, -0.2]} scale={0.92}>
              <ModelSlot assetId="item_full_mirror" placeholder={null} />
            </group>
            {/* Folded T-shirt display stacks on boutique dresser */}
            {[-0.25, 0, 0.25].map((tx, idx) => (
              <mesh key={tx} position={[0.08 + tx, 0.85, -0.42]} castShadow>
                <boxGeometry args={[0.22, 0.1, 0.26]} />
                <meshStandardMaterial
                  color={['#fafaf9', '#18181b', '#a7e8cc'][idx]}
                  roughness={0.75}
                />
              </mesh>
            ))}
          </>
        )}

        {/* Transparent Clickable Boutique Hitbox */}
        <mesh
          position={[0, hy / 2, 0.1]}
          onPointerDown={handleDown}
          onPointerUp={handleUp}
        >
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
            <span>{shopText.label}</span>
          </div>
        </Html>
      </group>

      {/* Storefront Welcome Ring & Entry Mat */}
      <mesh position={[ix, 0.016, iz - 0.35]} receiveShadow onPointerDown={handleDown} onPointerUp={handleUp}>
        <boxGeometry args={[1.25, 0.02, 0.65]} />
        <meshStandardMaterial color={theme.trim} roughness={0.65} />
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
