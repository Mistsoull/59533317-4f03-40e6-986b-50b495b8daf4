import { useRef } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { Html } from '../SafeHtml';
import type { MallShopId } from '../../config/mallCatalog';
import { MALL_SHOPS } from '../../config/mallLayout';
import { getTranslations } from '../../i18n/translations';
import { useLanguageStore } from '../../store/useLanguageStore';
import { ModelSlot } from '../assets/ModelSlot';

interface MallShopInteractableProps {
  shopId: MallShopId;
  active: boolean;
  onSelectShop: (shopId: MallShopId) => void;
}

export function MallShopInteractable({
  shopId,
  active,
  onSelectShop,
}: MallShopInteractableProps) {
  const def = MALL_SHOPS[shopId];
  const lang = useLanguageStore((s) => s.lang);
  const t = getTranslations(lang);
  const downPosRef = useRef<{ x: number; y: number } | null>(null);

  const [sx, sy, sz] = def.position;
  const [ix, iz] = def.interactionPoint;
  const [hx, hy, hz] = def.hitboxSize;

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

  const shopWidth = shopId === 'florist' ? 2.15 : shopId === 'tech' ? 1.68 : 1.45;

  return (
    <group>
      <group position={[sx, sy, sz]}>
        {/* Boutique display counter base */}
        <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
          <boxGeometry args={[shopWidth, 0.84, 0.92]} />
          <meshStandardMaterial color="#f5ebe0" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.86, 0]} castShadow receiveShadow>
          <boxGeometry args={[shopWidth + 0.08, 0.06, 0.98]} />
          <meshStandardMaterial color="#ffffff" roughness={0.35} />
        </mesh>
        {/* Boutique header valance */}
        <mesh position={[0, 2.02, -0.25]} castShadow>
          <boxGeometry args={[shopWidth, 0.28, 0.42]} />
          <meshStandardMaterial color={def.accentColor} roughness={0.48} />
        </mesh>

        {/* Live miniature 3D product previews on display counter */}
        {shopId === 'florist' && (
          <>
            <group position={[-0.65, 0.89, 0.04]} scale={0.52}>
              <ModelSlot assetId="item_monstera" placeholder={null} />
            </group>
            <group position={[0.0, 0.89, 0.04]} scale={0.58}>
              <ModelSlot assetId="item_rose_vase" placeholder={null} />
            </group>
            <group position={[0.65, 0.89, 0.04]} scale={0.62}>
              <ModelSlot assetId="item_orchid" placeholder={null} />
            </group>
          </>
        )}

        {shopId === 'tech' && (
          <>
            <group position={[-0.44, 0.89, 0.02]} scale={0.38}>
              <ModelSlot assetId="item_smart_tv" placeholder={null} />
            </group>
            <group position={[0.42, 0.89, 0.02]} scale={0.45}>
              <ModelSlot assetId="item_record_player" placeholder={null} />
            </group>
          </>
        )}

        {shopId === 'clothing' && (
          <>
            <group position={[-0.3, 0.89, 0.02]} scale={0.46}>
              <ModelSlot assetId="item_clothes_rack" placeholder={null} />
            </group>
            <group position={[0.38, 0.89, 0.02]} scale={0.46}>
              <ModelSlot assetId="item_dresser" placeholder={null} />
            </group>
          </>
        )}

        <mesh
          position={[0, hy * 0.5, 0]}
          onPointerDown={handleDown}
          onPointerUp={handleUp}
        >
          <boxGeometry args={[hx, hy, hz]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>

        <Html
          position={[0, 2.22, 0.3]}
          center
          zIndexRange={[5, 0]}
          wrapperClass="pointer-events-none"
          style={{ pointerEvents: 'none' }}
        >
          <div
            className={`ui-card rounded-full px-2.5 py-0.5 text-[11px] font-extrabold shadow-md whitespace-nowrap ${
              active ? '' : 'hidden'
            }`}
          >
            {def.icon} {t.mallShops[shopId].label}
          </div>
        </Html>
      </group>

      <mesh
        position={[ix, 0.018, iz]}
        rotation={[-Math.PI / 2, 0, 0]}
        onPointerDown={handleDown}
        onPointerUp={handleUp}
      >
        <ringGeometry args={[0.26, 0.36, 24]} />
        <meshBasicMaterial color={def.accentColor} transparent opacity={0.55} depthWrite={false} />
      </mesh>
    </group>
  );
}
