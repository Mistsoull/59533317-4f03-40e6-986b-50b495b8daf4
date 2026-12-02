import { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { MALL_CATALOG, type MallItemDef, type MallShopId } from '../../config/mallCatalog';
import type { ProfileId } from '../../config/profiles';
import { kitchenAudio } from '../../domain/audio';
import {
  clampPurchaseQuantity,
  computePurchaseTotal,
  getMaxAffordableQuantity,
  stepPurchaseQuantity,
} from '../../domain/shopRules';
import { getTranslations } from '../../i18n/translations';
import { buyMallItem } from '../../services/supabase/homeRepository';
import { useGameStore } from '../../store/useGameStore';
import { useLanguageStore } from '../../store/useLanguageStore';
import { ModalDialog } from '../common/ModalDialog';

interface MallShopModalProps {
  profileId: ProfileId;
}

const SHOP_TABS: ReadonlyArray<MallShopId | 'all'> = ['all', 'florist', 'tech', 'clothing'];

export function MallShopModal({ profileId: _profileId }: MallShopModalProps) {
  const activeOverlay = useGameStore((s) => s.activeOverlay);
  const activeMallShop = useGameStore((s) => s.activeMallShop);
  const coins = useGameStore((s) => s.coins);
  const ownedItems = useGameStore((s) => s.ownedItems);
  const setActiveOverlay = useGameStore((s) => s.setActiveOverlay);
  const pushToast = useGameStore((s) => s.pushToast);

  const lang = useLanguageStore((s) => s.lang);
  const t = getTranslations(lang);

  const [tab, setTab] = useState<MallShopId | 'all'>(activeMallShop);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [quantities, setQuantities] = useState<Record<string, number>>({});

  const open = activeOverlay === 'mall_shop';

  useEffect(() => {
    if (open) {
      setTab(activeMallShop);
    } else {
      setQuantities({});
    }
  }, [open, activeMallShop]);

  const visibleItems =
    tab === 'all' ? MALL_CATALOG : MALL_CATALOG.filter((item) => item.shopId === tab);

  const localizedName = (item: MallItemDef) => (lang === 'de' ? item.nameDe : item.nameTr);
  const localizedDesc = (item: MallItemDef) => (lang === 'de' ? item.descDe : item.descTr);

  const adjustQty = (item: MallItemDef, delta: number) => {
    kitchenAudio.unlockSync();
    kitchenAudio.playTap();
    setQuantities((prev) => ({
      ...prev,
      [item.id]: stepPurchaseQuantity(prev[item.id] ?? 1, delta, item.price, coins),
    }));
  };

  const handleBuy = async (item: MallItemDef, qty = 1) => {
    if (busyId) return;
    kitchenAudio.unlockSync();
    kitchenAudio.playTap();

    const safeQty = item.kind === 'tshirt' ? 1 : qty;
    const total = computePurchaseTotal(safeQty, item.price);
    if (coins < total) {
      pushToast(t.notEnoughCoins, 'warn');
      return;
    }

    setBusyId(item.id);
    try {
      const res = await buyMallItem(item.id, item.category, item.price, safeQty);
      if (!res.ok) {
        pushToast(res.errorCode === 'INSUFFICIENT_COINS' ? t.notEnoughCoins : t.buyFailedToast, 'warn');
        return;
      }

      kitchenAudio.playSuccess();
      if (item.kind === 'tshirt') {
        pushToast(t.mallBoughtTshirtWardrobeToast(localizedName(item)), 'success');
      } else {
        pushToast(t.mallBoughtFurnitureToast(localizedName(item), safeQty), 'success');
        setQuantities((prev) => ({ ...prev, [item.id]: 1 }));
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
            const isBusy = busyId === item.id;
            const qty = isTshirt ? 1 : clampPurchaseQuantity(quantities[item.id] ?? 1, item.price, coins);
            const maxQty = isTshirt ? 1 : getMaxAffordableQuantity(item.price, coins);
            const totalPrice = computePurchaseTotal(qty, item.price);
            const canAfford = coins >= totalPrice;
            const canInc = !isBusy && qty < maxQty && coins >= (qty + 1) * item.price;
            const canDec = !isBusy && qty > 1;
            const itemName = localizedName(item);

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
                    <div className="truncate text-xs font-extrabold">{itemName}</div>
                    <p className="line-clamp-2 text-[11px] leading-tight text-stone-600 dark:text-stone-400">
                      {localizedDesc(item)}
                    </p>
                    {ownedCount > 0 && (
                      <span className="mt-1 inline-block rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                        {isTshirt ? t.inWardrobeBadge : t.mallInHomeCount(ownedCount)}
                      </span>
                    )}
                  </div>
                </div>

                {isOwnedTshirt ? (
                  <span className="shrink-0 rounded-xl bg-emerald-500/15 px-3 py-2 text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                    🧥 {t.inWardrobeBadge}
                  </span>
                ) : isTshirt ? (
                  <button
                    type="button"
                    disabled={isBusy || !canAfford}
                    onClick={() => void handleBuy(item, 1)}
                    className={`shrink-0 rounded-xl px-3 py-2 text-xs font-extrabold transition ${
                      canAfford
                        ? 'cursor-pointer bg-amber-500 text-stone-950 shadow-sm hover:bg-amber-400 active:scale-95'
                        : 'cursor-not-allowed bg-stone-300/70 text-stone-500 dark:bg-stone-700/60 dark:text-stone-400'
                    }`}
                  >
                    {isBusy ? t.buying : `🪙 ${item.price}`}
                  </button>
                ) : (
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <div className="flex items-center gap-1 rounded-xl bg-white/75 px-1 py-0.5 dark:bg-stone-800/80">
                      <button
                        type="button"
                        aria-label={`${itemName} - ${t.decreaseQtyAria}`}
                        disabled={!canDec}
                        onClick={() => adjustQty(item, -1)}
                        className="flex h-6 w-6 items-center justify-center rounded-lg bg-stone-100 text-stone-800 transition active:scale-90 disabled:opacity-35 dark:bg-stone-700 dark:text-stone-100"
                      >
                        <Minus className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <span className="min-w-[2ch] text-center text-xs font-extrabold tabular-nums">
                        {qty}
                      </span>
                      <button
                        type="button"
                        aria-label={`${itemName} - ${t.increaseQtyAria}`}
                        disabled={!canInc}
                        onClick={() => adjustQty(item, 1)}
                        className="flex h-6 w-6 items-center justify-center rounded-lg bg-stone-100 text-stone-800 transition active:scale-90 disabled:opacity-35 dark:bg-stone-700 dark:text-stone-100"
                      >
                        <Plus className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                    <button
                      type="button"
                      disabled={isBusy || !canAfford}
                      onClick={() => void handleBuy(item, qty)}
                      className={`min-w-[84px] rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                        canAfford
                          ? 'cursor-pointer bg-amber-500 text-stone-950 shadow-sm hover:bg-amber-400 active:scale-95'
                          : 'cursor-not-allowed bg-stone-300/70 text-stone-500 dark:bg-stone-700/60 dark:text-stone-400'
                      }`}
                    >
                      {isBusy ? t.buying : qty > 1 ? `×${qty} · 🪙 ${totalPrice}` : `🪙 ${totalPrice}`}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </ModalDialog>
  );
}
