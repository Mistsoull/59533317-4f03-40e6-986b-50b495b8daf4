import {
  Component,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  type MutableRefObject,
  type ReactNode,
} from 'react';
import { useFrame } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { TSHIRTS, type TshirtId } from '../../config/tshirts';
import type { AnimState } from '../../services/supabase/types';
import {
  ASSET_MANIFEST,
  DRACO_DECODER_PATH,
  resolveModelUrl,
  type AssetId,
} from './assetManifest';
import { getTshirtFrontTexture } from './tshirtTextures';

interface ModelErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface ModelErrorBoundaryState {
  hasError: boolean;
}

class ModelErrorBoundary extends Component<ModelErrorBoundaryProps, ModelErrorBoundaryState> {
  public state: ModelErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): ModelErrorBoundaryState {
    return { hasError: true };
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

interface GlbInstanceProps {
  url: string;
  skinned: boolean;
  scale: number;
  animRef?: MutableRefObject<AnimState>;
  tshirtId?: TshirtId;
}

function GlbInstance({ url, skinned, scale, animRef, tshirtId }: GlbInstanceProps) {
  // Load Draco-compressed GLB via self-hosted public/draco/ decoder
  const gltf = useGLTF(url, DRACO_DECODER_PATH);
  const groupRef = useRef<THREE.Group>(null);
  const activeAnimRef = useRef<AnimState | null>(null);

  // Skinned characters MUST be cloned via SkeletonUtils.clone
  const clonedScene = useMemo(() => {
    const instance = skinned ? cloneSkinned(gltf.scene) : gltf.scene.clone(true);
    instance.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const mat = mesh.material;
        if (
          mat &&
          !Array.isArray(mat) &&
          (mat.name === 'CharacterTshirtBase' || mat.name === 'CharacterTshirtFront')
        ) {
          mesh.material = mat.clone();
        }
      }
    });
    return instance;
  }, [gltf.scene, skinned]);

  useEffect(() => {
    if (!tshirtId) return;
    const def = TSHIRTS[tshirtId] ?? TSHIRTS.white_ugurcan;
    const frontTex = getTshirtFrontTexture(tshirtId);
    clonedScene.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh) return;
      const mat = (obj as THREE.Mesh).material;
      if (!mat || Array.isArray(mat)) return;
      const std = mat as THREE.MeshStandardMaterial;
      if (std.name === 'CharacterTshirtBase') {
        std.color.set(def.baseColor);
        std.needsUpdate = true;
      } else if (std.name === 'CharacterTshirtFront') {
        std.color.set('#ffffff');
        std.map = frontTex;
        std.needsUpdate = true;
      }
    });
  }, [clonedScene, tshirtId]);

  const { actions } = useAnimations(gltf.animations, groupRef);

  useEffect(() => {
    if (!animRef) return;
    const initial = animRef.current;
    const action = actions[initial] ?? actions.Idle ?? Object.values(actions)[0];
    if (action) {
      action.reset().fadeIn(0.15).play();
      activeAnimRef.current = initial;
    }
    return () => {
      Object.values(actions).forEach((a) => a?.stop());
    };
  }, [actions, animRef]);

  // Switch Idle / Walk / Interact / Sleep clips cleanly in useFrame without React state updates
  useFrame(() => {
    if (!animRef) return;
    const next = animRef.current;
    if (next === activeAnimRef.current) return;

    const prevAction = activeAnimRef.current ? actions[activeAnimRef.current] : undefined;
    const nextAction = actions[next] ?? actions.Idle;

    if (nextAction && nextAction !== prevAction) {
      prevAction?.fadeOut(0.14);
      nextAction.reset().fadeIn(0.14).play();
    }
    activeAnimRef.current = next;
  });

  return (
    <group ref={groupRef} scale={scale}>
      <primitive object={clonedScene} />
    </group>
  );
}

interface ModelSlotProps {
  assetId: AssetId;
  placeholder: ReactNode;
  animRef?: MutableRefObject<AnimState>;
  tshirtId?: TshirtId;
}

/**
 * Abstraction layer decoupling 3D gameplay from placeholder vs. Draco .glb models.
 * Automatically falls back to the placeholder if a GLB is missing or loading.
 */
export function ModelSlot({ assetId, placeholder, animRef, tshirtId }: ModelSlotProps) {
  const entry = ASSET_MANIFEST[assetId];
  if (entry.mode === 'placeholder') {
    return <>{placeholder}</>;
  }

  const url = resolveModelUrl(entry.glbFile);

  return (
    <ModelErrorBoundary fallback={placeholder}>
      <Suspense fallback={placeholder}>
        <GlbInstance
          url={url}
          skinned={entry.skinned}
          scale={entry.scale}
          animRef={animRef}
          tshirtId={tshirtId}
        />
      </Suspense>
    </ModelErrorBoundary>
  );
}

// Preload all 5 playable character models once so local/remote partners never blink into Suspense fallback
for (const charAssetId of ['char_bubu', 'char_dudu', 'char_cat', 'char_dog', 'char_chick'] as const) {
  const charEntry = ASSET_MANIFEST[charAssetId];
  if (charEntry.mode === 'glb') {
    useGLTF.preload(resolveModelUrl(charEntry.glbFile), DRACO_DECODER_PATH);
  }
}
