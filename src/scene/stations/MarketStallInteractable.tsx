import { useRef } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { Html } from '../SafeHtml';
import { MARKET_STALLS, type MarketStallId } from '../../config/marketLayout';
import { getTranslations } from '../../i18n/translations';
import { useLanguageStore } from '../../store/useLanguageStore';
import { ModelSlot } from '../assets/ModelSlot';

interface MarketStallInteractableProps {
  stallId: MarketStallId;
  active: boolean;
  onSelectStall: (stallId: MarketStallId) => void;
}

export function MarketStallInteractable({
  stallId,
  active,
  onSelectStall,
}: MarketStallInteractableProps) {
  const def = MARKET_STALLS[stallId];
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
    onSelectStall(stallId);
  };

  const stallAsset =
    stallId === 'produce'
      ? 'market_produce'
      : stallId === 'dairy'
        ? 'market_dairy'
        : 'market_pantry';

  return (
    <group>
      <group position={[sx, sy, sz]}>
        {stallId === 'produce' ? (
          <group scale={[0.98, 1.0, 0.72]}>
            <ModelSlot assetId={stallAsset} placeholder={null} />
          </group>
        ) : (
          <ModelSlot assetId={stallAsset} placeholder={null} />
        )}

        {stallId === 'produce' && (
          <>
            {/* Two-tier natural oak riser shelf holding packed side-by-side wooden crates */}
            <mesh position={[0, 0.59, -0.16]} castShadow receiveShadow>
              <boxGeometry args={[1.92, 0.22, 0.38]} />
              <meshStandardMaterial color="#c89462" roughness={0.68} />
            </mesh>

            {/* Front tier (3 brimming wooden crates lined up side-by-side on y = 0.48) */}
            <group position={[-0.6, 0.48, 0.14]} rotation={[0.14, 0, 0]}>
              <ModelSlot assetId="crate_tomatoes" placeholder={null} />
            </group>
            <group position={[0.0, 0.48, 0.14]} rotation={[0.14, 0, 0]}>
              <ModelSlot assetId="crate_peppers" placeholder={null} />
            </group>
            <group position={[0.6, 0.48, 0.14]} rotation={[0.14, 0, 0]}>
              <ModelSlot assetId="crate_strawberries" placeholder={null} />
            </group>

            {/* Back tier (3 overflowing wooden crates angled toward the shopper at y = 0.70) */}
            <group position={[-0.6, 0.71, -0.16]} rotation={[0.18, 0, 0]}>
              <ModelSlot assetId="crate_apples" placeholder={null} />
            </group>
            <group position={[0.0, 0.71, -0.16]} rotation={[0.18, 0, 0]}>
              <ModelSlot assetId="crate_oranges" placeholder={null} />
            </group>
            <group position={[0.6, 0.71, -0.16]} rotation={[0.18, 0, 0]}>
              <ModelSlot assetId="crate_greens" placeholder={null} />
            </group>

            {/* Floor harvest crates stacked neatly beside the stall base */}
            <group position={[-0.52, 0, 0.45]} rotation={[0, 0.05, 0]}>
              <ModelSlot assetId="crate_mushrooms" placeholder={null} />
            </group>
            <group position={[0.52, 0, 0.45]} rotation={[0, -0.05, 0]}>
              <ModelSlot assetId="crate_apples" placeholder={null} />
            </group>
          </>
        )}

        {stallId === 'dairy' && (
          <>
            {/* Shelf 3 (y = 1.285): Milk cartons & Cream */}
            <group position={[-0.48, 1.285, 0.08]} scale={1.18}>
              <ModelSlot assetId="food_sut" placeholder={null} />
            </group>
            <group position={[-0.26, 1.285, 0.08]} scale={1.18}>
              <ModelSlot assetId="food_sut" placeholder={null} />
            </group>
            <group position={[0.02, 1.285, 0.08]} scale={1.18}>
              <ModelSlot assetId="food_sut" placeholder={null} />
            </group>
            <group position={[0.3, 1.285, 0.08]} scale={1.15}>
              <ModelSlot assetId="food_krema" placeholder={null} />
            </group>
            <group position={[0.52, 1.285, 0.08]} scale={1.15}>
              <ModelSlot assetId="food_krema" placeholder={null} />
            </group>

            {/* Shelf 2 (y = 0.785): Artisan Cheese wheels & Cream */}
            <group position={[-0.44, 0.785, 0.06]} rotation={[0, 0.3, 0]} scale={1.15}>
              <ModelSlot assetId="prop_cheese" placeholder={null} />
            </group>
            <group position={[-0.08, 0.785, 0.06]} rotation={[0, -0.4, 0]} scale={1.15}>
              <ModelSlot assetId="prop_cheese" placeholder={null} />
            </group>
            <group position={[0.28, 0.785, 0.08]} scale={1.12}>
              <ModelSlot assetId="food_krema" placeholder={null} />
            </group>
            <group position={[0.52, 0.785, 0.08]} scale={1.12}>
              <ModelSlot assetId="food_sut" placeholder={null} />
            </group>

            {/* Shelf 1 (y = 0.28): Farm Eggs */}
            <group position={[-0.48, 0.28, 0.08]} scale={1.2}>
              <ModelSlot assetId="food_yumurta" placeholder={null} />
            </group>
            <group position={[-0.2, 0.28, 0.08]} scale={1.2}>
              <ModelSlot assetId="food_yumurta" placeholder={null} />
            </group>
            <group position={[0.08, 0.28, 0.08]} scale={1.2}>
              <ModelSlot assetId="food_yumurta" placeholder={null} />
            </group>
            <group position={[0.38, 0.28, 0.08]} scale={1.2}>
              <ModelSlot assetId="food_yumurta" placeholder={null} />
            </group>
          </>
        )}

        {stallId === 'pantry' && (
          <>
            {/* Shelf 3 (y = 1.285): Olive Oil, Honey jars & Pasta */}
            <group position={[-0.44, 1.285, 0.06]} scale={1.25}>
              <ModelSlot assetId="prop_bottle_oil" placeholder={null} />
            </group>
            <group position={[-0.24, 1.285, 0.06]} scale={1.25}>
              <ModelSlot assetId="prop_bottle_oil" placeholder={null} />
            </group>
            <group position={[0.08, 1.285, 0.06]} scale={1.08}>
              <ModelSlot assetId="prop_honey" placeholder={null} />
            </group>
            <group position={[0.38, 1.285, 0.06]} scale={1.08}>
              <ModelSlot assetId="prop_honey" placeholder={null} />
            </group>

            {/* Shelf 2 (y = 0.785): Flour sacks & Pasta bags */}
            <group position={[-0.42, 0.785, 0.05]} scale={1.15}>
              <ModelSlot assetId="food_un" placeholder={null} />
            </group>
            <group position={[-0.14, 0.785, 0.05]} scale={1.15}>
              <ModelSlot assetId="food_un" placeholder={null} />
            </group>
            <group position={[0.2, 0.785, 0.06]} scale={1.15}>
              <ModelSlot assetId="food_makarna" placeholder={null} />
            </group>
            <group position={[0.48, 0.785, 0.06]} scale={1.15}>
              <ModelSlot assetId="food_makarna" placeholder={null} />
            </group>

            {/* Shelf 1 (y = 0.28): Artisanal Baguettes & Flour */}
            <group position={[-0.28, 0.28, 0.06]} rotation={[0, 0.12, 0]} scale={1.15}>
              <ModelSlot assetId="prop_bread" placeholder={null} />
            </group>
            <group position={[0.24, 0.28, 0.06]} rotation={[0, -0.1, 0]} scale={1.15}>
              <ModelSlot assetId="prop_bread" placeholder={null} />
            </group>

            <group position={[0.72, 0, 0.36]} rotation={[0, -0.35, 0]} scale={0.55}>
              <ModelSlot assetId="market_sack" placeholder={null} />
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
          position={[0, stallId === 'produce' ? 1.72 : 1.98, 0.42]}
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
            {def.icon} {t.marketStalls[stallId].label}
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
        <meshBasicMaterial color="#e07a5f" transparent opacity={0.5} depthWrite={false} />
      </mesh>
    </group>
  );
}
