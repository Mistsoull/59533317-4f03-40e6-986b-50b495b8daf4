import { useEffect, useState } from 'react';
import { MALL_CATALOG, type MallItemDef, type MallShopId } from '../../config/mallCatalog';
import type { ProfileId } from '../../config/profiles';
import { kitchenAudio } from '../../domain/audio';
import { getTranslations } from '../../i18n/translations';
import { buyMallItem, updateMyTshirt } from '../../services/supabase/homeRepository';
import { kitchenRealtime } from '../../services/supabase/realtimeSync';
import { useGameStore } from '../../store/useGameStore';
import { useLanguageStore } from '../../store/useLanguageStore';
import { ModalDialog } from '../common/ModalDialog';

interface MallShopModalProps {
  profileId: ProfileId;
}

const SHOP_TABS: ReadonlyArray<MallShopId | 'all'> = ['all', 'florist', 'tech', 'clothing'];

export function MallShopModal({ profileId }: MallShopModalProps) {
  const activeOverlay = useGameStore((s) => s.activeOverlay);
  const activeMallShop = useGameStore((s) => s.activeMallShop);
  const coins = useGameStore((s) => s.coins);
  const ownedItems = useGameStore((s) => s.ownedItems);
  const myProfile = useGameStore((s) => s.profiles[profileId]);
  const setActiveOverlay = useGameStore((s) => s.setActiveOverlay);
  const pushToast = useGameStore((s) => s.pushToast);

  const lang = useLanguageStore((s) => s.lang);
  const t = getTranslations(lang);

  const [tab, setTab] = useState<MallShopId | 'all'>(activeMallShop);
  const [busyId, setBusyId] = useState<string | null>(null);

  const open = activeOverlay === 'mall_shop';

  useEffect(() => {
    if (open) {
      setTab(activeMallShop);
    }
  }, [open, activeMallShop]);

  const visibleItems =
    tab === 'all' ? MALL_CATALOG : MALL_CATALOG.filter((item) => item.shopId === tab);

  const localizedName = (item: MallItemDef) => (lang === 'de' ? item.nameDe : item.nameTr);
  const localizedDesc = (item: MallItemDef) => (lang === 'de' ? item.descDe : item.descTr);

  const handleEquipTshirt = async (item: MallItemDef) => {
    if (!item.tshirtId || busyId) return;
    kitchenAudio.unlockSync();
    kitchenAudio.playTap();
    setBusyId(item.id);
    try {
      const ok = await updateMyTshirt(profileId, item.tshirtId);
      if (ok) {
        kitchenRealtime.updatePresenceTshirt(item.tshirtId);
        pushToast(t.tshirtUpdatedToast(localizedName(item)), 'success');
      } else {
        pushToast(t.buyFailedToast, 'warn');
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleBuy = async (item: MallItemDef) => {
    if (busyId) return;
    kitchenAudio.unlockSync();
    kitchenAudio.playTap();

    if (coins < item.price) {
      pushToast(t.notEnoughCoins, 'warn');
      return;
    }

    setBusyId(item.id);
    try {
      const res = await buyMallItem(item.id, item.category, item.price);
      if (!res.ok) {
        pushToast(res.errorCode === 'INSUFFICIENT_COINS' ? t.notEnoughCoins : t.buyFailedToast, 'warn');
        return;
      }

      if (item.kind === 'tshirt' && item.tshirtId) {
        await updateMyTshirt(profileId, item.tshirtId);
        kitchenRealtime.updatePresenceTshirt(item.tshirtId);
        kitchenAudio.playSuccess();
        pushToast(t.mallBoughtTshirtToast(localizedName(item)), 'success');
      } else {
        kitchenAudio.playSuccess();
        pushToast(t.mallBoughtFurnitureToast(localizedName(item)), 'success');
      }
    } finally {
      setBusyId(null);
    }
  };

  const tabTitle =
    tab === 'all' ? t.mallTitle : t.mallShops[tab].label;
  const tabSubtitle =
    tab === 'all' ? t.mallSubtitle : t.mallShops[tab].subtitle;

  return (
    <ModalDialog
      open={open}
      title={tabTitle}
      subtitle={tabSubtitle}
      icon="🛍️"
      headerRight={
        <div className="ui-card-muted flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold">
          <span aria-hidden="true">🪙</span>
          <span className="text-amber-600 dark:text-amber-300">{coins}</span>
        </div>
      }
      onClose={() => setActiveOverlay(null)}
    >
      <div className="flex flex-col gap-3">
        {/* Shop filter tabs */}
        <div className="flex flex-wrap gap-1.5">
          {SHOP_TABS.map((shopTab) => {
            const active = tab === shopTab;
            const label =
              shopTab === 'all'
                ? t.mallAllTab
                : shopTab === 'florist'
                  ? `🌸 ${t.mallShops.florist.label}`
                  : shopTab === 'tech'
                    ? `💻 ${t.mallShops.tech.label}`
                    : `👕 ${t.mallShops.clothing.label}`;
            return (
              <button
                key={shopTab}
                type="button"
                onClick={() => {
                  kitchenAudio.playTap();
                  setTab(shopTab);
                }}
                className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-extrabold transition active:scale-95 ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'ui-card-muted text-stone-700 hover:bg-stone-200/70 dark:text-stone-200 dark:hover:bg-stone-700/70'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Items grid */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {visibleItems.map((item) => {
            const ownedCount = ownedItems[item.id] ?? 0;
            const isTshirt = item.kind === 'tshirt' && Boolean(item.tshirtId);
            const isOwnedTshirt = isTshirt && ownedCount > 0;
            const isWearing = isTshirt && myProfile?.tshirtId === item.tshirtId;
            const isBusy = busyId === item.id;
            const canAfford = coins >= item.price;

            return (
              <div
                key={item.id}
                className="ui-card-muted flex items-center justify-between gap-2.5 rounded-2xl p-3"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/80 text-xl shadow-xs dark:bg-stone-800">
                    <span aria-hidden="true">{item.icon}</span>
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-extrabold">{localizedName(item)}</div>
                    <p className="line-clamp-2 text-[11px] leading-tight text-stone-600 dark:text-stone-400">
                      {localizedDesc(item)}
                    </p>
                    {ownedCount > 0 && (
                      <span className="mt-1 inline-block rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                        {isTshirt ? t.ownedBadge : t.mallInHomeCount(ownedCount)}
                      </span>
                    )}
                  </div>
                </div>

                {isOwnedTshirt ? (
                  <button
                    type="button"
                    disabled={isWearing || isBusy}
                    onClick={() => void handleEquipTshirt(item)}
                    className={`shrink-0 rounded-xl px-3 py-2 text-xs font-extrabold transition ${
                      isWearing
                        ? 'cursor-default bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                        : 'cursor-pointer bg-indigo-600 text-white shadow-sm active:scale-95'
                    }`}
                  >
                    {isWearing ? `✓ ${t.wornBadge}` : t.wearBtn}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isBusy || !canAfford}
                    onClick={() => void handleBuy(item)}
                    className={`shrink-0 rounded-xl px-3 py-2 text-xs font-extrabold transition ${
                      canAfford
                        ? 'cursor-pointer bg-amber-500 text-stone-950 shadow-sm hover:bg-amber-400 active:scale-95'
                        : 'cursor-not-allowed bg-stone-300/70 text-stone-500 dark:bg-stone-700/60 dark:text-stone-400'
                    }`}
                  >
                    {isBusy ? t.buying : `🪙 ${item.price}`}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </ModalDialog>
  );
}
