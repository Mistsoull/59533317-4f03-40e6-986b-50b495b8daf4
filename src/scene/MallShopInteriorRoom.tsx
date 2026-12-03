import { Suspense, useMemo, useRef } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import type { MallShopId } from '../config/mallCatalog';
import { MALL_SHOP_INTERIORS, type MallShopDisplayDef } from '../config/mallShopLayouts';
import { getTranslations } from '../i18n/translations';
import { useLanguageStore } from '../store/useLanguageStore';
import { Html } from './SafeHtml';
import { ModelSlot } from './assets/ModelSlot';
import { getStreetSignTexture } from './assets/streetSignTextures';
import { getTshirtFrontTexture } from './assets/tshirtTextures';
import { CashierNpc, type CashierAvatarId } from './entities/CashierNpc';
import { MallShopInteriorNpcs } from './entities/MallNpcs';

interface MallShopInteriorRoomProps {
  shopId: MallShopId;
  active: boolean;
  onTapFloor: (x: number, z: number) => void;
  onSelectDisplay: (display: MallShopDisplayDef) => void;
  onExitToMall: () => void;
}

function configureTiledTexture(
  tex: THREE.Texture,
  repeatX: number,
  repeatY: number,
  isColor: boolean,
): THREE.Texture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

interface FloorHandlers {
  onPointerDown: (e: ThreeEvent<PointerEvent>) => void;
  onPointerUp: (e: ThreeEvent<PointerEvent>) => void;
}

function ShopAndAtriumPbrFloors({
  isClothing,
  tint,
  handlers,
}: {
  isClothing: boolean;
  tint: string;
  handlers: FloorHandlers;
}) {
  const base = import.meta.env.BASE_URL;
  const shopPrefix = isClothing ? 'wood_floor' : 'mall_terrazzo';
  const rawMaps = useTexture({
    shopDiff: `${base}textures/${shopPrefix}_diff.jpg`,
    shopNor: `${base}textures/${shopPrefix}_nor.jpg`,
    shopRough: `${base}textures/${shopPrefix}_rough.jpg`,
    marbleDiff: `${base}textures/mall_marble_diff.jpg`,
    marbleNor: `${base}textures/mall_marble_nor.jpg`,
    marbleRough: `${base}textures/mall_marble_rough.jpg`,
  });

  const maps = useMemo(
    () => ({
      shopDiff: configureTiledTexture(rawMaps.shopDiff.clone(), 5, 6, true),
      shopNor: configureTiledTexture(rawMaps.shopNor.clone(), 5, 6, false),
      shopRough: configureTiledTexture(rawMaps.shopRough.clone(), 5, 6, false),
      marbleDiff: configureTiledTexture(rawMaps.marbleDiff.clone(), 6, 9, true),
      marbleNor: configureTiledTexture(rawMaps.marbleNor.clone(), 6, 9, false),
      marbleRough: configureTiledTexture(rawMaps.marbleRough.clone(), 6, 9, false),
    }),
    [rawMaps],
  );

  return (
    <group>
      {/* Inside-the-shop PBR Floor (x: -4.1 .. +9.0) */}
      <mesh
        position={[2.45, -0.05, 1.5]}
        receiveShadow
        onPointerDown={handlers.onPointerDown}
        onPointerUp={handlers.onPointerUp}
      >
        <boxGeometry args={[13.1, 0.1, 22]} />
        <meshStandardMaterial
          map={maps.shopDiff}
          normalMap={maps.shopNor}
          normalScale={new THREE.Vector2(0.32, 0.32)}
          roughnessMap={maps.shopRough}
          color={tint}
          roughness={isClothing ? 0.68 : 0.42}
        />
      </mesh>

      {/* Outside Mall Atrium Marble Concourse Floor visible through panoramic glass (x: -14.5 .. -4.1) */}
      <mesh position={[-9.3, -0.055, 1.5]} receiveShadow>
        <boxGeometry args={[10.4, 0.1, 22]} />
        <meshStandardMaterial
          map={maps.marbleDiff}
          normalMap={maps.marbleNor}
          normalScale={new THREE.Vector2(0.25, 0.25)}
          roughnessMap={maps.marbleRough}
          color="#fdfbf7"
          roughness={0.3}
          metalness={0.05}
        />
      </mesh>
    </group>
  );
}

function InteractiveDisplayHitbox({
  display,
  active,
  accentColor,
  onSelect,
}: {
  display: MallShopDisplayDef;
  active: boolean;
  accentColor: string;
  onSelect: (display: MallShopDisplayDef) => void;
}) {
  const lang = useLanguageStore((s) => s.lang);
  const downPosRef = useRef<{ x: number; y: number } | null>(null);
  const [px, py, pz] = display.position;
  const [hx, hy, hz] = display.hitboxSize;
  const label = lang === 'de' ? display.labelDe : display.labelTr;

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
    onSelect(display);
  };

  return (
    <group position={[px, py, pz]}>
      <mesh position={[0, hy * 0.5, 0]} onPointerDown={handleDown} onPointerUp={handleUp}>
        <boxGeometry args={[hx, hy, hz]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      {active && (
        <Html position={[0, hy + 0.14, 0]} center zIndexRange={[5, 0]}>
          <button
            type="button"
            onClick={() => onSelect(display)}
            className="pointer-events-auto whitespace-nowrap rounded-full border border-white/80 bg-white/95 px-2.5 py-0.5 text-[10px] font-bold shadow-md transition active:scale-95"
            style={{ color: accentColor }}
          >
            {display.icon} {label}
          </button>
        </Html>
      )}
    </group>
  );
}

/**
 * Realistic walkable 3D Mall shop interior with panoramic glass storefront
 * looking directly out into the sunlit Mall Atrium concourse (no closed walls/doors!).
 */
export function MallShopInteriorRoom({
  shopId,
  active,
  onTapFloor,
  onSelectDisplay,
  onExitToMall,
}: MallShopInteriorRoomProps) {
  const cfg = MALL_SHOP_INTERIORS[shopId];
  const lang = useLanguageStore((s) => s.lang);
  const t = getTranslations(lang);
  const signId =
    shopId === 'florist' ? 'mall_florist' : shopId === 'tech' ? 'mall_tech' : 'mall_clothing';
  const signTex = getStreetSignTexture(signId, lang);

  const heartTeeTex = getTshirtFrontTexture('couple_heart');
  const mintTeeTex = getTshirtFrontTexture('mint_oversize');
  const chefTeeTex = getTshirtFrontTexture('chef_gold');

  const downPosRef = useRef<{ x: number; y: number } | null>(null);
  const exitDownRef = useRef<{ x: number; y: number } | null>(null);

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    downPosRef.current = { x: e.clientX, y: e.clientY };
  };
  const handlePointerUp = (e: ThreeEvent<PointerEvent>) => {
    if (!downPosRef.current) return;
    const moved = Math.hypot(
      e.clientX - downPosRef.current.x,
      e.clientY - downPosRef.current.y,
    );
    downPosRef.current = null;
    if (moved > 14) return;
    onTapFloor(e.point.x, e.point.z);
  };

  const handleExitDown = (e: ThreeEvent<PointerEvent>) => {
    if (!active) return;
    e.stopPropagation();
    exitDownRef.current = { x: e.clientX, y: e.clientY };
  };
  const handleExitUp = (e: ThreeEvent<PointerEvent>) => {
    if (!active) return;
    e.stopPropagation();
    if (!exitDownRef.current) return;
    const moved = Math.hypot(
      e.clientX - exitDownRef.current.x,
      e.clientY - exitDownRef.current.y,
    );
    exitDownRef.current = null;
    if (moved > 14) return;
    onExitToMall();
  };

  const floorHandlers: FloorHandlers = {
    onPointerDown: handlePointerDown,
    onPointerUp: handlePointerUp,
  };

  const [ex, ez] = cfg.exitDoor.interactionPoint;

  return (
    <group>
      {/* Realistic Poly Haven PBR Shop + Outside Marble Mall Floors */}
      <Suspense
        fallback={
          <group>
            <mesh
              position={[2.45, -0.05, 1.5]}
              receiveShadow
              onPointerDown={handlePointerDown}
              onPointerUp={handlePointerUp}
            >
              <boxGeometry args={[13.1, 0.1, 22]} />
              <meshStandardMaterial color={cfg.floorTint} roughness={0.6} />
            </mesh>
            <mesh position={[-9.3, -0.055, 1.5]} receiveShadow>
              <boxGeometry args={[10.4, 0.1, 22]} />
              <meshStandardMaterial color="#f5f2eb" roughness={0.35} />
            </mesh>
          </group>
        }
      >
        <ShopAndAtriumPbrFloors
          isClothing={shopId === 'clothing'}
          tint={cfg.floorTint}
          handlers={floorHandlers}
        />
      </Suspense>

      {/* ==================== BACK & RIGHT SHOP WALLS ==================== */}
      <mesh position={[2.4, 3.2, -3.15]} receiveShadow>
        <boxGeometry args={[13.2, 6.4, 0.2]} />
        <meshStandardMaterial color={cfg.wallColor} roughness={0.85} />
      </mesh>
      <mesh position={[2.4, 0.56, -3.03]} receiveShadow>
        <boxGeometry args={[13.0, 1.12, 0.04]} />
        <meshStandardMaterial color={cfg.trimColor} roughness={0.62} />
      </mesh>

      <mesh position={[4.18, 3.2, 1.5]} receiveShadow>
        <boxGeometry args={[0.2, 6.4, 16]} />
        <meshStandardMaterial color={cfg.wallColor} roughness={0.85} />
      </mesh>
      <mesh position={[4.06, 0.56, 1.5]} receiveShadow>
        <boxGeometry args={[0.04, 1.12, 15.8]} />
        <meshStandardMaterial color={cfg.trimColor} roughness={0.62} />
      </mesh>

      {/* ==================== PANORAMIC GLASS STOREFRONT + OPEN ARCHWAY ON LEFT (x = -4.08) ==================== */}
      {/* Top storefront transom beam above glass & open archway */}
      <mesh position={[-4.08, 2.88, 0.5]} castShadow>
        <boxGeometry args={[0.2, 0.62, 7.3]} />
        <meshStandardMaterial color={cfg.trimColor} roughness={0.42} />
      </mesh>
      {/* Brushed-brass / aluminum vertical mullions framing glass & archway */}
      {[-3.05, -1.7, -0.35, 0.95, 2.85].map((mz) => (
        <mesh key={mz} position={[-4.08, 1.32, mz]} castShadow>
          <boxGeometry args={[0.09, 2.64, 0.09]} />
          <meshStandardMaterial color="#334155" metalness={0.78} roughness={0.28} />
        </mesh>
      ))}
      {/* Crystal-clear glass vitrine panes (z: -3.05 .. +0.95), leaving z: +0.95 .. +2.85 wide open! */}
      <mesh position={[-4.08, 1.32, -1.05]}>
        <boxGeometry args={[0.03, 2.48, 3.92]} />
        <meshStandardMaterial color="#d8f3ff" transparent opacity={0.18} roughness={0.06} />
      </mesh>
      {/* Low marble window sill along the glass facade */}
      <mesh position={[-4.08, 0.14, -1.05]} castShadow receiveShadow>
        <boxGeometry args={[0.24, 0.28, 4.02]} />
        <meshStandardMaterial color="#f5f2eb" roughness={0.4} />
      </mesh>

      {/* Open Archway Exit Ring, Tall Hitbox & Visible Pill leading back out to Mall Concourse */}
      <group position={[-4.06, 0, ez]}>
        <mesh position={[0.45, 0.012, 0]} receiveShadow onPointerDown={handleExitDown} onPointerUp={handleExitUp}>
          <boxGeometry args={[0.88, 0.02, 1.35]} />
          <meshStandardMaterial color={cfg.trimColor} roughness={0.65} />
        </mesh>
        <mesh position={[0.35, 1.1, 0]} onPointerDown={handleExitDown} onPointerUp={handleExitUp}>
          <boxGeometry args={[1.1, 2.2, 1.85]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
        <mesh
          position={[ex + 4.06, 0.025, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          onPointerDown={handleExitDown}
          onPointerUp={handleExitUp}
        >
          <ringGeometry args={[0.26, 0.38, 24]} />
          <meshBasicMaterial color={cfg.accentColor} transparent opacity={0.78} depthWrite={false} />
        </mesh>
        {active && (
          <Html position={[0.82, 1.38, -0.35]} center zIndexRange={[5, 0]}>
            <button
              type="button"
              onClick={onExitToMall}
              className="pointer-events-auto whitespace-nowrap rounded-full border border-white/60 bg-indigo-600/95 px-3 py-1 text-[11px] font-extrabold text-white shadow-md transition active:scale-95"
            >
              🏬 {t.backToMallDoor}
            </button>
          </Html>
        )}
      </group>

      {/* ==================== OUTSIDE MALL ATRIUM VISIBLE THROUGH THE GLASS (x < -4.2) ==================== */}
      <group>
        {/* Brass Mall concourse walkway border outside the shop */}
        <mesh position={[-6.4, 0.008, 0.5]} receiveShadow>
          <boxGeometry args={[1.1, 0.012, 16]} />
          <meshStandardMaterial color="#e6d5b8" roughness={0.3} metalness={0.2} />
        </mesh>
        {/* Opposite Mall Atrium wall & glowing neighboring storefronts across the concourse */}
        <mesh position={[-13.4, 3.6, 0.5]} receiveShadow>
          <boxGeometry args={[0.25, 7.2, 20]} />
          <meshStandardMaterial color="#f8f6f2" roughness={0.72} />
        </mesh>
        {/* 2nd Floor Glass Mezzanine Balcony visible outside */}
        <mesh position={[-11.8, 3.35, 0.5]} castShadow>
          <boxGeometry args={[3.0, 0.22, 18]} />
          <meshStandardMaterial color="#f1ede6" roughness={0.5} />
        </mesh>
        <mesh position={[-10.35, 3.85, 0.5]}>
          <boxGeometry args={[0.04, 0.78, 18]} />
          <meshStandardMaterial color="#bae6fd" transparent opacity={0.4} roughness={0.12} />
        </mesh>
        <mesh position={[-10.35, 4.25, 0.5]}>
          <boxGeometry args={[0.08, 0.06, 18]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.25} metalness={0.85} />
        </mesh>
        {/* Skylight Atrium Beams */}
        {[-1.5, 2.5].map((sz) => (
          <mesh key={sz} position={[-8.8, 5.2, sz]}>
            <boxGeometry args={[9.4, 0.16, 0.18]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.35} metalness={0.6} />
          </mesh>
        ))}

        {/* CC0 Fountain, Palms & Benches out in the Mall Atrium */}
        <group position={[-8.4, 0, -1.2]}>
          <ModelSlot assetId="mall_fountain" placeholder={null} />
        </group>
        <group position={[-5.35, 0, -1.9]}>
          <ModelSlot assetId="mall_palm" placeholder={null} />
        </group>
        <group position={[-5.35, 0, 2.3]}>
          <ModelSlot assetId="mall_palm" placeholder={null} />
        </group>
        <group position={[-8.2, 0, 1.9]} rotation={[0, Math.PI / 2, 0]}>
          <ModelSlot assetId="mall_bench" placeholder={null} />
        </group>
        <group position={[-11.4, 0, -0.8]} rotation={[0, Math.PI / 2, 0]}>
          <ModelSlot assetId="mall_coffee_kiosk" placeholder={null} />
        </group>
      </group>

      {/* Glowing Back Wall Boutique Header Sign */}
      <mesh position={[0, 2.48, -3.0]} castShadow>
        <boxGeometry args={[3.8, 0.72, 0.06]} />
        <meshStandardMaterial color={cfg.trimColor} roughness={0.45} />
      </mesh>
      <mesh position={[0, 2.48, -2.965]}>
        <planeGeometry args={[3.55, 0.58]} />
        <meshBasicMaterial map={signTex} />
      </mesh>

      {/* Pendant Ceiling Lamps illuminating displays */}
      {[-2.1, 0, 2.1].map((lx) => (
        <group key={lx} position={[lx, 2.85, -2.15]}>
          <ModelSlot assetId="kitchen_ceiling_lamp" placeholder={null} />
        </group>
      ))}

      {/* ==================== RIGHT CC0 CHECKOUT & WRAPPING COUNTER + CASHIER NPC ==================== */}
      <group position={[3.42, 0, 0.8]} rotation={[0, -Math.PI / 2, 0]}>
        <ModelSlot assetId="mall_checkout_counter" placeholder={null} />
      </group>
      <CashierNpc
        assetId={
          (shopId === 'florist'
            ? 'cust_bunny'
            : shopId === 'tech'
              ? 'cust_fox'
              : 'cust_bear') as CashierAvatarId
        }
        position={[3.82, 0, 0.8]}
        rotationY={-Math.PI / 2}
        greeting={
          lang === 'de'
            ? shopId === 'florist'
              ? 'Willkommen! 🌸'
              : shopId === 'tech'
                ? 'Willkommen! 💻'
                : 'Willkommen! 👕'
            : shopId === 'florist'
              ? 'Hoş geldin! 🌸'
              : shopId === 'tech'
                ? 'Hoş geldin! 💻'
                : 'Hoş geldin! 👕'
        }
        active={active}
      />

      {/* ==================== 1. FLORIST INTERIOR PROPS (REALISTIC CC0) ==================== */}
      {shopId === 'florist' && (
        <>
          <group position={[-2.35, 0, -2.35]} scale={1.05}>
            <ModelSlot assetId="item_monstera" placeholder={null} />
          </group>
          <group position={[-3.35, 0, -2.35]} scale={0.95}>
            <ModelSlot assetId="mall_planter_box" placeholder={null} />
          </group>
          <group position={[0.0, 0, -2.35]}>
            <ModelSlot assetId="item_ficus_tree" placeholder={null} />
          </group>
          <group position={[2.25, 0, -2.35]}>
            <ModelSlot assetId="prop_display_table" placeholder={null} />
            <group position={[0, 0.76, 0]} scale={1.1}>
              <ModelSlot assetId="item_orchid" placeholder={null} />
            </group>
            <group position={[-0.42, 0.76, 0.08]}>
              <ModelSlot assetId="prop_plant_small_1" placeholder={null} />
            </group>
            <group position={[0.42, 0.76, -0.05]}>
              <ModelSlot assetId="prop_plant_small_2" placeholder={null} />
            </group>
          </group>
          {/* Center Floral Arrangement Table */}
          <group position={[0.0, 0, 0.95]}>
            <ModelSlot assetId="prop_display_table" placeholder={null} />
            <group position={[-0.36, 0.76, 0.05]} scale={0.85}>
              <ModelSlot assetId="item_rose_vase" placeholder={null} />
            </group>
            <group position={[0.16, 0.76, -0.08]}>
              <ModelSlot assetId="prop_plant_small_3" placeholder={null} />
            </group>
            <group position={[0.48, 0.76, 0.08]} scale={0.95}>
              <ModelSlot assetId="item_orchid" placeholder={null} />
            </group>
          </group>
          {/* Checkout fresh flower arrangement */}
          <group position={[3.35, 1.02, 0.12]} scale={0.75}>
            <ModelSlot assetId="item_rose_vase" placeholder={null} />
          </group>
        </>
      )}

      {/* ==================== 2. TECH ZONE INTERIOR PROPS (REALISTIC CC0) ==================== */}
      {shopId === 'tech' && (
        <>
          <group position={[-2.2, 0, -2.35]}>
            <ModelSlot assetId="item_smart_tv" placeholder={null} />
          </group>
          <group position={[-3.42, 0, -2.35]}>
            <ModelSlot assetId="prop_speaker" placeholder={null} />
          </group>
          <group position={[0.25, 0, -2.35]}>
            <ModelSlot assetId="item_gaming_pc" placeholder={null} />
          </group>
          <group position={[2.55, 0, -2.35]}>
            <ModelSlot assetId="item_floor_lamp" placeholder={null} />
          </group>
          {/* Center Hi-Fi & Laptop Display Table */}
          <group position={[0.0, 0, 0.95]}>
            <group position={[-0.25, 0, 0]}>
              <ModelSlot assetId="item_record_player" placeholder={null} />
            </group>
            <group position={[0.52, 0, 0]} scale={0.72}>
              <ModelSlot assetId="prop_display_table" placeholder={null} />
              <group position={[0, 0.76, 0]}>
                <ModelSlot assetId="prop_laptop" placeholder={null} />
              </group>
            </group>
          </group>
          {/* Decorative Retro TV on checkout end */}
          <group position={[3.4, 1.02, 0.15]} rotation={[0, -Math.PI / 2, 0]} scale={0.82}>
            <ModelSlot assetId="prop_tv_retro" placeholder={null} />
          </group>
        </>
      )}

      {/* ==================== 3. MODA BUTİK INTERIOR PROPS (REALISTIC CC0) ==================== */}
      {shopId === 'clothing' && (
        <>
          <group position={[-2.25, 0, -2.35]}>
            <ModelSlot assetId="item_clothes_rack" placeholder={null} />
          </group>
          <group position={[-3.38, 0, -2.35]} scale={0.9}>
            <ModelSlot assetId="item_ficus_tree" placeholder={null} />
          </group>
          <group position={[0.1, 0, -2.35]}>
            <ModelSlot assetId="item_dresser" placeholder={null} />
          </group>
          <group position={[2.35, 0, -2.35]}>
            <ModelSlot assetId="item_full_mirror" placeholder={null} />
          </group>
          <group position={[3.35, 0, -2.15]} rotation={[0, -0.5, 0]}>
            <ModelSlot assetId="prop_lounge_chair" placeholder={null} />
          </group>
          {/* Boutique Round Rug + Central 3D T-Shirt Showcase Table */}
          <group position={[0.0, 0.005, 0.95]}>
            <ModelSlot assetId="prop_rug_round" placeholder={null} />
          </group>
          <group position={[0.0, 0, 0.95]}>
            <ModelSlot assetId="prop_display_table" placeholder={null} />
            {[
              { x: -0.44, tex: heartTeeTex, color: '#fff8f0' },
              { x: 0.0, tex: mintTeeTex, color: '#b7e4c7' },
              { x: 0.44, tex: chefTeeTex, color: '#1b1b1e' },
            ].map((tee, idx) => (
              <group key={idx} position={[tee.x, 0.76, 0]}>
                <mesh position={[0, 0.16, 0]} rotation={[-0.25, 0, 0]} castShadow>
                  <boxGeometry args={[0.32, 0.34, 0.06]} />
                  <meshStandardMaterial color={tee.color} roughness={0.75} />
                </mesh>
                <mesh position={[0, 0.16, 0.036]} rotation={[-0.25, 0, 0]}>
                  <planeGeometry args={[0.28, 0.28]} />
                  <meshStandardMaterial map={tee.tex} roughness={0.72} />
                </mesh>
              </group>
            ))}
          </group>
        </>
      )}

      {/* ==================== INTERACTIVE CLICKABLE DISPLAY HITBOXES ==================== */}
      {cfg.displays.map((disp) => (
        <InteractiveDisplayHitbox
          key={disp.id}
          display={disp}
          active={active}
          accentColor={cfg.trimColor}
          onSelect={onSelectDisplay}
        />
      ))}
      <InteractiveDisplayHitbox
        display={cfg.checkoutCounter}
        active={active}
        accentColor={cfg.trimColor}
        onSelect={onSelectDisplay}
      />
      <MallShopInteriorNpcs shopId={shopId} active={active} />
    </group>
  );
}
