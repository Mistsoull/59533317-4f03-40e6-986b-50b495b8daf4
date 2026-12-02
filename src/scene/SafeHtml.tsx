import {
  useEffect,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

export interface SafeHtmlProps {
  position?: readonly [number, number, number];
  center?: boolean;
  zIndexRange?: readonly [number, number];
  wrapperClass?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

const TMP_WORLD_POS = new THREE.Vector3();
const TMP_PROJ = new THREE.Vector3();

function isHierarchyVisible(obj: THREE.Object3D | null): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (!cur.visible) return false;
    cur = cur.parent;
  }
  return true;
}

/**
 * React 19-safe drop-in replacement for @react-three/drei's <Html>:
 * - Defers `root.unmount()` with `queueMicrotask` to avoid synchronous unmount warnings
 * - Guards `el.parentNode` before removal to prevent `NotFoundError: removeChild` on sign-out
 * - Projects world coordinates in `useFrame` with direct DOM mutation (zero React re-renders)
 */
export function Html({
  position = [0, 0, 0],
  center = false,
  zIndexRange,
  wrapperClass,
  style,
  children,
}: SafeHtmlProps) {
  const { camera, gl, scene, size, events } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const elRef = useRef<HTMLDivElement | null>(null);
  const rootRef = useRef<Root | null>(null);

  const zIndex = zIndexRange?.[0] ?? 5;

  useLayoutEffect(() => {
    const parent = (events.connected as HTMLElement | null) ?? gl.domElement.parentNode;
    if (!parent) return;

    const el = document.createElement('div');
    el.style.position = 'absolute';
    el.style.top = '0px';
    el.style.left = '0px';
    el.style.pointerEvents = 'none';
    el.style.zIndex = String(zIndex);
    el.style.display = 'none';
    if (wrapperClass) {
      el.className = wrapperClass;
    }

    parent.appendChild(el);
    const root = createRoot(el);
    elRef.current = el;
    rootRef.current = root;

    return () => {
      elRef.current = null;
      rootRef.current = null;
      if (el.parentNode) {
        el.parentNode.removeChild(el);
      }
      queueMicrotask(() => {
        root.unmount();
      });
    };
  }, [gl, events.connected, zIndex]);

  useLayoutEffect(() => {
    const el = elRef.current;
    if (!el) return;
    if (wrapperClass) {
      el.className = wrapperClass;
    }
    if (style) {
      Object.assign(el.style, style);
    }
  }, [wrapperClass, style]);

  useEffect(() => {
    rootRef.current?.render(children);
  });

  useFrame(() => {
    const el = elRef.current;
    const grp = groupRef.current;
    if (!el || !grp) return;

    if (!isHierarchyVisible(grp)) {
      el.style.display = 'none';
      return;
    }

    scene.updateMatrixWorld();
    grp.getWorldPosition(TMP_WORLD_POS);
    TMP_PROJ.copy(TMP_WORLD_POS).project(camera);

    if (TMP_PROJ.z > 1 || TMP_PROJ.z < -1) {
      el.style.display = 'none';
      return;
    }

    const x = (TMP_PROJ.x * 0.5 + 0.5) * size.width;
    const y = (-TMP_PROJ.y * 0.5 + 0.5) * size.height;

    el.style.display = '';
    el.style.transform = center
      ? `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`
      : `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
  });

  return <group ref={groupRef} position={[position[0], position[1], position[2]]} />;
}
