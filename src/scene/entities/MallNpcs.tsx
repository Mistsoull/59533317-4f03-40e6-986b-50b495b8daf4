import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import type { DiningVenueId } from '../../config/diningCatalog';
import type { MallShopId } from '../../config/mallCatalog';
import type { AnimState } from '../../services/supabase/types';
import type { AssetId } from '../assets/assetManifest';
import { ModelSlot } from '../assets/ModelSlot';

export interface MallNpcRouteSpec {
  id: string;
  assetId: AssetId;
  speed: number;
  waypoints: readonly (readonly [number, number])[];
  pauseSeconds?: number;
}

/**
 * 10 wandering shopper routes across the 36m x 22m 1st-Floor Mall concourse.
 * All waypoints sit strictly inside walkable corridors.
 */
export const MALL_F1_NPC_ROUTES: readonly MallNpcRouteSpec[] = [
  {
    id: 'mall_f1_n1',
    assetId: 'cust_bunny',
    speed: 1.32,
    waypoints: [
      [-13.5, -6.8],
      [-4.0, -6.8],
      [4.5, -6.8],
      [13.5, -6.8],
      [13.5, -4.4],
      [-13.5, -4.4],
    ],
  },
  {
    id: 'mall_f1_n2',
    assetId: 'cust_fox',
    speed: 1.24,
    waypoints: [
      [12.5, -5.2],
      [2.0, -5.2],
      [-7.5, -5.2],
      [-7.5, -7.8],
      [2.0, -7.8],
      [12.5, -7.8],
    ],
  },
  {
    id: 'mall_f1_s1',
    assetId: 'cust_bear',
    speed: 1.18,
    waypoints: [
      [-12.5, 6.8],
      [-3.5, 6.8],
      [5.0, 6.8],
      [13.0, 6.8],
      [13.0, 4.4],
      [-12.5, 4.4],
    ],
  },
  {
    id: 'mall_f1_s2',
    assetId: 'char_cat',
    speed: 1.38,
    waypoints: [
      [11.5, 5.4],
      [0.0, 5.4],
      [-11.0, 5.4],
      [-11.0, 7.6],
      [0.0, 7.6],
      [11.5, 7.6],
    ],
  },
  {
    id: 'mall_f1_center1',
    assetId: 'char_dog',
    speed: 1.28,
    waypoints: [
      [-3.6, -2.8],
      [3.6, -2.8],
      [3.6, 2.8],
      [-3.6, 2.8],
    ],
  },
  {
    id: 'mall_f1_center2',
    assetId: 'char_bubu',
    speed: 1.22,
    waypoints: [
      [3.2, 3.2],
      [-3.2, 3.2],
      [-3.2, -3.2],
      [3.2, -3.2],
    ],
  },
  {
    id: 'mall_f1_west1',
    assetId: 'char_dudu',
    speed: 1.3,
    waypoints: [
      [-14.2, -6.0],
      [-14.2, 0.0],
      [-14.2, 5.2],
      [-11.6, 5.2],
      [-11.6, -6.0],
    ],
  },
  {
    id: 'mall_f1_east1',
    assetId: 'char_chick',
    speed: 1.26,
    waypoints: [
      [14.2, -6.0],
      [14.2, 3.5],
      [11.6, 3.5],
      [11.6, -6.0],
    ],
  },
  {
    id: 'mall_f1_cross_w',
    assetId: 'cust_fox',
    speed: 1.15,
    waypoints: [
      [-12.2, -3.5],
      [-5.5, -3.5],
      [-5.5, 3.5],
      [-12.2, 3.5],
    ],
  },
  {
    id: 'mall_f1_cross_e',
    assetId: 'cust_bunny',
    speed: 1.2,
    waypoints: [
      [12.2, 3.5],
      [5.5, 3.5],
      [5.5, -3.5],
      [12.2, -3.5],
    ],
  },
];

/**
 * 8 wandering shopper routes across the 36m x 22m 2nd-Floor Gallery Ring.
 */
export const MALL_F2_NPC_ROUTES: readonly MallNpcRouteSpec[] = [
  {
    id: 'mall_f2_n1',
    assetId: 'cust_bunny',
    speed: 1.25,
    waypoints: [
      [-13.5, -6.8],
      [0.0, -6.8],
      [13.5, -6.8],
      [13.5, -4.6],
      [0.0, -4.6],
      [-13.5, -4.6],
    ],
  },
  {
    id: 'mall_f2_n2',
    assetId: 'char_cat',
    speed: 1.34,
    waypoints: [
      [12.0, -5.4],
      [-12.0, -5.4],
      [-12.0, -7.8],
      [12.0, -7.8],
    ],
  },
  {
    id: 'mall_f2_s1',
    assetId: 'cust_bear',
    speed: 1.18,
    waypoints: [
      [-13.0, 6.8],
      [0.0, 6.8],
      [13.0, 6.8],
      [13.0, 4.6],
      [-13.0, 4.6],
    ],
  },
  {
    id: 'mall_f2_s2',
    assetId: 'char_dog',
    speed: 1.3,
    waypoints: [
      [11.5, 5.4],
      [-11.5, 5.4],
      [-11.5, 7.6],
      [11.5, 7.6],
    ],
  },
  {
    id: 'mall_f2_w1',
    assetId: 'char_bubu',
    speed: 1.2,
    waypoints: [
      [-14.2, -6.2],
      [-14.2, 6.2],
      [-12.0, 6.2],
      [-12.0, -6.2],
    ],
  },
  {
    id: 'mall_f2_e1',
    assetId: 'char_dudu',
    speed: 1.24,
    waypoints: [
      [14.2, -6.0],
      [14.2, 3.8],
      [12.0, 3.8],
      [12.0, -6.0],
    ],
  },
  {
    id: 'mall_f2_loop1',
    assetId: 'cust_fox',
    speed: 1.28,
    waypoints: [
      [-13.0, -5.0],
      [13.0, -5.0],
      [13.0, 5.0],
      [-13.0, 5.0],
    ],
  },
  {
    id: 'mall_f2_loop2',
    assetId: 'char_chick',
    speed: 1.22,
    waypoints: [
      [12.6, 5.0],
      [-12.6, 5.0],
      [-12.6, -5.0],
      [12.6, -5.0],
    ],
  },
];

/**
 * 2 wandering shoppers per enterable Mall boutique (florist, tech, clothing),
 * strictly clear of back displays, center showcase table, and checkout counter.
 */
export const MALL_SHOP_NPC_ROUTES: Record<MallShopId, readonly MallNpcRouteSpec[]> = {
  florist: [
    {
      id: 'shop_florist_npc1',
      assetId: 'cust_fox',
      speed: 1.05,
      waypoints: [
        [-2.8, -0.7],
        [2.0, -0.7],
        [2.0, 2.2],
        [-1.8, 2.2],
      ],
    },
    {
      id: 'shop_florist_npc2',
      assetId: 'char_cat',
      speed: 0.98,
      waypoints: [
        [1.9, -0.4],
        [-2.2, -0.4],
        [-2.2, -1.1],
        [1.9, -1.1],
      ],
    },
  ],
  tech: [
    {
      id: 'shop_tech_npc1',
      assetId: 'cust_bear',
      speed: 1.02,
      waypoints: [
        [-2.8, -0.7],
        [2.0, -0.7],
        [2.0, 2.2],
        [-1.8, 2.2],
      ],
    },
    {
      id: 'shop_tech_npc2',
      assetId: 'char_dog',
      speed: 1.08,
      waypoints: [
        [1.9, -0.4],
        [-2.2, -0.4],
        [-2.2, -1.1],
        [1.9, -1.1],
      ],
    },
  ],
  clothing: [
    {
      id: 'shop_clothing_npc1',
      assetId: 'cust_bunny',
      speed: 1.04,
      waypoints: [
        [-2.8, -0.7],
        [2.0, -0.7],
        [2.0, 2.2],
        [-1.8, 2.2],
      ],
    },
    {
      id: 'shop_clothing_npc2',
      assetId: 'char_chick',
      speed: 0.96,
      waypoints: [
        [1.9, -0.4],
        [-2.2, -0.4],
        [-2.2, -1.1],
        [1.9, -1.1],
      ],
    },
  ],
};

/**
 * 2 wandering customers per enterable Mall dining venue (cafe, kfc, mcdonalds),
 * strictly clear of the back ordering counter and the 3 dining booths/tables.
 */
export const MALL_DINING_NPC_ROUTES: Record<DiningVenueId, readonly MallNpcRouteSpec[]> = {
  cafe: [
    {
      id: 'dining_cafe_npc1',
      assetId: 'cust_fox',
      speed: 1.0,
      waypoints: [
        [-3.0, -0.8],
        [2.8, -0.8],
        [1.8, -0.8],
        [1.8, 2.25],
        [-0.6, 2.25],
        [-0.6, -0.8],
      ],
    },
    {
      id: 'dining_cafe_npc2',
      assetId: 'char_bubu',
      speed: 0.95,
      waypoints: [
        [-2.5, 2.25],
        [3.1, 2.25],
        [1.8, 2.25],
        [1.8, -0.5],
        [-0.6, -0.5],
        [-0.6, 2.25],
      ],
    },
  ],
  kfc: [
    {
      id: 'dining_kfc_npc1',
      assetId: 'cust_bear',
      speed: 1.02,
      waypoints: [
        [-3.0, -0.8],
        [2.8, -0.8],
        [1.8, -0.8],
        [1.8, 2.25],
        [-0.6, 2.25],
        [-0.6, -0.8],
      ],
    },
    {
      id: 'dining_kfc_npc2',
      assetId: 'char_dog',
      speed: 0.98,
      waypoints: [
        [-2.5, 2.25],
        [3.1, 2.25],
        [1.8, 2.25],
        [1.8, -0.5],
        [-0.6, -0.5],
        [-0.6, 2.25],
      ],
    },
  ],
  mcdonalds: [
    {
      id: 'dining_mcd_npc1',
      assetId: 'cust_bunny',
      speed: 1.04,
      waypoints: [
        [-3.0, -0.8],
        [2.8, -0.8],
        [1.8, -0.8],
        [1.8, 2.25],
        [-0.6, 2.25],
        [-0.6, -0.8],
      ],
    },
    {
      id: 'dining_mcd_npc2',
      assetId: 'char_cat',
      speed: 0.96,
      waypoints: [
        [-2.5, 2.25],
        [3.1, 2.25],
        [1.8, 2.25],
        [1.8, -0.5],
        [-0.6, -0.5],
        [-0.6, 2.25],
      ],
    },
  ],
};

function lerpAngle(current: number, target: number, factor: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * factor;
}

function WanderingShopper({ spec, active }: { spec: MallNpcRouteSpec; active: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const animRef = useRef<AnimState>('Walk');
  const first = spec.waypoints[0];
  const second = spec.waypoints[1] ?? first;
  const stRef = useRef({
    x: first[0],
    z: first[1],
    wpIndex: 1 % spec.waypoints.length,
    rotY: Math.atan2(second[0] - first[0], second[1] - first[1]),
    pauseLeft: 0,
  });

  useFrame((_, delta) => {
    if (!active || !groupRef.current) return;
    const dt = Math.min(delta, 0.05);
    const st = stRef.current;

    if (st.pauseLeft > 0) {
      st.pauseLeft -= dt;
      animRef.current = 'Idle';
    } else {
      const target = spec.waypoints[st.wpIndex];
      const dx = target[0] - st.x;
      const dz = target[1] - st.z;
      const dist = Math.hypot(dx, dz);
      const step = spec.speed * dt;

      if (dist <= step + 0.04) {
        st.x = target[0];
        st.z = target[1];
        st.wpIndex = (st.wpIndex + 1) % spec.waypoints.length;
        st.pauseLeft = spec.pauseSeconds ?? 1.25;
        animRef.current = 'Idle';
      } else {
        st.x += (dx / dist) * step;
        st.z += (dz / dist) * step;
        animRef.current = 'Walk';
        const targetRot = Math.atan2(dx, dz);
        st.rotY = lerpAngle(st.rotY, targetRot, Math.min(1, dt * 10));
      }
    }

    groupRef.current.position.set(st.x, 0, st.z);
    groupRef.current.rotation.y = st.rotY;
  });

  return (
    <group ref={groupRef} position={[first[0], 0, first[1]]}>
      <ModelSlot assetId={spec.assetId} animRef={animRef} placeholder={null} />
    </group>
  );
}

/** Wandering shoppers across 1st-Floor Mall concourse */
export function MallFloor1Npcs({ active }: { active: boolean }) {
  return (
    <group>
      {MALL_F1_NPC_ROUTES.map((spec) => (
        <WanderingShopper key={spec.id} spec={spec} active={active} />
      ))}
    </group>
  );
}

/** Wandering shoppers across 2nd-Floor Mall gallery ring */
export function MallFloor2Npcs({ active }: { active: boolean }) {
  return (
    <group>
      {MALL_F2_NPC_ROUTES.map((spec) => (
        <WanderingShopper key={spec.id} spec={spec} active={active} />
      ))}
    </group>
  );
}

/** Wandering shoppers inside an enterable Mall boutique (florist, tech, clothing) */
export function MallShopInteriorNpcs({
  shopId,
  active,
}: {
  shopId: MallShopId;
  active: boolean;
}) {
  return (
    <group>
      {MALL_SHOP_NPC_ROUTES[shopId].map((spec) => (
        <WanderingShopper key={spec.id} spec={spec} active={active} />
      ))}
    </group>
  );
}

/** Wandering customers inside an enterable Mall dining venue (cafe, kfc, mcdonalds) */
export function MallDiningInteriorNpcs({
  venueId,
  active,
}: {
  venueId: DiningVenueId;
  active: boolean;
}) {
  return (
    <group>
      {MALL_DINING_NPC_ROUTES[venueId].map((spec) => (
        <WanderingShopper key={spec.id} spec={spec} active={active} />
      ))}
    </group>
  );
}

/** Generic wandering NPCs for custom interior rooms (e.g. 2F Mall Arcade) */
export function MallCustomNpcs({
  routes,
  active,
}: {
  routes: readonly MallNpcRouteSpec[];
  active: boolean;
}) {
  return (
    <group>
      {routes.map((spec) => (
        <WanderingShopper key={spec.id} spec={spec} active={active} />
      ))}
    </group>
  );
}
