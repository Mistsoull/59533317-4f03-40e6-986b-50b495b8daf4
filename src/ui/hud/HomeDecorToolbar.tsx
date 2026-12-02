import { useState } from 'react';
import { Check, RotateCw, Trash2, X } from 'lucide-react';
import {
  HOME_BOUNDS,
  HOME_RESERVED_CLEAR_ZONES,
  HOME_STATIC_OBSTACLES,
} from '../../config/homeLayout';
import { getMallItem, PLACEABLE_MALL_ITEMS } from '../../config/mallCatalog';
import type { ProfileId } from '../../config/profiles';
import { kitchenAudio } from '../../domain/audio';
import {
  canPlaceHomeItem,
  getUnplacedQuantity,
  nextRotationDeg,
} from '../../domain/homePlacement';
import { getTranslations } from '../../i18n/translations';
import {
  moveHomeItem,
  placeHomeItem,
  removeHomeItem,
} from '../../services/supabase/homeRepository';
import { useGameStore } from '../../store/useGameStore';
import { useLanguageStore } from '../../store/useLanguageStore';

interface HomeDecorToolbarProps {
  profileId: ProfileId;
}

export function HomeDecorToolbar({ profileId }: HomeDecorToolbarProps) {
  const currentRoom = useGameStore((s) => s.currentRoom);
  const decorMode = useGameStore((s) => s.decorMode);
  const ownedItems = useGameStore((s) => s.ownedItems);
  const placements = useGameStore((s) => s.placements);
  const selectedDecorItemId = useGameStore((s) => s.selectedDecorItemId);
  const selectedPlacementId = useGameStore((s) => s.selectedPlacementId);
  const decorRotation = useGameStore((s) => s.decorRotation);
  const decorPreviewPos = useGameStore((s) => s.decorPreviewPos);

  const setDecorMode = useGameStore((s) => s.setDecorMode);
  const setSelectedDecorItemId = useGameStore((s) => s.setSelectedDecorItemId);
  const setSelectedPlacementId = useGameStore((s) => s.setSelectedPlacementId);
  const setDecorRotation = useGameStore((s) => s.setDecorRotation);
  const setDecorPreviewPos = useGameStore((s) => s.setDecorPreviewPos);
  const pushToast = useGameStore((s) => s.pushToast);

  const lang = useLanguageStore((s) => s.lang);
  const t = getTranslations(lang);
  const [busy, setBusy] = useState(false);

  if (currentRoom !== 'home' || !decorMode) return null;

  const availableItems = PLACEABLE_MALL_ITEMS.map((item) => ({
    item,
    unplaced: getUnplacedQuantity(ownedItems, placements, item.id),
  })).filter((entry) => entry.unplaced > 0);

  const activePlacement = selectedPlacementId
    ? placements.find((p) => p.id === selectedPlacementId)
    : undefined;
  const previewItemId = selectedDecorItemId ?? activePlacement?.itemId ?? null;
  const previewDef = previewItemId ? getMallItem(previewItemId) : undefined;
  const previewItemName = previewDef
    ? lang === 'de'
      ? previewDef.nameDe
      : previewDef.nameTr
    : '';

  const previewValid = Boolean(
    previewItemId &&
      decorPreviewPos &&
      canPlaceHomeItem({
        itemId: previewItemId,
        gridX: decorPreviewPos.x,
        gridZ: decorPreviewPos.z,
        rotationDeg: decorRotation,
        bounds: HOME_BOUNDS,
        staticObstacles: HOME_STATIC_OBSTACLES,
        reservedZones: HOME_RESERVED_CLEAR_ZONES,
        existingPlacements: placements,
        ignorePlacementId: selectedPlacementId,
      }),
  );

  const handleConfirmPlacement = async () => {
    if (!previewItemId || !decorPreviewPos || busy) return;
    kitchenAudio.unlockSync();
    if (!previewValid) {
      kitchenAudio.playError();
      pushToast(t.decorBlockedToast, 'warn');
      return;
    }

    setBusy(true);
    try {
      if (selectedDecorItemId) {
        const res = await placeHomeItem(
          profileId,
          selectedDecorItemId,
          decorPreviewPos.x,
          decorPreviewPos.z,
          decorRotation,
        );
        if (res.ok) {
          kitchenAudio.playSuccess();
          pushToast(t.decorPlacedToast(previewItemName), 'success');
          setSelectedDecorItemId(null);
          setDecorPreviewPos(null);
        } else {
          pushToast(t.decorBlockedToast, 'warn');
        }
      } else if (activePlacement) {
        const res = await moveHomeItem(
          profileId,
          activePlacement.id,
          activePlacement.itemId,
          decorPreviewPos.x,
          decorPreviewPos.z,
          decorRotation,
        );
        if (res.ok) {
          kitchenAudio.playSuccess();
          pushToast(t.decorMovedToast(previewItemName), 'success');
          setSelectedPlacementId(null);
          setDecorPreviewPos(null);
        } else {
          pushToast(t.decorBlockedToast, 'warn');
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async () => {
    if (!activePlacement || busy) return;
    kitchenAudio.unlockSync();
    kitchenAudio.playTap();
    setBusy(true);
    try {
      const def = getMallItem(activePlacement.itemId);
      const name = def ? (lang === 'de' ? def.nameDe : def.nameTr) : '';
      const res = await removeHomeItem(activePlacement.id);
      if (res.ok) {
        pushToast(t.decorRemovedToast(name), 'info');
        setSelectedPlacementId(null);
        setDecorPreviewPos(null);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center safe-bottom safe-x">
      <div className="ui-card pointer-events-auto flex w-full max-w-2xl flex-col gap-2 rounded-2xl p-2.5 shadow-xl backdrop-blur-md">
        {/* Header + Action Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-extrabold">🛋️ {t.decorToolbarTitle}</div>
            <div className="truncate text-[11px] font-medium text-stone-600 dark:text-stone-400">
              {t.decorPlaceHint}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                kitchenAudio.playTap();
                setDecorRotation(nextRotationDeg(decorRotation));
              }}
              className="ui-card-muted flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold transition active:scale-95"
            >
              <RotateCw className="h-3.5 w-3.5" />
              <span>{decorRotation}°</span>
            </button>

            {previewItemId && decorPreviewPos && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleConfirmPlacement()}
                className={`flex cursor-pointer items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-extrabold text-white shadow-sm transition active:scale-95 ${
                  previewValid ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-rose-600 opacity-85'
                }`}
              >
                <Check className="h-3.5 w-3.5" />
                <span>{t.saveBtn}</span>
              </button>
            )}

            {activePlacement && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleRemove()}
                className="flex cursor-pointer items-center gap-1 rounded-xl bg-rose-500/15 px-2.5 py-1.5 text-xs font-bold text-rose-700 transition active:scale-95 dark:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{t.decorRemoveBtn}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                kitchenAudio.playTap();
                setDecorMode(false);
              }}
              className="flex cursor-pointer items-center gap-1 rounded-xl bg-stone-800 px-3 py-1.5 text-xs font-extrabold text-white transition active:scale-95 dark:bg-stone-200 dark:text-stone-900"
            >
              <X className="h-3.5 w-3.5" />
              <span>{t.decorDoneBtn}</span>
            </button>
          </div>
        </div>

        {/* Inventory Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {availableItems.length === 0 ? (
            <span className="text-[11px] font-semibold text-stone-500 dark:text-stone-400">
              {t.decorNoUnplacedItems}
            </span>
          ) : (
            availableItems.map(({ item, unplaced }) => {
              const selected = selectedDecorItemId === item.id;
              const name = lang === 'de' ? item.nameDe : item.nameTr;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    kitchenAudio.playTap();
                    setSelectedDecorItemId(item.id);
                    setDecorPreviewPos(decorPreviewPos ?? { x: 0, z: 0.5 });
                  }}
                  className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold transition active:scale-95 ${
                    selected
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'ui-card-muted hover:bg-stone-200/70 dark:hover:bg-stone-700/70'
                  }`}
                >
                  <span aria-hidden="true">{item.icon}</span>
                  <span>{name}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                      selected ? 'bg-white/20 text-white' : 'bg-stone-900/10 dark:bg-white/10'
                    }`}
                  >
                    ×{unplaced}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
