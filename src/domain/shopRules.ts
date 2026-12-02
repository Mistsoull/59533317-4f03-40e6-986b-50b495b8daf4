export const MAX_PURCHASE_QTY = 99;

/**
 * Returns the maximum purchasable quantity in [1, maxCap] given unit price and coin balance.
 * Always keeps at least 1 so UI controls remain legible when coins are below unitPrice.
 */
export function getMaxAffordableQuantity(
  unitPrice: number,
  coins: number,
  maxCap = MAX_PURCHASE_QTY,
): number {
  const safeCap = Math.max(1, Math.floor(maxCap));
  if (!Number.isFinite(unitPrice) || unitPrice <= 0) return safeCap;
  if (!Number.isFinite(coins) || coins <= 0) return 1;
  return Math.max(1, Math.min(safeCap, Math.floor(coins / unitPrice)));
}

/**
 * Clamps a desired purchase quantity to an integer in [1, maxAffordable].
 */
export function clampPurchaseQuantity(
  desiredQty: number,
  unitPrice: number,
  coins: number,
  maxCap = MAX_PURCHASE_QTY,
): number {
  const maxQty = getMaxAffordableQuantity(unitPrice, coins, maxCap);
  const rounded = Number.isFinite(desiredQty) ? Math.floor(desiredQty) : 1;
  return Math.max(1, Math.min(maxQty, rounded));
}

/**
 * Steps current purchase quantity by delta (+1 / -1) safely clamped to [1, maxAffordable].
 */
export function stepPurchaseQuantity(
  currentQty: number,
  delta: number,
  unitPrice: number,
  coins: number,
  maxCap = MAX_PURCHASE_QTY,
): number {
  const clampedCurrent = clampPurchaseQuantity(currentQty, unitPrice, coins, maxCap);
  return clampPurchaseQuantity(clampedCurrent + delta, unitPrice, coins, maxCap);
}

/**
 * Computes total coin cost for a sanitized positive quantity.
 */
export function computePurchaseTotal(qty: number, unitPrice: number): number {
  const safeQty = Number.isFinite(qty) ? Math.max(1, Math.floor(qty)) : 1;
  const safePrice = Number.isFinite(unitPrice) ? Math.max(0, unitPrice) : 0;
  return safeQty * safePrice;
}
