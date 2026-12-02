import { useState } from 'react';
import type { ProfileId } from '../../config/profiles';
import { TSHIRT_LIST, type TshirtDef } from '../../config/tshirts';
import { kitchenAudio } from '../../domain/audio';
import { getTranslations } from '../../i18n/translations';
import { updateMyTshirt } from '../../services/supabase/homeRepository';
import { kitchenRealtime } from '../../services/supabase/realtimeSync';
import { useGameStore } from '../../store/useGameStore';
import { useLanguageStore } from '../../store/useLanguageStore';
import { ModalDialog } from '../common/ModalDialog';

interface WardrobeModalProps {
  profileId: ProfileId;
}

export function WardrobeModal({ profileId }: WardrobeModalProps) {
  const activeOverlay = useGameStore((s) => s.activeOverlay);
  const ownedItems = useGameStore((s) => s.ownedItems);
  const myProfile = useGameStore((s) => s.profiles[profileId]);
  const setActiveOverlay = useGameStore((s) => s.setActiveOverlay);
  const pushToast = useGameStore((s) => s.pushToast);

  const lang = useLanguageStore((s) => s.lang);
  const t = getTranslations(lang);
  const [busyId, setBusyId] = useState<string | null>(null);

  const open = activeOverlay === 'wardrobe';

  const ownedShirts = TSHIRT_LIST.filter(
    (shirt) =>
      shirt.starter || (shirt.mallItemId ? (ownedItems[shirt.mallItemId] ?? 0) > 0 : false),
  );

  const localizedName = (shirt: TshirtDef) => (lang === 'de' ? shirt.nameDe : shirt.nameTr);

  const handleEquip = async (shirt: TshirtDef) => {
    if (busyId || myProfile?.tshirtId === shirt.id) return;
    kitchenAudio.unlockSync();
    kitchenAudio.playTap();
    setBusyId(shirt.id);
    try {
      const ok = await updateMyTshirt(profileId, shirt.id);
      if (ok) {
        kitchenRealtime.updatePresenceTshirt(shirt.id);
        kitchenAudio.playSuccess();
        pushToast(t.tshirtUpdatedToast(localizedName(shirt)), 'success');
      } else {
        pushToast(t.buyFailedToast, 'warn');
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <ModalDialog
      open={open}
      title={t.wardrobeTitle}
      subtitle={t.wardrobeSubtitle}
      icon="🧥"
      onClose={() => setActiveOverlay(null)}
    >
      <div className="flex flex-col gap-3">
        <section className="space-y-2">
          <h3 className="text-[11px] font-bold uppercase tracking-wider ui-muted">
            {t.wardrobeUnlockedHeading}
          </h3>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {ownedShirts.map((shirt) => {
              const wearing = myProfile?.tshirtId === shirt.id;
              const isBusy = busyId === shirt.id;
              const label = localizedName(shirt);
              return (
                <div
                  key={shirt.id}
                  className="ui-card-muted flex items-center justify-between gap-2.5 rounded-2xl p-3"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="flex h-9 min-w-12 shrink-0 items-center justify-center rounded-xl border border-black/15 px-2 text-[10px] font-black shadow-2xs"
                      style={{
                        backgroundColor: shirt.baseColor,
                        color: shirt.textColor ?? '#fafaf9',
                      }}
                    >
                      {shirt.text ?? shirt.swatchText}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-extrabold">{label}</div>
                      <div className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                        {t.inWardrobeBadge}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={wearing || isBusy}
                    onClick={() => void handleEquip(shirt)}
                    className={`shrink-0 rounded-xl px-3 py-2 text-xs font-extrabold transition ${
                      wearing
                        ? 'cursor-default bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                        : 'cursor-pointer bg-indigo-600 text-white shadow-sm active:scale-95'
                    }`}
                  >
                    {wearing ? `✓ ${t.wornBadge}` : t.wearBtn}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </ModalDialog>
  );
}
