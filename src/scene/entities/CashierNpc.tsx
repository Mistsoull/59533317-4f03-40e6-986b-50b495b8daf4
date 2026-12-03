import { useEffect, useRef, useState } from 'react';
import type { AnimState } from '../../services/supabase/types';
import { Html } from '../SafeHtml';
import { ModelSlot } from '../assets/ModelSlot';

export type CashierAvatarId = 'cust_bunny' | 'cust_fox' | 'cust_bear' | 'waiter';

interface CashierNpcProps {
  assetId: CashierAvatarId;
  position: readonly [number, number, number];
  rotationY: number;
  greeting: string;
  active: boolean;
  greetTick?: number;
}

/**
 * Stationary shop/restaurant cashier NPC standing behind the register.
 * Shows a floating speech-bubble cloud greeting when the player enters the room.
 */
export function CashierNpc({
  assetId,
  position,
  rotationY,
  greeting,
  active,
  greetTick = 0,
}: CashierNpcProps) {
  const animRef = useRef<AnimState>('Idle');
  const prevActiveRef = useRef(false);
  const [showBubble, setShowBubble] = useState(false);
  const [tapGreetTick, setTapGreetTick] = useState(0);

  useEffect(() => {
    const justEntered = active && !prevActiveRef.current;
    prevActiveRef.current = active;

    if (!active) {
      setShowBubble(false);
      return;
    }

    if (justEntered || greetTick > 0 || tapGreetTick > 0) {
      setShowBubble(true);
      const timer = window.setTimeout(() => {
        setShowBubble(false);
      }, 10_000);
      return () => window.clearTimeout(timer);
    }
  }, [active, greetTick, tapGreetTick]);

  return (
    <group
      position={[position[0], position[1], position[2]]}
      rotation={[0, rotationY, 0]}
      onPointerUp={(e) => {
        if (!active) return;
        e.stopPropagation();
        setTapGreetTick((n) => n + 1);
      }}
    >
      <ModelSlot assetId={assetId} placeholder={null} animRef={animRef} />
      {active && showBubble && (
        <Html
          position={[0, 1.56, 0]}
          center
          zIndexRange={[8, 0]}
          wrapperClass="pointer-events-none"
          style={{ pointerEvents: 'none' }}
        >
          <div className="relative animate-bounce whitespace-nowrap rounded-2xl border border-stone-200/90 bg-white px-3 py-1.5 text-[11px] font-extrabold text-stone-800 shadow-lg">
            {greeting}
            <div className="absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-r border-b border-stone-200/90 bg-white" />
          </div>
        </Html>
      )}
    </group>
  );
}
