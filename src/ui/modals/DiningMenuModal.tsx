import { useState } from 'react';
import { DINING_CATALOG, type DiningMenuItemDef, type DiningVenueId } from '../../config/diningCatalog';
import { kitchenAudio } from '../../domain/audio';
import { getTranslations } from '../../i18n/translations';
import { buyMallItem } from '../../services/supabase/homeRepository';
import { useGameStore } from '../../store/useGameStore';
import { useLanguageStore } from '../../store/useLanguageStore';
import { ModalDialog } from '../common/ModalDialog';

interface DiningMenuModalProps {
  onOrderedMeal: (item: DiningMenuItemDef) => void;
}

const VENUE_STYLE: Record<DiningVenueId, { icon: string; btnClass: string }> = {
  cafe: {
    icon: '☕',
    btnClass: 'bg-amber-700 hover:bg-amber-800 text-white',
  },
  kfc: {
    icon: '🍗',
    btnClass: 'bg-[#e4002b] hover:bg-red-700 text-white',
  },
  mcdonalds: {
    icon: '🍔',
    btnClass: 'bg-[#da291c] hover:bg-red-700 text-[#ffc72c]',
  },
};

export function DiningMenuModal({ onOrderedMeal }: DiningMenuModalProps) {
  const activeOverlay = useGameStore((s) => s.activeOverlay);
  const activeDiningVenue = useGameStore((s) => s.activeDiningVenue);
  const activeDiningMeal = useGameStore((s) => s.activeDiningMeal);
  const coins = useGameStore((s) => s.coins);
  const setActiveOverlay = useGameStore((s) => s.setActiveOverlay);
  const setActiveDiningMeal = useGameStore((s) => s.setActiveDiningMeal);
  const pushToast = useGameStore((s) => s.pushToast);

  const lang = useLanguageStore((s) => s.lang);
  const t = getTranslations(lang);
  const [busyId, setBusyId] = useState<string | null>(null);

  const open = activeOverlay === 'dining_menu';
  const items = DINING_CATALOG.filter((item) => item.venueId === activeDiningVenue);
  const style = VENUE_STYLE[activeDiningVenue];
  const venueInfo = t.diningVenues[activeDiningVenue];

  const handleOrder = async (item: DiningMenuItemDef) => {
    if (busyId) return;
    kitchenAudio.unlockSync();
    kitchenAudio.playTap();

    if (coins < item.price) {
      pushToast(t.notEnoughCoins, 'warn');
      return;
    }

    setBusyId(item.id);
    try {
      const res = await buyMallItem(`dining_${item.id}`, 'florist', item.price, 1);
      if (!res.ok) {
        pushToast(
          res.errorCode === 'INSUFFICIENT_COINS' ? t.notEnoughCoins : t.buyFailedToast,
          'warn',
        );
        return;
      }

      kitchenAudio.playSuccess();
      const itemName = lang === 'de' ? item.nameDe : item.nameTr;
      const tableIndex =
        activeDiningMeal && activeDiningMeal.venueId === item.venueId
          ? activeDiningMeal.tableIndex
          : 0;
      setActiveDiningMeal({
        venueId: item.venueId,
        itemId: item.id,
        tableIndex,
      });
      pushToast(t.diningOrderedToast(itemName), 'success');
      setActiveOverlay(null);
      onOrderedMeal(item);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <ModalDialog
      open={open}
      title={venueInfo.label}
      subtitle={venueInfo.subtitle}
      icon={style.icon}
      headerRight={
        <div className="ui-card-muted flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold">
          <span aria-hidden="true">🪙</span>
          <span className="text-amber-600 dark:text-amber-300">{coins}</span>
        </div>
      }
      onClose={() => setActiveOverlay(null)}
    >
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {items.map((item) => {
          const name = lang === 'de' ? item.nameDe : item.nameTr;
          const desc = lang === 'de' ? item.descDe : item.descTr;
          const canAfford = coins >= item.price;
          const isBusy = busyId === item.id;
          return (
            <div
              key={item.id}
              className="ui-card-muted flex items-center justify-between gap-2 rounded-2xl p-3"
            >
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 text-2xl" aria-hidden="true">
                  {item.icon}
                </span>
                <div>
                  <div className="text-sm font-extrabold text-stone-800 dark:text-stone-100">
                    {name}
                  </div>
                  <p className="text-[11px] leading-snug text-stone-600 dark:text-stone-300">
                    {desc}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={!canAfford || isBusy}
                onClick={() => handleOrder(item)}
                className={`shrink-0 cursor-pointer rounded-xl px-3 py-2 text-xs font-extrabold shadow-sm transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 ${style.btnClass}`}
              >
                {item.price} 🪙
                <div className="text-[10px] font-bold opacity-90">{t.diningOrderBtn}</div>
              </button>
            </div>
          );
        })}
      </div>
    </ModalDialog>
  );
}
